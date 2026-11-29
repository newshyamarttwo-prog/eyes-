import React from 'react';
import { BookOpen, LogIn, LogOut, Moon, Play, Sun, Trophy } from 'lucide-react';
import { QUIZ_MODES } from '../quiz/gameEngine';
import { QUESTIONS_PER_SUBJECT, TOTAL_QUESTIONS } from '../quiz/questionBank';
import type {
  Difficulty,
  QuizMode,
  QuizSessionSummary,
  QuizUserStats,
  SubjectFilter,
} from '../quiz/types';

interface TitleScreenProps {
  subjectFilter: SubjectFilter;
  difficultyFilter: 'All' | Difficulty;
  mode: QuizMode;
  onSubjectChange: (subject: SubjectFilter) => void;
  onDifficultyChange: (difficulty: 'All' | Difficulty) => void;
  onModeChange: (mode: QuizMode) => void;
  onStartQuiz: () => void;
  onOpenBank: () => void;
  stats: QuizUserStats;
  recentSessions: QuizSessionSummary[];
  userEmail: string | null;
  authBusy: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const SUBJECT_OPTIONS: Array<{ id: SubjectFilter; label: string; count: number }> = [
  { id: 'all', label: 'All PCM', count: TOTAL_QUESTIONS },
  { id: 'physics', label: 'Physics', count: QUESTIONS_PER_SUBJECT },
  { id: 'chemistry', label: 'Chemistry', count: QUESTIONS_PER_SUBJECT },
  { id: 'math', label: 'Mathematics', count: QUESTIONS_PER_SUBJECT },
];

const DIFFICULTY_OPTIONS: Array<'All' | Difficulty> = ['All', 'Board', 'Standard', 'Competitive'];

const MODE_LIST: QuizMode[] = ['sprint', 'mock', 'endless', 'practice'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  subjectFilter,
  difficultyFilter,
  mode,
  onSubjectChange,
  onDifficultyChange,
  onModeChange,
  onStartQuiz,
  onOpenBank,
  stats,
  recentSessions,
  userEmail,
  authBusy,
  authError,
  onSignIn,
  onSignOut,
  darkMode,
  onToggleDarkMode,
}) => {
  const accuracy =
    stats.totalAnswered > 0 ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      {/* Compact Utility Strip */}
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-5 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <svg
            viewBox="0 0 40 40"
            className="w-9 h-9 shrink-0 text-blue-600 dark:text-blue-400"
            aria-hidden="true"
          >
            <rect
              x="2"
              y="2"
              width="36"
              height="36"
              rx="10"
              fill="currentColor"
              fillOpacity="0.1"
              stroke="currentColor"
              strokeWidth="1.75"
            />
            <ellipse
              cx="20"
              cy="20"
              rx="11"
              ry="4.5"
              transform="rotate(-30 20 20)"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <ellipse
              cx="20"
              cy="20"
              rx="11"
              ry="4.5"
              transform="rotate(30 20 20)"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle cx="20" cy="20" r="2.4" fill="currentColor" />
          </svg>
          <span className="hidden min-[430px]:inline font-semibold text-base tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            PCM Arena 12
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenBank}
            aria-label="Browse 12,000 question bank"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">12k Bank</span>
            <span className="hidden sm:inline">Browse 12,000 Bank</span>
          </button>

          {userEmail ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              aria-label={`Sign out ${userEmail}`}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline max-w-[140px] truncate">{stats.displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Save via Google</span>
              <span className="sm:hidden">Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {authError && (
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-2">
          <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg px-3 py-2">
            Cloud sync notice: {authError} (Progress continues saving locally on this device.)
          </p>
        </div>
      )}

      {/* Main Arena Stage */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-10 flex flex-col justify-center gap-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Hero & Emblem */}
          <div className="lg:col-span-5 space-y-6 pt-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              <span className="font-mono tabular-nums font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
                12,000 Questions
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Physics 4,000</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Chemistry 4,000</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Math 4,000</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              Class 12 Physics, Chemistry &amp; Math Quiz
            </h1>

            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">
              Solve NCERT Board and JEE-style numericals and conceptual problems across 31 Class 12
              chapters with instant step-by-step derivations.
            </p>

            {/* Bespoke Academic SVG Crest */}
            <div className="pt-2">
              <svg
                viewBox="0 0 360 112"
                className="w-full max-w-sm h-auto text-slate-800 dark:text-slate-200"
                aria-label="Class 12 Physics, Chemistry, and Mathematics diagram emblem"
              >
                <rect
                  x="1"
                  y="1"
                  width="358"
                  height="110"
                  rx="14"
                  className="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="1.5"
                />
                {/* Physics Orbit */}
                <g transform="translate(64, 56)" className="text-blue-600 dark:text-blue-400">
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="28"
                    ry="11"
                    transform="rotate(-28)"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="28"
                    ry="11"
                    transform="rotate(28)"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <circle cx="0" cy="0" r="4" fill="currentColor" />
                  <text
                    x="0"
                    y="38"
                    textAnchor="middle"
                    className="fill-slate-600 dark:fill-slate-400 text-[10px] font-medium"
                  >
                    Physics
                  </text>
                </g>
                {/* Chemistry Benzene Ring */}
                <g transform="translate(180, 54)" className="text-teal-600 dark:text-teal-400">
                  <polygon
                    points="0,-24 21,-12 21,12 0,24 -21,12 -21,-12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <circle cx="0" cy="0" r="11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" />
                  <text
                    x="0"
                    y="40"
                    textAnchor="middle"
                    className="fill-slate-600 dark:fill-slate-400 text-[10px] font-medium"
                  >
                    Chemistry
                  </text>
                </g>
                {/* Math Calculus Curve */}
                <g transform="translate(296, 56)" className="text-amber-600 dark:text-amber-400">
                  <line x1="-26" y1="18" x2="26" y2="18" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
                  <line x1="-18" y1="-22" x2="-18" y2="22" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
                  <path
                    d="M -22 14 Q -4 -22 12 2 T 24 -16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <text
                    x="0"
                    y="38"
                    textAnchor="middle"
                    className="fill-slate-600 dark:fill-slate-400 text-[10px] font-medium"
                  >
                    Mathematics
                  </text>
                </g>
              </svg>
            </div>
          </div>

          {/* Right Match Setup Panel */}
          <section
            aria-label="Quiz Setup"
            className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            {/* Subject Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  1. Choose Subject
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {subjectFilter === 'all' ? '12,000' : '4,000'} questions active
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SUBJECT_OPTIONS.map((opt) => {
                  const active = subjectFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSubjectChange(opt.id)}
                      aria-pressed={active}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-colors ${
                        active
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="text-sm font-semibold whitespace-nowrap">{opt.label}</div>
                      <div
                        className={`text-xs font-mono tabular-nums ${
                          active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {opt.count.toLocaleString()}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Game Mode Selector */}
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                2. Select Game Mode
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MODE_LIST.map((modeId) => {
                  const m = QUIZ_MODES[modeId];
                  const active = mode === modeId;
                  return (
                    <button
                      key={modeId}
                      type="button"
                      onClick={() => onModeChange(modeId)}
                      aria-pressed={active}
                      className={`px-4 py-3 rounded-xl border text-left transition-colors ${
                        active
                          ? 'bg-slate-900 dark:bg-slate-100 border-slate-900 dark:border-slate-100 text-white dark:text-slate-900'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="text-sm font-semibold">{m.label}</div>
                      <div
                        className={`text-xs mt-0.5 ${
                          active ? 'text-slate-300 dark:text-slate-600' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {m.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Filter */}
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                3. Difficulty Level
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                {DIFFICULTY_OPTIONS.map((diff) => {
                  const active = difficultyFilter === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => onDifficultyChange(diff)}
                      aria-pressed={active}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {diff === 'All' ? 'All Levels' : diff}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Start Action */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={onStartQuiz}
                className="flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-base font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                <span>Start Quiz</span>
              </button>
            </div>
          </section>
        </div>

        {/* Player Progress & Recent Sessions Strip */}
        <section
          aria-label="Your Study Progress"
          className="border-t border-slate-200 dark:border-slate-800 pt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Best Score</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {stats.bestScore}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Best Streak</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {stats.bestStreak}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Solved</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {stats.totalCorrect} / {stats.totalAnswered}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {accuracy}%
              </div>
            </div>
          </div>

          {recentSessions.length > 0 ? (
            <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                Last run: <strong className="font-mono tabular-nums">{recentSessions[0].score} pts</strong> ·{' '}
                {recentSessions[0].correctCount}/{recentSessions[0].totalQuestions} correct
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Enter or Space to start · Keys 1–4 answer · P pause · M mute
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
