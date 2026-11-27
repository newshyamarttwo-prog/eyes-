import React from 'react';
import { Eye, Pause, Play, RotateCcw, Shield, Sun, Moon } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  formatCountdown,
  kelvinToOverlayStyle,
  PRESET_PROFILES,
  type EyeCareSettings,
  type FilterPreset,
} from '../utils/eyecare';

interface ComfortShieldViewProps {
  settings: EyeCareSettings;
  onUpdateSettings: (patch: Partial<EyeCareSettings>) => void;
  timerSecondsLeft: number;
  timerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onStartBreakNow: () => void;
}

export const ComfortShieldView: React.FC<ComfortShieldViewProps> = ({
  settings,
  onUpdateSettings,
  timerSecondsLeft,
  timerRunning,
  onToggleTimer,
  onResetTimer,
  onStartBreakNow,
}) => {
  const overlay = kelvinToOverlayStyle(
    settings.colorTempKelvin,
    settings.dimnessPercent,
    settings.filterEnabled
  );

  const handleSelectPreset = (presetKey: Exclude<FilterPreset, 'custom'>) => {
    const profile = PRESET_PROFILES[presetKey];
    onUpdateSettings({
      preset: presetKey,
      colorTempKelvin: profile.kelvin,
      dimnessPercent: profile.dimness,
      filterEnabled: true,
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Screen Comfort Shield
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Balance screen warmth, hardware-safe dimming, and 20-20-20 visual rest intervals. Changes save automatically offline and sync when signed in.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onUpdateSettings({ filterEnabled: !settings.filterEnabled })}
            aria-pressed={settings.filterEnabled}
            className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              settings.filterEnabled
                ? 'bg-amber-600 text-white hover:bg-amber-700'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <Shield className="w-4 h-4" aria-hidden="true" />
            <span>{settings.filterEnabled ? 'Comfort Shield On' : 'Comfort Shield Off'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.95fr] gap-8 items-start">
        {/* Left: Optical Controls */}
        <section
          aria-label="Optical Filter Controls"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6"
        >
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Optical Filter Presets
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Choose a calibrated warmth curve or fine-tune sliders below.
                </p>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <div className="text-sm font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                  {settings.colorTempKelvin}K · {settings.dimnessPercent}% Dim
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  ~{overlay.blueReductionPercent}% blue light softened
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(Object.keys(PRESET_PROFILES) as Array<Exclude<FilterPreset, 'custom'>>).map(
                (key) => {
                  const profile = PRESET_PROFILES[key];
                  const active = settings.preset === key && settings.filterEnabled;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectPreset(key)}
                      aria-pressed={active}
                      className={`text-left p-3 rounded-xl border min-h-[44px] ${
                        active
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-slate-900 dark:text-slate-100'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold whitespace-nowrap">{profile.label}</div>
                      <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1 whitespace-nowrap">
                        {profile.kelvin}K / {profile.dimness}%
                      </div>
                    </button>
                  );
                }
              )}
            </div>

            <div className="space-y-5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="kelvin-slider"
                    className="text-sm font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2"
                  >
                    <Sun className="w-4 h-4 text-amber-600" aria-hidden="true" />
                    <span>Color Temperature</span>
                  </label>
                  <span className="text-sm font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {settings.colorTempKelvin} K
                  </span>
                </div>
                <input
                  id="kelvin-slider"
                  type="range"
                  min={BLUEPRINT_LIMITS.KELVIN_MIN}
                  max={BLUEPRINT_LIMITS.KELVIN_MAX}
                  step={100}
                  value={settings.colorTempKelvin}
                  onChange={(e) =>
                    onUpdateSettings({
                      colorTempKelvin: Number(e.target.value),
                      preset: 'custom',
                      filterEnabled: true,
                    })
                  }
                  className="w-full accent-amber-600 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                  <span>1800K Deep Amber</span>
                  <span>6500K Daylight</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="dimness-slider"
                    className="text-sm font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2"
                  >
                    <Moon className="w-4 h-4 text-slate-500" aria-hidden="true" />
                    <span>Extra Screen Dimming</span>
                  </label>
                  <span className="text-sm font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {settings.dimnessPercent}%
                  </span>
                </div>
                <input
                  id="dimness-slider"
                  type="range"
                  min={BLUEPRINT_LIMITS.DIMNESS_MIN}
                  max={BLUEPRINT_LIMITS.DIMNESS_MAX}
                  step={1}
                  value={settings.dimnessPercent}
                  onChange={(e) =>
                    onUpdateSettings({
                      dimnessPercent: Number(e.target.value),
                      preset: 'custom',
                      filterEnabled: true,
                    })
                  }
                  className="w-full accent-amber-600 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                  <span>0% Standard Brightness</span>
                  <span>75% Dark Room Cap</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Apply Comfort Overlay to This Browser Window
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Preview the live screen tint across the entire web workspace, just like Android’s system overlay.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.applyToLiveViewport}
              aria-label="Apply Comfort Overlay to This Browser Window"
              onClick={() =>
                onUpdateSettings({ applyToLiveViewport: !settings.applyToLiveViewport })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                settings.applyToLiveViewport
                  ? 'bg-amber-600'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                  settings.applyToLiveViewport ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Right: Device Overlay Preview + 20-20-20 Break Timer */}
        <div className="flex flex-col gap-6">
          {/* 20-20-20 Break Timer */}
          <section
            aria-label="20-20-20 Break Timer"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  20-20-20 Break Timer
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Every {settings.breakIntervalMinutes} min, focus 20 feet away for {settings.breakDurationSeconds} sec.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
                {timerRunning ? 'Timer Active' : 'Paused'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 py-3 border-y border-slate-100 dark:border-slate-800">
              <div
                data-testid="break-countdown"
                className="text-4xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-slate-100"
              >
                {formatCountdown(timerSecondsLeft)}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTimer}
                  className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-4 h-4" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>Start</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onResetTimer}
                  aria-label="Reset 20-20-20 timer"
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="break-interval-select"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Work Interval
                </label>
                <select
                  id="break-interval-select"
                  value={settings.breakIntervalMinutes}
                  onChange={(e) =>
                    onUpdateSettings({ breakIntervalMinutes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value={15}>15 min</option>
                  <option value={20}>20 min (Standard)</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="break-duration-select"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Rest Duration
                </label>
                <select
                  id="break-duration-select"
                  value={settings.breakDurationSeconds}
                  onChange={(e) =>
                    onUpdateSettings({ breakDurationSeconds: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value={15}>15 sec</option>
                  <option value={20}>20 sec (Standard)</option>
                  <option value={30}>30 sec</option>
                  <option value={45}>45 sec</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartBreakNow}
              className="w-full py-2.5 px-4 rounded-lg border border-amber-600/40 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50 text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
              <span>Take {settings.breakDurationSeconds}s Break Now</span>
            </button>
          </section>

          {/* Simulated Android Overlay Preview */}
          <section
            aria-label="Android Screen Filter Preview"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex-1 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Android Overlay Preview
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {settings.filterEnabled ? 'Filter Active' : 'Bypassed'}
              </span>
            </div>

            <div
              data-testid="phone-overlay-preview"
              className="relative overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700 bg-white text-slate-900 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                <span>21:42</span>
                <span>Redmi / Android 14</span>
              </div>
              <div className="text-sm font-semibold text-slate-900">
                Evening Reading Article
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                Warm amber filtering reduces short-wavelength glare during late-night reading without altering system color profiles permanently.
              </p>

              {/* Optical Warmth + Dimming Layers */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-colors duration-200"
                style={{ backgroundColor: overlay.tintColor }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-colors duration-200"
                style={{ backgroundColor: overlay.dimColor }}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
