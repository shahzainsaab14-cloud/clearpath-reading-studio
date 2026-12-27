import { describe, expect, it } from "vitest";
import { chunkSpeechText, detectSpeechLanguage, onlineTtsLanguage, onlineTtsUrl, pickBrowserVoice } from "@/lib/speech";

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

describe("online fast voice", () => {
  it("builds a Google TTS mp3 url with mapped language", () => {
    expect(onlineTtsLanguage("zh")).toBe("zh-CN");
    expect(onlineTtsLanguage("it-IT")).toBe("it");
    const url = onlineTtsUrl("Ciao studente", "it");
    expect(url).toContain("translate.google.com/translate_tts");
    expect(url).toContain("tl=it");
    expect(url).toContain("q=Ciao+studente");
    expect(onlineTtsUrl("Hello & goodbye?", "en", "translate.googleapis.com"))
      .toContain("translate.googleapis.com/translate_tts");
    expect(onlineTtsUrl("Hello & goodbye?", "en")).toContain("q=Hello+%26+goodbye%3F");
  });
});
