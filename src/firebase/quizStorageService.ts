import { signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import type { QuizSessionSummary, QuizUserStats } from '../quiz/types';
import { auth, db, googleProvider } from './config';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(errInfo.error);
}

const LOCAL_STATS_KEY = 'pcm_quiz_guest_stats_v1';
const LOCAL_SESSIONS_KEY = 'pcm_quiz_guest_sessions_v1';

export const DEFAULT_USER_STATS: QuizUserStats = {
  displayName: 'Student',
  totalAnswered: 0,
  totalCorrect: 0,
  bestScore: 0,
  bestStreak: 0,
  physicsCorrect: 0,
  chemistryCorrect: 0,
  mathCorrect: 0,
};

export function loadGuestStats(): QuizUserStats {
  if (typeof window === 'undefined') return DEFAULT_USER_STATS;
  try {
    const raw = window.localStorage.getItem(LOCAL_STATS_KEY);
    if (!raw) return DEFAULT_USER_STATS;
    const parsed = JSON.parse(raw) as Partial<QuizUserStats>;
    return {
      displayName: parsed.displayName || 'Student',
      totalAnswered: Number(parsed.totalAnswered) || 0,
      totalCorrect: Number(parsed.totalCorrect) || 0,
      bestScore: Number(parsed.bestScore) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      physicsCorrect: Number(parsed.physicsCorrect) || 0,
      chemistryCorrect: Number(parsed.chemistryCorrect) || 0,
      mathCorrect: Number(parsed.mathCorrect) || 0,
    };
  } catch {
    return DEFAULT_USER_STATS;
  }
}

export function saveGuestStats(stats: QuizUserStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function loadGuestSessions(): QuizSessionSummary[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QuizSessionSummary[];
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function saveGuestSession(summary: QuizSessionSummary): QuizSessionSummary[] {
  const next = [summary, ...loadGuestSessions()].slice(0, 20);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota restrictions
    }
  }
  return next;
}

export async function signInWithGoogle(): Promise<void> {
  await signInWithPopup(auth, googleProvider);
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function ensureCloudUserProfile(uid: string, displayName: string): Promise<QuizUserStats> {
  const path = `quiz_users/${uid}`;
  const ref = doc(db, 'quiz_users', uid);
  const safeName = (displayName.trim() || 'Student').slice(0, 80);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const guest = loadGuestStats();
      const initial: QuizUserStats = {
        ...guest,
        displayName: safeName,
      };
      await setDoc(ref, {
        uid,
        displayName: initial.displayName,
        totalAnswered: initial.totalAnswered,
        totalCorrect: Math.min(initial.totalCorrect, initial.totalAnswered),
        bestScore: initial.bestScore,
        bestStreak: initial.bestStreak,
        physicsCorrect: initial.physicsCorrect,
        chemistryCorrect: initial.chemistryCorrect,
        mathCorrect: initial.mathCorrect,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return initial;
    }

    const data = snap.data();
    return {
      displayName: String(data.displayName || safeName),
      totalAnswered: Number(data.totalAnswered) || 0,
      totalCorrect: Number(data.totalCorrect) || 0,
      bestScore: Number(data.bestScore) || 0,
      bestStreak: Number(data.bestStreak) || 0,
      physicsCorrect: Number(data.physicsCorrect) || 0,
      chemistryCorrect: Number(data.chemistryCorrect) || 0,
      mathCorrect: Number(data.mathCorrect) || 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCloudSessions(uid: string): Promise<QuizSessionSummary[]> {
  const path = `quiz_users/${uid}/sessions`;
  try {
    const q = query(collection(db, 'quiz_users', uid, 'sessions'), where('userId', '==', uid), limit(30));
    const snap = await getDocs(q);
    const items: QuizSessionSummary[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const createdTs = d.createdAt as { toMillis?: () => number } | undefined;
      return {
        id: String(d.id || docSnap.id),
        userId: String(d.userId || uid),
        subject: (d.subject || 'all') as QuizSessionSummary['subject'],
        mode: (d.mode || 'sprint') as QuizSessionSummary['mode'],
        totalQuestions: Number(d.totalQuestions) || 1,
        correctCount: Number(d.correctCount) || 0,
        score: Number(d.score) || 0,
        bestStreak: Number(d.bestStreak) || 0,
        durationSeconds: Number(d.durationSeconds) || 0,
        createdAtMs: createdTs?.toMillis ? createdTs.toMillis() : Date.now(),
      };
    });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordCompletedQuizSession(params: {
  uid: string | null;
  displayName: string;
  currentStats: QuizUserStats;
  answeredCount: number;
  correctCount: number;
  score: number;
  bestStreak: number;
  physicsCorrect: number;
  chemistryCorrect: number;
  mathCorrect: number;
  subject: QuizSessionSummary['subject'];
  mode: QuizSessionSummary['mode'];
  durationSeconds: number;
}): Promise<{ nextStats: QuizUserStats; sessionSummary: QuizSessionSummary }> {
  const safeAnswered = Math.max(1, Math.min(500, params.answeredCount));
  const safeCorrect = Math.max(0, Math.min(safeAnswered, params.correctCount));
  const nextStats: QuizUserStats = {
    displayName: (params.displayName.trim() || params.currentStats.displayName || 'Student').slice(0, 80),
    totalAnswered: Math.min(1000000, params.currentStats.totalAnswered + safeAnswered),
    totalCorrect: Math.min(1000000, params.currentStats.totalCorrect + safeCorrect),
    bestScore: Math.max(params.currentStats.bestScore, params.score),
    bestStreak: Math.max(params.currentStats.bestStreak, params.bestStreak),
    physicsCorrect: Math.min(500000, params.currentStats.physicsCorrect + params.physicsCorrect),
    chemistryCorrect: Math.min(500000, params.currentStats.chemistryCorrect + params.chemistryCorrect),
    mathCorrect: Math.min(500000, params.currentStats.mathCorrect + params.mathCorrect),
  };

  const sessionId = `run_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const summary: QuizSessionSummary = {
    id: sessionId,
    userId: params.uid ?? 'guest',
    subject: params.subject,
    mode: params.mode,
    totalQuestions: safeAnswered,
    correctCount: safeCorrect,
    score: Math.min(500000, Math.max(0, params.score)),
    bestStreak: Math.min(500, Math.max(0, params.bestStreak)),
    durationSeconds: Math.min(14400, Math.max(0, params.durationSeconds)),
    createdAtMs: Date.now(),
  };

  saveGuestStats(nextStats);
  saveGuestSession(summary);

  if (params.uid) {
    const profilePath = `quiz_users/${params.uid}`;
    const profileRef = doc(db, 'quiz_users', params.uid);
    try {
      const snap = await getDoc(profileRef);
      if (!snap.exists()) {
        await setDoc(profileRef, {
          uid: params.uid,
          displayName: nextStats.displayName,
          totalAnswered: nextStats.totalAnswered,
          totalCorrect: Math.min(nextStats.totalCorrect, nextStats.totalAnswered),
          bestScore: nextStats.bestScore,
          bestStreak: nextStats.bestStreak,
          physicsCorrect: nextStats.physicsCorrect,
          chemistryCorrect: nextStats.chemistryCorrect,
          mathCorrect: nextStats.mathCorrect,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(
          profileRef,
          {
            displayName: nextStats.displayName,
            totalAnswered: nextStats.totalAnswered,
            totalCorrect: Math.min(nextStats.totalCorrect, nextStats.totalAnswered),
            bestScore: nextStats.bestScore,
            bestStreak: nextStats.bestStreak,
            physicsCorrect: nextStats.physicsCorrect,
            chemistryCorrect: nextStats.chemistryCorrect,
            mathCorrect: nextStats.mathCorrect,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      }

      const sessionPath = `quiz_users/${params.uid}/sessions/${sessionId}`;
      try {
        await setDoc(doc(db, 'quiz_users', params.uid, 'sessions', sessionId), {
          id: sessionId,
          userId: params.uid,
          subject: summary.subject,
          mode: summary.mode,
          totalQuestions: summary.totalQuestions,
          correctCount: summary.correctCount,
          score: summary.score,
          bestStreak: summary.bestStreak,
          durationSeconds: summary.durationSeconds,
          createdAt: serverTimestamp(),
        });
      } catch (sessionErr) {
        handleFirestoreError(sessionErr, OperationType.CREATE, sessionPath);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
  }

  return { nextStats, sessionSummary: summary };
}
