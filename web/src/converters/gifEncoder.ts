import { GIFEncoder, applyPalette, quantize } from "gifenc";

export interface RgbaFrame {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  delayMs: number;
}

export function resizeRgbaFrame(frame: RgbaFrame, maxSide: number): RgbaFrame {
  const { width, height, rgba, delayMs } = frame;
  if (width <= maxSide && height <= maxSide) return frame;

  const scale = maxSide / Math.max(width, height);
  const newW = Math.max(1, Math.round(width * scale));
  const newH = Math.max(1, Math.round(height * scale));

  const srcCanvas = document.createElement("canvas");
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext("2d");
  if (!srcCtx) return frame;
  srcCtx.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);

  const dstCanvas = document.createElement("canvas");
  dstCanvas.width = newW;
  dstCanvas.height = newH;
  const dstCtx = dstCanvas.getContext("2d");
  if (!dstCtx) return frame;
  dstCtx.imageSmoothingEnabled = true;
  dstCtx.imageSmoothingQuality = "high";
  dstCtx.drawImage(srcCanvas, 0, 0, newW, newH);

  const scaled = dstCtx.getImageData(0, 0, newW, newH);
  return {
    width: newW,
    height: newH,
    rgba: scaled.data,
    delayMs,
  };
}

export function encodeRgbaFramesToGif(frames: RgbaFrame[], options?: { maxSide?: number }): Blob {
  if (!frames.length) {
    throw new Error("没有可编码的图像帧");
  }

  const gif = GIFEncoder();
  const maxSide = options?.maxSide;

  for (let i = 0; i < frames.length; i++) {
    const frame = maxSide ? resizeRgbaFrame(frames[i], maxSide) : frames[i];
    const { width, height, rgba, delayMs } = frame;

    // Normalize alpha for clean GIF transparency
    const clean = new Uint8ClampedArray(rgba.length);
    let hasTransparent = false;
    for (let p = 0; p < rgba.length; p += 4) {
      if (rgba[p + 3] < 128) {
        hasTransparent = true;
        clean[p] = 0;
        clean[p + 1] = 0;
        clean[p + 2] = 0;
        clean[p + 3] = 0;
      } else {
        clean[p] = rgba[p];
        clean[p + 1] = rgba[p + 1];
        clean[p + 2] = rgba[p + 2];
        clean[p + 3] = 255;
      }
    }

    const palette = quantize(clean, 256, {
      format: "rgba4444",
      oneBitAlpha: true,
      clearAlpha: true,
    });
    const index = applyPalette(clean, palette, "rgba4444");

    let transparentIndex = -1;
    if (hasTransparent) {
      transparentIndex = palette.findIndex((c) => (c[3] ?? 255) === 0);
    }

    gif.writeFrame(index, width, height, {
      palette,
      delay: Math.max(20, Math.round(delayMs)),
      transparent: transparentIndex >= 0,
      transparentIndex: transparentIndex >= 0 ? transparentIndex : 0,
      dispose: 2,
      repeat: i === 0 ? 0 : undefined,
    });
  }

  gif.finish();
  return new Blob([new Uint8Array(gif.bytes())], { type: "image/gif" });
}
