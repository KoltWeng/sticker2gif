import lottie from "lottie-web";
import pako from "pako";
import type { QualityPreset } from "../types";
import { encodeRgbaFramesToGif, type RgbaFrame } from "./gifEncoder";

export async function convertTgsToGif(rawBytes: ArrayBuffer, quality: QualityPreset): Promise<Blob> {
  const jsonText = pako.ungzip(new Uint8Array(rawBytes), { to: "string" });
  const animationData = JSON.parse(jsonText) as { fr?: number };

  const srcFps = Number(animationData.fr || 30);
  const maxFps = quality === "wechat" ? 15 : 30;
  const targetFps = Math.min(srcFps, maxFps);
  const frameStep = Math.max(1, Math.round(srcFps / targetFps));
  const delayMs = Math.round(1000 / targetFps);
  const size = quality === "wechat" ? 360 : 512;

  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-99999px";
  container.style.top = "-99999px";
  container.style.width = `${size}px`;
  container.style.height = `${size}px`;
  container.style.pointerEvents = "none";
  document.body.appendChild(container);

  const anim = lottie.loadAnimation({
    container,
    renderer: "canvas",
    loop: false,
    autoplay: false,
    animationData,
    rendererSettings: {
      clearCanvas: true,
    },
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

    const canvas = container.querySelector("canvas");
    if (!canvas) {
      throw new Error("Lottie Canvas 初始化失败");
    }
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      throw new Error("无法获取 Canvas 2D 上下文");
    }

    const totalFrames = Math.max(1, Math.floor(anim.totalFrames));
    const frames: RgbaFrame[] = [];

    for (let f = 0; f < totalFrames; f += frameStep) {
      anim.goToAndStop(f, true);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      frames.push({
        width: canvas.width,
        height: canvas.height,
        rgba: new Uint8ClampedArray(imageData.data),
        delayMs,
      });
    }

    return encodeRgbaFramesToGif(frames);
  } finally {
    anim.destroy();
    container.remove();
  }
}
