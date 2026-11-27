import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Activity,
  Cloud,
  Dumbbell,
  LogIn,
  LogOut,
  Moon,
  Shield,
  Smartphone,
  Sun,
} from 'lucide-react';
import { auth } from './firebase/config';
import {
  createCloudActivityLog,
  deleteCloudActivityLog,
  ensureAndSyncUserProfile,
  loadLocalLogs,
  loadLocalSettings,
  loadLocalTheme,
  saveLocalLogs,
  saveLocalSettings,
  saveLocalTheme,
  signInWithGoogle,
  signOutUser,
  subscribeCloudLogs,
  subscribeCloudProfile,
  updateCloudProfile,
} from './firebase/storageService';
import {
  createSeedLogs,
  formatCountdown,
  kelvinToOverlayStyle,
  sanitizeSettings,
  type ActivityLogEntry,
  type EyeCareSettings,
  type EyeExercise,
} from './utils/eyecare';
import { ComfortShieldView } from './components/ComfortShieldView';
import { NightScheduleView } from './components/NightScheduleView';
import { ExercisesView } from './components/ExercisesView';
import { InsightsView } from './components/InsightsView';
import { AndroidExportView } from './components/AndroidExportView';
import { BreakOverlayModal } from './components/BreakOverlayModal';

type NavTab = 'shield' | 'schedule' | 'exercises' | 'insights' | 'android';

const NAV_ITEMS: Array<{ id: NavTab; label: string; shortLabel: string }> = [
  { id: 'shield', label: 'Comfort Shield', shortLabel: 'Shield' },
  { id: 'schedule', label: 'Night Schedule', shortLabel: 'Schedule' },
  { id: 'exercises', label: 'Exercises', shortLabel: 'Exercises' },
  { id: 'insights', label: 'Insights', shortLabel: 'Insights' },
  { id: 'android', label: 'Android APK', shortLabel: 'Android' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('shield');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadLocalTheme());
  const [settings, setSettings] = useState<EyeCareSettings>(() => loadLocalSettings());
  const [logs, setLogs] = useState<ActivityLogEntry[]>(() => {
    const existing = loadLocalLogs();
    if (existing) return existing;
    const seeded = createSeedLogs();
    saveLocalLogs(seeded);
    return seeded;
  });

  const [user, setUser] = useState<User | null>(null);
  const [cloudLoading, setCloudLoading] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string>('Offline local storage');

  // 20-20-20 timer state
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(
    settings.breakIntervalMinutes * 60
  );
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [breakModalOpen, setBreakModalOpen] = useState<boolean>(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const syncTimerRef = useRef<number | null>(null);

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveLocalTheme(theme);
  }, [theme]);

  // Listen to Firebase Auth state & subscribe to Firestore user storage
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubLogs: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubLogs) {
        unsubLogs();
        unsubLogs = null;
      }

      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setCloudLoading(false);
        setSyncNotice('Offline local storage');
        return;
      }

      setCloudLoading(true);
      setSyncNotice('Syncing with Firebase...');
      try {
        const merged = await ensureAndSyncUserProfile(nextUser, settingsRef.current);
        setSettings(merged);
        saveLocalSettings(merged);

        unsubProfile = subscribeCloudProfile(
          nextUser.uid,
          (partial) => {
            const next = sanitizeSettings({ ...settingsRef.current, ...partial });
            setSettings(next);
            saveLocalSettings(next);
          },
          (err) => {
            setAuthError(err.message);
          }
        );

        unsubLogs = subscribeCloudLogs(
          nextUser.uid,
          (cloudLogs) => {
            setLogs(cloudLogs);
            saveLocalLogs(cloudLogs);
            setCloudLoading(false);
            setSyncNotice('Synced to Firebase');
          },
          (err) => {
            setCloudLoading(false);
            setAuthError(err.message);
          }
        );
      } catch (err) {
        setCloudLoading(false);
        setAuthError(err instanceof Error ? err.message : 'Unable to sync Firebase profile.');
        setSyncNotice('Sync paused (check connection)');
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubLogs) unsubLogs();
    };
  }, []);

  // 20-20-20 Countdown interval
  useEffect(() => {
    if (!timerRunning || breakModalOpen) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setBreakModalOpen(true);
          return settingsRef.current.breakIntervalMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, breakModalOpen]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<EyeCareSettings>) => {
      setSettings((prev) => {
        const next = sanitizeSettings({ ...prev, ...patch });
        saveLocalSettings(next);

        if (
          patch.breakIntervalMinutes !== undefined &&
          patch.breakIntervalMinutes !== prev.breakIntervalMinutes
        ) {
          setTimerSecondsLeft(next.breakIntervalMinutes * 60);
          setTimerRunning(false);
        }

        if (user) {
          if (syncTimerRef.current) {
            window.clearTimeout(syncTimerRef.current);
          }
          setSyncNotice('Saving to Firebase...');
          syncTimerRef.current = window.setTimeout(() => {
            void updateCloudProfile(user, next)
              .then(() => setSyncNotice('Synced to Firebase'))
              .catch((err) => {
                setAuthError(err instanceof Error ? err.message : 'Failed to sync settings.');
              });
          }, 350);
        }
        return next;
      });
    },
    [user]
  );

  const appendActivityLog = useCallback(
    (
      type: ActivityLogEntry['type'],
      title: string,
      durationSeconds: number,
      notes: string
    ) => {
      const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const entry: ActivityLogEntry = {
        id,
        userId: user?.uid ?? 'local-guest',
        type,
        title,
        durationSeconds,
        kelvinAtTime: settingsRef.current.colorTempKelvin,
        notes,
        createdAtMs: Date.now(),
      };

      setLogs((prev) => {
        const next = [entry, ...prev];
        saveLocalLogs(next);
        return next;
      });

      if (user) {
        void createCloudActivityLog(user, entry).catch((err) => {
          setAuthError(err instanceof Error ? err.message : 'Failed to save log to Firebase.');
        });
      }
    },
    [user]
  );

  const handleDeleteLog = useCallback(
    (logId: string) => {
      setLogs((prev) => {
        const next = prev.filter((item) => item.id !== logId);
        saveLocalLogs(next);
        return next;
      });

      if (user) {
        void deleteCloudActivityLog(user.uid, logId).catch((err) => {
          setAuthError(err instanceof Error ? err.message : 'Failed to delete cloud entry.');
        });
      }
    },
    [user]
  );

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or blocked.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOutUser();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign out failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCompleteBreak = useCallback(() => {
    setBreakModalOpen(false);
    setTimerSecondsLeft(settingsRef.current.breakIntervalMinutes * 60);
    appendActivityLog(
      'break_completed',
      '20-20-20 Distance Rest',
      settingsRef.current.breakDurationSeconds,
      `Focused 20 ft away at ${settingsRef.current.colorTempKelvin}K filter warmth.`
    );
  }, [appendActivityLog]);

  const handleSkipBreak = useCallback(() => {
    setBreakModalOpen(false);
    setTimerSecondsLeft(settingsRef.current.breakIntervalMinutes * 60);
    appendActivityLog(
      'break_skipped',
      '20-20-20 Distance Rest',
      0,
      'Break skipped from rest prompt.'
    );
  }, [appendActivityLog]);

  const handleCompleteExercise = useCallback(
    (exercise: EyeExercise) => {
      appendActivityLog(
        'exercise_completed',
        exercise.title,
        exercise.durationSeconds,
        `Completed ${exercise.targetFocus.toLowerCase()} routine.`
      );
    },
    [appendActivityLog]
  );

  const liveOverlay = kelvinToOverlayStyle(
    settings.colorTempKelvin,
    settings.dimnessPercent,
    settings.filterEnabled && settings.applyToLiveViewport
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Live Viewport Optical Overlay */}
      {settings.filterEnabled && settings.applyToLiveViewport && (
        <>
          <div
            aria-hidden="true"
            data-testid="live-viewport-tint"
            className="pointer-events-none fixed inset-0 z-40 transition-colors duration-200"
            style={{ backgroundColor: liveOverlay.tintColor }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-40 transition-colors duration-200"
            style={{ backgroundColor: liveOverlay.dimColor }}
          />
        </>
      )}

      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('shield');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            EyeCare Pro
          </a>

          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-amber-600 text-slate-900 dark:text-slate-100'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setBreakModalOpen(true)}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Take 20s Break
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Shell */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 items-start">
          {/* Left Utility Rail */}
          <aside className="order-2 lg:order-1 space-y-5 lg:sticky lg:top-24">
            {/* Firebase User Storage Card */}
            <section
              aria-label="User Cloud Storage"
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  <span>User Storage</span>
                </h2>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {syncNotice}
              </p>

              {user ? (
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {user.displayName || settings.displayName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {user.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleSignOut}
                    className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Works offline out of the box. Sign in with Google to back up your preferences and break history to Firebase.
                  </p>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleSignIn}
                    className="w-full py-2.5 px-3 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 text-xs font-medium flex items-center justify-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{authBusy ? 'Signing in...' : 'Sign In with Google'}</span>
                  </button>
                </div>
              )}

              {authError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400 break-words">
                  {authError}
                </p>
              )}
            </section>

            {/* Quick Status & Theme Switch */}
            <section
              aria-label="Comfort Summary and Theme"
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
            >
              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Shield Status</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">
                    {settings.filterEnabled ? 'Active' : 'Off'}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Warmth / Dim</dt>
                  <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {settings.colorTempKelvin}K / {settings.dimnessPercent}%
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Next Break</dt>
                  <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCountdown(timerSecondsLeft)}
                  </dd>
                </div>
              </dl>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Workspace Theme
                </span>
                <button
                  type="button"
                  onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
                  aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
                >
                  {theme === 'light' ? (
                    <>
                      <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Dark</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Light</span>
                    </>
                  )}
                </button>
              </div>
            </section>
          </aside>

          {/* Active Page Stage */}
          <main className="order-1 lg:order-2 min-w-0">
            {activeTab === 'shield' && (
              <ComfortShieldView
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                timerSecondsLeft={timerSecondsLeft}
                timerRunning={timerRunning}
                onToggleTimer={() => setTimerRunning((r) => !r)}
                onResetTimer={() => {
                  setTimerRunning(false);
                  setTimerSecondsLeft(settings.breakIntervalMinutes * 60);
                }}
                onStartBreakNow={() => setBreakModalOpen(true)}
              />
            )}

            {activeTab === 'schedule' && (
              <NightScheduleView
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
              />
            )}

            {activeTab === 'exercises' && (
              <ExercisesView onCompleteExercise={handleCompleteExercise} />
            )}

            {activeTab === 'insights' && (
              <InsightsView
                logs={logs}
                loading={cloudLoading}
                currentKelvin={settings.colorTempKelvin}
                onAddCheckin={(title, notes) =>
                  appendActivityLog('manual_checkin', title, 0, notes)
                }
                onDeleteLog={handleDeleteLog}
              />
            )}

            {activeTab === 'android' && (
              <AndroidExportView
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
              />
            )}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar (Compact <= 15% aggregate sticky height) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          const Icon =
            item.id === 'shield'
              ? Shield
              : item.id === 'schedule'
              ? Moon
              : item.id === 'exercises'
              ? Dumbbell
              : item.id === 'insights'
              ? Activity
              : Smartphone;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] font-medium ${
                active
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <BreakOverlayModal
        open={breakModalOpen}
        durationSeconds={settings.breakDurationSeconds}
        onComplete={handleCompleteBreak}
        onSkip={handleSkipBreak}
      />
    </div>
  );
}
