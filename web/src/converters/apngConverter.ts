import UPNG from "upng-js";
import type { QualityPreset } from "../types";
import { encodeRgbaFramesToGif, type RgbaFrame } from "./gifEncoder";

export function convertApngToGif(apngBuffer: ArrayBuffer, quality: QualityPreset): Blob {
  const decoded = UPNG.decode(apngBuffer);
  const rgbaBuffers = UPNG.toRGBA8(decoded);
  if (!rgbaBuffers.length) {
    throw new Error("APNG 未解析出图像帧");
  }

  const frames: RgbaFrame[] = rgbaBuffers.map((buf, idx) => {
    const rawDelay = decoded.frames?.[idx]?.delay ?? 100;
    return {
      width: decoded.width,
      height: decoded.height,
      rgba: new Uint8ClampedArray(buf),
      delayMs: rawDelay > 0 ? rawDelay : 100,
    };
  });

  return encodeRgbaFramesToGif(frames, {
    maxSide: quality === "wechat" ? 480 : undefined,
  });
}
