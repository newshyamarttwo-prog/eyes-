export type Subject = 'physics' | 'chemistry' | 'math';
export type SubjectFilter = 'all' | Subject;
export type Difficulty = 'Board' | 'Standard' | 'Competitive';
export type QuizMode = 'sprint' | 'mock' | 'endless' | 'practice';
export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover' | 'bank';

export interface QuizQuestion {
  id: number; // 1..12000
  subject: Subject;
  chapter: string;
  difficulty: Difficulty;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface AnsweredRecord {
  question: QuizQuestion;
  selectedIndex: number;
  isCorrect: boolean;
  pointsEarned: number;
}

export interface QuizSessionState {
  subjectFilter: SubjectFilter;
  difficultyFilter: 'All' | Difficulty;
  mode: QuizMode;
  questionIds: number[];
  currentIndex: number;
  currentQuestion: QuizQuestion;
  selectedIndex: number | null;
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  answeredCount: number;
  physicsCorrect: number;
  chemistryCorrect: number;
  mathCorrect: number;
  history: AnsweredRecord[];
  startedAtMs: number;
  elapsedSeconds: number;
}

export interface QuizUserStats {
  displayName: string;
  totalAnswered: number;
  totalCorrect: number;
  bestScore: number;
  bestStreak: number;
  physicsCorrect: number;
  chemistryCorrect: number;
  mathCorrect: number;
}

export interface QuizSessionSummary {
  id: string;
  userId: string;
  subject: SubjectFilter;
  mode: QuizMode;
  totalQuestions: number;
  correctCount: number;
  score: number;
  bestStreak: number;
  durationSeconds: number;
  createdAtMs: number;
}
