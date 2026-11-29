import React from 'react';
import { ArrowRight, CheckCircle2, Pause, Volume2, VolumeX, XCircle } from 'lucide-react';
import { QUIZ_MODES, formatTimerSeconds } from '../quiz/gameEngine';
import { SUBJECT_META } from '../quiz/questionBank';
import type { QuizSessionState } from '../quiz/types';

interface QuizHudScreenProps {
  session: QuizSessionState;
  remainingSeconds: number | null;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onSelectOption: (index: number) => void;
  onNextQuestion: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuizHudScreen: React.FC<QuizHudScreenProps> = ({
  session,
  remainingSeconds,
  muted,
  onToggleMute,
  onPause,
  onSelectOption,
  onNextQuestion,
}) => {
  const { currentQuestion, selectedIndex, currentIndex, questionIds, score, streak } = session;
  const totalCount = questionIds.length;
  const hasAnswered = selectedIndex !== null;
  const isCorrect = selectedIndex === currentQuestion.correctIndex;
  const modeInfo = QUIZ_MODES[session.mode];
  const progressPercent = Math.round(((currentIndex + (hasAnswered ? 1 : 0)) / totalCount) * 100);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      {/* Compact Perimeter HUD Strip */}
      <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-none">
                {modeInfo.label}
              </div>
              <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                Q {currentIndex + 1} / {totalCount}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5 sm:gap-8">
            <div className="text-right">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-none">
                Score
              </div>
              <div
                data-testid="hud-score"
                className="text-base sm:text-xl font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1"
              >
                {score}
              </div>
            </div>

            <div className="text-right">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-none">
                Streak
              </div>
              <div
                data-testid="hud-streak"
                className="text-base sm:text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1"
              >
                {streak}
              </div>
            </div>

            <div className="text-right hidden sm:block">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-none">
                {remainingSeconds !== null ? 'Time Left' : 'Elapsed'}
              </div>
              <div className="text-base sm:text-xl font-bold font-mono tabular-nums text-slate-800 dark:text-slate-200 mt-1">
                {remainingSeconds !== null
                  ? formatTimerSeconds(remainingSeconds)
                  : formatTimerSeconds(session.elapsedSeconds)}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={muted ? 'Unmute sound effects [M]' : 'Mute sound effects [M]'}
                className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                {muted ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                aria-label="Pause quiz [P]"
                className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <Pause className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        {/* Thin Progress Track */}
        <div className="w-full h-1 bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full bg-blue-600 dark:bg-blue-500 transition-[width] duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Active Question Stage */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center">
        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
              #{currentQuestion.id}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              {SUBJECT_META[currentQuestion.subject].label}
            </span>
            <span aria-hidden="true">·</span>
            <span>{currentQuestion.chapter}</span>
            <span aria-hidden="true">·</span>
            <span>{currentQuestion.difficulty}</span>
          </div>

          {/* Question Stem */}
          <h1 className="text-lg sm:text-2xl font-semibold leading-snug text-slate-900 dark:text-slate-50">
            {currentQuestion.prompt}
          </h1>

          {/* 4 Answer Options */}
          <div className="grid grid-cols-1 gap-3" role="group" aria-label="Answer choices">
            {currentQuestion.options.map((optionText, idx) => {
              const isSelected = selectedIndex === idx;
              const isAnswerKey = idx === currentQuestion.correctIndex;

              let buttonStyle =
                'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-blue-50/40 dark:hover:bg-blue-950/30';

              if (hasAnswered) {
                if (isAnswerKey) {
                  buttonStyle =
                    'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 dark:border-emerald-500 text-emerald-950 dark:text-emerald-100';
                } else if (isSelected && !isCorrect) {
                  buttonStyle =
                    'bg-rose-50 dark:bg-rose-950/60 border-rose-500 dark:border-rose-500 text-rose-950 dark:text-rose-100';
                } else {
                  buttonStyle =
                    'bg-slate-50/60 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 opacity-75';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-${idx}`}
                  type="button"
                  disabled={hasAnswered}
                  onClick={() => onSelectOption(idx)}
                  className={`w-full min-h-[54px] px-4 py-3.5 rounded-xl border text-left flex items-center justify-between gap-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${buttonStyle}`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg border border-current/25 flex items-center justify-center text-xs font-mono font-semibold shrink-0">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-sm sm:text-base font-medium leading-snug">
                      {optionText}
                    </span>
                  </div>

                  {hasAnswered && isAnswerKey && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0 whitespace-nowrap">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Correct</span>
                    </span>
                  )}

                  {hasAnswered && isSelected && !isCorrect && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 shrink-0 whitespace-nowrap">
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Incorrect</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Step-by-Step Solution & Next Button */}
          {hasAnswered ? (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {isCorrect ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Correct Answer</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-300">
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>
                        Incorrect — Option {OPTION_LETTERS[currentQuestion.correctIndex]} is right
                      </span>
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {currentQuestion.explanation}
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onNextQuestion}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
                >
                  <span>{currentIndex + 1 >= totalCount ? 'View Results' : 'Next Question'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-1 text-xs text-slate-500 dark:text-slate-400">
              Press keys 1–4 or click an option · P to pause · M to mute
            </div>
          )}
        </article>
      </main>
    </div>
  );
};
