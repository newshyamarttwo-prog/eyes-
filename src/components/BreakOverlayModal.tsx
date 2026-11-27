import React, { useEffect, useState } from 'react';
import { Check, Eye, X } from 'lucide-react';
import { formatCountdown } from '../utils/eyecare';

interface BreakOverlayModalProps {
  open: boolean;
  durationSeconds: number;
  onComplete: () => void;
  onSkip: () => void;
}

export const BreakOverlayModal: React.FC<BreakOverlayModalProps> = ({
  open,
  durationSeconds,
  onComplete,
  onSkip,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(durationSeconds);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          onComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, durationSeconds, onComplete]);

  if (!open) return null;

  const progress =
    durationSeconds > 0 ? (durationSeconds - secondsLeft) / durationSeconds : 1;
  const circumference = 2 * Math.PI * 54;
  const strokeOffset = circumference * (1 - progress);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="break-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
    >
      <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-6">
        <div className="flex justify-center">
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                className="text-slate-200 dark:text-slate-800"
              />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="text-amber-600 transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <Eye className="w-5 h-5 text-amber-600 mb-1" aria-hidden="true" />
              <span
                data-testid="break-modal-countdown"
                className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100"
              >
                {formatCountdown(secondsLeft)}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h2
            id="break-modal-title"
            className="text-xl font-bold text-slate-900 dark:text-slate-100"
          >
            Look 20 Feet Away
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Let your eye muscles relax by focusing on a distant window, tree, or wall across the room until the timer finishes.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onSkip}
            className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Skip Break</span>
          </button>
          <button
            type="button"
            onClick={onComplete}
            className="px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium transition-colors flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Complete Break</span>
          </button>
        </div>
      </div>
    </div>
  );
};
