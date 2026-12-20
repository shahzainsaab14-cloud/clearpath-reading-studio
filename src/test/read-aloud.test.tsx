import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClearReadWorkspace } from "@/components/ClearReadWorkspace";

const kokoro = vi.hoisted(() => ({
  fromPretrained: vi.fn(),
  generate: vi.fn(),
}));

vi.mock("kokoro-js", () => ({
  KokoroTTS: { from_pretrained: kokoro.fromPretrained },
}));

class FakeAudio {
  static instances: FakeAudio[] = [];
  src: string;
  preload = "";
  playbackRate = 1;
  paused = true;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(src: string) {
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
  voice: { name: string; lang: string; default: boolean } | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

let utterances: FakeUtterance[] = [];
let speechMock: {
  cancel: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  resume: ReturnType<typeof vi.fn>;
  speak: ReturnType<typeof vi.fn>;
  getVoices: () => Array<{ name: string; lang: string; default: boolean }>;
};

beforeEach(() => {
  FakeAudio.instances = [];
  utterances = [];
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
  speechMock = {
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    speak: vi.fn((utterance: FakeUtterance) => utterances.push(utterance)),
    getVoices: () => [
      { name: "Default English", lang: "en-US", default: true },
      { name: "Microsoft Ava Online (Natural)", lang: "en-US", default: false },
      { name: "Google UK English", lang: "en-GB", default: false },
    ],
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

describe("neural read aloud", () => {
  it("lazy-loads Kokoro, prefetches, and keeps playback controls synchronized", async () => {
    Object.defineProperty(navigator, "gpu", { configurable: true, value: {} });
    let releaseModel: (() => void) | undefined;
    const modelGate = new Promise<void>((resolve) => {
      releaseModel = resolve;
    });
    kokoro.fromPretrained.mockImplementationOnce(async () => {
      await modelGate;
      return { generate: kokoro.generate };
    });
    render(<ClearReadWorkspace />);
    const play = await screen.findByRole("button", { name: "Play" });
    expect(kokoro.fromPretrained).not.toHaveBeenCalled();

    fireEvent.click(play);
    expect(await screen.findByText("Loading neural voice…", { exact: true })).toBeVisible();
    expect(kokoro.fromPretrained).toHaveBeenCalledWith(
      "onnx-community/Kokoro-82M-v1.0-ONNX",
      { dtype: "q8", device: "webgpu" },
    );
    await act(async () => {
      releaseModel?.();
      await modelGate;
    });
    expect(await screen.findByText("Neural voice · af_heart", { exact: true })).toBeVisible();
    await waitFor(() => expect(kokoro.generate).toHaveBeenCalledTimes(2));
    expect(kokoro.generate).toHaveBeenNthCalledWith(
      1,
      expect.any(String),
      { voice: "af_heart" },
    );

    fireEvent.click(screen.getByRole("button", { name: "1.5 times reading speed" }));
    expect(FakeAudio.instances.at(-1)?.playbackRate).toBe(1.5);
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(FakeAudio.instances.at(-1)?.paused).toBe(true);
    fireEvent.click(await screen.findByRole("button", { name: "Resume" }));
    expect(await screen.findByRole("button", { name: "Pause" })).toBeVisible();
    expect(FakeAudio.instances.at(-1)?.paused).toBe(false);

    act(() => FakeAudio.instances.at(-1)?.finish());
    await waitFor(() => expect(screen.getByLabelText("Current sentence")).toHaveTextContent("2/30"));
    fireEvent.click(screen.getByRole("button", {
      name: "Silence is required inside the examination room and in nearby corridors.",
    }));
    await waitFor(() => expect(screen.getByLabelText("Current sentence")).toHaveTextContent("15/30"));
    expect(FakeAudio.instances.at(-1)?.playbackRate).toBe(1.5);
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
    expect(screen.getByLabelText("Current sentence")).toHaveTextContent("1/30");
    expect(screen.getByRole("button", { name: "Play" })).toBeVisible();
  });

  it("uses WASM q4 and falls back to the best Natural browser voice", async () => {
    kokoro.fromPretrained.mockRejectedValueOnce(new Error("Controlled neural failure"));
    render(<ClearReadWorkspace />);
    fireEvent.click(await screen.findByRole("button", { name: "Play" }));

    expect(await screen.findByText("Browser voice fallback", { exact: true })).toBeVisible();
    expect(kokoro.fromPretrained).toHaveBeenCalledWith(
      "onnx-community/Kokoro-82M-v1.0-ONNX",
      { dtype: "q4", device: "wasm" },
    );
    expect(utterances[0]?.voice?.name).toBe("Microsoft Ava Online (Natural)");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    fireEvent.click(await screen.findByRole("button", { name: "Resume" }));
    expect(speechMock.pause).toHaveBeenCalledOnce();
    expect(speechMock.resume).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "1.25 times reading speed" }));
    await waitFor(() => expect(utterances).toHaveLength(2));
    expect(utterances.at(-1)?.rate).toBe(1.25);
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
    expect(speechMock.cancel).toHaveBeenCalled();
  });
});
