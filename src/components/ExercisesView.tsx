import React, { useEffect, useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw } from 'lucide-react';
import {
  EYE_EXERCISES,
  formatCountdown,
  type EyeExercise,
} from '../utils/eyecare';

interface ExercisesViewProps {
  onCompleteExercise: (exercise: EyeExercise) => void;
}

export const ExercisesView: React.FC<ExercisesViewProps> = ({ onCompleteExercise }) => {
  const [selectedId, setSelectedId] = useState<string>(EYE_EXERCISES[0].id);
  const selected = EYE_EXERCISES.find((ex) => ex.id === selectedId) ?? EYE_EXERCISES[0];

  const [secondsLeft, setSecondsLeft] = useState<number>(selected.durationSeconds);
  const [running, setRunning] = useState<boolean>(false);
  const [completedBanner, setCompletedBanner] = useState<string | null>(null);
  const [phaseTick, setPhaseTick] = useState<number>(0);

  useEffect(() => {
    setSecondsLeft(selected.durationSeconds);
    setRunning(false);
    setPhaseTick(0);
  }, [selected.id, selected.durationSeconds]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setPhaseTick((t) => t + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          onCompleteExercise(selected);
          setCompletedBanner(`Logged "${selected.title}" (${selected.durationSeconds}s) to Insights.`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, selected, onCompleteExercise]);

  const elapsed = selected.durationSeconds - secondsLeft;
  const progressPercent =
    selected.durationSeconds === 0
      ? 0
      : Math.round((elapsed / selected.durationSeconds) * 100);

  const activeStepIndex = Math.min(
    selected.steps.length - 1,
    Math.floor((elapsed / Math.max(1, selected.durationSeconds)) * selected.steps.length)
  );

  // Compute smooth compositor-only visual cue position based on exercise mode
  const angle = (phaseTick * 0.65) % (Math.PI * 2);
  const orbX = selected.motionMode === 'figure8' ? Math.sin(angle) * 68 : 0;
  const orbY = selected.motionMode === 'figure8' ? Math.sin(angle * 2) * 28 : 0;
  const ringScale =
    selected.motionMode === 'blink'
      ? phaseTick % 3 === 0
        ? 0.68
        : 1
      : selected.motionMode === 'nearfar'
      ? phaseTick % 6 < 3
        ? 1.18
        : 0.72
      : phaseTick % 4 < 2
      ? 1.08
      : 0.94;

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Guided Eye Relaxation Exercises
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Short, gentle routines to ease focusing fatigue, lubricate dry eyes, and release tension after heavy reading sessions.
        </p>
      </div>

      {completedBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-900 dark:text-emerald-200"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{completedBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setCompletedBanner(null)}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.3fr] gap-8 items-start">
        {/* Exercise Selector */}
        <div className="space-y-3" role="tablist" aria-label="Eye Relaxation Routines">
          {EYE_EXERCISES.map((ex) => {
            const isSelected = ex.id === selected.id;
            return (
              <button
                key={ex.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setCompletedBanner(null);
                  setSelectedId(ex.id);
                }}
                className={`w-full text-left p-4 rounded-xl border transition-colors ${
                  isSelected
                    ? 'bg-white dark:bg-slate-900 border-amber-500'
                    : 'bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {ex.title}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {ex.durationSeconds}s
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {ex.targetFocus}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Guided Stage */}
        <section
          aria-label="Guided Exercise Stage"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {selected.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                {selected.description}
              </p>
            </div>
            <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatCountdown(secondsLeft)}
            </div>
          </div>

          {/* Visual Focal Canvas */}
          <div className="relative h-52 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden">
            {/* Subtle guide track for Figure-8 */}
            {selected.motionMode === 'figure8' && (
              <svg
                className="absolute inset-0 w-full h-full opacity-25"
                viewBox="0 0 240 120"
                aria-hidden="true"
              >
                <path
                  d="M 120 60 C 155 20, 200 20, 200 60 C 200 100, 155 100, 120 60 C 85 20, 40 20, 40 60 C 40 100, 85 100, 120 60 Z"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              </svg>
            )}

            <div
              className="w-16 h-16 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center transition-transform duration-700 ease-out"
              style={{
                transform: `translate3d(${orbX}px, ${orbY}px, 0) scale(${ringScale})`,
              }}
            >
              <div className="w-4 h-4 rounded-full bg-amber-400" />
            </div>

            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-slate-300 font-mono tabular-nums">
              <span>
                {running
                  ? selected.motionMode === 'nearfar'
                    ? phaseTick % 6 < 3
                      ? 'Focus: NEAR (25 cm)'
                      : 'Focus: FAR (20 ft)'
                    : selected.motionMode === 'blink'
                    ? phaseTick % 3 === 0
                      ? 'Close eyelids softly'
                      : 'Relax & open'
                    : 'Breathe slowly'
                  : 'Press Start Routine to begin'}
              </span>
              <span>{progressPercent}%</span>
            </div>
          </div>

          {/* Step List */}
          <ol className="space-y-2.5">
            {selected.steps.map((step, idx) => {
              const isCurrent = running && idx === activeStepIndex;
              return (
                <li
                  key={step}
                  className={`flex items-start gap-3 p-3 rounded-xl text-sm border transition-colors ${
                    isCurrent
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-slate-900 dark:text-slate-100'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span className="font-mono tabular-nums text-xs font-semibold pt-0.5 text-amber-700 dark:text-amber-400">
                    0{idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (secondsLeft === 0) setSecondsLeft(selected.durationSeconds);
                  setCompletedBanner(null);
                  setRunning((r) => !r);
                }}
                className="px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                {running ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pause Routine</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Start Routine</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(selected.durationSeconds);
                  setPhaseTick(0);
                }}
                aria-label="Reset exercise timer"
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(selected.durationSeconds);
                onCompleteExercise(selected);
                setCompletedBanner(
                  `Logged "${selected.title}" (${selected.durationSeconds}s) to Insights.`
                );
              }}
              className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Mark Completed &amp; Log
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
