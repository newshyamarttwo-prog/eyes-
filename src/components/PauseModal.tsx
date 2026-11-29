import React from 'react';
import { Home, Play, RotateCcw } from 'lucide-react';
import { formatTimerSeconds } from '../quiz/gameEngine';

interface PauseModalProps {
  score: number;
  answeredCount: number;
  totalQuestions: number;
  elapsedSeconds: number;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  score,
  answeredCount,
  totalQuestions,
  elapsedSeconds,
  onResume,
  onRestart,
  onMainMenu,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-6">
        <div className="space-y-1">
          <h2 id="pause-modal-title" className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Quiz Paused
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Resume whenever you are ready or start a fresh set.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Score</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {score}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Progress</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {answeredCount}/{totalQuestions}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Time</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatTimerSeconds(elapsedSeconds)}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Resume Quiz</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Restart Round</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
