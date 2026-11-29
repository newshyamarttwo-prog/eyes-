import { generateChemistryQuestion } from './chemistryGenerators';
import { generateMathQuestion } from './mathGenerators';
import { mulberry32 } from './prng';
import { generatePhysicsQuestion } from './physicsGenerators';
import type { Difficulty, QuizQuestion, Subject, SubjectFilter } from './types';

export const QUESTIONS_PER_SUBJECT = 4000;
export const TOTAL_QUESTIONS = QUESTIONS_PER_SUBJECT * 3; // 12,000 verified PCM questions

export const SUBJECT_META: Record<
  Subject,
  { label: string; count: number; chapters: readonly string[] }
> = {
  physics: {
    label: 'Physics',
    count: QUESTIONS_PER_SUBJECT,
    chapters: [
      'Electrostatics',
      'Capacitance',
      'Current Electricity',
      'Magnetism',
      'EMI & AC',
      'Electromagnetic Waves',
      'Ray & Wave Optics',
      'Dual Nature & Atoms',
      'Nuclei',
      'Semiconductors',
    ],
  },
  chemistry: {
    label: 'Chemistry',
    count: QUESTIONS_PER_SUBJECT,
    chapters: [
      'Solutions',
      'Electrochemistry',
      'Chemical Kinetics',
      'd & f-Block Elements',
      'Coordination Compounds',
      'Haloalkanes & Haloarenes',
      'Alcohols, Phenols & Ethers',
      'Aldehydes, Ketones & Acids',
      'Organic Chemistry',
      'Amines',
      'Biomolecules',
    ],
  },
  math: {
    label: 'Mathematics',
    count: QUESTIONS_PER_SUBJECT,
    chapters: [
      'Relations & Functions',
      'Inverse Trigonometry',
      'Matrices & Determinants',
      'Continuity & Differentiation',
      'Applications of Derivatives',
      'Integrals',
      'Differential Equations',
      'Vectors & 3D Geometry',
      'Linear Programming',
      'Probability',
    ],
  },
};

export function getQuestionById(globalId: number): QuizQuestion {
  const clamped = Math.max(1, Math.min(TOTAL_QUESTIONS, Math.floor(globalId)));
  if (clamped <= QUESTIONS_PER_SUBJECT) {
    return generatePhysicsQuestion(clamped, clamped - 1);
  }
  if (clamped <= QUESTIONS_PER_SUBJECT * 2) {
    return generateChemistryQuestion(clamped, clamped - QUESTIONS_PER_SUBJECT - 1);
  }
  return generateMathQuestion(clamped, clamped - QUESTIONS_PER_SUBJECT * 2 - 1);
}

export function getSubjectIdRange(subjectFilter: SubjectFilter): { minId: number; maxId: number } {
  switch (subjectFilter) {
    case 'physics':
      return { minId: 1, maxId: QUESTIONS_PER_SUBJECT };
    case 'chemistry':
      return { minId: QUESTIONS_PER_SUBJECT + 1, maxId: QUESTIONS_PER_SUBJECT * 2 };
    case 'math':
      return { minId: QUESTIONS_PER_SUBJECT * 2 + 1, maxId: TOTAL_QUESTIONS };
    default:
      return { minId: 1, maxId: TOTAL_QUESTIONS };
  }
}

export function pickQuizQuestionIds(params: {
  subjectFilter: SubjectFilter;
  difficultyFilter: 'All' | Difficulty;
  count: number;
  seed: number;
}): number[] {
  const { subjectFilter, difficultyFilter, count, seed } = params;
  const { minId, maxId } = getSubjectIdRange(subjectFilter);
  const rng = mulberry32(seed);
  const span = maxId - minId + 1;
  const picked: number[] = [];
  const used = new Set<number>();

  let attempts = 0;
  const maxAttempts = Math.max(count * 30, 500);

  while (picked.length < count && attempts < maxAttempts) {
    attempts += 1;
    const candidateId = minId + Math.floor(rng() * span);
    if (used.has(candidateId)) continue;

    if (difficultyFilter !== 'All') {
      const q = getQuestionById(candidateId);
      if (q.difficulty !== difficultyFilter) continue;
    }

    used.add(candidateId);
    picked.push(candidateId);
  }

  return picked;
}

export function browseQuestionsPage(params: {
  subjectFilter: SubjectFilter;
  chapterFilter: string;
  searchText: string;
  page: number;
  pageSize: number;
}): { items: QuizQuestion[]; totalMatching: number; totalPages: number } {
  const { subjectFilter, chapterFilter, searchText, page, pageSize } = params;
  const { minId, maxId } = getSubjectIdRange(subjectFilter);
  const trimmedSearch = searchText.trim().toLowerCase();

  // Direct numeric ID lookup (e.g. "#4812" or "4812")
  const numericMatch = trimmedSearch.match(/^#?(\d+)$/);
  if (numericMatch) {
    const id = Number(numericMatch[1]);
    if (id >= 1 && id <= TOTAL_QUESTIONS) {
      return { items: [getQuestionById(id)], totalMatching: 1, totalPages: 1 };
    }
  }

  // Fast direct-slice mode when no chapter/text filter is active
  if (chapterFilter === 'All' && !trimmedSearch) {
    const totalMatching = maxId - minId + 1;
    const totalPages = Math.max(1, Math.ceil(totalMatching / pageSize));
    const safePage = Math.max(1, Math.min(totalPages, page));
    const startId = minId + (safePage - 1) * pageSize;
    const endId = Math.min(maxId, startId + pageSize - 1);
    const items: QuizQuestion[] = [];
    for (let id = startId; id <= endId; id += 1) {
      items.push(getQuestionById(id));
    }
    return { items, totalMatching, totalPages };
  }

  // Filtered scan across active subject range (runs in a few ms even across 12k)
  const matches: QuizQuestion[] = [];
  for (let id = minId; id <= maxId; id += 1) {
    const q = getQuestionById(id);
    if (chapterFilter !== 'All' && q.chapter !== chapterFilter) continue;
    if (
      trimmedSearch &&
      !q.prompt.toLowerCase().includes(trimmedSearch) &&
      !q.chapter.toLowerCase().includes(trimmedSearch)
    ) {
      continue;
    }
    matches.push(q);
  }

  const totalMatching = matches.length;
  const totalPages = Math.max(1, Math.ceil(totalMatching / pageSize));
  const safePage = Math.max(1, Math.min(totalPages, page));
  const start = (safePage - 1) * pageSize;
  return {
    items: matches.slice(start, start + pageSize),
    totalMatching,
    totalPages,
  };
}
