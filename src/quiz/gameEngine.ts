import { getQuestionById, pickQuizQuestionIds } from './questionBank';
import type {
  AnsweredRecord,
  Difficulty,
  QuizMode,
  QuizQuestion,
  QuizSessionState,
  Subject,
  SubjectFilter,
} from './types';

export interface ModeConfig {
  id: QuizMode;
  label: string;
  questionCount: number;
  timeLimitSeconds: number | null; // null = untimed or open-ended
  subtitle: string;
}

export const QUIZ_MODES: Record<QuizMode, ModeConfig> = {
  sprint: {
    id: 'sprint',
    label: 'Quick Sprint',
    questionCount: 10,
    timeLimitSeconds: 300,
    subtitle: '10 questions · 5 min',
  },
  mock: {
    id: 'mock',
    label: 'Board Mock',
    questionCount: 25,
    timeLimitSeconds: 900,
    subtitle: '25 questions · 15 min',
  },
  endless: {
    id: 'endless',
    label: 'Endless Streak',
    questionCount: 50,
    timeLimitSeconds: null,
    subtitle: '50-question streak run',
  },
  practice: {
    id: 'practice',
    label: 'Practice Mode',
    questionCount: 15,
    timeLimitSeconds: null,
    subtitle: '15 questions · Untimed',
  },
};

export function getDifficultyMultiplier(difficulty: Difficulty): number {
  switch (difficulty) {
    case 'Competitive':
      return 15;
    case 'Standard':
      return 12;
    default:
      return 10;
  }
}

export function calculateAnswerPoints(params: {
  isCorrect: boolean;
  nextStreak: number;
  difficulty: Difficulty;
  mode: QuizMode;
}): number {
  if (!params.isCorrect) return 0;
  const base = getDifficultyMultiplier(params.difficulty);
  const streakBonus = Math.min(20, Math.max(0, params.nextStreak - 1) * 2);
  const modeBonus = params.mode === 'sprint' || params.mode === 'mock' ? 2 : 0;
  return base + streakBonus + modeBonus;
}

export function createQuizSession(params: {
  subjectFilter: SubjectFilter;
  difficultyFilter: 'All' | Difficulty;
  mode: QuizMode;
  seed?: number;
  startingQuestionId?: number;
  nowMs?: number;
}): QuizSessionState {
  const config = QUIZ_MODES[params.mode];
  const seed = params.seed ?? Math.floor(Math.random() * 0x7fffffff);
  let questionIds = pickQuizQuestionIds({
    subjectFilter: params.subjectFilter,
    difficultyFilter: params.difficultyFilter,
    count: config.questionCount,
    seed,
  });

  if (params.startingQuestionId !== undefined) {
    const filtered = questionIds.filter((id) => id !== params.startingQuestionId);
    questionIds = [params.startingQuestionId, ...filtered].slice(0, config.questionCount);
  }

  if (questionIds.length === 0) {
    questionIds = [1];
  }

  return {
    subjectFilter: params.subjectFilter,
    difficultyFilter: params.difficultyFilter,
    mode: params.mode,
    questionIds,
    currentIndex: 0,
    currentQuestion: getQuestionById(questionIds[0]),
    selectedIndex: null,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correctCount: 0,
    answeredCount: 0,
    physicsCorrect: 0,
    chemistryCorrect: 0,
    mathCorrect: 0,
    history: [],
    startedAtMs: params.nowMs ?? Date.now(),
    elapsedSeconds: 0,
  };
}

export function submitSessionAnswer(
  state: QuizSessionState,
  optionIndex: number,
): { nextState: QuizSessionState; isCorrect: boolean; pointsEarned: number } {
  if (state.selectedIndex !== null) {
    const prev = state.history[state.history.length - 1];
    return {
      nextState: state,
      isCorrect: prev?.isCorrect ?? false,
      pointsEarned: prev?.pointsEarned ?? 0,
    };
  }

  const question = state.currentQuestion;
  const isCorrect = optionIndex === question.correctIndex;
  const nextStreak = isCorrect ? state.streak + 1 : 0;
  const bestStreak = Math.max(state.bestStreak, nextStreak);
  const pointsEarned = calculateAnswerPoints({
    isCorrect,
    nextStreak,
    difficulty: question.difficulty,
    mode: state.mode,
  });

  const record: AnsweredRecord = {
    question,
    selectedIndex: optionIndex,
    isCorrect,
    pointsEarned,
  };

  const subjectDelta = (target: Subject) =>
    isCorrect && question.subject === target ? 1 : 0;

  return {
    isCorrect,
    pointsEarned,
    nextState: {
      ...state,
      selectedIndex: optionIndex,
      score: state.score + pointsEarned,
      streak: nextStreak,
      bestStreak,
      correctCount: state.correctCount + (isCorrect ? 1 : 0),
      answeredCount: state.answeredCount + 1,
      physicsCorrect: state.physicsCorrect + subjectDelta('physics'),
      chemistryCorrect: state.chemistryCorrect + subjectDelta('chemistry'),
      mathCorrect: state.mathCorrect + subjectDelta('math'),
      history: [...state.history, record],
    },
  };
}

export function advanceSessionQuestion(state: QuizSessionState): {
  nextState: QuizSessionState;
  completed: boolean;
} {
  const nextIndex = state.currentIndex + 1;
  if (nextIndex >= state.questionIds.length) {
    return { nextState: state, completed: true };
  }

  return {
    completed: false,
    nextState: {
      ...state,
      currentIndex: nextIndex,
      currentQuestion: getQuestionById(state.questionIds[nextIndex]),
      selectedIndex: null,
    },
  };
}

export function computeAccuracyPercent(correctCount: number, answeredCount: number): number {
  if (answeredCount <= 0) return 0;
  return Math.round((correctCount / answeredCount) * 100);
}

export function formatTimerSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getSubjectCountsInHistory(history: AnsweredRecord[]): Record<
  Subject,
  { total: number; correct: number }
> {
  const stats: Record<Subject, { total: number; correct: number }> = {
    physics: { total: 0, correct: 0 },
    chemistry: { total: 0, correct: 0 },
    math: { total: 0, correct: 0 },
  };
  for (const item of history) {
    stats[item.question.subject].total += 1;
    if (item.isCorrect) {
      stats[item.question.subject].correct += 1;
    }
  }
  return stats;
}

// Gentle Web Audio API chime synthesizer (safe no-op if muted or AudioContext unavailable)
let sharedAudioCtx: AudioContext | null = null;

export function playFeedbackTone(kind: 'correct' | 'wrong' | 'finish', muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return;

  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }

    const now = sharedAudioCtx.currentTime;
    const notes =
      kind === 'correct'
        ? [523.25, 659.25]
        : kind === 'finish'
          ? [523.25, 659.25, 783.99]
          : [261.63, 220];

    notes.forEach((freq, idx) => {
      if (!sharedAudioCtx) return;
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = kind === 'wrong' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      gain.gain.setValueAtTime(0.001, now + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.065 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.16);
      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.18);
    });
  } catch {
    // Ignore audio context autoplay/permission blocks cleanly
  }
}

export function isValidQuestion(q: QuizQuestion): boolean {
  if (!q.prompt.trim() || !q.explanation.trim()) return false;
  if (q.options.length !== 4) return false;
  if (q.correctIndex < 0 || q.correctIndex > 3) return false;
  const unique = new Set(q.options.map((opt) => opt.trim()));
  if (unique.size !== 4) return false;
  for (const opt of q.options) {
    if (!opt.trim() || /\b(NaN|undefined|Infinity)\b/.test(opt)) return false;
  }
  if (/\b(NaN|undefined|Infinity)\b/.test(q.prompt) || /\b(NaN|undefined|Infinity)\b/.test(q.explanation)) {
    return false;
  }
  return true;
}
