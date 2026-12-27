import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClearReadWorkspace } from "@/components/ClearReadWorkspace";

const kokoro = vi.hoisted(() => ({
  fromPretrained: vi.fn(),
  generate: vi.fn(),
}));

vi.mock("https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm", () => ({
  KokoroTTS: { from_pretrained: kokoro.fromPretrained },
}));

class FakeAudio {
  static instances: FakeAudio[] = [];
  private _src = "";
  referrerPolicy = "";
  policyAtSrcSet: string | null = null;
  preload = "";
  playbackRate = 1;
  paused = true;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onplaying: (() => void) | null = null;

  constructor(src = "") {
    if (src) this.src = src;
    FakeAudio.instances.push(this);
  }

  get src() { return this._src; }
  set src(value: string) {
    // Real browsers start loading on src assignment (and in the
    // constructor), so the policy in effect at this moment is what
    // the network request uses.
    this.policyAtSrcSet = this.referrerPolicy;
    this._src = value;
  }

  async play() {
    this.paused = false;
  }

  pause() {
    this.paused = true;
  }

  removeAttribute(name: string) {
    if (name === "src") this._src = "";
  }

  load() {}

  finish() {
    this.paused = true;
    this.onended?.();
  }
}

class FakeUtterance {
  rate = 1;
  volume = 1;
  pitch = 1;
  lang = "";
  voice: { name: string; lang: string; default: boolean } | null = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  constructor(public text: string) {}
}

let utterances: FakeUtterance[] = [];
let voiceList: Array<{ name: string; lang: string; default: boolean }> = [];
let voiceListeners: Array<() => void> = [];
let speechMock: {
  cancel: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  resume: ReturnType<typeof vi.fn>;
  speak: ReturnType<typeof vi.fn>;
  speaking: boolean;
  pending: boolean;
  paused: boolean;
  addEventListener: (type: string, fn: () => void) => void;
  removeEventListener: (type: string, fn: () => void) => void;
  getVoices: () => Array<{ name: string; lang: string; default: boolean }>;
};

beforeEach(() => {
  FakeAudio.instances = [];
  utterances = [];
  localStorage.clear();
  vi.stubGlobal("Audio", FakeAudio);
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn(() => "blob:controlled-audio"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: vi.fn(),
  });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
  voiceList = [
    { name: "Default English", lang: "en-US", default: true },
    { name: "Microsoft Ava Online (Natural)", lang: "en-US", default: false },
    { name: "Google UK English", lang: "en-GB", default: false },
  ];
  voiceListeners = [];
  speechMock = {
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    speak: vi.fn((utterance: FakeUtterance) => utterances.push(utterance)),
    speaking: false,
    pending: false,
    paused: false,
    addEventListener: (_type, fn) => { voiceListeners.push(fn); },
    removeEventListener: (_type, fn) => { voiceListeners = voiceListeners.filter((f) => f !== fn); },
    getVoices: () => voiceList,
  };
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: speechMock,
  });
  kokoro.generate.mockImplementation(async () => ({
    toBlob: () => new Blob(["controlled audio"], { type: "audio/wav" }),
  }));
  kokoro.fromPretrained.mockResolvedValue({ generate: kokoro.generate });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "gpu");
});

const openRead = async () => {
  fireEvent.click(await screen.findByRole("button", { name: /Open a PDF or paste text/ }));
  await screen.findByRole("button", { name: "Play" });
};

const chooseQualityVoice = async () => {
  const selector = await screen.findByRole("combobox", { name: "Voice" });
  fireEvent.keyDown(selector, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("option", { name: "Quality voice · English, downloads once" }));
};

// Online audio must fail on both Google hosts before the browser-voice
// fallback (and its voiceschanged/retry logic) is reached.
const failOnlineTwice = () => {
  act(() => FakeAudio.instances.at(-1)?.onerror?.());
  act(() => FakeAudio.instances.at(-1)?.onerror?.());
};

describe("read aloud: fast voice primary, quality voice optional", () => {
  it("plays instantly with online audio, policy set before src, no Kokoro by default", async () => {
    render(<ClearReadWorkspace />);
    await openRead();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    expect(await screen.findByText("Fast voice · online", { exact: true })).toBeVisible();
    expect(utterances).toHaveLength(0);
    expect(kokoro.fromPretrained).not.toHaveBeenCalled();
    expect(FakeAudio.instances).toHaveLength(1);
    const audio = FakeAudio.instances[0]!;
    expect(audio.src).toContain("translate.google.com/translate_tts");
    // Regression: new Audio(url) loads before referrerPolicy can be set,
    // so the request carried the page Referer and Google 404'd it.
    expect(audio.policyAtSrcSet).toBe("no-referrer");
    expect(audio.paused).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(audio.paused).toBe(true);
    fireEvent.click(await screen.findByRole("button", { name: "Resume" }));
    await waitFor(() => expect(audio.paused).toBe(false));

    fireEvent.click(screen.getByRole("button", { name: "1.25 times reading speed" }));
    expect(audio.playbackRate).toBe(1.25);

    act(() => audio.finish());
    await waitFor(() => expect(screen.getByLabelText("Current sentence")).toHaveTextContent("2/30"));
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
    expect(screen.getByLabelText("Current sentence")).toHaveTextContent("1/30");
    expect(kokoro.fromPretrained).not.toHaveBeenCalled();
  });

  it("retries online on the alternate host before browser fallback", async () => {
    render(<ClearReadWorkspace />);
    await openRead();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(FakeAudio.instances).toHaveLength(1);
    act(() => FakeAudio.instances[0]?.onerror?.());
    expect(FakeAudio.instances).toHaveLength(2);
    expect(FakeAudio.instances[1]?.src).toContain("translate.googleapis.com/translate_tts");
    expect(FakeAudio.instances[1]?.policyAtSrcSet).toBe("no-referrer");
    expect(utterances).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
  });

  it("quality mode speaks fast first, then Kokoro joins at a sentence boundary", async () => {
    let releaseModel: (() => void) | undefined;
    const modelGate = new Promise<void>((resolve) => { releaseModel = resolve; });
    kokoro.fromPretrained.mockImplementationOnce(async () => {
      await modelGate;
      return { generate: kokoro.generate };
    });
    render(<ClearReadWorkspace />);
    await openRead();
    await chooseQualityVoice();
    await waitFor(() => expect(kokoro.fromPretrained).toHaveBeenCalled());

    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    // No waiting for the download: fast voice is already speaking.
    expect(await screen.findByText(/Fast voice now · quality voice downloading/)).toBeVisible();
    expect(utterances).toHaveLength(0);
    expect(FakeAudio.instances).toHaveLength(1);

    await act(async () => { releaseModel?.(); await modelGate; });
    await waitFor(() => expect(kokoro.generate).toHaveBeenCalled());
    act(() => FakeAudio.instances.at(-1)?.finish());

    expect(await screen.findByText("Quality voice · am_michael", { exact: true })).toBeVisible();
    expect(screen.getByLabelText("Current sentence")).toHaveTextContent("2/30");
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
  });

  it("quality mode failure never blocks: fast voice keeps reading", async () => {
    kokoro.fromPretrained.mockRejectedValue(new Error("Controlled neural failure"));
    render(<ClearReadWorkspace />);
    await openRead();
    await chooseQualityVoice();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    expect(await screen.findByText(/Fast voice now/)).toBeVisible();
    act(() => FakeAudio.instances.at(-1)?.finish());
    await waitFor(() => expect(screen.getByLabelText("Current sentence")).toHaveTextContent("2/30"));
    expect(FakeAudio.instances.length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
  });

  it("waits for voiceschanged when the voice list is empty, then speaks", async () => {
    voiceList = [];
    render(<ClearReadWorkspace />);
    await openRead();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    failOnlineTwice();
    expect(utterances).toHaveLength(0);
    voiceList = [{ name: "Default English", lang: "en-US", default: true }];
    act(() => { for (const fn of [...voiceListeners]) fn(); });
    await waitFor(() => expect(utterances).toHaveLength(1));
    expect(utterances[0]?.voice?.name).toBe("Default English");
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
  });

  it("retries once with the default voice when the first utterance errors", async () => {
    render(<ClearReadWorkspace />);
    await openRead();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    failOnlineTwice();
    expect(utterances).toHaveLength(1);
    act(() => utterances[0]?.onerror?.({ error: "synthesis-failed" }));
    await waitFor(() => expect(utterances).toHaveLength(2));
    expect(utterances[1]?.voice?.name).toBe("Default English");
    expect(utterances[1]?.text).toBe(utterances[0]?.text);
    expect(speechMock.resume).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
  });

  it("quality mode offers the three English voices and remembers the choice", async () => {
    render(<ClearReadWorkspace />);
    await openRead();
    await chooseQualityVoice();
    const selector = await screen.findByRole("combobox", { name: "Quality voice (English)" });
    fireEvent.keyDown(selector, { key: "ArrowDown" });
    expect(await screen.findByRole("option", { name: "am_michael · US Clear" })).toBeVisible();
    expect(screen.getByRole("option", { name: "af_bella · US Warm" })).toBeVisible();
    fireEvent.click(screen.getByRole("option", { name: "bf_emma · UK Clear" }));
    expect(localStorage.getItem("clearstudent-voice-mode")).toBe("quality");
    expect(localStorage.getItem("clearstudent-neural-voice")).toBe("bf_emma");
  });
});
