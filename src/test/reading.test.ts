import { describe, expect, it } from "vitest";
import { getReadability, splitSentences } from "@/lib/reading";

describe("reading analysis", () => {
  it("splits text into spoken sentences", () => {
    expect(splitSentences("Read this first. Then read this! Finally, rest?")).toEqual([
      "Read this first.",
      "Then read this!",
      "Finally, rest?",
    ]);
  });

  it("uses two hundred words per minute for reading time", () => {
    expect(getReadability(Array.from({ length: 401 }, () => "word").join(" ")).readingMinutes).toBe(3);
  });

  it("returns zeroed metrics for an empty document", () => {
    expect(getReadability("")).toEqual({
      wordCount: 0,
      averageWordsPerSentence: 0,
      readingMinutes: 0,
      grade: 0,
    });
  });
});
