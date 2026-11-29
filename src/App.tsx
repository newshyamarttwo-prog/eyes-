import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { PauseModal } from './components/PauseModal';
import { QuestionBankModal } from './components/QuestionBankModal';
import { QuizHudScreen } from './components/QuizHudScreen';
import { ResultsModal } from './components/ResultsModal';
import { TitleScreen } from './components/TitleScreen';
import { auth } from './firebase/config';
import {
  DEFAULT_USER_STATS,
  ensureCloudUserProfile,
  fetchCloudSessions,
  loadGuestSessions,
  loadGuestStats,
  recordCompletedQuizSession,
  signInWithGoogle,
  signOutAccount,
} from './firebase/quizStorageService';
import {
  QUIZ_MODES,
  advanceSessionQuestion,
  createQuizSession,
  playFeedbackTone,
  submitSessionAnswer,
} from './quiz/gameEngine';
import type {
  Difficulty,
  GamePhase,
  QuizMode,
  QuizSessionState,
  QuizSessionSummary,
  QuizUserStats,
  SubjectFilter,
} from './quiz/types';

const THEME_STORAGE_KEY = 'pcm_quiz_theme_v1';

function getInitialDarkMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

function shouldAutoStart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(getInitialDarkMode);
  const [muted, setMuted] = useState<boolean>(false);

  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | Difficulty>('All');
  const [mode, setMode] = useState<QuizMode>('sprint');

  const [phase, setPhase] = useState<GamePhase>(() => (shouldAutoStart() ? 'playing' : 'title'));
  const [bankOpen, setBankOpen] = useState<boolean>(false);

  const [session, setSession] = useState<QuizSessionState | null>(() =>
    shouldAutoStart()
      ? createQuizSession({
          subjectFilter: 'all',
          difficultyFilter: 'All',
          mode: 'sprint',
        })
      : null,
  );

  const [stats, setStats] = useState<QuizUserStats>(() => loadGuestStats() ?? DEFAULT_USER_STATS);
  const [recentSessions, setRecentSessions] = useState<QuizSessionSummary[]>(() =>
    loadGuestSessions(),
  );

  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [savingCloud, setSavingCloud] = useState<boolean>(false);

  const sessionSavedRef = useRef<boolean>(false);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage write errors
    }
  }, [darkMode]);

  // Expose machine-readable state on <body data-state="...">
  useEffect(() => {
    const bodyState = phase === 'bank' ? 'title' : phase;
    document.body.dataset.state = bodyState;
  }, [phase]);

  // Listen to Firebase auth & sync user stats
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setStats(loadGuestStats());
        setRecentSessions(loadGuestSessions());
        return;
      }

      try {
        const displayName = nextUser.displayName || nextUser.email?.split('@')[0] || 'Student';
        const profile = await ensureCloudUserProfile(nextUser.uid, displayName);
        setStats(profile);
        const sessions = await fetchCloudSessions(nextUser.uid);
        if (sessions.length > 0) {
          setRecentSessions(sessions);
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to load cloud profile.');
      }
    });
    return () => unsub();
  }, []);

  const finalizeRound = useCallback(
    async (finalSession: QuizSessionState) => {
      if (sessionSavedRef.current) return;
      sessionSavedRef.current = true;
      setPhase('gameover');
      playFeedbackTone('finish', muted);

      if (finalSession.answeredCount <= 0) return;
      setSavingCloud(true);
      try {
        const { nextStats, sessionSummary } = await recordCompletedQuizSession({
          uid: user?.uid ?? null,
          displayName: user?.displayName || stats.displayName || 'Student',
          currentStats: stats,
          answeredCount: finalSession.answeredCount,
          correctCount: finalSession.correctCount,
          score: finalSession.score,
          bestStreak: finalSession.bestStreak,
          physicsCorrect: finalSession.physicsCorrect,
          chemistryCorrect: finalSession.chemistryCorrect,
          mathCorrect: finalSession.mathCorrect,
          subject: finalSession.subjectFilter,
          mode: finalSession.mode,
          durationSeconds: finalSession.elapsedSeconds,
        });
        setStats(nextStats);
        setRecentSessions((prev) => [sessionSummary, ...prev].slice(0, 20));
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Cloud sync skipped.');
      } finally {
        setSavingCloud(false);
      }
    },
    [muted, stats, user],
  );

  // Elapsed timer during active gameplay
  useEffect(() => {
    if (phase !== 'playing' || !session) return;
    const limitSeconds = QUIZ_MODES[session.mode].timeLimitSeconds;

    const timer = window.setInterval(() => {
      setSession((prev) => {
        if (!prev) return prev;
        const nextElapsed = prev.elapsedSeconds + 1;
        const updated = { ...prev, elapsedSeconds: nextElapsed };
        if (limitSeconds !== null && nextElapsed >= limitSeconds) {
          window.setTimeout(() => {
            void finalizeRound(updated);
          }, 0);
        }
        return updated;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, session?.mode, finalizeRound]);

  const startQuiz = useCallback(
    (opts?: { startingQuestionId?: number; overrideSubject?: SubjectFilter }) => {
      const nextSubject = opts?.overrideSubject ?? subjectFilter;
      const nextSession = createQuizSession({
        subjectFilter: nextSubject,
        difficultyFilter,
        mode,
        startingQuestionId: opts?.startingQuestionId,
      });
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      sessionSavedRef.current = false;
      setBankOpen(false);
      setSession(nextSession);
      setPhase('playing');
    },
    [difficultyFilter, mode, subjectFilter],
  );

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      setSession((prev) => {
        if (!prev || prev.selectedIndex !== null) return prev;
        const { nextState, isCorrect } = submitSessionAnswer(prev, optionIndex);
        playFeedbackTone(isCorrect ? 'correct' : 'wrong', muted);
        return nextState;
      });
    },
    [muted],
  );

  const handleNextQuestion = useCallback(() => {
    if (!session) return;
    const { nextState, completed } = advanceSessionQuestion(session);
    if (completed) {
      void finalizeRound(session);
    } else {
      setSession(nextState);
    }
  }, [finalizeRound, session]);

  // Global keyboard shortcuts for fast quiz & game-shell flow
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (bankOpen) {
        if (e.key === 'Escape') {
          setBankOpen(false);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' || target?.tagName === 'SELECT' || target?.tagName === 'TEXTAREA';
      if (isInput) return;

      if (phase === 'title') {
        if (
          (e.key === 'Enter' || e.key === ' ') &&
          (target === document.body || target?.getAttribute('data-start') === 'true')
        ) {
          e.preventDefault();
          startQuiz();
        }
        return;
      }

      if (phase === 'playing' && session) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setPhase('paused');
          return;
        }
        if (e.key.toLowerCase() === 'm') {
          e.preventDefault();
          setMuted((m) => !m);
          return;
        }
        if (session.selectedIndex === null) {
          const mapKey: Record<string, number> = {
            '1': 0,
            '2': 1,
            '3': 2,
            '4': 3,
            a: 0,
            b: 1,
            c: 2,
            d: 3,
          };
          const idx = mapKey[e.key.toLowerCase()];
          if (idx !== undefined) {
            e.preventDefault();
            handleSelectOption(idx);
          }
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNextQuestion();
        }
        return;
      }

      if (phase === 'paused') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setPhase('playing');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bankOpen, handleNextQuestion, handleSelectOption, phase, session, startQuiz]);

  const remainingSeconds = useMemo(() => {
    if (!session) return null;
    const limitSeconds = QUIZ_MODES[session.mode].timeLimitSeconds;
    if (limitSeconds === null) return null;
    return Math.max(0, limitSeconds - session.elapsedSeconds);
  }, [session]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In was cancelled.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOutAccount();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <>
      {phase === 'title' && (
        <TitleScreen
          subjectFilter={subjectFilter}
          difficultyFilter={difficultyFilter}
          mode={mode}
          onSubjectChange={setSubjectFilter}
          onDifficultyChange={setDifficultyFilter}
          onModeChange={setMode}
          onStartQuiz={() => startQuiz()}
          onOpenBank={() => setBankOpen(true)}
          stats={stats}
          recentSessions={recentSessions}
          userEmail={user?.email ?? null}
          authBusy={authBusy}
          authError={authError}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
        />
      )}

      {(phase === 'playing' || phase === 'paused') && session && (
        <QuizHudScreen
          session={session}
          remainingSeconds={remainingSeconds}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          onPause={() => setPhase('paused')}
          onSelectOption={handleSelectOption}
          onNextQuestion={handleNextQuestion}
        />
      )}

      {phase === 'paused' && session && (
        <PauseModal
          score={session.score}
          answeredCount={session.answeredCount}
          totalQuestions={session.questionIds.length}
          elapsedSeconds={session.elapsedSeconds}
          onResume={() => setPhase('playing')}
          onRestart={() => startQuiz()}
          onMainMenu={() => {
            setSession(null);
            setPhase('title');
          }}
        />
      )}

      {phase === 'gameover' && session && (
        <ResultsModal
          session={session}
          bestScore={stats.bestScore}
          savingCloud={savingCloud}
          onPlayAgain={() => startQuiz()}
          onMainMenu={() => {
            setSession(null);
            setPhase('title');
          }}
        />
      )}

      {bankOpen && (
        <QuestionBankModal
          onClose={() => setBankOpen(false)}
          onPracticeQuestion={(questionId, qSubject) => {
            setSubjectFilter(qSubject);
            startQuiz({ startingQuestionId: questionId, overrideSubject: qSubject });
          }}
        />
      )}
    </>
  );
}
