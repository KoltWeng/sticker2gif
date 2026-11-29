import { FFmpeg } from "@ffmpeg/ffmpeg";
import { toBlobURL } from "@ffmpeg/util";
import type { QualityPreset } from "../types";

// Single-threaded @ffmpeg/core: works WITHOUT COOP/COEP headers,
// keeping Google AdSense and third-party payment popups 100% compatible.
const CORE_BASE_URLS = [
  "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm",
  "https://unpkg.com/@ffmpeg/core@0.12.10/dist/esm",
];

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoading: Promise<FFmpeg> | null = null;

async function getFFmpeg(
  onStatus?: (msg: string) => void,
  messages?: { loading: string; ready: string },
): Promise<FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;
  if (ffmpegLoading) return ffmpegLoading;

  ffmpegLoading = (async () => {
    onStatus?.(messages?.loading || "⚙️ 首次加载浏览器端 ffmpeg.wasm 引擎（仅加载一次）...");
    const ff = new FFmpeg();
    let lastError: unknown;

    for (const base of CORE_BASE_URLS) {
      try {
        const coreURL = await toBlobURL(`${base}/ffmpeg-core.js`, "text/javascript");
        const wasmURL = await toBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm");
        await ff.load({ coreURL, wasmURL });
        ffmpegInstance = ff;
        onStatus?.(messages?.ready || "✓ ffmpeg.wasm 引擎加载完成");
        return ff;
      } catch (err) {
        lastError = err;
      }
    }

    ffmpegLoading = null;
    throw new Error(
      `Failed to load ffmpeg.wasm: ${lastError instanceof Error ? lastError.message : String(lastError)}`,
    );
  })();

  return ffmpegLoading;
}

export async function convertVideoToGif(
  videoBytes: ArrayBuffer,
  options: {
    inputExt: "mp4" | "webm";
    preserveAlpha: boolean;
    quality: QualityPreset;
    onStatus?: (msg: string) => void;
    statusMessages?: { loading: string; ready: string };
  },
): Promise<Blob> {
  const ff = await getFFmpeg(options.onStatus, options.statusMessages);
  const jobId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const inputName = `in_${jobId}.${options.inputExt}`;
  const paletteName = `pal_${jobId}.png`;
  const outputName = `out_${jobId}.gif`;

  const filters: string[] = [];
  if (options.quality === "wechat") {
    filters.push("fps=15", "scale='min(480,iw)':-1:flags=lanczos");
  }
  const preFilter = filters.length ? `${filters.join(",")},` : "";

  try {
    await ff.writeFile(inputName, new Uint8Array(videoBytes));

    if (options.preserveAlpha) {
      // Telegram .webm stickers are VP9 with alpha; try libvpx-vp9 first to decode alpha properly,
      // falling back to the default decoder if libvpx-vp9 is unavailable in this ffmpeg.wasm build.
      const runAlphaPass = async (decoderArgs: string[]) => {
        const rc1 = await ff.exec([
          "-y",
          ...decoderArgs,
          "-i",
          inputName,
          "-vf",
          `${preFilter}format=rgba,palettegen=max_colors=256:reserve_transparent=1:stats_mode=diff`,
          paletteName,
        ]);
        if (rc1 !== 0) return rc1;
        return ff.exec([
          "-y",
          ...decoderArgs,
          "-i",
          inputName,
          "-i",
          paletteName,
          "-lavfi",
          `[0:v]${preFilter}format=rgba[x];[x][1:v]paletteuse=dither=none:alpha_threshold=128`,
          "-loop",
          "0",
          outputName,
        ]);
      };

      let rc = options.inputExt === "webm" ? await runAlphaPass(["-c:v", "libvpx-vp9"]) : 1;
      if (rc !== 0) {
        rc = await runAlphaPass([]);
      }
      if (rc !== 0) {
        throw new Error(`ffmpeg 转换透明视频失败（退出码 ${rc}）`);
      }
    } else {
      const rc1 = await ff.exec([
        "-y",
        "-i",
        inputName,
        "-vf",
        `${preFilter}palettegen=max_colors=256:stats_mode=diff`,
        paletteName,
      ]);
      if (rc1 !== 0) {
        throw new Error(`ffmpeg 生成调色板失败（退出码 ${rc1}）`);
      }
      const rc2 = await ff.exec([
        "-y",
        "-i",
        inputName,
        "-i",
        paletteName,
        "-lavfi",
        `[0:v]${preFilter}null[x];[x][1:v]paletteuse=dither=sierra2_4a:diff_mode=rectangle`,
        "-loop",
        "0",
        outputName,
      ]);
      if (rc2 !== 0) {
        throw new Error(`ffmpeg 合成 GIF 失败（退出码 ${rc2}）`);
      }
    }

    const outData = await ff.readFile(outputName);
    if (!(outData instanceof Uint8Array) || outData.byteLength === 0) {
      throw new Error("ffmpeg 未生成有效的 GIF 输出");
    }
    return new Blob([new Uint8Array(outData)], { type: "image/gif" });
  } finally {
    await ff.deleteFile(inputName).catch(() => {});
    await ff.deleteFile(paletteName).catch(() => {});
    await ff.deleteFile(outputName).catch(() => {});
  }
}
