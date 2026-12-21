export type FontChoice = "atkinson" | "serif" | "mono";

export type ReadingDocument = {
  title: string;
  text: string;
  source: string;
};

export const SAMPLE_DOCUMENTS: ReadingDocument[] = [
  {
    title: "School Exam Circular",
    source: "Sample · School administration",
    text: `NORTHBRIDGE SECONDARY SCHOOL
Office of the Academic Coordinator
Circular No. 24/2026 · Issued 14 November 2026

The end-of-term examinations for Grades 8–11 will begin on Monday, 7 December and conclude on Friday, 18 December. These examinations assess the work completed during the current term and provide teachers with evidence for academic planning. Students should read this circular carefully, retain a copy for reference, and direct questions to their class teacher before the examination period begins.

Examinations will take place in two sessions. The morning session begins at 08:30 and ends at 10:30; the afternoon session begins at 11:45 and ends at 13:15. Students must report to their assigned rooms at least twenty minutes before each session. The room allocation list will be displayed outside the main office and near the library entrance from 1 December. A student who cannot locate an assigned room should speak to the examination coordinator immediately.

Students are expected to bring their school identification card, two blue or black pens, a pencil, an eraser, a ruler, and any subject-specific equipment named by the teacher. Calculators are permitted only where the question paper explicitly allows them. Mobile phones, smart watches, wireless earphones, notes, and unauthorized electronic devices must remain in bags outside the examination room. Possession of an unauthorized device during an examination will be treated as a breach of examination regulations, even if the device is switched off.

Silence is required inside the examination room and in nearby corridors. Students may not communicate with one another, borrow materials, or leave their seats without permission. A student who finishes early should review the paper quietly and remain seated until the invigilator gives permission to leave. No student may leave during the first thirty minutes or the final ten minutes of an examination.

Approved access arrangements will apply as recorded in each student's support plan. These may include additional time, supervised rest breaks, enlarged papers, a separate room, or the use of a reader or scribe. Families requesting a review of existing arrangements must contact the learning support office by 27 November. New requests made after that date will be considered where practicable, but the school cannot guarantee that late requests can be accommodated.

Absence due to illness must be reported to the school office before 08:00 on the day of the examination. A medical certificate is required for absence from a practical or final written paper. The academic coordinator will determine whether a deferred examination is appropriate. Deferred papers will be administered during the first week of the following term, and students remain responsible for all scheduled classes in the interim.

Results will be released through class teachers on 22 January 2027. Students who believe that a mark has been recorded incorrectly may submit a written review request within five school days. A review concerns clerical accuracy and the application of the published marking scheme; it is not an opportunity to submit replacement work. Parents and guardians are invited to discuss examination progress during the scheduled conferences in the final week of January.`,
  },
  {
    title: "Cellular Respiration Handout",
    source: "Sample · Biology study notes",
    text: `CELLULAR RESPIRATION
How cells transfer energy from nutrients to ATP

Learning objectives: explain why cells require ATP; distinguish the main stages of aerobic respiration; identify where each stage occurs in eukaryotic cells; and compare aerobic respiration with fermentation. Use the diagrams provided in class alongside these notes, and pay particular attention to the movement of electrons and hydrogen ions.

Cellular respiration is a set of metabolic pathways that transfers energy from organic molecules to adenosine triphosphate, or ATP. ATP is useful because its terminal phosphate bond can be hydrolysed to release energy for cellular work, including active transport, muscle contraction, and biosynthesis. Respiration does not create energy. Instead, it transforms energy stored in chemical bonds into a form that the cell can use efficiently.

Glucose is a common starting molecule, although cells can also respire fatty acids and amino acids. During aerobic respiration, glucose is oxidised and oxygen acts as the final electron acceptor. The overall equation is C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP. The equation summarises many enzyme-controlled reactions; it must not be interpreted as a single-step reaction between glucose and oxygen.

Glycolysis occurs in the cytoplasm and does not directly require oxygen. One six-carbon glucose molecule is converted into two three-carbon pyruvate molecules. The pathway consumes two ATP molecules at the beginning but produces four ATP molecules by substrate-level phosphorylation, giving a net gain of two ATP. It also reduces two NAD⁺ molecules to two NADH molecules, which carry high-energy electrons to later reactions.

If oxygen is available, pyruvate enters the mitochondrial matrix in eukaryotic cells. Each pyruvate loses one carbon as carbon dioxide and is converted into an acetyl group that joins coenzyme A. This link reaction produces NADH. Acetyl-CoA then enters the citric acid cycle, where the acetyl group is fully oxidised. For each glucose molecule, the cycle turns twice and produces carbon dioxide, ATP or its equivalent, NADH, and FADH₂.

Oxidative phosphorylation produces most of the ATP in aerobic respiration. NADH and FADH₂ deliver electrons to protein complexes in the inner mitochondrial membrane. As electrons pass along the electron transport chain, energy is released and used to pump protons from the matrix into the intermembrane space. This creates an electrochemical gradient. Protons flow back through ATP synthase, driving the phosphorylation of ADP to ATP. Oxygen accepts the electrons and combines with protons to form water.

When oxygen is unavailable, glycolysis can continue only if NAD⁺ is regenerated. In lactic acid fermentation, pyruvate accepts electrons from NADH and forms lactate. In alcoholic fermentation, carried out by yeast, pyruvate is converted into ethanol and carbon dioxide while NAD⁺ is regenerated. Fermentation does not replace glycolysis; it allows glycolysis to continue. Because the remaining stages cannot proceed without a suitable final electron acceptor, the ATP yield is much lower than in aerobic respiration.

Review questions: Where does glycolysis occur, and what is its net ATP yield? Why is oxygen essential for the electron transport chain? What would happen to proton pumping if electrons could not move between membrane complexes? Explain why a sprinter may accumulate lactate during intense exercise even though lactate formation yields no ATP directly. For each answer, identify the relevant inputs, outputs, and location in the cell.`,
  },
];

export function getWords(text: string): string[] {
  return text.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) ?? [];
}

export function splitSentences(text: string): string[] {
  const normalized = text.replace(/\s*\n\s*/g, " ").trim();
  if (!normalized) return [];
  return (
    normalized
      .match(/[^.!?]+(?:[.!?]+(?:[”’"')\]]+)?|$)/g)
      ?.map((sentence) => sentence.trim())
      .filter(Boolean) ?? []
  );
}

function countSyllables(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!cleaned) return 1;
  if (cleaned.length <= 3) return 1;
  const withoutSilentEnding = cleaned
    .replace(/(?:[^laeiouy]e|ed|es)$/i, "")
    .replace(/^y/, "");
  const groups = withoutSilentEnding.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

export function getReadability(text: string) {
  const words = getWords(text);
  const sentences = splitSentences(text);
  const wordCount = words.length;
  const sentenceCount = Math.max(1, sentences.length);
  const syllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const averageWordsPerSentence = wordCount ? wordCount / sentenceCount : 0;
  const grade = wordCount
    ? Math.max(
        0,
        0.39 * averageWordsPerSentence +
          11.8 * (syllables / wordCount) -
          15.59,
      )
    : 0;

  return {
    wordCount,
    averageWordsPerSentence,
    readingMinutes: wordCount ? Math.max(1, Math.ceil(wordCount / 200)) : 0,
    grade,
  };
}

export function getParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export type KeyDetail = {
  kind: "date" | "time" | "requirement";
  label: string;
  sentenceIndex: number;
};

export function extractKeyDetails(
  sentences: ReadonlyArray<{ text: string; index: number }>,
): KeyDetail[] {
  const details: KeyDetail[] = [];
  const datePattern = /\b(?:0?[1-9]|[12]\d|3[01])\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\b(?:\s+\d{4}\b)?/gi;
  const timePattern = /\b(?:[01]\d|2[0-3]):[0-5]\d\b/g;
  const requirementPattern = /\b(?:must|required|may\s+not|not\s+permitted|deadline|before)\b/i;

  for (const sentence of sentences) {
    const matches = [
      ...Array.from(sentence.text.matchAll(datePattern), (match) => ({
        kind: "date" as const, label: match[0], offset: match.index,
      })),
      ...Array.from(sentence.text.matchAll(timePattern), (match) => ({
        kind: "time" as const, label: match[0], offset: match.index,
      })),
    ].sort((a, b) => a.offset - b.offset);
    for (const match of matches) {
      details.push({ kind: match.kind, label: match.label, sentenceIndex: sentence.index });
    }
    if (requirementPattern.test(sentence.text)) {
      details.push({ kind: "requirement", label: sentence.text, sentenceIndex: sentence.index });
    }
  }
  return details;
}
