import { describe, expect, it } from "vitest";
import { extractKeyDetails, getReadability, splitSentences } from "@/lib/reading";

describe("reading analysis", () => {
  it("extracts dates and valid clock times with their matching sentence indices", () => {
    expect(extractKeyDetails([
      { text: "Issued 14 November 2026; examinations start 7 December at 08:30.", index: 3 },
      { text: "At 23:59, not 25:00 or 08:99.", index: 4 },
    ])).toEqual([
      { kind: "date", label: "14 November 2026", sentenceIndex: 3 },
      { kind: "date", label: "7 December", sentenceIndex: 3 },
      { kind: "time", label: "08:30", sentenceIndex: 3 },
      { kind: "time", label: "23:59", sentenceIndex: 4 },
    ]);
  });

  it.each(["must", "required", "may not", "not permitted", "deadline", "before"])(
    "extracts full sentences containing %s without rewriting them",
    (term) => {
      const text = `This ${term} applies to students.`;
      const sentences = [{ text, index: 9 }];
      expect(extractKeyDetails(sentences)).toEqual([
        { kind: "requirement", label: text, sentenceIndex: 9 },
      ]);
      expect(sentences).toEqual([{ text, index: 9 }]);
    },
  );

  it("keeps repeated dates linked to each occurrence and ignores nonmatching words", () => {
    expect(extractKeyDetails([
      { text: "7 December.", index: 0 },
      { text: "7 December.", index: 1 },
      { text: "Mustard and beforehand are ordinary words.", index: 2 },
    ])).toEqual([
      { kind: "date", label: "7 December", sentenceIndex: 0 },
      { kind: "date", label: "7 December", sentenceIndex: 1 },
    ]);
    expect(extractKeyDetails([])).toEqual([]);
  });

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
