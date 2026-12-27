export type BrowserVoice = Pick<SpeechSynthesisVoice, "name" | "lang" | "default">;

const normalizeLang = (lang: string) => lang.toLowerCase().replace(/_/g, "-");
const baseLang = (lang: string) => normalizeLang(lang).split("-")[0] ?? "";

/**
 * Pick the best installed browser voice for `language` (default English).
 * Language match always beats voice quality: an Italian document read by a
 * fancy English voice is still wrong. Within the language, prefer
 * Natural/Neural/Google voices, then the browser default.
 */
export function pickBrowserVoice<T extends BrowserVoice>(
  voices: readonly T[],
  language = "en",
): T | undefined {
  const wanted = normalizeLang(language);
  const wantedBase = baseLang(language);
  const ranked = voices
    .map((voice) => {
      const name = voice.name.toLowerCase();
      const lang = normalizeLang(voice.lang);
      const languageScore =
        lang === wanted ? 1000 : baseLang(lang) === wantedBase ? 800 : 0;
      const quality = name.includes("natural")
        ? 300
        : name.includes("neural")
          ? 250
          : name.includes("google")
            ? 200
            : name.includes("premium") || name.includes("enhanced")
              ? 150
              : 0;
      return { voice, score: languageScore + quality + (voice.default ? 1 : 0) };
    })
    .sort((a, b) => b.score - a.score);
  // A matching-language voice first; otherwise the browser default (never a
  // random other-language voice, which can make synthesis fail silently).
  // No match and no default: return undefined and let the browser choose.
  return ranked.find((entry) => entry.score >= 800)?.voice ?? voices.find((v) => v.default);
}

/**
 * Split one sentence into short speakable chunks. Chrome can silently drop
 * or stall on long utterances (especially network voices), so the first
 * chunk is extra short to get audio started fast; later chunks stay under
 * a safe length. Splits on clause punctuation first, then word boundaries.
 */
export function chunkSpeechText(text: string, firstMax = 90, max = 160): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const chunks: string[] = [];
  let rest = clean;
  while (rest.length > (chunks.length === 0 ? firstMax : max)) {
    const limit = chunks.length === 0 ? firstMax : max;
    const window = rest.slice(0, limit + 1);
    let cut = Math.max(
      window.lastIndexOf(", "), window.lastIndexOf("; "),
      window.lastIndexOf(": "), window.lastIndexOf(" — "), window.lastIndexOf(" - "),
    );
    if (cut < limit * 0.4) cut = window.lastIndexOf(" ");
    if (cut <= 0) cut = limit;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).replace(/^[\s,;:—-]+/, "").trim();
  }
  if (rest) chunks.push(rest);
  return chunks.filter(Boolean);
}

// Script is a strong signal: a sentence in Devanagari is Hindi no matter
// what the site language says. Arabic script is shared, so the user's own
// language breaks the tie (Urdu vs Arabic vs Persian vs Pashto).
const SCRIPT_LANGUAGES: Array<[RegExp, string]> = [
  [/[\u0900-\u097F]/, "hi"], // Devanagari
  [/[\u0980-\u09FF]/, "bn"], // Bengali
  [/[\u0A00-\u0A7F]/, "pa"], // Gurmukhi
  [/[\u0A80-\u0AFF]/, "gu"], // Gujarati
  [/[\u0B80-\u0BFF]/, "ta"], // Tamil
  [/[\u0C00-\u0C7F]/, "te"], // Telugu
  [/[\u0C80-\u0CFF]/, "kn"], // Kannada
  [/[\u0D00-\u0D7F]/, "ml"], // Malayalam
  [/[\u0E00-\u0E7F]/, "th"], // Thai
  [/[\u0370-\u03FF]/, "el"], // Greek
  [/[\u0590-\u05FF]/, "he"], // Hebrew
  [/[\u0530-\u058F]/, "hy"], // Armenian
  [/[\u10A0-\u10FF]/, "ka"], // Georgian
  [/[\u1200-\u137F]/, "am"], // Ethiopic
  [/[\u3040-\u30FF]/, "ja"], // Hiragana / Katakana
  [/[\uAC00-\uD7AF]/, "ko"], // Hangul
  [/[\u4E00-\u9FFF]/, "zh"], // Han
  [/[\u0400-\u04FF]/, "ru"], // Cyrillic (fallback may refine below)
];

// Latin-script languages share an alphabet, so count tiny common words.
// Only a clear winner overrides the user's chosen language.
const LATIN_STOPWORDS: Record<string, string[]> = {
  en: ["the", "and", "is", "of", "to", "in", "you", "that", "for", "with"],
  it: ["il", "di", "che", "e", "la", "per", "un", "in", "con", "del", "sono", "gli"],
  es: ["el", "la", "de", "que", "y", "en", "un", "los", "del", "se", "las", "por"],
  fr: ["le", "la", "de", "et", "est", "un", "une", "dans", "que", "pour", "les", "des"],
  de: ["der", "die", "und", "ist", "ein", "eine", "in", "den", "von", "zu", "mit", "das"],
  pt: ["o", "a", "de", "e", "que", "do", "da", "em", "um", "para", "com", "os"],
  nl: ["de", "het", "een", "en", "van", "ik", "te", "dat", "die", "in", "is", "op"],
};

/**
 * Best-guess language for one sentence, for choosing a browser voice.
 * Falls back to the user's site language when the text gives no clear signal.
 */
export function detectSpeechLanguage(text: string, fallback = "en"): string {
  const fallbackBase = baseLang(fallback) || "en";
  if (/[\u0600-\u06FF\u0750-\u077F]/.test(text)) {
    return ["ur", "ar", "fa", "ps"].includes(fallbackBase) ? fallbackBase : "ar";
  }
  for (const [pattern, language] of SCRIPT_LANGUAGES) {
    if (pattern.test(text)) {
      // Cyrillic: keep the user's language if it is also Cyrillic-script.
      if (language === "ru" && ["uk", "bg", "sr", "mk", "be"].includes(fallbackBase)) {
        return fallbackBase;
      }
      return language;
    }
  }
  const words = text.toLowerCase().match(/[\p{L}]+/gu) ?? [];
  if (words.length >= 4) {
    const counts = Object.entries(LATIN_STOPWORDS).map(([language, stopwords]) => ({
      language,
      hits: words.filter((word) => stopwords.includes(word)).length,
    }));
    counts.sort((a, b) => b.hits - a.hits);
    const [best, second] = counts;
    if (best && best.hits >= 2 && best.hits > (second?.hits ?? 0)) return best.language;
  }
  return fallbackBase;
}

/**
 * Online fast voice: Google Translate TTS, free, no key, real MP3 audio.
 * Tested 2026-12-27: HTTP 200 audio/mpeg for en/it/ur/es/fr/de/pt/ar/hi/
 * pa/uk/zh-CN. It sends no CORS header, but an <audio> element does not
 * need CORS to play. It DOES 404 when the page URL is sent as Referer,
 * so the audio element must use referrerPolicy="no-referrer".
 * Unofficial endpoint: if it ever fails, caller falls back to the
 * browser voice. Text is sent to Google, so the UI must say so.
 */
const ONLINE_TTS_LANGUAGES: Record<string, string> = {
  zh: "zh-CN",
  "zh-cn": "zh-CN",
  "zh-tw": "zh-TW",
  pa: "pa",
  ur: "ur",
  uk: "uk",
};

export function onlineTtsLanguage(language: string): string {
  const normalized = normalizeLang(language);
  return ONLINE_TTS_LANGUAGES[normalized] ?? baseLang(normalized) ?? "en";
}

export function onlineTtsUrl(
  text: string,
  language: string,
  host: "translate.google.com" | "translate.googleapis.com" = "translate.google.com",
): string {
  const params = new URLSearchParams({
    ie: "UTF-8",
    client: "tw-ob",
    tl: onlineTtsLanguage(language),
    q: text.slice(0, 200),
  });
  return `https://${host}/translate_tts?${params.toString()}`;
}
