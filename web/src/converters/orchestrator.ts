import JSZip from "jszip";
import { TRANSLATIONS, type Translations } from "../i18n/translations";
import type { AccountState, ConvertedGif, QualityPreset, ResolveResponse } from "../types";
import { convertApngToGif } from "./apngConverter";
import { convertVideoToGif } from "./ffmpegConverter";
import { convertTgsToGif } from "./tgsConverter";
import { convertWebpToGif } from "./webpConverter";

export interface RunCallbacks {
  onLog: (text: string, level?: "info" | "success" | "error" | "muted") => void;
  onProgress: (done: number, total: number) => void;
  onGifReady: (gif: ConvertedGif) => void;
  onAccountUpdate: (account: AccountState) => void;
  onQuotaExceeded?: () => void;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export async function runConversion(
  url: string,
  options: {
    quality: QualityPreset;
    signal?: AbortSignal;
    t?: Translations;
  },
  cb: RunCallbacks,
): Promise<{ packName: string; title: string; count: number } | null> {
  const t = options.t || TRANSLATIONS.zh;
  cb.onLog(t.logResolving, "info");

  const resolveResp = await fetch("/api/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
    signal: options.signal,
  });

  const payload = (await resolveResp.json()) as ResolveResponse & {
    error?: string;
    quotaExceeded?: boolean;
  };

  if (!resolveResp.ok) {
    if (payload.quotaExceeded) {
      cb.onQuotaExceeded?.();
    }
    throw new Error(payload.error || `HTTP ${resolveResp.status}`);
  }

  if (payload.account) {
    cb.onAccountUpdate(payload.account);
  }

  const qualityLabel =
    options.quality === "original" ? t.qualityLabelOriginal : t.qualityLabelChat;
  const ffmpegMessages = {
    loading: t.logFfmpegLoading,
    ready: t.logFfmpegReady,
  };

  if (payload.platform === "x") {
    cb.onLog(t.logXPost(payload.title), "info");
    if (!payload.items.length) {
      const skipped: string[] = [];
      if (payload.skippedVideos) skipped.push(t.skippedVideos(payload.skippedVideos));
      if (payload.skippedPhotos) skipped.push(t.skippedPhotos(payload.skippedPhotos));
      cb.onLog(
        skipped.length ? t.logXNoGifWithSkipped(skipped.join(", ")) : t.logXNoGif,
        "error",
      );
      if (payload.quotedHasGif) {
        cb.onLog(t.logXQuotedHint, "info");
      }
      return { packName: payload.packName, title: payload.title, count: 0 };
    }

    const total = payload.items.length;
    cb.onLog(t.logXFound(total, qualityLabel), "info");
    let succeeded = 0;

    for (let i = 0; i < total; i++) {
      if (options.signal?.aborted) break;
      const item = payload.items[i];
      const fileName = `${String(i + 1).padStart(3, "0")}.gif`;
      cb.onLog(t.logXItemConverting(i + 1, total), "muted");
      try {
        const resp = await fetch(item.proxyUrl, { signal: options.signal });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const mp4Buf = await resp.arrayBuffer();
        const blob = await convertVideoToGif(mp4Buf, {
          inputExt: "mp4",
          preserveAlpha: false,
          quality: options.quality,
          onStatus: (m) => cb.onLog(m, "info"),
          statusMessages: ffmpegMessages,
        });
        const gif: ConvertedGif = {
          id: `${payload.packName}-${i + 1}-${Date.now()}`,
          index: i + 1,
          fileName,
          blob,
          objectUrl: URL.createObjectURL(blob),
          sizeBytes: blob.size,
          sourceTag: "X GIF",
        };
        cb.onGifReady(gif);
        succeeded++;
        cb.onLog(`    → ${fileName} (${formatBytes(blob.size)}) ✓`, "success");
      } catch (err) {
        cb.onLog(t.logItemFailed(err instanceof Error ? err.message : String(err)), "error");
      }
      cb.onProgress(i + 1, total);
    }

    cb.onLog(t.logDoneSummary(succeeded, total), "success");
    return { packName: payload.packName, title: payload.title, count: succeeded };
  }

  if (payload.platform === "line") {
    cb.onLog(t.logLinePack(payload.title), "info");
    if (!payload.hasAnimation) {
      cb.onLog(t.logLineStaticOnly, "error");
      return { packName: payload.packName, title: payload.title, count: 0 };
    }

    cb.onLog(t.logLineDownloadingZip, "info");
    const zipResp = await fetch(payload.zipUrl, { signal: options.signal });
    if (!zipResp.ok) {
      throw new Error(`HTTP ${zipResp.status}`);
    }
    const zip = await JSZip.loadAsync(await zipResp.arrayBuffer());
    const entries = Object.keys(zip.files)
      .filter((name) => {
        if (zip.files[name].dir || !name.endsWith(".png")) return false;
        const parts = name.split("/");
        const dir = parts.length > 1 ? parts[parts.length - 2] : "";
        return dir === "animation@2x" || dir === "animation";
      })
      .sort();

    if (!entries.length) {
      cb.onLog(t.logLineNoAnimDir, "error");
      return { packName: payload.packName, title: payload.title, count: 0 };
    }

    const total = entries.length;
    cb.onLog(t.logLineFound(total, qualityLabel), "info");
    let succeeded = 0;

    for (let i = 0; i < total; i++) {
      if (options.signal?.aborted) break;
      const fileName = `${String(i + 1).padStart(3, "0")}.gif`;
      try {
        const apngBuf = await zip.files[entries[i]].async("arraybuffer");
        const blob = convertApngToGif(apngBuf, options.quality);
        cb.onGifReady({
          id: `${payload.packName}-${i + 1}-${Date.now()}`,
          index: i + 1,
          fileName,
          blob,
          objectUrl: URL.createObjectURL(blob),
          sizeBytes: blob.size,
          sourceTag: "APNG",
        });
        succeeded++;
        cb.onLog(`[${i + 1}/${total}] → ${fileName} (${formatBytes(blob.size)}) ✓`, "success");
      } catch (err) {
        cb.onLog(
          `[${i + 1}/${total}] ${t.logItemFailed(err instanceof Error ? err.message : String(err)).trim()}`,
          "error",
        );
      }
      cb.onProgress(i + 1, total);
      await new Promise((r) => setTimeout(r, 10));
    }

    cb.onLog(t.logDoneSummary(succeeded, total), "success");
    return { packName: payload.packName, title: payload.title, count: succeeded };
  }

  // Telegram
  const packType = payload.isEmoji ? t.tgTypeEmoji : t.tgTypeSticker;
  const total = payload.items.length;
  cb.onLog(t.logTgPack(packType, payload.title, total, qualityLabel), "info");
  let succeeded = 0;

  for (let i = 0; i < total; i++) {
    if (options.signal?.aborted) break;
    const item = payload.items[i];
    const fileName = `${String(i + 1).padStart(3, "0")}.gif`;
    const tag =
      item.format === "tgs"
        ? t.tgTagTgs
        : item.format === "webm"
          ? t.tgTagWebm
          : t.tgTagWebp;
    cb.onLog(t.logTgItemProcessing(i + 1, total, tag), "muted");

    try {
      const resp = await fetch(`/api/proxy?kind=tg&file_id=${encodeURIComponent(item.fileId)}`, {
        signal: options.signal,
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const buf = await resp.arrayBuffer();

      let blob: Blob;
      if (item.format === "tgs") {
        blob = await convertTgsToGif(buf, options.quality);
      } else if (item.format === "webm") {
        blob = await convertVideoToGif(buf, {
          inputExt: "webm",
          preserveAlpha: true,
          quality: options.quality,
          onStatus: (m) => cb.onLog(m, "info"),
          statusMessages: ffmpegMessages,
        });
      } else {
        blob = await convertWebpToGif(buf, options.quality);
      }

      cb.onGifReady({
        id: `${payload.packName}-${i + 1}-${Date.now()}`,
        index: i + 1,
        fileName,
        blob,
        objectUrl: URL.createObjectURL(blob),
        sizeBytes: blob.size,
        sourceTag: tag,
      });
      succeeded++;
      cb.onLog(`    → ${fileName} (${formatBytes(blob.size)}) ✓`, "success");
    } catch (err) {
      cb.onLog(t.logItemFailed(err instanceof Error ? err.message : String(err)), "error");
    }
    cb.onProgress(i + 1, total);
  }

  cb.onLog(t.logDoneSummary(succeeded, total), "success");
  return { packName: payload.packName, title: payload.title, count: succeeded };
}

export async function packGifsAsZip(packName: string, gifs: ConvertedGif[]): Promise<Blob> {
  const zip = new JSZip();
  const folder = zip.folder(packName) || zip;
  for (const gif of gifs) {
    folder.file(gif.fileName, gif.blob);
  }
  return zip.generateAsync({ type: "blob" });
}
