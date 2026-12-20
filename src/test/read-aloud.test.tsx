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
let idleCallbacks: IdleRequestCallback[] = [];
let speechMock: {
  cancel: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  resume: ReturnType<typeof vi.fn>;
  speak: ReturnType<typeof vi.fn>;
  getVoices: () => Array<{ name: string; lang: string; default: boolean }>;
};

const runIdleWarmup = async () => {
  const callback = idleCallbacks.shift();
  expect(callback).toBeDefined();
  await act(async () => {
    callback?.({ didTimeout: false, timeRemaining: () => 50 } as IdleDeadline);
  });
};

beforeEach(() => {
  FakeAudio.instances = [];
  utterances = [];
  idleCallbacks = [];
  vi.stubGlobal("Audio", FakeAudio);
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
  Object.defineProperty(window, "requestIdleCallback", {
    configurable: true,
    value: vi.fn((callback: IdleRequestCallback) => {
      idleCallbacks.push(callback);
      return idleCallbacks.length;
    }),
  });
  Object.defineProperty(window, "cancelIdleCallback", {
    configurable: true,
    value: vi.fn(),
  });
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
  Reflect.deleteProperty(window, "requestIdleCallback");
  Reflect.deleteProperty(window, "cancelIdleCallback");
});

describe("neural read aloud", () => {
  it("warms up during idle, uses q4f16, and prefetches only the next sentence", async () => {
    Object.defineProperty(navigator, "gpu", { configurable: true, value: {} });
    render(<ClearReadWorkspace />);
    const play = await screen.findByRole("button", { name: "Play" });
    expect(kokoro.fromPretrained).not.toHaveBeenCalled();

    await runIdleWarmup();
    expect(kokoro.fromPretrained).toHaveBeenCalledWith(
      "onnx-community/Kokoro-82M-v1.0-ONNX",
      { dtype: "q4f16", device: "webgpu" },
    );
    expect(screen.queryByText("Loading neural voice…", { exact: true })).not.toBeInTheDocument();

    fireEvent.click(play);
    expect(await screen.findByText("Neural voice · am_michael", { exact: true })).toBeVisible();
    await waitFor(() => expect(kokoro.generate).toHaveBeenCalledTimes(2));
    expect(kokoro.generate).toHaveBeenNthCalledWith(1, expect.any(String), { voice: "am_michael" });

    fireEvent.click(screen.getByRole("button", { name: "1.5 times reading speed" }));
    expect(FakeAudio.instances.at(-1)?.playbackRate).toBe(1.5);
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(FakeAudio.instances.at(-1)?.paused).toBe(true);
    fireEvent.click(await screen.findByRole("button", { name: "Resume" }));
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
  });

  it("speaks immediately with an English Natural browser voice while Kokoro loads", async () => {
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
    fireEvent.click(await screen.findByRole("button", { name: "Play" }));

    expect(await screen.findByText("Browser voice · neural loading", { exact: true })).toBeVisible();
    expect(utterances[0]?.voice?.name).toBe("Microsoft Ava Online (Natural)");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    fireEvent.click(await screen.findByRole("button", { name: "Resume" }));
    expect(speechMock.pause).toHaveBeenCalledOnce();
    expect(speechMock.resume).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "1.25 times reading speed" }));
    await waitFor(() => expect(utterances).toHaveLength(2));
    expect(utterances.at(-1)?.rate).toBe(1.25);

    await act(async () => {
      releaseModel?.();
      await modelGate;
    });
    act(() => utterances.at(-1)?.onend?.());
    expect(await screen.findByText("Neural voice · am_michael", { exact: true })).toBeVisible();
    expect(screen.getByLabelText("Current sentence")).toHaveTextContent("2/30");
    expect(FakeAudio.instances.at(-1)?.playbackRate).toBe(1.25);
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
    expect(speechMock.cancel).toHaveBeenCalled();
  });

  it("offers only the three selected English neural voices", async () => {
    render(<ClearReadWorkspace />);
    const selector = await screen.findByRole("combobox", { name: "English neural voice" });
    fireEvent.keyDown(selector, { key: "ArrowDown" });
    expect(await screen.findByRole("option", { name: "am_michael · US Clear" })).toBeVisible();
    expect(screen.getByRole("option", { name: "af_bella · US Warm" })).toBeVisible();
    const emma = screen.getByRole("option", { name: "bf_emma · UK Clear" });
    expect(screen.getAllByRole("option")).toHaveLength(3);
    fireEvent.click(emma);
    await runIdleWarmup();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(await screen.findByText("Neural voice · bf_emma", { exact: true })).toBeVisible();
    expect(kokoro.generate).toHaveBeenNthCalledWith(1, expect.any(String), { voice: "bf_emma" });
  });

  it("uses WASM q4 and retains browser fallback when neural loading fails", async () => {
    kokoro.fromPretrained.mockRejectedValue(new Error("Controlled neural failure"));
    render(<ClearReadWorkspace />);
    await runIdleWarmup();
    expect(kokoro.fromPretrained).toHaveBeenCalledWith(
      "onnx-community/Kokoro-82M-v1.0-ONNX",
      { dtype: "q4", device: "wasm" },
    );
    fireEvent.click(await screen.findByRole("button", { name: "Play" }));
    expect(await screen.findByText("Browser voice · neural loading", { exact: true })).toBeVisible();
    expect(utterances[0]?.voice?.name).toBe("Microsoft Ava Online (Natural)");
    fireEvent.click(screen.getByRole("button", { name: "Stop read aloud" }));
    expect(speechMock.cancel).toHaveBeenCalled();
  });
});
