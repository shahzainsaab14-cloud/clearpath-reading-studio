import { describe, expect, it } from "vitest";
import { chunkSpeechText, detectSpeechLanguage, piperVoiceForLanguage, pickBrowserVoice } from "@/lib/speech";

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

describe("robust fast voice start", () => {
  it("falls back to the browser default when no voice matches the language", () => {
    const fallback = voice("Default French", "fr-FR", true);
    expect(pickBrowserVoice([voice("Google Deutsch", "de-DE"), fallback], "ur")).toBe(fallback);
    expect(pickBrowserVoice([voice("Google Deutsch", "de-DE")], "ur")).toBeUndefined();
  });

  it("chunks long sentences with a short first chunk", () => {
    const long = "Students must report to their assigned rooms at least twenty minutes before each session, and the room allocation list will be displayed outside the main office and near the library entrance from the first of December for every class in the school.";
    const chunks = chunkSpeechText(long);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0]!.length).toBeLessThanOrEqual(90);
    for (const chunk of chunks.slice(1)) expect(chunk.length).toBeLessThanOrEqual(160);
    expect(chunks.join(" ")).toContain("assigned rooms");
    expect(chunkSpeechText("Short one.")).toEqual(["Short one."]);
  });
});

describe("piper local voice", () => {
  it("maps main languages to verified Piper voice ids", () => {
    expect(piperVoiceForLanguage("en")).toBe("en_US-amy-low");
    expect(piperVoiceForLanguage("it-IT")).toBe("it_IT-riccardo-x_low");
    expect(piperVoiceForLanguage("es")).toBe("es_ES-carlfm-x_low");
    expect(piperVoiceForLanguage("fr")).toBe("fr_FR-gilles-low");
    expect(piperVoiceForLanguage("de")).toBe("de_DE-eva_k-x_low");
    expect(piperVoiceForLanguage("pt")).toBe("pt_BR-faber-medium");
    expect(piperVoiceForLanguage("ar")).toBe("ar_JO-kareem-low");
    expect(piperVoiceForLanguage("uk")).toBe("uk_UA-lada-x_low");
    expect(piperVoiceForLanguage("zh-CN")).toBe("zh_CN-huayan-x_low");
  });

  it("has no Piper voice for Urdu, Punjabi or Hindi: browser fallback", () => {
    expect(piperVoiceForLanguage("ur")).toBeNull();
    expect(piperVoiceForLanguage("pa")).toBeNull();
    expect(piperVoiceForLanguage("hi")).toBeNull();
    expect(piperVoiceForLanguage("xx")).toBeNull();
  });
});
