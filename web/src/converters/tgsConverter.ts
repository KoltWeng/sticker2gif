import lottie from "lottie-web";
import pako from "pako";
import type { QualityPreset } from "../types";
import { encodeRgbaFramesToGif, type RgbaFrame } from "./gifEncoder";

export async function convertTgsToGif(rawBytes: ArrayBuffer, quality: QualityPreset): Promise<Blob> {
  const jsonText = pako.ungzip(new Uint8Array(rawBytes), { to: "string" });
  const animationData = JSON.parse(jsonText) as { fr?: number; w?: number; h?: number };

  const srcFps = Number(animationData.fr || 30);
  const maxFps = quality === "wechat" ? 15 : 30;
  const targetFps = Math.min(srcFps, maxFps);
  const frameStep = Math.max(1, Math.round(srcFps / targetFps));
  const delayMs = Math.round(1000 / targetFps);
  const size = quality === "wechat" ? 360 : 512;

  // Create an explicit offscreen canvas at exact 1x pixel dimensions and pass
  // its 2D context + dpr: 1 directly to lottie-web (without a DOM wrapper).
  // This prevents lottie-web from multiplying the draw transform by
  // window.devicePixelRatio (2x on Retina Macs / 3x on phones), which used to
  // crop 75%+ of the sticker when canvas.width was reset afterward.
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("无法获取 Canvas 2D 上下文");
  }

  const anim = lottie.loadAnimation<"canvas">({
    container: undefined as unknown as Element,
    renderer: "canvas",
    loop: false,
    autoplay: false,
    animationData,
    rendererSettings: {
      context: ctx,
      clearCanvas: true,
      dpr: 1,
      preserveAspectRatio: "xMidYMid meet",
    } as Record<string, unknown>,
  });

  try {
    await new Promise<void>((resolve) => {
      if (anim.isLoaded) {
        resolve();
        return;
      }
      anim.addEventListener("DOMLoaded", () => resolve());
      setTimeout(resolve, 400);
    });

    // Ensure Lottie's internal transform matches the exact canvas dimensions
    anim.resize(size, size);

    const totalFrames = Math.max(1, Math.floor(anim.totalFrames));
    const frames: RgbaFrame[] = [];

    for (let f = 0; f < totalFrames; f += frameStep) {
      ctx.clearRect(0, 0, size, size);
      anim.goToAndStop(f, true);
      const imageData = ctx.getImageData(0, 0, size, size);
      frames.push({
        width: size,
        height: size,
        rgba: new Uint8ClampedArray(imageData.data),
        delayMs,
      });
    }

    return encodeRgbaFramesToGif(frames);
  } finally {
    anim.destroy();
  }
}
