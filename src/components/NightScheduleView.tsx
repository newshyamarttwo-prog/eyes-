import React, { useState } from 'react';
import { Clock, Check } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  isWithinNightSchedule,
  WEEKDAYS,
  type EyeCareSettings,
} from '../utils/eyecare';

interface NightScheduleViewProps {
  settings: EyeCareSettings;
  onUpdateSettings: (patch: Partial<EyeCareSettings>) => void;
}

export const NightScheduleView: React.FC<NightScheduleViewProps> = ({
  settings,
  onUpdateSettings,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);

  const scheduleActiveNow = isWithinNightSchedule(
    new Date(),
    settings.nightStartTime,
    settings.nightEndTime,
    settings.activeDays,
    settings.nightScheduleEnabled
  );

  const toggleDay = (day: string) => {
    const exists = settings.activeDays.includes(day);
    const next = exists
      ? settings.activeDays.filter((d) => d !== day)
      : [...settings.activeDays, day];
    onUpdateSettings({ activeDays: next });
  };

  const handleConfirmSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({ nightScheduleEnabled: settings.nightScheduleEnabled });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Automatic Night Schedule
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Shift screen warmth automatically at bedtime and restore crisp daylight contrast each morning.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {!settings.nightScheduleEnabled
              ? 'Schedule Disabled'
              : scheduleActiveNow
              ? `Active Window (${settings.nightStartTime} – ${settings.nightEndTime})`
              : `Scheduled (${settings.nightStartTime} – ${settings.nightEndTime})`}
          </span>
        </div>
      </div>

      <form
        onSubmit={handleConfirmSchedule}
        className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-start"
      >
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Enable Automatic Sunset &amp; Bedtime Shift
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Runs offline using local device time and WorkManager on Android.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.nightScheduleEnabled}
              aria-label="Enable Automatic Night Schedule"
              onClick={() =>
                onUpdateSettings({ nightScheduleEnabled: !settings.nightScheduleEnabled })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                settings.nightScheduleEnabled
                  ? 'bg-amber-600'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                  settings.nightScheduleEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="night-start-time"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Bedtime Start
              </label>
              <div className="relative">
                <input
                  id="night-start-time"
                  type="time"
                  value={settings.nightStartTime}
                  onChange={(e) =>
                    e.target.value && onUpdateSettings({ nightStartTime: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="night-end-time"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Morning Wake-Up End
              </label>
              <input
                id="night-end-time"
                type="time"
                value={settings.nightEndTime}
                onChange={(e) =>
                  e.target.value && onUpdateSettings({ nightEndTime: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="fade-minutes-slider"
                className="text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Gradual Transition Fade
              </label>
              <span className="text-sm font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {settings.fadeMinutes} min
              </span>
            </div>
            <input
              id="fade-minutes-slider"
              type="range"
              min={BLUEPRINT_LIMITS.FADE_MINUTES_MIN}
              max={BLUEPRINT_LIMITS.FADE_MINUTES_MAX}
              step={5}
              value={settings.fadeMinutes}
              onChange={(e) => onUpdateSettings({ fadeMinutes: Number(e.target.value) })}
              className="w-full accent-amber-600 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Smoothly ramps warmth over {settings.fadeMinutes} minutes so your eyes adjust naturally without sudden color jumps.
            </p>
          </div>

          <div>
            <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-2.5">
              Active Days
            </div>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const selected = settings.activeDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleDay(day)}
                    className={`min-w-[48px] min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      selected
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {settings.activeDays.length} of 7 days selected
            </span>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              {savedNotice ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Schedule Saved</span>
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  <span>Save Night Schedule</span>
                </>
              )}
            </button>
          </div>
        </section>

        <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            How Night Schedule Works
          </h2>
          <dl className="space-y-4 text-sm">
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <dt className="font-medium text-slate-900 dark:text-slate-100">
                Overnight Continuity
              </dt>
              <dd className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                When your start time is later than your end time (such as {settings.nightStartTime} to {settings.nightEndTime}), protection stays active seamlessly past midnight until morning.
              </dd>
            </div>
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <dt className="font-medium text-slate-900 dark:text-slate-100">
                OLED &amp; LCD Safe Dimming
              </dt>
              <dd className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                Combines amber color shift with translucent dimming so Xiaomi/Redmi panels avoid PWM flicker at ultra-low hardware brightness.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-900 dark:text-slate-100">
                Cloud Backup Included
              </dt>
              <dd className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                Your bedtime hours, transition fade, and active weekdays sync automatically to your Firebase profile when signed in.
              </dd>
            </div>
          </dl>
        </aside>
      </form>
    </div>
  );
};
