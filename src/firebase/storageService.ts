import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, db, googleProvider } from './config';
import {
  BLUEPRINT_LIMITS,
  clamp,
  sanitizeSettings,
  type ActivityLogEntry,
  type EyeCareSettings,
} from '../utils/eyecare';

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
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const LOCAL_SETTINGS_KEY = 'eyecare_pro_settings_v1';
const LOCAL_LOGS_KEY = 'eyecare_pro_logs_v1';
const LOCAL_THEME_KEY = 'eyecare_pro_theme_v1';

export function loadLocalTheme(): 'light' | 'dark' {
  try {
    const val = localStorage.getItem(LOCAL_THEME_KEY);
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveLocalTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(LOCAL_THEME_KEY, theme);
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export function loadLocalSettings(): EyeCareSettings {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return sanitizeSettings({});
    return sanitizeSettings(JSON.parse(raw) as Partial<EyeCareSettings>);
  } catch {
    return sanitizeSettings({});
  }
}

export function saveLocalSettings(settings: EyeCareSettings): void {
  try {
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalLogs(): ActivityLogEntry[] | null {
  try {
    const raw = localStorage.getItem(LOCAL_LOGS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed as ActivityLogEntry[];
  } catch {
    return null;
  }
}

export function saveLocalLogs(logs: ActivityLogEntry[]): void {
  try {
    localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(logs.slice(0, 200)));
  } catch {
    // Ignore storage quota errors
  }
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function toFirestoreProfilePayload(user: User, settings: EyeCareSettings) {
  const clean = sanitizeSettings(settings);
  const safeDisplayName = (clean.displayName || user.displayName || 'EyeCare User')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);

  return {
    uid: user.uid,
    displayName: safeDisplayName.length > 0 ? safeDisplayName : 'EyeCare User',
    filterEnabled: clean.filterEnabled,
    colorTempKelvin: clean.colorTempKelvin,
    dimnessPercent: clean.dimnessPercent,
    preset: clean.preset,
    breakIntervalMinutes: clean.breakIntervalMinutes,
    breakDurationSeconds: clean.breakDurationSeconds,
    nightScheduleEnabled: clean.nightScheduleEnabled,
    nightStartTime: clean.nightStartTime,
    nightEndTime: clean.nightEndTime,
    fadeMinutes: clean.fadeMinutes,
    activeDays: clean.activeDays,
    xiaomiChecklist: clean.xiaomiChecklist,
  };
}

export async function ensureAndSyncUserProfile(
  user: User,
  localSettings: EyeCareSettings
): Promise<EyeCareSettings> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload = toFirestoreProfilePayload(user, {
        ...localSettings,
        displayName: user.displayName || localSettings.displayName,
      });
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return sanitizeSettings({
        ...localSettings,
        displayName: payload.displayName,
      });
    }

    const data = snap.data();
    return sanitizeSettings({
      ...localSettings,
      displayName: typeof data.displayName === 'string' ? data.displayName : localSettings.displayName,
      filterEnabled: typeof data.filterEnabled === 'boolean' ? data.filterEnabled : localSettings.filterEnabled,
      colorTempKelvin: typeof data.colorTempKelvin === 'number' ? data.colorTempKelvin : localSettings.colorTempKelvin,
      dimnessPercent: typeof data.dimnessPercent === 'number' ? data.dimnessPercent : localSettings.dimnessPercent,
      preset: data.preset,
      breakIntervalMinutes:
        typeof data.breakIntervalMinutes === 'number'
          ? data.breakIntervalMinutes
          : localSettings.breakIntervalMinutes,
      breakDurationSeconds:
        typeof data.breakDurationSeconds === 'number'
          ? data.breakDurationSeconds
          : localSettings.breakDurationSeconds,
      nightScheduleEnabled:
        typeof data.nightScheduleEnabled === 'boolean'
          ? data.nightScheduleEnabled
          : localSettings.nightScheduleEnabled,
      nightStartTime: typeof data.nightStartTime === 'string' ? data.nightStartTime : localSettings.nightStartTime,
      nightEndTime: typeof data.nightEndTime === 'string' ? data.nightEndTime : localSettings.nightEndTime,
      fadeMinutes: typeof data.fadeMinutes === 'number' ? data.fadeMinutes : localSettings.fadeMinutes,
      activeDays: Array.isArray(data.activeDays) ? data.activeDays : localSettings.activeDays,
      xiaomiChecklist: Array.isArray(data.xiaomiChecklist) ? data.xiaomiChecklist : localSettings.xiaomiChecklist,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateCloudProfile(user: User, settings: EyeCareSettings): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const payload = toFirestoreProfilePayload(user, settings);

  try {
    await updateDoc(ref, {
      displayName: payload.displayName,
      filterEnabled: payload.filterEnabled,
      colorTempKelvin: payload.colorTempKelvin,
      dimnessPercent: payload.dimnessPercent,
      preset: payload.preset,
      breakIntervalMinutes: payload.breakIntervalMinutes,
      breakDurationSeconds: payload.breakDurationSeconds,
      nightScheduleEnabled: payload.nightScheduleEnabled,
      nightStartTime: payload.nightStartTime,
      nightEndTime: payload.nightEndTime,
      fadeMinutes: payload.fadeMinutes,
      activeDays: payload.activeDays,
      xiaomiChecklist: payload.xiaomiChecklist,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCloudProfile(
  userId: string,
  onUpdate: (partial: Partial<EyeCareSettings>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}`;
  const ref = doc(db, 'users', userId);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      onUpdate({
        displayName: data.displayName,
        filterEnabled: data.filterEnabled,
        colorTempKelvin: data.colorTempKelvin,
        dimnessPercent: data.dimnessPercent,
        preset: data.preset,
        breakIntervalMinutes: data.breakIntervalMinutes,
        breakDurationSeconds: data.breakDurationSeconds,
        nightScheduleEnabled: data.nightScheduleEnabled,
        nightStartTime: data.nightStartTime,
        nightEndTime: data.nightEndTime,
        fadeMinutes: data.fadeMinutes,
        activeDays: data.activeDays,
        xiaomiChecklist: data.xiaomiChecklist,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeCloudLogs(
  userId: string,
  onLogs: (logs: ActivityLogEntry[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/logs`;
  const q = query(
    collection(db, 'users', userId, 'logs'),
    where('userId', '==', userId),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ActivityLogEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
        return {
          id: typeof data.id === 'string' ? data.id : d.id,
          userId: typeof data.userId === 'string' ? data.userId : userId,
          type: data.type,
          title: typeof data.title === 'string' ? data.title : 'Activity',
          durationSeconds: typeof data.durationSeconds === 'number' ? data.durationSeconds : 0,
          kelvinAtTime: typeof data.kelvinAtTime === 'number' ? data.kelvinAtTime : 3400,
          notes: typeof data.notes === 'string' ? data.notes : '',
          createdAtMs: ts,
        };
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onLogs(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createCloudActivityLog(
  user: User,
  entry: Omit<ActivityLogEntry, 'userId'>
): Promise<void> {
  const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `log_${Date.now()}`;
  const path = `users/${user.uid}/logs/${safeId}`;
  const ref = doc(db, 'users', user.uid, 'logs', safeId);

  try {
    await setDoc(ref, {
      id: safeId,
      userId: user.uid,
      type: entry.type,
      title: entry.title.trim().slice(0, BLUEPRINT_LIMITS.TITLE_MAX) || 'EyeCare Entry',
      durationSeconds: clamp(Math.round(entry.durationSeconds), 0, 7200),
      kelvinAtTime: clamp(Math.round(entry.kelvinAtTime), BLUEPRINT_LIMITS.KELVIN_MIN, BLUEPRINT_LIMITS.KELVIN_MAX),
      notes: entry.notes.trim().slice(0, BLUEPRINT_LIMITS.NOTES_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudActivityLog(userId: string, logId: string): Promise<void> {
  const path = `users/${userId}/logs/${logId}`;
  const ref = doc(db, 'users', userId, 'logs', logId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
