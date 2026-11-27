export type FilterPreset = 'daylight' | 'reading' | 'night' | 'sleep' | 'custom';

export type ActivityLogType =
  | 'break_completed'
  | 'break_skipped'
  | 'exercise_completed'
  | 'manual_checkin';

export interface EyeCareSettings {
  displayName: string;
  filterEnabled: boolean;
  applyToLiveViewport: boolean;
  colorTempKelvin: number;
  dimnessPercent: number;
  preset: FilterPreset;
  breakIntervalMinutes: number;
  breakDurationSeconds: number;
  nightScheduleEnabled: boolean;
  nightStartTime: string;
  nightEndTime: string;
  fadeMinutes: number;
  activeDays: string[];
  xiaomiChecklist: string[];
}

export interface ActivityLogEntry {
  id: string;
  userId: string;
  type: ActivityLogType;
  title: string;
  durationSeconds: number;
  kelvinAtTime: number;
  notes: string;
  createdAtMs: number;
}

export interface UsageMetrics {
  breaksCompleted: number;
  breaksSkipped: number;
  adherencePercent: number;
  exerciseMinutes: number;
  totalCheckins: number;
  averageKelvin: number;
}

export interface DailyBreakdown {
  label: string;
  dateKey: string;
  breaksCount: number;
  exercisesCount: number;
}

export interface EyeExercise {
  id: string;
  title: string;
  durationSeconds: number;
  targetFocus: string;
  description: string;
  motionMode: 'palming' | 'figure8' | 'nearfar' | 'blink';
  steps: string[];
}

export const BLUEPRINT_LIMITS = {
  DISPLAY_NAME_MAX: 80,
  TITLE_MAX: 100,
  NOTES_MAX: 280,
  KELVIN_MIN: 1800,
  KELVIN_MAX: 6500,
  DIMNESS_MIN: 0,
  DIMNESS_MAX: 75,
  BREAK_INTERVAL_MIN: 5,
  BREAK_INTERVAL_MAX: 120,
  BREAK_DURATION_MIN: 10,
  BREAK_DURATION_MAX: 120,
  FADE_MINUTES_MIN: 0,
  FADE_MINUTES_MAX: 90,
  ACTIVE_DAYS_MAX: 7,
  XIAOMI_CHECKLIST_MAX: 10,
} as const;

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const PRESET_PROFILES: Record<
  Exclude<FilterPreset, 'custom'>,
  { label: string; kelvin: number; dimness: number; summary: string }
> = {
  daylight: {
    label: 'Daylight Crisp',
    kelvin: 5500,
    dimness: 5,
    summary: 'Light blue-spectrum reduction for bright indoor reading.',
  },
  reading: {
    label: 'Warm Paper',
    kelvin: 3800,
    dimness: 16,
    summary: 'Balanced amber warmth suited for long documents and messaging.',
  },
  night: {
    label: 'Evening Amber',
    kelvin: 2700,
    dimness: 32,
    summary: 'Noticeable amber shift for post-sunset screen sessions.',
  },
  sleep: {
    label: 'Deep Sleep',
    kelvin: 2000,
    dimness: 52,
    summary: 'Maximum warmth and extra dimming for dark bedrooms.',
  },
};

export const EYE_EXERCISES: EyeExercise[] = [
  {
    id: 'palming-rest',
    title: 'Warm Palming Rest',
    durationSeconds: 45,
    targetFocus: 'Optic nerve & eyelid relaxation',
    description: 'Cup warm palms gently over closed eyes without pressing on eyeballs.',
    motionMode: 'palming',
    steps: [
      'Rub your palms together briskly for 5 seconds until warm.',
      'Close your eyes softly and cup your palms lightly over your eye sockets.',
      'Breathe slowly and let residual after-images fade into calm darkness.',
    ],
  },
  {
    id: 'figure-eight',
    title: 'Figure-8 Smooth Pursuit',
    durationSeconds: 40,
    targetFocus: 'Extraocular muscle flexibility',
    description: 'Follow the moving focal orb smoothly along an infinity loop without moving your head.',
    motionMode: 'figure8',
    steps: [
      'Keep your head level and shoulders relaxed.',
      'Track the amber focal point smoothly across the horizontal figure-8 path.',
      'Keep breathing naturally; avoid squinting as the target crosses center.',
    ],
  },
  {
    id: 'near-far-shift',
    title: 'Near-Far Focus Shift',
    durationSeconds: 30,
    targetFocus: 'Ciliary lens accommodation',
    description: 'Alternate focus cleanly between your thumb at 25 cm and a distant point.',
    motionMode: 'nearfar',
    steps: [
      'Hold your thumb 25 cm in front of your nose and focus on the fingerprint.',
      'On the chime cue, shift focus to an object at least 6 meters (20 ft) away.',
      'Hold each focal plane for 5 full seconds before switching.',
    ],
  },
  {
    id: 'blink-reset',
    title: '20-Second Blink Reset',
    durationSeconds: 20,
    targetFocus: 'Tear film lubrication',
    description: 'Deliberate full-closure blinking to restore moisture during intense screen reading.',
    motionMode: 'blink',
    steps: [
      'Close both eyelids completely on each gentle contraction cue.',
      'Pause briefly with eyelids resting shut for half a second.',
      'Open smoothly without widening or straining your brow.',
    ],
  },
];

export const XIAOMI_PERMISSIONS = [
  {
    id: 'overlay',
    title: 'Display Over Other Apps',
    settingPath: 'Settings > Apps > Manage apps > EyeCare Pro > Other permissions',
    why: 'Allows the warm screen filter overlay to stay active above browsers, messaging apps, and video players.',
  },
  {
    id: 'autostart',
    title: 'Enable MIUI / HyperOS Autostart',
    settingPath: 'Security App > Permissions > Background autostart > EyeCare Pro',
    why: 'Prevents Xiaomi devices from stopping your 20-20-20 timer or night schedule after a reboot.',
  },
  {
    id: 'battery',
    title: 'Battery Saver: No Restrictions',
    settingPath: 'App Info > Battery saver > No restrictions',
    why: 'Stops aggressive MIUI power management from killing the foreground comfort service.',
  },
  {
    id: 'recents',
    title: 'Lock App in Recent Apps Tray',
    settingPath: 'Recent Apps > Long-press EyeCare Pro > Tap Padlock icon',
    why: 'Keeps the filter active even when you tap Clear All in the recent apps switcher.',
  },
  {
    id: 'notifications',
    title: 'Allow Break Reminder Notifications',
    settingPath: 'App Info > Notifications > Break Timers (Floating & Sound)',
    why: 'Ensures 20-20-20 rest alerts appear on time on Android 13+ and HyperOS.',
  },
] as const;

export function getDefaultSettings(): EyeCareSettings {
  return {
    displayName: 'EyeCare User',
    filterEnabled: true,
    applyToLiveViewport: false,
    colorTempKelvin: 3400,
    dimnessPercent: 20,
    preset: 'reading',
    breakIntervalMinutes: 20,
    breakDurationSeconds: 20,
    nightScheduleEnabled: true,
    nightStartTime: '21:30',
    nightEndTime: '07:00',
    fadeMinutes: 30,
    activeDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    xiaomiChecklist: ['overlay', 'notifications'],
  };
}

export function createSeedLogs(nowMs: number = Date.now()): ActivityLogEntry[] {
  const hour = 3_600_000;
  const day = 86_400_000;
  return [
    {
      id: 'seed-log-1',
      userId: 'local-guest',
      type: 'break_completed',
      title: '20-20-20 Distance Rest',
      durationSeconds: 20,
      kelvinAtTime: 3400,
      notes: 'Looked out the window across the street; eyes felt noticeably relaxed.',
      createdAtMs: nowMs - 2 * hour,
    },
    {
      id: 'seed-log-2',
      userId: 'local-guest',
      type: 'exercise_completed',
      title: 'Warm Palming Rest',
      durationSeconds: 45,
      kelvinAtTime: 2900,
      notes: 'Completed evening palming routine before reading.',
      createdAtMs: nowMs - 5 * hour,
    },
    {
      id: 'seed-log-3',
      userId: 'local-guest',
      type: 'break_completed',
      title: '20-20-20 Distance Rest',
      durationSeconds: 20,
      kelvinAtTime: 3800,
      notes: 'Morning coding block break completed.',
      createdAtMs: nowMs - 1 * day - 2 * hour,
    },
    {
      id: 'seed-log-4',
      userId: 'local-guest',
      type: 'break_skipped',
      title: '20-20-20 Distance Rest',
      durationSeconds: 0,
      kelvinAtTime: 4200,
      notes: 'Snoozed during a call.',
      createdAtMs: nowMs - 1 * day - 5 * hour,
    },
    {
      id: 'seed-log-5',
      userId: 'local-guest',
      type: 'exercise_completed',
      title: '20-Second Blink Reset',
      durationSeconds: 20,
      kelvinAtTime: 2700,
      notes: 'Quick tear-film reset during night reading.',
      createdAtMs: nowMs - 2 * day - 3 * hour,
    },
    {
      id: 'seed-log-6',
      userId: 'local-guest',
      type: 'manual_checkin',
      title: 'Evening Comfort Check-In',
      durationSeconds: 0,
      kelvinAtTime: 2400,
      notes: 'Switched Redmi screen to 2400K Evening Amber — zero glare.',
      createdAtMs: nowMs - 3 * day - 1 * hour,
    },
  ];
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function sanitizeSettings(raw: Partial<EyeCareSettings>): EyeCareSettings {
  const defaults = getDefaultSettings();
  const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
  const allowedPresets: FilterPreset[] = ['daylight', 'reading', 'night', 'sleep', 'custom'];

  const displayName =
    typeof raw.displayName === 'string' && raw.displayName.trim().length > 0
      ? raw.displayName.trim().slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX)
      : defaults.displayName;

  const activeDays = Array.isArray(raw.activeDays)
    ? raw.activeDays
        .filter((d): d is string => typeof d === 'string' && WEEKDAYS.includes(d as (typeof WEEKDAYS)[number]))
        .slice(0, BLUEPRINT_LIMITS.ACTIVE_DAYS_MAX)
    : defaults.activeDays;

  const xiaomiChecklist = Array.isArray(raw.xiaomiChecklist)
    ? Array.from(new Set(raw.xiaomiChecklist.filter((id): id is string => typeof id === 'string' && id.length <= 32))).slice(
        0,
        BLUEPRINT_LIMITS.XIAOMI_CHECKLIST_MAX
      )
    : defaults.xiaomiChecklist;

  return {
    displayName,
    filterEnabled: typeof raw.filterEnabled === 'boolean' ? raw.filterEnabled : defaults.filterEnabled,
    applyToLiveViewport:
      typeof raw.applyToLiveViewport === 'boolean' ? raw.applyToLiveViewport : defaults.applyToLiveViewport,
    colorTempKelvin: clamp(
      typeof raw.colorTempKelvin === 'number' && Number.isFinite(raw.colorTempKelvin)
        ? Math.round(raw.colorTempKelvin)
        : defaults.colorTempKelvin,
      BLUEPRINT_LIMITS.KELVIN_MIN,
      BLUEPRINT_LIMITS.KELVIN_MAX
    ),
    dimnessPercent: clamp(
      typeof raw.dimnessPercent === 'number' && Number.isFinite(raw.dimnessPercent)
        ? Math.round(raw.dimnessPercent)
        : defaults.dimnessPercent,
      BLUEPRINT_LIMITS.DIMNESS_MIN,
      BLUEPRINT_LIMITS.DIMNESS_MAX
    ),
    preset: allowedPresets.includes(raw.preset as FilterPreset) ? (raw.preset as FilterPreset) : defaults.preset,
    breakIntervalMinutes: clamp(
      typeof raw.breakIntervalMinutes === 'number' && Number.isFinite(raw.breakIntervalMinutes)
        ? Math.round(raw.breakIntervalMinutes)
        : defaults.breakIntervalMinutes,
      BLUEPRINT_LIMITS.BREAK_INTERVAL_MIN,
      BLUEPRINT_LIMITS.BREAK_INTERVAL_MAX
    ),
    breakDurationSeconds: clamp(
      typeof raw.breakDurationSeconds === 'number' && Number.isFinite(raw.breakDurationSeconds)
        ? Math.round(raw.breakDurationSeconds)
        : defaults.breakDurationSeconds,
      BLUEPRINT_LIMITS.BREAK_DURATION_MIN,
      BLUEPRINT_LIMITS.BREAK_DURATION_MAX
    ),
    nightScheduleEnabled:
      typeof raw.nightScheduleEnabled === 'boolean' ? raw.nightScheduleEnabled : defaults.nightScheduleEnabled,
    nightStartTime:
      typeof raw.nightStartTime === 'string' && timeRegex.test(raw.nightStartTime)
        ? raw.nightStartTime
        : defaults.nightStartTime,
    nightEndTime:
      typeof raw.nightEndTime === 'string' && timeRegex.test(raw.nightEndTime)
        ? raw.nightEndTime
        : defaults.nightEndTime,
    fadeMinutes: clamp(
      typeof raw.fadeMinutes === 'number' && Number.isFinite(raw.fadeMinutes)
        ? Math.round(raw.fadeMinutes)
        : defaults.fadeMinutes,
      BLUEPRINT_LIMITS.FADE_MINUTES_MIN,
      BLUEPRINT_LIMITS.FADE_MINUTES_MAX
    ),
    activeDays,
    xiaomiChecklist,
  };
}

export function kelvinToOverlayStyle(
  kelvin: number,
  dimnessPercent: number,
  enabled: boolean
): {
  tintColor: string;
  dimColor: string;
  blueReductionPercent: number;
} {
  if (!enabled) {
    return {
      tintColor: 'rgba(255, 160, 48, 0)',
      dimColor: 'rgba(10, 12, 18, 0)',
      blueReductionPercent: 0,
    };
  }

  const clampedK = clamp(kelvin, BLUEPRINT_LIMITS.KELVIN_MIN, BLUEPRINT_LIMITS.KELVIN_MAX);
  const clampedDim = clamp(dimnessPercent, BLUEPRINT_LIMITS.DIMNESS_MIN, BLUEPRINT_LIMITS.DIMNESS_MAX);

  // Normalized warmth: 0 at 6500K (cool daylight), 1 at 1800K (deep candle amber)
  const warmthRatio = (6500 - clampedK) / (6500 - 1800);
  const red = 255;
  const green = Math.round(212 - warmthRatio * 102); // 212 -> 110
  const blue = Math.round(140 - warmthRatio * 124); // 140 -> 16
  const tintAlpha = Number((0.04 + warmthRatio * 0.42).toFixed(3));
  const dimAlpha = Number(((clampedDim / 100) * 0.85).toFixed(3));
  const blueReductionPercent = Math.round(warmthRatio * 78 + (clampedDim / 75) * 14);

  return {
    tintColor: `rgba(${red}, ${green}, ${blue}, ${tintAlpha})`,
    dimColor: `rgba(8, 10, 16, ${dimAlpha})`,
    blueReductionPercent: clamp(blueReductionPercent, 0, 92),
  };
}

export function parseTimeToMinutes(timeStr: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeStr);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function getWeekdayCode(date: Date): string {
  const jsDay = date.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const map = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[jsDay] ?? 'Mon';
}

export function isWithinNightSchedule(
  date: Date,
  startTime: string,
  endTime: string,
  activeDays: string[],
  enabled: boolean
): boolean {
  if (!enabled || activeDays.length === 0) return false;
  const todayCode = getWeekdayCode(date);
  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);
  const nowMin = date.getHours() * 60 + date.getMinutes();

  if (startMin === endMin) {
    return activeDays.includes(todayCode);
  }

  if (startMin < endMin) {
    // Same-day window (e.g., 13:00 to 17:00)
    return activeDays.includes(todayCode) && nowMin >= startMin && nowMin < endMin;
  }

  // Overnight window (e.g., 21:30 to 07:00)
  if (nowMin >= startMin) {
    return activeDays.includes(todayCode);
  }
  if (nowMin < endMin) {
    const yesterday = new Date(date.getTime() - 86_400_000);
    return activeDays.includes(getWeekdayCode(yesterday));
  }
  return false;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeUsageMetrics(logs: ActivityLogEntry[]): UsageMetrics {
  const breaksCompleted = logs.filter((l) => l.type === 'break_completed').length;
  const breaksSkipped = logs.filter((l) => l.type === 'break_skipped').length;
  const totalBreakPrompts = breaksCompleted + breaksSkipped;
  const adherencePercent =
    totalBreakPrompts === 0 ? 100 : Math.round((breaksCompleted / totalBreakPrompts) * 100);

  const exerciseSeconds = logs
    .filter((l) => l.type === 'exercise_completed')
    .reduce((acc, item) => acc + item.durationSeconds, 0);

  const totalCheckins = logs.filter((l) => l.type === 'manual_checkin').length;

  const averageKelvin =
    logs.length === 0
      ? 3400
      : Math.round(logs.reduce((acc, item) => acc + item.kelvinAtTime, 0) / logs.length);

  return {
    breaksCompleted,
    breaksSkipped,
    adherencePercent,
    exerciseMinutes: Math.max(0, Math.round(exerciseSeconds / 60)),
    totalCheckins,
    averageKelvin,
  };
}

export function toLocalDateKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeSevenDayBreakdown(
  logs: ActivityLogEntry[],
  referenceDate: Date = new Date()
): DailyBreakdown[] {
  const days: DailyBreakdown[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(referenceDate.getTime() - offset * 86_400_000);
    const key = toLocalDateKey(d.getTime());
    const label = offset === 0 ? 'Today' : getWeekdayCode(d);
    const dayLogs = logs.filter((l) => toLocalDateKey(l.createdAtMs) === key);
    days.push({
      label,
      dateKey: key,
      breaksCount: dayLogs.filter((l) => l.type === 'break_completed').length,
      exercisesCount: dayLogs.filter((l) => l.type === 'exercise_completed').length,
    });
  }
  return days;
}

export function validateCheckinInput(
  title: string,
  notes: string
): { valid: true; cleanTitle: string; cleanNotes: string } | { valid: false; error: string } {
  const cleanTitle = title.trim();
  const cleanNotes = notes.trim();

  if (cleanTitle.length === 0) {
    return { valid: false, error: 'Please enter a short check-in title.' };
  }
  if (cleanTitle.length > BLUEPRINT_LIMITS.TITLE_MAX) {
    return {
      valid: false,
      error: `Title must be ${BLUEPRINT_LIMITS.TITLE_MAX} characters or fewer.`,
    };
  }
  if (cleanNotes.length > BLUEPRINT_LIMITS.NOTES_MAX) {
    return {
      valid: false,
      error: `Notes must be ${BLUEPRINT_LIMITS.NOTES_MAX} characters or fewer.`,
    };
  }
  return { valid: true, cleanTitle, cleanNotes };
}
