import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClearReadWorkspace } from "@/components/ClearReadWorkspace";

const piper = vi.hoisted(() => ({
  predict: vi.fn(),
  download: vi.fn(),
  stored: vi.fn(),
}));

vi.mock("https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm", () => ({
  predict: piper.predict,
  download: piper.download,
  stored: piper.stored,
}));

class FakeAudio {
  static instances: FakeAudio[] = [];
  src = "";
  preload = "";
  playbackRate = 1;
  paused = true;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onplaying: (() => void) | null = null;

  constructor(src = "") {
    this.src = src;
    FakeAudio.instances.push(this);
  }

  async play() {
    this.paused = false;
  }

  pause() {
    this.paused = true;
  }

  removeAttribute(name: string) {
    if (name === "src") this.src = "";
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
    value: vi.fn(() => "blob:piper-audio"),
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
  piper.stored.mockResolvedValue([]);
  piper.download.mockResolvedValue(undefined);
  piper.predict.mockImplementation(async () => new Blob(["piper audio"], { type: "audio/x-wav" }));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const openRead = async () => {
  fireEvent.click(await screen.findByRole("button", { name: /Open a PDF or paste text/ }));
  await screen.findByRole("button", { name: "Play" });
};

describe("read aloud: Piper local voice primary, browser fallback", () => {
  it("downloads the voice on opening Read, then Play speaks locally with Piper", async () => {
    render(<ClearReadWorkspace />);
    await openRead();

    await waitFor(() => expect(piper.download).toHaveBeenCalledWith("en_US-amy-low", expect.any(Function)));
    expect(piper.predict).not.toHaveBeenCalled();
    expect(await screen.findByText("Piper voice ready · local", { exact: true })).toBeVisible();
    expect(screen.queryByText(/Kokoro|Quality voice|Fast voice/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(await screen.findByText("Piper voice · local", { exact: true })).toBeVisible();
    expect(piper.predict).toHaveBeenCalledWith(
      expect.objectContaining({ voiceId: "en_US-amy-low" }),
      expect.any(Function),
    );
    expect(utterances).toHaveLength(0);
    expect(FakeAudio.instances.length).toBeGreaterThanOrEqual(1);
    const audio = FakeAudio.instances[0]!;
    expect(audio.src).toBe("blob:piper-audio");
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
  });

  it("shows download progress percent while the voice downloads", async () => {
    let releaseDownload: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => { releaseDownload = resolve; });
    piper.download.mockImplementationOnce(async (_voiceId: string, onProgress?: (p: { url: string; total: number; loaded: number }) => void) => {
      onProgress?.({ url: "https://example.test/en_US-amy-low.onnx", total: 100, loaded: 40 });
      await gate;
    });
    render(<ClearReadWorkspace />);
    await openRead();
    expect(
      await screen.findByText("Downloading voice model… 40% (first time only, please wait)", { exact: true }),
    ).toBeVisible();
    await act(async () => { releaseDownload?.(); await gate; });
    expect(await screen.findByText("Piper voice ready · local", { exact: true })).toBeVisible();
  });

  it("falls back to the browser voice when Piper fails", async () => {
    piper.predict.mockRejectedValue(new Error("Controlled Piper failure"));
    render(<ClearReadWorkspace />);
    await openRead();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await waitFor(() => expect(utterances).toHaveLength(1));
    expect(await screen.findByText("Browser voice · local", { exact: true })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
  });

  it("browser voice mode speaks with speechSynthesis and is remembered", async () => {
    render(<ClearReadWorkspace />);
    await openRead();
    const selector = await screen.findByRole("combobox", { name: "Voice" });
    fireEvent.keyDown(selector, { key: "ArrowDown" });
    expect(await screen.findByRole("option", { name: "Piper local voice · downloads once" })).toBeVisible();
    fireEvent.click(screen.getByRole("option", { name: "Browser voice · local" }));
    expect(localStorage.getItem("clearstudent-voice-mode")).toBe("browser");

    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await waitFor(() => expect(utterances).toHaveLength(1));
    expect(piper.predict).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
  });

  it("waits for voiceschanged when the voice list is empty, then speaks", async () => {
    voiceList = [];
    piper.predict.mockRejectedValue(new Error("Controlled Piper failure"));
    render(<ClearReadWorkspace />);
    await openRead();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await waitFor(() => expect(screen.getByText("Starting voice…", { exact: true })).toBeVisible());
    expect(utterances).toHaveLength(0);
    voiceList = [{ name: "Default English", lang: "en-US", default: true }];
    act(() => { for (const fn of [...voiceListeners]) fn(); });
    await waitFor(() => expect(utterances).toHaveLength(1));
    expect(utterances[0]?.voice?.name).toBe("Default English");
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
  });

  it("retries once with the default voice when the first utterance errors", async () => {
    piper.predict.mockRejectedValue(new Error("Controlled Piper failure"));
    render(<ClearReadWorkspace />);
    await openRead();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await waitFor(() => expect(utterances).toHaveLength(1));
    act(() => utterances[0]?.onerror?.({ error: "synthesis-failed" }));
    await waitFor(() => expect(utterances).toHaveLength(2));
    expect(utterances[1]?.voice?.name).toBe("Default English");
    expect(utterances[1]?.text).toBe(utterances[0]?.text);
    expect(speechMock.resume).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
  });
});
