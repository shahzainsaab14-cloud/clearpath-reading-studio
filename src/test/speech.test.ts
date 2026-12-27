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

import { detectSpeechLanguage } from "@/lib/speech";

describe("multilingual fast voice", () => {
  it("picks a voice in the document language over a fancier English one", () => {
    const italian = voice("Alice", "it-IT");
    expect(
      pickBrowserVoice([voice("Microsoft Ava Online (Natural)"), italian], "it"),
    ).toBe(italian);
  });

  it("detects Italian, Urdu script, and Hindi script; falls back to site language", () => {
    expect(detectSpeechLanguage("Il documento deve essere firmato e consegnato in segreteria.", "en")).toBe("it");
    expect(detectSpeechLanguage("یہ دستاویز اسکول کے لیے ہے", "ur")).toBe("ur");
    expect(detectSpeechLanguage("यह दस्तावेज़ स्कूल के लिए है", "en")).toBe("hi");
    expect(detectSpeechLanguage("Photosynthesis converts sunlight.", "en")).toBe("en");
    expect(detectSpeechLanguage("Bonjour merci beaucoup.", "fr")).toBe("fr");
  });
});
