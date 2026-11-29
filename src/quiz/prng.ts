import type { Difficulty, QuizQuestion, Subject } from './types';

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pickOne<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function buildUniqueOptions(
  rng: () => number,
  correct: string,
  candidates: readonly string[]
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const distractors: string[] = [];
  const seen = new Set<string>([correct]);

  for (const item of candidates) {
    if (distractors.length >= 3) break;
    if (item && !seen.has(item)) {
      seen.add(item);
      distractors.push(item);
    }
  }

  let fallbackCounter = 1;
  while (distractors.length < 3) {
    const candidate = `${correct} (${fallbackCounter})`;
    if (!seen.has(candidate)) {
      seen.add(candidate);
      distractors.push(candidate);
    }
    fallbackCounter += 1;
  }

  const all = [
    { text: correct, isCorrect: true },
    { text: distractors[0], isCorrect: false },
    { text: distractors[1], isCorrect: false },
    { text: distractors[2], isCorrect: false },
  ];

  for (let i = all.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }

  const correctIndex = all.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
  return {
    options: [all[0].text, all[1].text, all[2].text, all[3].text],
    correctIndex,
  };
}

export function makeNumericQuestion(params: {
  id: number;
  subject: Subject;
  chapter: string;
  difficulty: Difficulty;
  prompt: string;
  correctValue: number;
  unit?: string;
  decimals?: number;
  distractorOffsets: readonly number[];
  explanation: string;
  rng: () => number;
}): QuizQuestion {
  const decimals = params.decimals ?? 0;
  const suffix = params.unit ? ` ${params.unit}` : '';
  const fmt = (val: number): string => {
    const fixed = decimals > 0 ? Number(val.toFixed(decimals)).toString() : Math.round(val).toString();
    return `${fixed}${suffix}`;
  };

  const correctStr = fmt(params.correctValue);
  const candidates: string[] = [];

  for (const offset of params.distractorOffsets) {
    candidates.push(fmt(params.correctValue + offset));
  }
  const extraSteps = [1, -1, 2, -2, 3, -3, 5, -5, 10, -10];
  for (const step of extraSteps) {
    const scaled = decimals > 0 ? step * Math.pow(10, -decimals) : step;
    candidates.push(fmt(params.correctValue + scaled));
  }

  const { options, correctIndex } = buildUniqueOptions(params.rng, correctStr, candidates);

  return {
    id: params.id,
    subject: params.subject,
    chapter: params.chapter,
    difficulty: params.difficulty,
    prompt: params.prompt,
    options,
    correctIndex,
    explanation: params.explanation,
  };
}
