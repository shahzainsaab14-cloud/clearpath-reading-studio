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
import { chunkSpeechText, detectSpeechLanguage, onlineTtsUrl, pickBrowserVoice } from "@/lib/speech";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  STUDENT_SECTIONS,
  StudentHelpSection,
  type StudentSection,
} from "@/components/StudentHelpSections";
import { LanguageSetting, PrivacyHeaderBadge } from "@/components/LanguageSetting";
import { STUDENT_PROFILE_EVENT, readStudentProfile, updateStudentProfile, type StudentProfile } from "@/components/studentProfile";

const FONT_FAMILIES: Record<FontChoice, string> = {
  atkinson: '"Atkinson Hyperlegible", Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"SFMono-Regular", Consolas, "Liberation Mono", monospace',
};

type SourceTab = "samples" | "paste" | "pdf";
type SpeechStatus = "idle" | "playing" | "paused";
type SpeechEngine = "neural" | "browser" | "online";
/** fast = instant online voice (Google TTS MP3, every language; browser
 * voice fallback). quality = optional Kokoro (English only, downloads
 * once); fast voice covers until it is ready. */
type VoiceMode = "fast" | "quality";
const VOICE_MODE_KEY = "clearstudent-voice-mode";
const NEURAL_VOICE_KEY = "clearstudent-neural-voice";
type NeuralVoice = "am_michael" | "af_bella" | "bf_emma";
type NeuralModel = {
  generate: (
    text: string,
    options: { voice: NeuralVoice },
  ) => Promise<{ toBlob: () => Blob }>;
};

const NEURAL_VOICES: Array<{ id: NeuralVoice; label: string }> = [
  { id: "am_michael", label: "US Clear" },
  { id: "af_bella", label: "US Warm" },
  { id: "bf_emma", label: "UK Clear" },
];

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
    try { return localStorage.getItem(VOICE_MODE_KEY) === "quality" ? "quality" : "fast"; }
    catch { return "fast"; }
  });
  const [neuralVoice, setNeuralVoice] = useState<NeuralVoice>(() => {
    try {
      const saved = localStorage.getItem(NEURAL_VOICE_KEY);
      return saved === "af_bella" || saved === "bf_emma" ? saved : "am_michael";
    } catch { return "am_michael"; }
  });
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>("idle");
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechMessage, setSpeechMessage] = useState("");
  const [neuralDownloadPercent, setNeuralDownloadPercent] = useState<number | null>(null);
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
  const neuralVoiceRef = useRef<NeuralVoice>(neuralVoice);
  const neuralModelReadyRef = useRef(false);
  const neuralDownloadPercentRef = useRef<number | null>(null);
  const neuralFailedRef = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechWatchdogRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const neuralModelRef = useRef<Promise<NeuralModel> | null>(null);
  const audioCacheRef = useRef<Map<number, { promise: Promise<Blob>; blob: Blob | null }>>(new Map());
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

  const getNeuralModel = useCallback(async () => {
    let request = neuralModelRef.current;
    if (!request) {
      request = (async () => {
        // Ask the browser to keep the downloaded model cached between visits.
        void navigator.storage?.persist?.().catch(() => undefined);
        const onDownloadProgress = (info: {
          status?: string;
          file?: string;
          progress?: number;
          loaded?: number;
          total?: number;
        }) => {
          if (info.status !== "progress") return;
          // Only track the model file itself; small config files would make
          // the percentage jump around.
          if (info.file && !info.file.endsWith(".onnx")) return;
          const raw =
            typeof info.progress === "number"
              ? info.progress
              : typeof info.loaded === "number" && typeof info.total === "number" && info.total > 0
                ? (info.loaded / info.total) * 100
                : null;
          if (raw === null || !Number.isFinite(raw)) return;
          const percent = Math.min(99, Math.max(0, Math.round(raw)));
          if (percent === neuralDownloadPercentRef.current) return;
          neuralDownloadPercentRef.current = percent;
          setNeuralDownloadPercent(percent);
        };
        // Load from CDN: bundling kokoro-js breaks its embedded espeak-ng language
        // data ("Invalid language identifier: en-us") in production builds.
        const { KokoroTTS } = await import(
          /* @vite-ignore */ "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm"
        );
        const gpuAdapter =
          "gpu" in navigator
            ? await (navigator as Navigator & { gpu: { requestAdapter: () => Promise<unknown> } }).gpu
                .requestAdapter()
                .catch(() => null)
            : null;
        if (gpuAdapter) {
          try {
            return (await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
              dtype: "q4f16" as const,
              device: "webgpu" as const,
              progress_callback: onDownloadProgress,
            })) as unknown as NeuralModel;
          } catch {
            // Some browsers expose WebGPU but cannot run the model; fall through to WASM.
          }
        }
        return (await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
          // q8 WASM model is ~92 MB vs ~305 MB for q4, so first download is
          // much faster on browsers without WebGPU. WebGPU stays q4f16.
          dtype: "q8" as const,
          device: "wasm" as const,
          progress_callback: onDownloadProgress,
        })) as unknown as NeuralModel;
      })();
      neuralModelRef.current = request;
    }
    try {
      const model = await request;
      neuralModelReadyRef.current = true;
      neuralDownloadPercentRef.current = null;
      setNeuralDownloadPercent(null);
      return model;
    } catch (error) {
      if (neuralModelRef.current === request) {
        neuralModelRef.current = null;
        neuralModelReadyRef.current = false;
        neuralDownloadPercentRef.current = null;
        setNeuralDownloadPercent(null);
      }
      throw error;
    }
  }, []);

  useEffect(() => {
    if (neuralDownloadPercent === null || neuralModelReadyRef.current) return;
    if (voiceModeRef.current !== "quality") return;
    setSpeechMessage(
      speechStatus === "playing" || speechStatus === "paused"
        ? `Fast voice now · quality voice downloading ${neuralDownloadPercent}%`
        : `Quality voice downloading ${neuralDownloadPercent}% · Play still starts fast`,
    );
  }, [neuralDownloadPercent, speechStatus]);

  // Kokoro is 90MB+: never download it unasked. Only the user's explicit
  // "quality" choice starts it, and Play never waits for it (see startSpeech).
  useEffect(() => {
    if (voiceMode !== "quality" || neuralFailedRef.current) return;
    void getNeuralModel().catch(() => {
      neuralFailedRef.current = true;
    });
  }, [getNeuralModel, voiceMode]);

  const prepareNeuralAudio = useCallback(
    async (index: number) => {
      const sentence = sentences[index];
      if (!sentence) throw new Error("Sentence unavailable");
      let entry = audioCacheRef.current.get(index);
      if (!entry) {
        const promise = getNeuralModel()
          .then((model) => model.generate(sentence.text, { voice: neuralVoiceRef.current }))
          .then((audio) => audio.toBlob())
          .then((blob) => {
            const current = audioCacheRef.current.get(index);
            if (current) current.blob = blob;
            return blob;
          });
        entry = { promise, blob: null };
        audioCacheRef.current.set(index, entry);
      }
      try {
        return await entry.promise;
      } catch (error) {
        if (audioCacheRef.current.get(index) === entry) audioCacheRef.current.delete(index);
        throw error;
      }
    },
    [getNeuralModel, sentences],
  );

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
  const decodeFormTerms = () => {
    const clean = documentData.text.replace(/\s+/g, " ").trim();
    const sentences = clean.match(/[^.!?]+[.!?]+/g) ?? [clean];
    const keywords = ["deadline","form","document","signature","sign","office","enrol","fee","payment","scadenza","modulo","documento","firma","segreteria","iscrizione"];
    const picked = sentences.filter((x) => keywords.some((k) => x.toLowerCase().includes(k))).slice(0, 2).join(" ").trim();
    updateStudentProfile({ formSentence: (picked || sentences[0] || clean).slice(0, 480) });
    goSection("form");
  };

  const startBrowserSpeech = useCallback(
    (index: number, session: number, message = "Fast voice") => {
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


  // Fast voice primary: online Google TTS MP3 via <audio>. Cloud/headless
  // browsers often have no speechSynthesis voices at all (live-test
  // failure), but an audio element always plays. No CORS needed for
  // playback; referrerPolicy no-referrer because the endpoint 404s when
  // the page URL is sent as Referer (tested 2026-12-27). On any error,
  // fall back to the browser voice for this sentence.
  const startOnlineSpeech = useCallback(
    (index: number, session: number, message = "Fast voice · online") => {
      if (session !== speechSessionRef.current) return;
      const sentence = sentences[index];
      if (!sentence) {
        setSpeechStatus("idle");
        setSpeechMessage("");
        return;
      }
      speechEngineRef.current = "online";
      releaseAudio();
      const language = detectSpeechLanguage(sentence.text, readStudentProfile().language);
      const chunks = chunkSpeechText(sentence.text, 120, 180);
      const playChunk = (chunkIndex: number, attempt = 0) => {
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
        // CRITICAL ORDER: `new Audio(url)` starts loading immediately,
        // before any later property assignment runs, so setting
        // referrerPolicy afterwards is too late — the request goes out
        // with the page as Referer and Google 404s it (live failure:
        // online error -> browser fallback -> "voice didn't start").
        // Create the element empty, set the policy, THEN set src.
        const audio = new Audio();
        audio.referrerPolicy = "no-referrer";
        audio.preload = "auto";
        audio.playbackRate = rateRef.current;
        audioRef.current = audio;
        let settled = false;
        let watchdog: number | null = null;
        const clearWatchdog = () => {
          if (watchdog !== null) window.clearTimeout(watchdog);
          watchdog = null;
        };
        const fallback = () => {
          if (settled || session !== speechSessionRef.current || audioRef.current !== audio) return;
          settled = true;
          clearWatchdog();
          releaseAudio();
          if (attempt < 1) {
            // One online retry on the alternate Google host before
            // dropping to the browser voice (which may not exist in
            // headless/cloud browsers at all).
            playChunk(chunkIndex, attempt + 1);
            return;
          }
          startBrowserSpeech(index, session, "Browser voice · local");
        };
        audio.onplaying = () => {
          settled = true;
          clearWatchdog();
          if (session !== speechSessionRef.current || audioRef.current !== audio) return;
          setSpeechStatus("playing");
          setSpeechMessage(message);
        };
        audio.onended = () => {
          clearWatchdog();
          if (session !== speechSessionRef.current || audioRef.current !== audio) return;
          playChunk(chunkIndex + 1);
        };
        audio.onerror = fallback;
        audio.src = onlineTtsUrl(
          chunk,
          language,
          attempt === 0 ? "translate.google.com" : "translate.googleapis.com",
        );
        setSpeechStatus("playing");
        setSpeechMessage(message);
        // If neither playing nor error arrives (stalled network), retry
        // instead of sitting on sentence 1 forever.
        watchdog = window.setTimeout(fallback, 6000);
        void audio.play().catch(fallback);
      };
      playChunk(0);
    },
    [releaseAudio, sentences, startBrowserSpeech],
  );

  // Only called with audio that is already generated, so quality mode
  // never makes the user wait in silence.
  const startNeuralSpeech = useCallback(
    async (index: number, session: number, blob: Blob) => {
      if (session !== speechSessionRef.current) return;
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.preload = "auto";
      audio.playbackRate = rateRef.current;
      speechEngineRef.current = "neural";
      audioRef.current = audio;
      audioUrlRef.current = url;
      audio.onended = () => {
        if (audioUrlRef.current === url) {
          URL.revokeObjectURL(url);
          audioUrlRef.current = null;
          audioRef.current = null;
        }
        if (session !== speechSessionRef.current) return;
        const nextIndex = index + 1;
        if (nextIndex < sentences.length) {
          setCurrentSentence(nextIndex);
          void startSpeechRef.current(nextIndex, session);
        } else {
          setSpeechStatus("idle");
          setSpeechMessage("");
        }
      };
      audio.onerror = () => {
        if (session !== speechSessionRef.current || audioRef.current !== audio) return;
        releaseAudio();
        startBrowserSpeech(index, session);
      };
      try {
        await audio.play();
      } catch {
        if (session !== speechSessionRef.current) return;
        releaseAudio();
        startBrowserSpeech(index, session);
        return;
      }
      if (session !== speechSessionRef.current) return;
      setSpeechStatus("playing");
      setSpeechMessage(`Quality voice · ${neuralVoiceRef.current}`);
    },
    [releaseAudio, sentences.length, startBrowserSpeech],
  );

  // Generate upcoming Kokoro audio in the background (sequential: parallel
  // generation on one model slows the next sentence down).
  const prefetchNeural = useCallback(
    (fromIndex: number, session: number) => {
      void (async () => {
        for (let next = fromIndex; next < Math.min(fromIndex + 2, sentences.length); next += 1) {
          if (session !== speechSessionRef.current || voiceModeRef.current !== "quality") return;
          try {
            await prepareNeuralAudio(next);
          } catch {
            neuralFailedRef.current = true;
            return;
          }
        }
      })();
    },
    [prepareNeuralAudio, sentences.length],
  );

  const startSpeech = useCallback(
    async (index: number, session: number) => {
      if (session !== speechSessionRef.current) return;
      const qualityWanted = voiceModeRef.current === "quality" && !neuralFailedRef.current;
      if (qualityWanted) {
        prefetchNeural(index, session);
        const readyBlob = audioCacheRef.current.get(index)?.blob;
        if (readyBlob) {
          await startNeuralSpeech(index, session, readyBlob);
          return;
        }
        // Not ready yet: speak NOW with the fast voice. Quality takes over
        // at a later sentence once its audio exists. No waiting, ever.
        const percent = neuralDownloadPercentRef.current;
        startOnlineSpeech(
          index,
          session,
          neuralModelReadyRef.current
            ? "Fast voice now · quality voice preparing"
            : `Fast voice now · quality voice downloading${percent !== null ? ` ${percent}%` : ""}`,
        );
        return;
      }
      startOnlineSpeech(index, session);
    },
    [prefetchNeural, startNeuralSpeech, startOnlineSpeech],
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
      if (!audio) return;
      void audio.play().then(() => {
        if (audioRef.current === audio) setSpeechStatus("playing");
      }).catch(() => {
        if (audioRef.current !== audio) return;
        releaseAudio();
        startOnlineSpeech(currentSentence, speechSessionRef.current);
      });
      return;
    }
    releaseAudio();
    speechEngineRef.current = "browser";
    neuralFailedRef.current = false;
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
    if (nextMode === "quality") {
      neuralFailedRef.current = false;
      setSpeechMessage(
        neuralModelReadyRef.current
          ? "Quality voice ready · English only"
          : "Quality voice downloading in background · Play still starts fast",
      );
    } else if (speechStatus === "idle") {
      setSpeechMessage("");
    }
    // Switching mid-read restarts the current sentence on the new mode;
    // fast mode speaks instantly either way.
    if (speechStatus !== "idle") {
      const startIndex = currentSentence;
      stopSpeech(false);
      const session = speechSessionRef.current + 1;
      speechSessionRef.current = session;
      void startSpeechRef.current(startIndex, session);
    }
  };

  const handleNeuralVoiceChange = (nextVoice: NeuralVoice) => {
    if (nextVoice === neuralVoiceRef.current) return;
    neuralVoiceRef.current = nextVoice;
    setNeuralVoice(nextVoice);
    try { localStorage.setItem(NEURAL_VOICE_KEY, nextVoice); } catch { /* private mode */ }
    audioCacheRef.current.clear(); // old voice's audio is useless now
    if (speechStatus !== "idle" && speechEngineRef.current === "neural") {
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
                <rect width="48" height="48" rx="11" fill="#0F766E" />
                <path d="M24 14c-3-2.6-7-3.6-12-3v21c5-.6 9 .4 12 3 3-2.6 7-3.6 12-3V11c-5-.6-9 .4-12 3Z" fill="#FFFFFF" />
                <path d="M24 14v21" stroke="#0F766E" strokeWidth="2" />
                <path d="m18.5 24 3.6 3.6L30 19.5" fill="none" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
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
            <p className="clearread-hero-eyebrow">For students who find reading hard</p>
            <h1 className="clearread-hero-title">Student life, made clear.</h1>
            <p className="clearread-hero-text">
              ClearStudent makes school documents easy to read — for dyslexia, ADHD, tired eyes, or
              any student who finds reading hard. It also helps with education money, forms,
              grades and local help.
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
              Plan my money
            </button>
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

      {(planProfile.moneyGap || planProfile.gradeAverage || planProfile.formSentence) && (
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
            {planProfile.formSentence ? (
              <button type="button" onClick={() => goSection("form")}
                className="min-h-11 rounded-full border border-primary bg-card px-4 text-sm font-bold text-primary">
                Decode form terms →
              </button>
            ) : null}
          </div>
        </section>
      )}

      {studentSection === "home" ? (
        <section className="mx-auto max-w-[1200px] px-4 py-8 print:hidden sm:px-6" aria-label="Everything ClearStudent can do">
          <h2 className="text-2xl font-bold tracking-tight">Your student toolkit — 3 simple steps</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Pick what you need. Each part is simple: read documents, plan money, understand
            forms, check grades, or find free help near you.
          </p>
          <div className="mt-8 space-y-8">
            {([
              ["1 · Understand School", [
                ["read", "Read", "Open a PDF or paste text. Read it calmly, with big clear letters and read-aloud."],
              ]],
              ["2 · Paperwork & Local Aid", [
                ["form", "Form Help", "Understand school forms step by step. See what each word means and what documents you need."],
                ["local", "Local Help", "Find free books, study places, food help and discounts near your school."],
              ]],
              ["3 · Plan Money & Grades", [
                ["money", "Money Plan", "See how much studying costs, what free help you can get, and if a loan is safe."],
                ["grade", "Grade Plan", "Write your grades. See your average and what grade you need next."],
              ]],
            ] as Array<[string, Array<[StudentSection, string, string]>]>).map(([group, cards]) => (
              <div key={group}>
                <h3 className="text-sm font-extrabold uppercase tracking-[0.12em] text-primary">{group}</h3>
                <div className="mt-3 grid items-end gap-4 sm:grid-cols-2">
                  {cards.map(([id, title, text]) => (
                    <button
                      key={id}
                      type="button"
                      className="rounded-2xl border border-border bg-card p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                      onClick={() => {
                        if (id !== "read") stopSpeech();
                        setStudentSection(id);
                        setControlsOpen(false);
                        requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
                      }}
                    >
                      <span className="text-base font-bold">{title}</span>
                      <span className="mt-2 block text-sm leading-6 text-muted-foreground">{text}</span>
                      <span className="mt-4 block text-sm font-semibold text-primary">Open →</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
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
                  <SelectItem value="fast" className="text-xs">
                    Fast voice · instant, all languages
                  </SelectItem>
                  <SelectItem value="quality" className="text-xs">
                    Quality voice · English, downloads once
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            {voiceMode === "quality" && (
              <div className="mb-3">
                <label className="mb-2 block text-xs font-medium">Quality voice (English)</label>
                <Select
                  value={neuralVoice}
                  onValueChange={(value) => handleNeuralVoiceChange(value as NeuralVoice)}
                >
                  <SelectTrigger aria-label="Quality voice (English)" className="h-9 bg-card text-xs shadow-none">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NEURAL_VOICES.map((voice) => (
                      <SelectItem key={voice.id} value={voice.id} className="text-xs">
                        {voice.id} · {voice.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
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
              {voiceMode === "quality"
                ? "Play starts fast right away. The quality voice joins when it is ready."
                : "Starts right away, in the language of your document. Nothing to download. Fast voice is online: the sentence being read is sent to Google. If it fails, the local browser voice is used."}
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
                {voiceMode === "quality" && !neuralModelReadyRef.current && (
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
                onClick={decodeFormTerms}
                className="min-h-11 rounded-full border border-primary px-5 text-sm font-bold text-primary hover:bg-accent"
              >
                Decode form terms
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
          </div>
        </section>
      </main>
        </>
      )}
    </div>
  );
}
