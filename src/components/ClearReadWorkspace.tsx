import { flushSync } from "react-dom";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  BookOpenText,
  ChevronRight,
  FileText,
  Headphones,
  LoaderCircle,
  Menu,
  Pause,
  Play,
  Printer,
  ScanLine,
  Settings2,
  Square,
  Type,
  Upload,
  X,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SAMPLE_DOCUMENTS,
  extractKeyDetails,
  getParagraphs,
  getReadability,
  splitSentences,
  type FontChoice,
  type ReadingDocument,
} from "@/lib/reading";
import { chunkSpeechText, detectSpeechLanguage, piperVoiceForLanguage, pickBrowserVoice } from "@/lib/speech";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  STUDENT_SECTIONS,
  StudentHelpSection,
  type StudentSection,
} from "@/components/StudentHelpSections";
import { LanguageSetting, PrivacyHeaderBadge } from "@/components/LanguageSetting";
import { ColorThemeSetting } from "@/components/ColorThemeSetting";
import { AiExplain } from "@/components/AiExplain";
import { STUDENT_PROFILE_EVENT, readStudentProfile, updateStudentProfile, type StudentProfile } from "@/components/studentProfile";

const FONT_FAMILIES: Record<FontChoice, string> = {
  atkinson: '"Atkinson Hyperlegible", Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"SFMono-Regular", Consolas, "Liberation Mono", monospace',
};

type SourceTab = "samples" | "paste" | "pdf";
type SpeechStatus = "idle" | "playing" | "paused";
type SpeechEngine = "piper" | "browser";
/** piper = local Piper voice (WASM, model downloads once and is cached on
 * the device; text never leaves it). browser = the browser's own voice,
 * also the honest fallback for languages Piper has no voice for
 * (Urdu, Punjabi, Hindi) and whenever Piper fails. */
type VoiceMode = "piper" | "browser";
const VOICE_MODE_KEY = "clearstudent-voice-mode";
// Judge Demo Mode example text: a hard school letter, example only.
const JUDGE_DEMO_READ_TEXT = `Dear student and family,

We are pleased to inform you that your application for the scholarship programme has been received. However, before a final decision can be made, the school office requires additional documentation. Please submit proof of family income, your most recent school report, and a signed authorisation form no later than 15 January.

If the required documents are not received before the deadline, your application may be excluded from consideration. If you need help understanding this letter, please contact the school office or ask a teacher you trust.`;
type PiperProgress = { url: string; total: number; loaded: number };
type PiperModule = {
  predict: (
    input: { text: string; voiceId: string },
    onProgress?: (progress: PiperProgress) => void,
  ) => Promise<Blob>;
  download: (
    voiceId: string,
    onProgress?: (progress: PiperProgress) => void,
  ) => Promise<void>;
  stored: () => Promise<string[]>;
};

type RangeControlProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (value: number) => void;
};

function RangeControl({
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}: RangeControlProps) {
  return (
    <div className="range-row">
      <label className="range-label">
        <span>{label}</span>
        <output className="range-value">{displayValue}</output>
      </label>
      <input
        className="range-input"
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

function SwitchControl({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="switch-row">
      <div className="min-w-0">
        <div className="text-xs font-medium">{label}</div>
        <p className="mt-1 text-[10px] leading-4 text-muted-foreground">{description}</p>
      </div>
      <button
        type="button"
        className="switch-control"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        onClick={() => onChange(!checked)}
      />
    </div>
  );
}

function BionicText({ text }: { text: string }) {
  return text.split(/(\s+)/).map((part, index) => {
    if (/^\s+$/.test(part)) return <span key={index}>{part}</span>;
    const word = part.match(/^[\p{L}\p{N}]+/u)?.[0] ?? part;
    const prefixLength = Math.max(1, Math.ceil(word.length * 0.45));
    return (
      <span key={index}>
        <strong className="bionic-prefix">{part.slice(0, prefixLength)}</strong>
        {part.slice(prefixLength)}
      </span>
    );
  });
}

export function ClearReadWorkspace() {
  const [studentSection, setStudentSection] = useState<StudentSection | "home">("home");
  const [documentData, setDocumentData] = useState<ReadingDocument>(
    SAMPLE_DOCUMENTS[0]!,
  );
  const [sourceTab, setSourceTab] = useState<SourceTab>("samples");
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState("");
  const [pdfError, setPdfError] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"original" | "adaptive">("adaptive");
  const [font, setFont] = useState<FontChoice>("atkinson");
  const [fontSize, setFontSize] = useState(18);
  const [lineHeight, setLineHeight] = useState(1.8);
  const [letterSpacing, setLetterSpacing] = useState(0.02);
  const [measure, setMeasure] = useState(66);
  const [bionic, setBionic] = useState(false);
  const [focusRuler, setFocusRuler] = useState(false);
  const [focusY, setFocusY] = useState(150);
  const [rate, setRate] = useState(1);
  const [voiceMode, setVoiceMode] = useState<VoiceMode>(() => {
    // Old saved modes ("fast"/"quality") both become Piper: it replaces them.
    try { return localStorage.getItem(VOICE_MODE_KEY) === "browser" ? "browser" : "piper"; }
    catch { return "piper"; }
  });
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>("idle");
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechMessage, setSpeechMessage] = useState("");
  const [currentSentence, setCurrentSentence] = useState(0);
  const [keyDetailsOpen, setKeyDetailsOpen] = useState(false);
  const [keySelection, setKeySelection] = useState<{ documentText: string; index: number } | null>(null);
  const [planProfile, setPlanProfile] = useState<StudentProfile>(() => readStudentProfile());
  useEffect(() => {
    const onProfile = (event: Event) => { const d=(event as CustomEvent<StudentProfile>).detail; if(d) setPlanProfile(d); };
    window.addEventListener(STUDENT_PROFILE_EVENT, onProfile);
    return () => window.removeEventListener(STUDENT_PROFILE_EVENT, onProfile);
  }, []);
  const focusContainerRef = useRef<HTMLDivElement>(null);
  const sentenceRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const speechSessionRef = useRef(0);
  const rateRef = useRef(rate);
  const speechEngineRef = useRef<SpeechEngine>("browser");
  const voiceModeRef = useRef<VoiceMode>(voiceMode);
  const speechStatusRef = useRef<SpeechStatus>("idle");
  const piperFailedRef = useRef(false);
  // piper-tts-web keeps ONE session per page load: the first voice used
  // for predict() is the voice that stays loaded. A later sentence in a
  // different Piper language would be read with the wrong voice, so those
  // sentences use the browser voice until the page is reloaded.
  const piperLoadedVoiceRef = useRef<string | null>(null);
  const piperDownloadedRef = useRef<Set<string>>(new Set());
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechWatchdogRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const piperModuleRef = useRef<Promise<PiperModule> | null>(null);
  const audioCacheRef = useRef<Map<number, { promise: Promise<Blob[]>; blobs: Blob[] | null }>>(new Map());
  const startSpeechRef = useRef<(index: number, session: number) => Promise<void>>(async () => {});

  const readability = useMemo(() => getReadability(documentData.text), [documentData.text]);
  const paragraphData = useMemo(() => {
    let sentenceIndex = 0;
    return getParagraphs(documentData.text).map((paragraph) => ({
      sentences: splitSentences(paragraph).map((text) => ({
        text,
        index: sentenceIndex++,
      })),
    }));
  }, [documentData.text]);
  const sentences = useMemo(
    () => paragraphData.flatMap((paragraph) => paragraph.sentences),
    [paragraphData],
  );
  const keyDetails = useMemo(() => extractKeyDetails(sentences), [sentences]);

  const selectKeyDetail = (index: number) => {
    setKeySelection({ documentText: documentData.text, index });
    sentenceRefs.current[index]?.scrollIntoView({
      block: "center",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  const releaseAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    audioRef.current = null;
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
  }, []);

  useEffect(() => {
    setSpeechSupported(
      ("speechSynthesis" in window && "SpeechSynthesisUtterance" in window) ||
        typeof Audio !== "undefined",
    );
    // Chrome loads the voice list async; ask now and listen for
    // voiceschanged so Play has a real voice ready in the click handler.
    const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
    const loadVoices = () => { synth?.getVoices(); };
    loadVoices();
    synth?.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      speechSessionRef.current += 1;
      if (speechWatchdogRef.current !== null) window.clearTimeout(speechWatchdogRef.current);
      speechWatchdogRef.current = null;
      releaseAudio();
      synth?.removeEventListener?.("voiceschanged", loadVoices);
      synth?.cancel();
    };
  }, [releaseAudio]);

  useEffect(() => {
    if (speechStatus !== "playing") return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sentenceRefs.current[currentSentence]?.scrollIntoView({
      block: "center",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [currentSentence, speechStatus]);

  useEffect(() => {
    speechStatusRef.current = speechStatus;
  }, [speechStatus]);

  const getPiperModule = useCallback(async () => {
    let request = piperModuleRef.current;
    if (!request) {
      request = (async () => {
        // Ask the browser to keep the downloaded voice cached between visits.
        void navigator.storage?.persist?.().catch(() => undefined);
        // Load from CDN, not bundled: the package pulls its
        // ONNX/phonemize WASM from CDNs itself and caches the voice model
        // in OPFS after the first download. Text is never sent anywhere.
        return (await import(
          /* @vite-ignore */ "https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm"
        )) as unknown as PiperModule;
      })();
      piperModuleRef.current = request;
    }
    try {
      return await request;
    } catch (error) {
      if (piperModuleRef.current === request) piperModuleRef.current = null;
      throw error;
    }
  }, []);

  const reportPiperDownload = useCallback((progress: PiperProgress) => {
    if (!progress.url.endsWith(".onnx") || progress.total <= 0) return;
    const percent = Math.min(99, Math.max(0, Math.round((progress.loaded / progress.total) * 100)));
    setSpeechMessage(`Downloading voice model… ${percent}% (first time only, please wait)`);
  }, []);

  // Download the voice model once (OPFS-cached after that) with progress.
  const ensurePiperVoice = useCallback(
    async (voiceId: string) => {
      if (piperDownloadedRef.current.has(voiceId)) return;
      const piper = await getPiperModule();
      const stored = await piper.stored().catch(() => [] as string[]);
      if (!stored.includes(voiceId)) {
        setSpeechMessage("Downloading voice model… 0% (first time only, please wait)");
        await piper.download(voiceId, reportPiperDownload);
      }
      piperDownloadedRef.current.add(voiceId);
    },
    [getPiperModule, reportPiperDownload],
  );

  // Generate one sentence's audio locally. Short first chunk so the first
  // sound comes sooner; blobs are cached per session so replay/rate
  // changes and prefetching the next sentence are instant.
  const preparePiperAudio = useCallback(
    async (index: number) => {
      const sentence = sentences[index];
      if (!sentence) throw new Error("Sentence unavailable");
      let entry = audioCacheRef.current.get(index);
      if (!entry) {
        const language = detectSpeechLanguage(sentence.text, readStudentProfile().language);
        const voiceId = piperVoiceForLanguage(language);
        if (!voiceId) throw new Error("No Piper voice for this language");
        const chunks = chunkSpeechText(sentence.text, 90, 220);
        const promise = (async () => {
          await ensurePiperVoice(voiceId);
          const piper = await getPiperModule();
          if (!piperLoadedVoiceRef.current) piperLoadedVoiceRef.current = voiceId;
          const blobs: Blob[] = [];
          for (const chunk of chunks) {
            blobs.push(await piper.predict({ text: chunk, voiceId }, reportPiperDownload));
          }
          return blobs;
        })().then((blobs) => {
          const current = audioCacheRef.current.get(index);
          if (current) current.blobs = blobs;
          return blobs;
        });
        entry = { promise, blobs: null };
        audioCacheRef.current.set(index, entry);
      }
      try {
        return await entry.promise;
      } catch (error) {
        if (audioCacheRef.current.get(index) === entry) audioCacheRef.current.delete(index);
        throw error;
      }
    },
    [ensurePiperVoice, getPiperModule, reportPiperDownload, sentences],
  );

  // Opening Read starts the one-time voice download in the background so
  // Play does not have to wait for all of it. Download only: the loaded
  // Piper voice is not locked in until the first Play.
  useEffect(() => {
    if (studentSection !== "read" || voiceMode !== "piper" || piperFailedRef.current) return;
    const first = sentences[0];
    if (!first) return;
    const voiceId = piperVoiceForLanguage(
      detectSpeechLanguage(first.text, readStudentProfile().language),
    );
    if (!voiceId || piperDownloadedRef.current.has(voiceId)) return;
    void ensurePiperVoice(voiceId)
      .then(() => {
        if (speechStatusRef.current === "idle") {
          setSpeechMessage("Piper voice ready · local");
        }
      })
      .catch(() => {
        // Play will retry once and fall back to the browser voice if needed.
        if (speechStatusRef.current === "idle") setSpeechMessage("");
      });
  }, [ensurePiperVoice, sentences, studentSection, voiceMode]);

  const stopSpeech = useCallback(
    (reset = true) => {
      speechSessionRef.current += 1;
      if (speechWatchdogRef.current !== null) window.clearTimeout(speechWatchdogRef.current);
      speechWatchdogRef.current = null;
      releaseAudio();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      utteranceRef.current = null;
      setSpeechStatus("idle");
      setSpeechMessage("");
      if (reset) setCurrentSentence(0);
    },
    [releaseAudio],
  );

  const goSection = (section: StudentSection | "home") => {
    if (section !== "read") stopSpeech();
    setStudentSection(section);
    setControlsOpen(false);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  };

  // Judge Demo Mode: one click fills one example student plan across all
  // 5 connected tools through the shared profile. Example only, no
  // personal data, nothing sent anywhere: GradBuddy still runs only when
  // its own button is pressed, Mini-Clear only on its own click.
  const startJudgeDemo = () => {
    stopSpeech();
    const profile = readStudentProfile();
    updateStudentProfile({
      judgeDemo: true,
      moneyGap: 1000,
      moneyGapCurrency: profile.currency,
      localNeed: "scholarship student help",
      formSentence: "Students who fail to submit the signed authorisation form by 15 January will be excluded from the scholarship programme.",
      gradeAverage: profile.gradeScale === 100 ? 65 : profile.gradeScale === 4 ? 2.75 : 6.5,
      gradeTarget: profile.gradeScale === 100 ? 75 : profile.gradeScale === 4 ? 3.2 : 7.5,
    });
    setPasteText(JUDGE_DEMO_READ_TEXT);
    setDocumentData({
      title: "Judge Demo — Scholarship Letter",
      source: "Example only · Judge Demo Mode",
      text: JUDGE_DEMO_READ_TEXT,
    });
    setCurrentSentence(0);
    setStudentSection("home");
    setControlsOpen(false);
    requestAnimationFrame(() =>
      document.getElementById("judge-demo-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const exitJudgeDemo = () => {
    stopSpeech();
    // Go home first so section effects cannot re-add demo plan values.
    setStudentSection("home");
    setControlsOpen(false);
    updateStudentProfile({
      judgeDemo: undefined,
      moneyGap: undefined,
      localNeed: undefined,
      formSentence: undefined,
      gradeAverage: undefined,
      gradeTarget: undefined,
    });
    setPasteText("");
    setDocumentData(SAMPLE_DOCUMENTS[0]!);
    setCurrentSentence(0);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  };

  const startBrowserSpeech = useCallback(
    (index: number, session: number, message = "Browser voice · local") => {
      if (session !== speechSessionRef.current) return;
      const sentence = sentences[index];
      if (!sentence) {
        setSpeechStatus("idle");
        setSpeechMessage("");
        return;
      }
      if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
        setSpeechStatus("idle");
        setSpeechMessage("Read aloud is not supported by this browser.");
        return;
      }
      speechEngineRef.current = "browser";
      releaseAudio();
      const synth = window.speechSynthesis;
      // Short chunks: long utterances are where Chrome silently stalls.
      const chunks = chunkSpeechText(sentence.text);
      const language = detectSpeechLanguage(sentence.text, readStudentProfile().language);

      const speakChunk = (chunkIndex: number, attempt: number) => {
        if (session !== speechSessionRef.current) return;
        const chunk = chunks[chunkIndex];
        if (chunk === undefined) {
          const nextIndex = index + 1;
          if (nextIndex < sentences.length) {
            setCurrentSentence(nextIndex);
            void startSpeechRef.current(nextIndex, session);
          } else {
            setSpeechStatus("idle");
            setSpeechMessage("");
          }
          return;
        }
        // Chrome can be left in a paused state by an earlier cancel/pause;
        // resume() before speak() is what unsticks it.
        try { synth.resume(); } catch { /* older browser */ }
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.rate = rateRef.current;
        utterance.volume = 1;
        utterance.pitch = 1;
        // Any voice matching the document language, else the browser
        // default. On retry, drop the chosen voice entirely and let the
        // browser use its own default for the language.
        const selectedVoice = attempt === 0
          ? pickBrowserVoice(synth.getVoices(), language)
          : synth.getVoices().find((voice) => voice.default);
        if (selectedVoice) utterance.voice = selectedVoice;
        // If only a default voice in another language exists, speak with
        // that voice's language: mismatched lang+voice can fail silently.
        utterance.lang = selectedVoice && selectedVoice.lang.toLowerCase().split("-")[0] !== language
          ? selectedVoice.lang
          : language;
        // Keep a live reference: a garbage-collected utterance never speaks.
        utteranceRef.current = utterance;
        let started = false;
        const clearWatchdog = () => {
          if (speechWatchdogRef.current !== null) window.clearTimeout(speechWatchdogRef.current);
          speechWatchdogRef.current = null;
        };
        const retryOnce = () => {
          if (session !== speechSessionRef.current || utteranceRef.current !== utterance) return;
          clearWatchdog();
          if (attempt >= 1) {
            setSpeechStatus("idle");
            setSpeechMessage("Voice could not start. Try again.");
            return;
          }
          // Detach first so cancel()'s interrupted error is ignored, then
          // retry the same short chunk once with the default voice.
          utteranceRef.current = null;
          try { synth.cancel(); synth.resume(); } catch { /* ignore */ }
          window.setTimeout(() => speakChunk(chunkIndex, attempt + 1), 80);
        };
        utterance.onstart = () => {
          if (session !== speechSessionRef.current) return;
          started = true;
          clearWatchdog();
          setSpeechStatus("playing");
          setSpeechMessage(message);
        };
        utterance.onend = () => {
          if (session !== speechSessionRef.current || utteranceRef.current !== utterance) return;
          clearWatchdog();
          speakChunk(chunkIndex + 1, 0);
        };
        utterance.onerror = () => {
          if (session !== speechSessionRef.current || utteranceRef.current !== utterance) return;
          if (!started) retryOnce();
        };
        try {
          synth.speak(utterance);
          // speak() into a paused engine queues forever; resume after too.
          try { synth.resume(); } catch { /* ignore */ }
        } catch {
          retryOnce();
          return;
        }
        setSpeechStatus("playing");
        setSpeechMessage(message);
        // Watchdog: Play pressed, status says playing, but no audio ever
        // started (the live-test failure). Retry the chunk once.
        clearWatchdog();
        speechWatchdogRef.current = window.setTimeout(() => {
          if (!started) retryOnce();
        }, 1500);
      };

      if (synth.getVoices().length === 0) {
        // Voice list not loaded yet: wait for voiceschanged (short cap,
        // still inside the click's user-activation window), then speak.
        setSpeechStatus("playing");
        setSpeechMessage("Starting voice…");
        let done = false;
        const go = () => {
          if (done) return;
          done = true;
          synth.removeEventListener?.("voiceschanged", go);
          speakChunk(0, 0);
        };
        synth.addEventListener?.("voiceschanged", go);
        window.setTimeout(go, 700);
        return;
      }
      // Voices ready: speak synchronously inside the user's click.
      speakChunk(0, 0);
    },
    [releaseAudio, sentences],
  );


  // Play already-generated Piper audio (one WAV blob per chunk) through
  // an audio element: pause/resume/stop/rate all work on it directly.
  const playPiperBlobs = useCallback(
    (index: number, session: number, blobs: Blob[]) => {
      const playChunk = (chunkIndex: number) => {
        if (session !== speechSessionRef.current) return;
        const blob = blobs[chunkIndex];
        if (!blob) {
          const nextIndex = index + 1;
          if (nextIndex < sentences.length) {
            setCurrentSentence(nextIndex);
            void startSpeechRef.current(nextIndex, session);
          } else {
            setSpeechStatus("idle");
            setSpeechMessage("");
          }
          return;
        }
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.preload = "auto";
        audio.playbackRate = rateRef.current;
        speechEngineRef.current = "piper";
        audioRef.current = audio;
        audioUrlRef.current = url;
        audio.onended = () => {
          if (audioUrlRef.current === url) {
            URL.revokeObjectURL(url);
            audioUrlRef.current = null;
            audioRef.current = null;
          }
          playChunk(chunkIndex + 1);
        };
        audio.onerror = () => {
          if (session !== speechSessionRef.current || audioRef.current !== audio) return;
          releaseAudio();
          startBrowserSpeech(index, session, "Browser voice · local");
        };
        void audio.play().then(() => {
          if (session !== speechSessionRef.current || audioRef.current !== audio) return;
          setSpeechStatus("playing");
          setSpeechMessage("Piper voice · local");
          // Prefetch the next sentence while this one plays.
          const nextIndex = index + 1;
          if (nextIndex < sentences.length) {
            const next = sentences[nextIndex];
            const nextVoice = next
              ? piperVoiceForLanguage(detectSpeechLanguage(next.text, readStudentProfile().language))
              : null;
            if (nextVoice && nextVoice === piperLoadedVoiceRef.current) {
              void preparePiperAudio(nextIndex).catch(() => undefined);
            }
          }
        }).catch(() => {
          if (session !== speechSessionRef.current || audioRef.current !== audio) return;
          releaseAudio();
          startBrowserSpeech(index, session, "Browser voice · local");
        });
      };
      playChunk(0);
    },
    [preparePiperAudio, releaseAudio, sentences],
  );

  const startSpeech = useCallback(
    async (index: number, session: number) => {
      if (session !== speechSessionRef.current) return;
      const sentence = sentences[index];
      if (!sentence) {
        setSpeechStatus("idle");
        setSpeechMessage("");
        return;
      }
      const language = detectSpeechLanguage(sentence.text, readStudentProfile().language);
      const voiceId = piperVoiceForLanguage(language);
      if (voiceModeRef.current !== "piper") {
        startBrowserSpeech(index, session, "Browser voice · local");
        return;
      }
      if (!voiceId) {
        // Urdu / Punjabi / Hindi: Piper has no voice, say so honestly.
        startBrowserSpeech(index, session, "Browser voice · local (no Piper voice for this language)");
        return;
      }
      if (piperFailedRef.current) {
        startBrowserSpeech(index, session, "Browser voice · local");
        return;
      }
      if (piperLoadedVoiceRef.current && piperLoadedVoiceRef.current !== voiceId) {
        startBrowserSpeech(index, session, "Browser voice · local (Piper voice changes after reload)");
        return;
      }
      speechEngineRef.current = "piper";
      setSpeechStatus("playing");
      if (!audioCacheRef.current.get(index)?.blobs) {
        setSpeechMessage(
          piperDownloadedRef.current.has(voiceId)
            ? "Piper voice preparing… local"
            : "Downloading voice model… 0% (first time only, please wait)",
        );
      }
      try {
        const blobs = await preparePiperAudio(index);
        if (session !== speechSessionRef.current) return;
        if (speechStatusRef.current === "paused") {
          // Paused while preparing: audio is cached, Resume plays it now.
          setSpeechMessage("Piper voice ready · local");
          return;
        }
        playPiperBlobs(index, session, blobs);
      } catch {
        if (session !== speechSessionRef.current) return;
        piperFailedRef.current = true;
        startBrowserSpeech(index, session, "Browser voice · local");
      }
    },
    [playPiperBlobs, preparePiperAudio, sentences, startBrowserSpeech],
  );

  useEffect(() => {
    startSpeechRef.current = startSpeech;
  }, [startSpeech]);

  const loadDocument = (nextDocument: ReadingDocument) => {
    stopSpeech();
    audioCacheRef.current.clear();
    setDocumentData(nextDocument);
    setPdfError("");
    setPasteError("");
    setControlsOpen(false);
    setFocusY(150);
  };

  const handlePlayPause = () => {
    if (!speechSupported || !sentences.length) return;
    if (speechStatus === "playing") {
      if (speechEngineRef.current !== "browser") audioRef.current?.pause();
      else window.speechSynthesis.pause();
      setSpeechStatus("paused");
      return;
    }
    if (speechStatus === "paused") {
      if (speechEngineRef.current === "browser") {
        window.speechSynthesis.resume();
        window.setTimeout(() => { try { window.speechSynthesis.resume(); } catch { /* ignore */ } }, 60);
        setSpeechStatus("playing");
        return;
      }
      const audio = audioRef.current;
      if (!audio) {
        // Paused while Piper was preparing: restart this sentence, its
        // audio is cached by now so it plays straight away.
        setSpeechStatus("playing");
        void startSpeechRef.current(currentSentence, speechSessionRef.current);
        return;
      }
      void audio.play().then(() => {
        if (audioRef.current === audio) setSpeechStatus("playing");
      }).catch(() => {
        if (audioRef.current !== audio) return;
        releaseAudio();
        void startSpeechRef.current(currentSentence, speechSessionRef.current);
      });
      return;
    }
    releaseAudio();
    speechEngineRef.current = "browser";
    piperFailedRef.current = false;
    const session = speechSessionRef.current + 1;
    speechSessionRef.current = session;
    const startIndex = Math.min(currentSentence, sentences.length - 1);
    setCurrentSentence(startIndex);
    const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
    if (synth && (synth.speaking || synth.pending || synth.paused)) {
      // Leftover queue from an earlier attempt: clear it, resume, and give
      // Chrome a beat before speaking. Cancel-then-speak in the same tick
      // is a known way to get silence. Still inside user activation.
      synth.cancel();
      try { synth.resume(); } catch { /* ignore */ }
      window.setTimeout(() => { void startSpeechRef.current(startIndex, session); }, 70);
    } else {
      // Clean engine: speak right now, synchronously in the click.
      try { synth?.resume(); } catch { /* ignore */ }
      void startSpeechRef.current(startIndex, session);
    }
  };

  const handleRateChange = (nextRate: number) => {
    rateRef.current = nextRate;
    setRate(nextRate);
    if (speechStatus === "idle") return;
    if (speechEngineRef.current !== "browser") {
      if (audioRef.current) audioRef.current.playbackRate = nextRate;
      return;
    }
    window.speechSynthesis.cancel();
    try { window.speechSynthesis.resume(); } catch { /* ignore */ }
    const session = speechSessionRef.current + 1;
    speechSessionRef.current = session;
    setSpeechStatus("playing");
    window.setTimeout(() => { void startSpeechRef.current(currentSentence, session); }, 70);
  };

  const handleVoiceModeChange = (nextMode: VoiceMode) => {
    if (nextMode === voiceModeRef.current) return;
    voiceModeRef.current = nextMode;
    setVoiceMode(nextMode);
    try { localStorage.setItem(VOICE_MODE_KEY, nextMode); } catch { /* private mode */ }
    if (nextMode === "piper") piperFailedRef.current = false;
    if (speechStatus === "idle") setSpeechMessage("");
    // Switching mid-read restarts the current sentence on the new voice.
    if (speechStatus !== "idle") {
      const startIndex = currentSentence;
      stopSpeech(false);
      const session = speechSessionRef.current + 1;
      speechSessionRef.current = session;
      void startSpeechRef.current(startIndex, session);
    }
  };

  const jumpToSentence = (index: number) => {
    const continuePlaying = speechStatus !== "idle";
    stopSpeech(false);
    setCurrentSentence(index);
    if (continuePlaying) {
      const session = speechSessionRef.current + 1;
      speechSessionRef.current = session;
      void startSpeechRef.current(index, session);
    }
  };

  const handlePaste = () => {
    const text = pasteText.trim();
    if (!text) {
      setPasteError("Paste some text before opening the document.");
      return;
    }
    loadDocument({ title: "Pasted document", text, source: "Pasted text · Stored only in this tab" });
    setSourceTab("samples");
  };

  const handlePdf = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPdfError("");
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setPdfError("Choose a PDF file to continue.");
      return;
    }
    setPdfLoading(true);
    stopSpeech();
    try {
      const [{ getDocument, GlobalWorkerOptions }, workerModule] = await Promise.all([
        import("pdfjs-dist"),
        import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      ]);
      GlobalWorkerOptions.workerSrc = workerModule.default;
      const buffer = await file.arrayBuffer();
      const loadingTask = getDocument({ data: new Uint8Array(buffer) });
      const pdf = await loadingTask.promise;
      const pages: string[] = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        let pageText = "";
        for (const item of content.items) {
          if ("str" in item) {
            pageText += item.str;
            pageText += item.hasEOL ? "\n" : " ";
          }
        }
        if (pageText.trim()) pages.push(pageText.trim());
      }
      await loadingTask.destroy();
      const text = pages.join("\n\n").trim();
      if (!text) {
        setPdfError(
          "No readable text was found. This PDF may be empty or contain only scanned images. Try pasting the text instead.",
        );
        return;
      }
      loadDocument({
        title: file.name.replace(/\.pdf$/i, ""),
        text,
        source: `${pdf.numPages} ${pdf.numPages === 1 ? "page" : "pages"} · Read locally`,
      });
    } catch {
      setPdfError(
        "This PDF could not be opened. It may be damaged, encrypted, or unsupported. Try another file or paste the text.",
      );
    } finally {
      setPdfLoading(false);
    }
  };

  const handleFocusPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!focusRuler || viewMode !== "adaptive") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    setFocusY(Math.max(38, Math.min(event.clientY - bounds.top, bounds.height - 38)));
  };

  const handleFocusKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!focusRuler || viewMode !== "adaptive") return;
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const height = focusContainerRef.current?.clientHeight ?? 500;
    setFocusY((current) =>
      Math.max(38, Math.min(height - 38, current + (event.key === "ArrowDown" ? 32 : -32))),
    );
  };

  const handlePrint = () => {
    flushSync(() => setViewMode("adaptive"));
    window.print();
  };

  const articleStyle: CSSProperties =
    viewMode === "adaptive"
      ? {
          fontFamily: FONT_FAMILIES[font],
          fontSize: `${fontSize}px`,
          lineHeight,
          letterSpacing: `${letterSpacing}em`,
          maxWidth: `${measure}ch`,
        }
      : {};

  const speechButtonLabel =
    speechStatus === "playing"
      ? "Pause"
      : speechStatus === "paused"
        ? "Resume"
        : "Play";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="app-header print:hidden">
        <div className="flex h-full min-w-0 items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="mobile-only h-9 w-9 shrink-0 items-center justify-center rounded-md border border-input bg-card"
              aria-label="Open reading controls"
              aria-expanded={controlsOpen}
              aria-controls="reading-controls"
              onClick={() => setControlsOpen(true)}
            >
              <Menu size={17} />
            </button>
            <div className="brand-mark shrink-0" aria-hidden="true">
              <svg viewBox="0 0 48 48" width="36" height="36" role="img" aria-label="ClearStudent logo">
                <rect width="48" height="48" rx="11" fill="var(--primary)" />
                <path d="M24 14c-3-2.6-7-3.6-12-3v21c5-.6 9 .4 12 3 3-2.6 7-3.6 12-3V11c-5-.6-9 .4-12 3Z" fill="#FFFFFF" />
                <path d="M24 14v21" stroke="var(--primary)" strokeWidth="2" />
                <path d="m18.5 24 3.6 3.6L30 19.5" fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="truncate text-[17px] font-bold tracking-[-0.035em]">ClearStudent</div>
              <div className="hidden text-[9px] font-semibold uppercase tracking-[0.15em] text-muted-foreground sm:block">
                Student help
              </div>
            </div>
          </div>
          <div className="flex min-w-0 shrink items-center gap-2 sm:gap-5">
            <ColorThemeSetting />
            <LanguageSetting />
            <div className="hidden items-center gap-2 text-[11px] font-medium text-muted-foreground md:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <PrivacyHeaderBadge />
            </div>
          </div>
        </div>
      </header>

      {studentSection === "home" && (
      <section className="clearread-hero print:hidden" aria-label="What ClearStudent does">
        <div className="clearread-hero-inner">
          <div className="clearread-hero-copy">
            <p className="clearread-hero-eyebrow">Main plan · GradBuddy Money Plan</p>
            <h1 className="clearread-hero-title">Student life, made clear.</h1>
            <p className="clearread-hero-text">
              Start with GradBuddy: real US college costs, grants and loan plan. Then follow one
              connected student plan — read documents, understand forms, find local free help and
              check grades.
            </p>
          </div>
          <div className="clearread-hero-actions">
            <button
              type="button"
              className="clearread-hero-cta"
              onClick={() => {
                stopSpeech();
                setStudentSection("money");
                setControlsOpen(false);
                requestAnimationFrame(() =>
                  document
                    .getElementById("student-sections")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" }),
                );
              }}
            >
              Start GradBuddy Money Plan →
            </button>
            <button
              type="button"
              className="clearread-hero-cta"
              onClick={() => goSection("read")}
            >
              Neurodivergent? Click here
            </button>
            <button
              type="button"
              className="clearread-hero-cta clearread-hero-cta-primary"
              onClick={startJudgeDemo}
            >
              Judge Demo Mode — Try Demo
            </button>
            <p className="text-sm font-semibold text-muted-foreground">
              One click fills an example student plan in all 5 tools.
            </p>
          </div>
        </div>
      </section>
      )}

      {studentSection !== "home" && (
      <nav
        id="student-sections"
        className="student-topbar print:hidden"
        aria-label="ClearStudent student sections"
      >
        <div className="student-topbar-inner">
          <button type="button" className="student-topbar-button" onClick={() => { stopSpeech(); setStudentSection("home"); setControlsOpen(false); requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" })); }}>Home</button>
          {STUDENT_SECTIONS.map((section) => (
            <Fragment key={section.id}>
            {section.group && (
              <span className="student-topbar-group flex items-center whitespace-nowrap text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground">{section.group}</span>
            )}
            <button
              key={section.id}
              type="button"
              className="student-topbar-button"
              aria-current={studentSection === section.id ? "page" : undefined}
              onClick={() => {
                if (section.id !== "read") stopSpeech();
                setStudentSection(section.id);
                setControlsOpen(false);
                requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
              }}
            >
              {section.label}
            </button>
            </Fragment>
          ))}
        </div>
      </nav>
      )}

      {planProfile.judgeDemo && (
        <section id="judge-demo-panel" className="mx-auto mt-6 max-w-[1200px] scroll-mt-40 px-4 print:hidden sm:px-6" aria-label="Judge Demo Mode">
          <div className="rounded-3xl border-2 border-primary bg-accent p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-primary">Judge Demo Mode</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight">Demo student plan is ready</h2>
                <p className="mt-2 max-w-3xl text-base leading-7 text-muted-foreground">
                  Example only. No personal data. GradBuddy numbers come from the real GradBuddy API when you run it.
                </p>
              </div>
              <button type="button" onClick={exitJudgeDemo}
                className="min-h-11 shrink-0 rounded-full border border-primary bg-card px-5 text-sm font-bold text-primary">
                Exit demo and clear example
              </button>
            </div>
            <ol className="mt-5 grid gap-3 text-base leading-7 md:grid-cols-2 xl:grid-cols-5">
              <li className="rounded-2xl bg-card p-4">1 · Money: University of Minnesota, Economics, family income $48,000 ready to run.</li>
              <li className="rounded-2xl bg-card p-4">2 · Read: a hard scholarship letter, ready for Piper read-aloud.</li>
              <li className="rounded-2xl bg-card p-4">3 · Form: scholarship form words and documents to prepare.</li>
              <li className="rounded-2xl bg-card p-4">4 · Local: scholarship help search for Minneapolis.</li>
              <li className="rounded-2xl bg-card p-4">5 · Grades: example grades and target are filled in.</li>
            </ol>
            <div className="mt-5 flex flex-wrap gap-3">
              {([
                ["money", "Open Money"],
                ["read", "Open Read"],
                ["form", "Open Form"],
                ["local", "Open Local"],
                ["grade", "Open Grades"],
              ] as Array<[StudentSection, string]>).map(([id, label]) => (
                <button key={id} type="button" onClick={() => goSection(id)}
                  className="min-h-11 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground">
                  {label} →
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {(
        <section className="mx-auto mt-6 max-w-[1200px] px-4 print:hidden sm:px-6" aria-label="Your student plan">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary/30 bg-accent p-4">
            <strong className="text-base">Your student plan</strong>
            <span className="text-sm text-muted-foreground">Next step:</span>
            {planProfile.moneyGap ? (
              <button type="button" onClick={() => { updateStudentProfile({ localNeed: "scholarship student help" }); goSection("local"); }}
                className="min-h-11 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground">
                Need help covering <span data-no-translate>{new Intl.NumberFormat("en-IE", { style: "currency", currency: planProfile.moneyGapCurrency || "EUR", maximumFractionDigits: 0 }).format(planProfile.moneyGap)}</span>? Check free textbooks &amp; local grants in Local Help →
              </button>
            ) : null}
            {planProfile.gradeAverage ? (
              <button type="button" onClick={() => goSection("grade")}
                className="min-h-11 rounded-full border border-primary bg-card px-4 text-sm font-bold text-primary">
                Average now <span data-no-translate>{planProfile.gradeAverage.toFixed(2)}</span> · target <span data-no-translate>{(planProfile.gradeTarget || 0).toFixed(2)}</span> — Grade Plan →
              </button>
            ) : null}
            {!planProfile.moneyGap && !planProfile.gradeAverage ? (
              <>
                <button type="button" onClick={() => goSection("money")}
                  className="min-h-11 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground">
                  Start GradBuddy Money Plan →
                </button>
                <button type="button" onClick={() => goSection("read")}
                  className="min-h-11 rounded-full border border-primary bg-card px-4 text-sm font-bold text-primary">
                  Neurodivergent? Click here
                </button>
              </>
            ) : null}
          </div>
        </section>
      )}

      {studentSection === "home" ? (
        <section className="mx-auto max-w-[1200px] px-4 py-8 print:hidden sm:px-6" aria-label="Everything ClearStudent can do">
          <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            <button type="button" onClick={() => goSection("money")}
              className="rounded-3xl border border-primary/40 bg-primary p-6 text-left text-primary-foreground shadow-md transition hover:-translate-y-0.5 sm:p-8">
              <span className="text-sm font-extrabold uppercase tracking-[0.14em]">Main spot · GradBuddy</span>
              <span className="mt-3 block text-3xl font-extrabold tracking-tight">GradBuddy Money Plan</span>
              <span className="mt-3 block max-w-xl text-base leading-7">
                Real US college costs, grants and a loan plan first — before you borrow. Then use
                Local Help for free money and Grade Plan to stay on track.
              </span>
              <span className="mt-5 block text-base font-extrabold">Start GradBuddy Money Plan →</span>
            </button>
            <button type="button" onClick={() => goSection("read")}
              className="rounded-3xl border-2 border-primary bg-accent p-6 text-left shadow-sm transition hover:-translate-y-0.5 sm:p-8">
              <span className="text-sm font-extrabold uppercase tracking-[0.14em] text-primary">Adaptive reading</span>
              <span className="mt-3 block text-3xl font-extrabold tracking-tight">Neurodivergent? Click here</span>
              <span className="mt-3 block text-base leading-7 text-muted-foreground">
                For dyslexia, ADHD, autism, tired eyes or reading that feels hard: big clear
                letters, spacing controls, focus ruler and Piper read-aloud.
              </span>
              <span className="mt-5 block text-base font-extrabold text-primary">Open Read →</span>
            </button>
          </div>

          <h2 className="mt-10 text-2xl font-bold tracking-tight">One connected student plan</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Follow the steps in order, or jump to the one you need. Each tool sends you to the
            next useful step.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {([
              ["money", "1 · Money Plan", "GradBuddy first: costs, grants and safe loan plan.", "Next: Local Help"],
              ["read", "2 · Read", "Open a PDF or paste text. Read calmly with read-aloud.", "Next: Form Help"],
              ["form", "3 · Form Help", "Understand school forms and documents you need.", "Next: Local Help"],
              ["local", "4 · Local Help", "Find free books, grants, transport and study places.", "Next: Grade Plan"],
              ["grade", "5 · Grade Plan", "See your average and what grade you need next.", "Back to Money Plan"],
            ] as Array<[StudentSection, string, string, string]>).map(([id, title, text, next]) => (
              <button key={id} type="button" onClick={() => goSection(id)}
                className="rounded-2xl border border-border bg-card p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="text-base font-bold">{title}</span>
                <span className="mt-2 block text-sm leading-6 text-muted-foreground">{text}</span>
                <span className="mt-4 block text-sm font-semibold text-primary">{next} →</span>
              </button>
            ))}
          </div>
          <div className="mt-6 min-w-0">
            <AiExplain initialText="Students who fail to submit the signed authorisation form by 15 January will be excluded from the excursion." />
          </div>
        </section>
      ) : studentSection !== "read" ? (
        <StudentHelpSection section={studentSection} onNavigate={goSection} />
      ) : (
        <>
      <section className="telemetry-bar print:hidden" aria-label="Document readability summary">
        <dl className="telemetry-grid mx-auto max-w-[1600px] px-4 sm:px-6">
          <div className="telemetry-item">
            <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Words</dt>
            <dd className="mt-1 text-[17px] font-semibold tabular-nums tracking-[-0.02em]">
              {readability.wordCount.toLocaleString()}
            </dd>
          </div>
          <div className="telemetry-item">
            <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Avg. sentence</dt>
            <dd className="mt-1 text-[17px] font-semibold tabular-nums tracking-[-0.02em]">
              {readability.averageWordsPerSentence.toFixed(1)} <span className="text-[10px] font-medium text-muted-foreground">words</span>
            </dd>
          </div>
          <div className="telemetry-item">
            <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Reading time · 200 WPM</dt>
            <dd className="mt-1 text-[17px] font-semibold tabular-nums tracking-[-0.02em]">
              {readability.readingMinutes} <span className="text-[10px] font-medium text-muted-foreground">min</span>
            </dd>
          </div>
          <div className="telemetry-item">
            <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Flesch–Kincaid grade</dt>
            <dd className="mt-1 text-[17px] font-semibold tabular-nums tracking-[-0.02em]">
              {readability.grade.toFixed(1)}
            </dd>
          </div>
        </dl>
      </section>

      {controlsOpen && (
        <button
          type="button"
          className="mobile-backdrop"
          aria-label="Close reading controls"
          onClick={() => setControlsOpen(false)}
        />
      )}

      <main id="reading-workspace" className="workspace">
        <aside
          id="reading-controls"
          className={`control-rail print:hidden ${controlsOpen ? "is-open" : ""}`}
          aria-label="Reading controls"
        >
          <div className="mobile-only h-14 items-center justify-between border-b border-border px-5">
            <span className="text-sm font-semibold">Reading controls</span>
            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-secondary"
              aria-label="Close reading controls"
              onClick={() => setControlsOpen(false)}
            >
              <X size={16} />
            </button>
          </div>

          <section className="control-section">
            <h2 className="section-heading">
              <BookOpenText size={12} /> Document
            </h2>
            <div className="source-tabs" role="tablist" aria-label="Document source">
              {(["samples", "paste", "pdf"] as SourceTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={sourceTab === tab}
                  className="source-tab capitalize"
                  onClick={() => setSourceTab(tab)}
                >
                  {tab === "pdf" ? "PDF" : tab}
                </button>
              ))}
            </div>

            <div className="mt-3">
              {sourceTab === "samples" && (
                <div role="tabpanel" aria-label="Sample documents">
                  {SAMPLE_DOCUMENTS.map((sample) => (
                    <button
                      key={sample.title}
                      type="button"
                      className="sample-button"
                      data-active={documentData.title === sample.title}
                      onClick={() => loadDocument(sample)}
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                        <FileText size={14} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-semibold" data-no-translate>{sample.title}</span>
                        <span className="mt-0.5 block text-[9px] text-muted-foreground">
                          {sample.title.includes("Exam") ? "Policies & schedules" : "Science study notes"}
                        </span>
                      </span>
                      <ChevronRight size={13} className="text-muted-foreground" />
                    </button>
                  ))}
                </div>
              )}

              {sourceTab === "paste" && (
                <div role="tabpanel" aria-label="Paste text">
                  <label htmlFor="paste-document" className="mb-2 block text-[11px] font-medium">
                    Document text
                  </label>
                  <textarea
                    id="paste-document"
                    value={pasteText}
                    onChange={(event) => {
                      setPasteText(event.target.value);
                      setPasteError("");
                    }}
                    placeholder="Paste your reading material here…"
                    className="min-h-36 w-full resize-y rounded-md border border-input bg-background p-3 text-xs leading-5 text-foreground outline-hidden placeholder:text-muted-foreground focus:border-primary"
                  />
                  {pasteError && <p role="alert" className="mt-2 text-[10px] leading-4 text-destructive">{pasteError}</p>}
                  <button
                    type="button"
                    className="mt-3 h-9 w-full rounded-md bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                    onClick={handlePaste}
                  >
                    Open pasted text
                  </button>
                </div>
              )}

              {sourceTab === "pdf" && (
                <div role="tabpanel" aria-label="Upload PDF">
                  <label className="upload-zone">
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      aria-label="PDF file"
                      className="sr-only"
                      onChange={handlePdf}
                      disabled={pdfLoading}
                    />
                    {pdfLoading ? (
                      <LoaderCircle size={22} className="animate-spin text-primary" />
                    ) : (
                      <Upload size={22} className="text-primary" />
                    )}
                    <span className="mt-3 text-xs font-semibold">
                      {pdfLoading ? "Reading your PDF…" : "Choose a PDF"}
                    </span>
                    <span className="mt-1 max-w-[190px] text-[10px] leading-4 text-muted-foreground">
                      Text is extracted in your browser. Files never leave your device.
                    </span>
                  </label>
                  {pdfError && (
                    <p role="alert" className="mt-3 rounded-md border border-destructive/25 bg-destructive/5 p-3 text-[10px] leading-4 text-destructive">
                      {pdfError}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>

          <section className="control-section">
            <h2 className="section-heading">
              <Type size={12} /> Typography
            </h2>
            <label className="mb-2 block text-xs font-medium">Reading font</label>
            <Select value={font} onValueChange={(value) => setFont(value as FontChoice)}>
              <SelectTrigger aria-label="Reading font" className="h-9 bg-card text-xs shadow-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="atkinson" className="text-xs">Atkinson Hyperlegible</SelectItem>
                <SelectItem value="serif" className="font-serif text-xs">Georgia Serif</SelectItem>
                <SelectItem value="mono" className="font-mono text-xs">Monospace</SelectItem>
              </SelectContent>
            </Select>
            <div className="mt-4">
              <RangeControl label="Font size" value={fontSize} min={15} max={24} step={1} displayValue={`${fontSize} px`} onChange={setFontSize} />
              <RangeControl label="Line height" value={lineHeight} min={1.4} max={2.2} step={0.1} displayValue={lineHeight.toFixed(1)} onChange={setLineHeight} />
              <RangeControl label="Letter spacing" value={letterSpacing} min={0} max={0.12} step={0.01} displayValue={`${letterSpacing.toFixed(2)} em`} onChange={setLetterSpacing} />
              <RangeControl label="Max measure" value={measure} min={50} max={78} step={1} displayValue={`${measure} ch`} onChange={setMeasure} />
            </div>
          </section>

          <section className="control-section">
            <h2 className="section-heading">
              <ScanLine size={12} /> Reading aids
            </h2>
            <SwitchControl
              label="Bionic prefix bolding"
              description="Emphasize the start of each word"
              checked={bionic}
              onChange={setBionic}
            />
            <SwitchControl
              label="Reading focus ruler"
              description="Move pointer or use ↑ and ↓ keys"
              checked={focusRuler}
              onChange={setFocusRuler}
            />
          </section>

          <section className="control-section">
            <h2 className="section-heading">
              <Headphones size={12} /> Read aloud
            </h2>
            <div className="mb-3">
              <label className="mb-2 block text-xs font-medium">Voice</label>
              <Select
                value={voiceMode}
                onValueChange={(value) => handleVoiceModeChange(value as VoiceMode)}
              >
                <SelectTrigger aria-label="Voice" className="h-9 bg-card text-xs shadow-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="piper" className="text-xs">
                    Piper local voice · downloads once
                  </SelectItem>
                  <SelectItem value="browser" className="text-xs">
                    Browser voice · local
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="speech-controls">
              <button
                type="button"
                className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-45"
                onClick={handlePlayPause}
                disabled={!speechSupported || !sentences.length}
              >
                {speechStatus === "playing" ? (
                  <Pause size={13} />
                ) : (
                  <Play size={13} />
                )}
                {speechButtonLabel}
              </button>
              <button
                type="button"
                className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-card text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-45"
                aria-label="Stop read aloud"
                onClick={() => stopSpeech()}
                disabled={speechStatus === "idle"}
              >
                <Square size={12} fill="currentColor" />
              </button>
              <div className="flex h-9 items-center justify-center rounded-md border border-input bg-card font-mono text-[10px] text-muted-foreground" aria-label="Current sentence">
                {sentences.length ? currentSentence + 1 : 0}/{sentences.length}
              </div>
            </div>
            <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
              {voiceMode === "piper"
                ? "Piper voice runs on this device, in the language of your document. First time it downloads the voice once and saves it here; your text is never sent anywhere. Urdu, Punjabi and Hindi use the browser voice."
                : "Uses the voice built into your browser, on this device. Nothing is downloaded and your text is never sent anywhere."}
            </p>
            <div className="speed-options" aria-label="Read aloud speed">
              {[0.75, 1, 1.25, 1.5].map((speed) => (
                <button
                  key={speed}
                  type="button"
                  className="speed-option"
                  aria-pressed={rate === speed}
                  aria-label={`${speed} times reading speed`}
                  onClick={() => handleRateChange(speed)}
                >
                  {speed}×
                </button>
              ))}
            </div>
            {speechMessage && (
              <p
                className={`mt-3 flex items-center gap-1.5 text-[10px] leading-4 ${speechStatus === "idle" ? "text-destructive" : "text-muted-foreground"}`}
                role="status"
              >
                {speechStatus === "playing" && speechEngineRef.current === "piper" && !audioRef.current && (
                  <LoaderCircle size={11} className="shrink-0 animate-spin" />
                )}
                <span>{speechMessage}</span>
              </p>
            )}
            {!speechSupported && (
              <p className="mt-3 text-[10px] leading-4 text-muted-foreground">
                Read aloud is not supported by this browser. All other tools remain available.
              </p>
            )}
          </section>

          <div className="flex items-start gap-2 px-5 py-4 text-[9px] leading-4 text-muted-foreground">
            <Settings2 size={12} className="mt-0.5 shrink-0" />
            Settings apply to Adaptive view. Click any sentence to choose where read aloud begins.
          </div>
        </aside>

        <section className="document-stage" aria-label="Document workspace">
          <div className="document-card">
            <div className="document-toolbar print:hidden">
              <div className="min-w-0">
                <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-primary">Now reading</p>
                <h1 className="document-title" data-no-translate>{documentData.title}</h1>
              </div>
              <div className="view-toggle shrink-0" aria-label="Document view">
                <button
                  type="button"
                  className="view-option min-w-24 px-4"
                  aria-pressed={viewMode === "original"}
                  onClick={() => setViewMode("original")}
                >
                  Original
                </button>
                <button
                  type="button"
                  className="view-option min-w-24 px-4"
                  aria-pressed={viewMode === "adaptive"}
                  onClick={() => setViewMode("adaptive")}
                >
                  Adaptive
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 px-1 pb-3 print:hidden">
              <button
                type="button"
                onClick={handlePrint}
                className="min-h-11 rounded-full border border-primary px-5 text-sm font-bold text-primary hover:bg-accent"
              >
                <Printer size={14} className="mr-2 inline" />Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => goSection("form")}
                className="min-h-11 rounded-full border border-primary px-5 text-sm font-bold text-primary hover:bg-accent"
              >
                Next step: Form Help →
              </button>
            </div>

            <article className="document-sheet" data-no-translate>
              <header className="sheet-meta">
                <span data-translate-ui>{documentData.source}</span>
                <span data-translate-ui>{viewMode === "adaptive" ? "Adapted for comfortable reading" : "Original formatting"}</span>
              </header>
              <Collapsible data-translate-ui open={keyDetailsOpen} onOpenChange={setKeyDetailsOpen} className="border-b border-border px-6 py-3 print:hidden">
                <CollapsibleTrigger className="flex w-full items-center gap-2 text-left text-xs font-semibold">
                  <ChevronRight size={14} className={`shrink-0 ${keyDetailsOpen ? "rotate-90" : ""}`} aria-hidden="true" />
                  <span>Key Dates &amp; Requirements</span>
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">{keyDetails.length}</span>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Key dates and requirements">
                    {keyDetails.map((detail, index) => (
                      <button
                        key={`${detail.sentenceIndex}-${index}`}
                        type="button"
                        title={detail.label}
                        aria-label={`${detail.kind === "date" ? "Date" : detail.kind === "time" ? "Time" : "Requirement"}: ${detail.label}`}
                        aria-pressed={keySelection?.documentText === documentData.text && keySelection.index === detail.sentenceIndex}
                        onClick={() => selectKeyDetail(detail.sentenceIndex)}
                        className="max-w-full rounded-md border border-border bg-background px-2 py-1 text-left text-[11px] text-foreground hover:border-primary aria-pressed:border-primary aria-pressed:bg-accent"
                      >
                        <span className="block max-w-[32ch] truncate">{detail.label}</span>
                      </button>
                    ))}
                    {!keyDetails.length && <p className="text-xs text-muted-foreground">No key dates or requirements found.</p>}
                  </div>
                </CollapsibleContent>
              </Collapsible>
              <div
                ref={focusContainerRef}
                className="reading-scroll"
                onPointerMove={handleFocusPointer}
                onKeyDown={handleFocusKey}
                tabIndex={focusRuler && viewMode === "adaptive" ? 0 : -1}
                aria-label={focusRuler ? "Document text. Use up and down arrow keys to move the focus ruler." : "Document text"}
              >
                <div
                  className={`reading-article ${viewMode === "original" ? "is-original" : ""}`}
                  style={articleStyle}
                >
                  {paragraphData.map((paragraph, paragraphIndex) => (
                    <p className="reading-paragraph" key={paragraphIndex}>
                      {paragraph.sentences.map((sentence) => (
                        <span
                          key={sentence.index}
                          ref={(element) => {
                            sentenceRefs.current[sentence.index] = element;
                          }}
                          className="sentence"
                          role="button"
                          tabIndex={0}
                          title="Start read aloud from this sentence"
                          data-active={currentSentence === sentence.index}
                          data-key-match={keySelection?.documentText === documentData.text && keySelection.index === sentence.index}
                          data-speaking={speechStatus !== "idle" && currentSentence === sentence.index}
                          onClick={() => jumpToSentence(sentence.index)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              event.stopPropagation();
                              jumpToSentence(sentence.index);
                            }
                          }}
                        >
                          {bionic && viewMode === "adaptive" ? (
                            <BionicText text={sentence.text} />
                          ) : (
                            sentence.text
                          )}{" "}
                        </span>
                      ))}
                    </p>
                  ))}
                </div>
                {focusRuler && viewMode === "adaptive" && (
                  <div aria-hidden="true">
                    <div className="focus-shade" style={{ top: 0, height: Math.max(0, focusY - 38) }} />
                    <div className="focus-shade" style={{ top: focusY + 38, bottom: 0 }} />
                    <div data-testid="reading-focus-rule" className="focus-rule" style={{ top: focusY - 38 }} />
                  </div>
                )}
              </div>
            </article>
            <div className="reading-help mt-3 flex items-center justify-between gap-4 px-1 text-[9px] leading-4 text-muted-foreground print:hidden">
              <span>Processed on this device · No account required</span>
              <span className="hidden sm:inline">Select a sentence to set the speech starting point</span>
            </div>
            <div className="mt-4">
              <AiExplain key={documentData.title} initialText={sentences[0]?.text || ""} />
            </div>
          </div>
        </section>
      </main>
        </>
      )}
    </div>
  );
}
