import type { QualityPreset } from "../types";
import { encodeRgbaFramesToGif, type RgbaFrame } from "./gifEncoder";

interface WebImageDecoder {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  decode(options: { frameIndex: number }): Promise<{
    image: {
      displayWidth: number;
      displayHeight: number;
      duration?: number | null;
      close(): void;
    };
  }>;
  close(): void;
}

export async function convertWebpToGif(webpBuffer: ArrayBuffer, quality: QualityPreset): Promise<Blob> {
  const maxSide = quality === "wechat" ? 480 : undefined;
  const globalAny = globalThis as unknown as {
    ImageDecoder?: new (init: { data: ArrayBuffer; type: string }) => WebImageDecoder;
  };

  if (typeof globalAny.ImageDecoder === "function") {
    try {
      const decoder = new globalAny.ImageDecoder({ data: webpBuffer, type: "image/webp" });
      await decoder.tracks.ready;
      const count = decoder.tracks.selectedTrack?.frameCount ?? 1;
      const frames: RgbaFrame[] = [];

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas 不可用");

      for (let i = 0; i < count; i++) {
        const { image } = await decoder.decode({ frameIndex: i });
        canvas.width = image.displayWidth;
        canvas.height = image.displayHeight;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image as unknown as CanvasImageSource, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const delayMs = image.duration ? Math.round(image.duration / 1000) : 100;
        image.close();
        frames.push({
          width: canvas.width,
          height: canvas.height,
          rgba: new Uint8ClampedArray(data.data),
          delayMs: delayMs > 0 ? delayMs : 100,
        });
      }

      decoder.close();
      if (frames.length) {
        return encodeRgbaFramesToGif(frames, { maxSide });
      }
    } catch {
      // Fall through to createImageBitmap fallback
    }
  }

  const bitmap = await createImageBitmap(new Blob([webpBuffer], { type: "image/webp" }));
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 不可用");
    ctx.drawImage(bitmap, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return encodeRgbaFramesToGif(
      [
        {
          width: canvas.width,
          height: canvas.height,
          rgba: new Uint8ClampedArray(data.data),
          delayMs: 100,
        },
      ],
      { maxSide },
    );
  } finally {
    bitmap.close();
  }
}
