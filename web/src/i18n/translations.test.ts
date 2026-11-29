import { describe, expect, it } from "vitest";
import { TRANSLATIONS } from "./translations";

describe("i18n translations", () => {
  it("has dedicated brand names for zh, en, and ja", () => {
    expect(TRANSLATIONS.zh.brandName).toBe("翁叔表情包转 GIF");
    expect(TRANSLATIONS.en.brandName).toBe("UncleWeng Stickers");
    expect(TRANSLATIONS.ja.brandName).toBe("ウェンおじスタンプ");
  });

  it("has identical translation keys across zh, en, and ja", () => {
    const zhKeys = Object.keys(TRANSLATIONS.zh).sort();
    expect(Object.keys(TRANSLATIONS.en).sort()).toEqual(zhKeys);
    expect(Object.keys(TRANSLATIONS.ja).sort()).toEqual(zhKeys);
  });
});
