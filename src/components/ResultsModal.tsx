import React, { useState } from 'react';
import { CheckCircle2, Home, RotateCcw, Trophy, XCircle } from 'lucide-react';
import {
  computeAccuracyPercent,
  formatTimerSeconds,
  getSubjectCountsInHistory,
} from '../quiz/gameEngine';
import { SUBJECT_META } from '../quiz/questionBank';
import type { QuizSessionState, Subject } from '../quiz/types';

interface ResultsModalProps {
  session: QuizSessionState;
  bestScore: number;
  savingCloud: boolean;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

const SUBJECT_ORDER: Subject[] = ['physics', 'chemistry', 'math'];

export const ResultsModal: React.FC<ResultsModalProps> = ({
  session,
  bestScore,
  savingCloud,
  onPlayAgain,
  onMainMenu,
}) => {
  const [showReview, setShowReview] = useState(false);
  const accuracy = computeAccuracyPercent(session.correctCount, session.answeredCount);
  const breakdown = getSubjectCountsInHistory(session.history);
  const mistakes = session.history.filter((h) => !h.isCorrect);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>Round Complete</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
              Final Scoreboard
            </h1>
          </div>

          {savingCloud && (
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Saving progress...
            </span>
          )}
        </div>

        {/* Core Mastery Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Final Score</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400">
              {session.score}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {accuracy}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Best Streak</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {session.bestStreak}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Time / Best</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {formatTimerSeconds(session.elapsedSeconds)} · {Math.max(bestScore, session.score)}
            </div>
          </div>
        </div>

        {/* Subject Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SUBJECT_ORDER.map((subj) => {
            const stat = breakdown[subj];
            return (
              <div
                key={subj}
                className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
              >
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {SUBJECT_META[subj].label}
                </span>
                <span className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {stat.correct}/{stat.total}
                </span>
              </div>
            );
          })}
        </div>

        {/* Optional Answer Review */}
        {session.history.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">
                {mistakes.length === 0
                  ? 'Zero mistakes in this round.'
                  : `${mistakes.length} question${mistakes.length === 1 ? '' : 's'} to review`}
              </span>
              <button
                type="button"
                onClick={() => setShowReview((prev) => !prev)}
                className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                {showReview ? 'Hide Solutions' : 'Review Answers'}
              </button>
            </div>

            {showReview && (
              <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                {session.history.map((item) => (
                  <div
                    key={item.question.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        #{item.question.id} · {item.question.chapter}
                      </span>
                      {item.isCorrect ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Correct</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-300">
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Incorrect</span>
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.question.prompt}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Answer: <strong>{item.question.options[item.question.correctIndex]}</strong> —{' '}
                      {item.question.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Primary Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
