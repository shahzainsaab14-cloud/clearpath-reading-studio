export type BrowserVoice = Pick<SpeechSynthesisVoice, "name" | "lang" | "default">;

export function pickBrowserVoice<T extends BrowserVoice>(voices: readonly T[]): T | undefined {
  const englishVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  return (englishVoices.length ? englishVoices : voices)
    .map((voice) => {
      const name = voice.name.toLowerCase();
      const language = voice.lang.toLowerCase();
      const quality = name.includes("natural")
        ? 300
        : name.includes("neural")
          ? 250
          : name.includes("google")
            ? 200
            : 0;
      const languageScore = language === "en-us" ? 30 : language.startsWith("en") ? 20 : 0;
      return { voice, score: quality + languageScore + (voice.default ? 1 : 0) };
    })
    .sort((a, b) => b.score - a.score)[0]?.voice;
}
