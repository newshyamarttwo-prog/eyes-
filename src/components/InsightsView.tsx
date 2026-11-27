import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  computeSevenDayBreakdown,
  computeUsageMetrics,
  validateCheckinInput,
  type ActivityLogEntry,
  type ActivityLogType,
} from '../utils/eyecare';

interface InsightsViewProps {
  logs: ActivityLogEntry[];
  loading: boolean;
  currentKelvin: number;
  onAddCheckin: (title: string, notes: string) => void;
  onDeleteLog: (logId: string) => void;
}

type LogFilter = 'all' | 'breaks' | 'exercises' | 'checkins';

const TYPE_LABELS: Record<ActivityLogType, string> = {
  break_completed: 'Break Completed',
  break_skipped: 'Break Skipped',
  exercise_completed: 'Eye Exercise',
  manual_checkin: 'Comfort Check-In',
};

export const InsightsView: React.FC<InsightsViewProps> = ({
  logs,
  loading,
  currentKelvin,
  onAddCheckin,
  onDeleteLog,
}) => {
  const [filter, setFilter] = useState<LogFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const metrics = useMemo(() => computeUsageMetrics(logs), [logs]);
  const weekly = useMemo(() => computeSevenDayBreakdown(logs), [logs]);
  const maxDailyCount = Math.max(
    1,
    ...weekly.map((d) => d.breaksCount + d.exercisesCount)
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      if (
        filter === 'breaks' &&
        entry.type !== 'break_completed' &&
        entry.type !== 'break_skipped'
      ) {
        return false;
      }
      if (filter === 'exercises' && entry.type !== 'exercise_completed') {
        return false;
      }
      if (filter === 'checkins' && entry.type !== 'manual_checkin') {
        return false;
      }
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.notes.toLowerCase().includes(q) ||
        TYPE_LABELS[entry.type].toLowerCase().includes(q)
      );
    });
  }, [logs, filter, searchQuery]);

  const handleSubmitCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCheckinInput(titleInput, notesInput);
    if (!validation.valid) {
      setFormError(validation.error);
      return;
    }
    setFormError(null);
    onAddCheckin(validation.cleanTitle, validation.cleanNotes);
    setTitleInput('');
    setNotesInput('');
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Privacy-Friendly Usage Insights
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Track break adherence, guided relaxation sessions, and screen warmth habits without collecting third-party telemetry.
        </p>
      </div>

      {/* 4-column KPI strip */}
      <section aria-label="Eye Care Summary Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Breaks Completed
          </div>
          <div
            data-testid="kpi-breaks-completed"
            className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100"
          >
            {metrics.breaksCompleted}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {metrics.breaksSkipped} skipped
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Break Adherence
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.adherencePercent}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            20-20-20 completion ratio
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Exercise Time
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.exerciseMinutes} min
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Relaxation sessions logged
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Warmth
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.averageKelvin}K
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Current: {currentKelvin}K
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-8 items-start">
        {/* 7-Day Activity Chart */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                7-Day Protection Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Completed breaks and eye exercises per day
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span>Amber: Breaks</span>
              <span>Teal: Exercises</span>
            </div>
          </div>

          <div className="pt-2">
            <div className="grid grid-cols-7 gap-3 items-end h-40">
              {weekly.map((day) => {
                const breaksHeight = Math.round((day.breaksCount / maxDailyCount) * 100);
                const exHeight = Math.round((day.exercisesCount / maxDailyCount) * 100);
                const total = day.breaksCount + day.exercisesCount;
                return (
                  <div
                    key={day.dateKey}
                    className="flex flex-col items-center justify-end h-full gap-2"
                  >
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {total}
                    </span>
                    <div className="w-full max-w-[36px] flex flex-col justify-end gap-0.5 h-24 bg-slate-100 dark:bg-slate-950 rounded-md overflow-hidden p-1">
                      {day.exercisesCount > 0 && (
                        <div
                          className="w-full rounded-sm bg-teal-600"
                          style={{ height: `${Math.max(14, exHeight)}%` }}
                          title={`${day.exercisesCount} exercises`}
                        />
                      )}
                      {day.breaksCount > 0 && (
                        <div
                          className="w-full rounded-sm bg-amber-500"
                          style={{ height: `${Math.max(14, breaksHeight)}%` }}
                          title={`${day.breaksCount} breaks`}
                        />
                      )}
                    </div>
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Log Comfort Check-in Form */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Log Eye Comfort Check-In
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Save a personal comfort note to your local storage and synced Firebase journal.
            </p>
          </div>

          <form onSubmit={handleSubmitCheckin} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="checkin-title"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Check-In Title
              </label>
              <input
                id="checkin-title"
                type="text"
                maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
                value={titleInput}
                onChange={(e) => {
                  setTitleInput(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="e.g. Late-night reading felt comfortable"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="checkin-notes"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Notes (Optional)
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {notesInput.length}/{BLUEPRINT_LIMITS.NOTES_MAX}
                </span>
              </div>
              <textarea
                id="checkin-notes"
                rows={2}
                maxLength={BLUEPRINT_LIMITS.NOTES_MAX}
                value={notesInput}
                onChange={(e) => {
                  setNotesInput(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="How do your eyes feel at the current warmth setting?"
                className="w-full px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 resize-none"
              />
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Save Check-In</span>
            </button>
          </form>
        </section>
      </div>

      {/* Activity Log Table/List */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg self-start">
            {(
              [
                ['all', 'All'],
                ['breaks', 'Breaks'],
                ['exercises', 'Exercises'],
                ['checkins', 'Check-Ins'],
              ] as Array<[LogFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter === key
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search eye care activity logs"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search activity logs..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading activity logs">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
              />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No matching eye care entries
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Complete a 20-20-20 break, run a relaxation exercise, or clear your current filter to see your history.
            </p>
            {(filter !== 'all' || searchQuery.trim().length > 0) && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredLogs.map((entry) => (
              <li
                key={entry.id}
                className="py-3.5 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {entry.title}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{TYPE_LABELS[entry.type]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{entry.kelvinAtTime}K</span>
                    {entry.durationSeconds > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{entry.durationSeconds}s</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(entry.createdAtMs).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {entry.notes && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {entry.notes}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteLog(entry.id)}
                  aria-label={`Delete '${entry.title}'`}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
