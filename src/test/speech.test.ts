import { describe, expect, it } from "vitest";
import { pickBrowserVoice } from "@/lib/speech";

const voice = (name: string, lang = "en-US", isDefault = false) => ({
  name,
  lang,
  default: isDefault,
});

describe("browser speech fallback", () => {
  it("prefers Natural and Neural voices over other installed voices", () => {
    const natural = voice("Microsoft Ava Online (Natural)");
    expect(
      pickBrowserVoice([voice("Default English"), natural, voice("Google US English")]),
    ).toBe(natural);
  });

  it("uses the best English voice when no named neural voice exists", () => {
    const english = voice("English Default", "en-GB", true);
    expect(pickBrowserVoice([voice("Français", "fr-FR"), english])).toBe(english);
  });

  it("prefers an English voice over a higher-quality voice in another language", () => {
    const english = voice("Google UK English", "en-GB");
    expect(
      pickBrowserVoice([voice("Amélie Naturelle", "fr-FR"), english]),
    ).toBe(english);
  });
});
