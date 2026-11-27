import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSevenDayBreakdown,
  computeUsageMetrics,
  formatCountdown,
  isWithinNightSchedule,
  kelvinToOverlayStyle,
  sanitizeSettings,
  validateCheckinInput,
} from './eyecare';

test('kelvinToOverlayStyle returns zero opacity when disabled and increases warmth as Kelvin drops', () => {
  const off = kelvinToOverlayStyle(2400, 40, false);
  assert.equal(off.blueReductionPercent, 0);
  assert.equal(off.tintColor, 'rgba(255, 160, 48, 0)');

  const warm = kelvinToOverlayStyle(2200, 35, true);
  const daylight = kelvinToOverlayStyle(5500, 10, true);
  assert.ok(warm.blueReductionPercent > daylight.blueReductionPercent);
  assert.ok(warm.blueReductionPercent <= 92);
});

test('isWithinNightSchedule handles overnight window accurately including weekday rollover', () => {
  const activeDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  // Tuesday 22:15 -> inside 21:30..07:00
  const tueNight = new Date(2026, 10, 24, 22, 15, 0); // 2026-11-24 is Tuesday
  assert.equal(isWithinNightSchedule(tueNight, '21:30', '07:00', activeDays, true), true);

  // Saturday 06:30 -> yesterday was Friday (active), so still inside Friday's overnight schedule
  const satEarly = new Date(2026, 10, 28, 6, 30, 0); // Saturday
  assert.equal(isWithinNightSchedule(satEarly, '21:30', '07:00', activeDays, true), true);

  // Sunday 06:30 -> yesterday was Saturday (inactive), so outside schedule
  const sunEarly = new Date(2026, 10, 29, 6, 30, 0); // Sunday
  assert.equal(isWithinNightSchedule(sunEarly, '21:30', '07:00', activeDays, true), false);

  // Disabled schedule always returns false
  assert.equal(isWithinNightSchedule(tueNight, '21:30', '07:00', activeDays, false), false);
});

test('formatCountdown pads minutes and seconds cleanly', () => {
  assert.equal(formatCountdown(1200), '20:00');
  assert.equal(formatCountdown(5), '00:05');
  assert.equal(formatCountdown(-4), '00:00');
});

test('computeUsageMetrics and computeSevenDayBreakdown aggregate logs reliably', () => {
  const now = new Date(2026, 10, 27, 14, 0, 0).getTime();
  const logs = [
    {
      id: '1',
      userId: 'u1',
      type: 'break_completed' as const,
      title: 'Break',
      durationSeconds: 20,
      kelvinAtTime: 3000,
      notes: '',
      createdAtMs: now - 1000,
    },
    {
      id: '2',
      userId: 'u1',
      type: 'break_skipped' as const,
      title: 'Skipped',
      durationSeconds: 0,
      kelvinAtTime: 4000,
      notes: '',
      createdAtMs: now - 2000,
    },
    {
      id: '3',
      userId: 'u1',
      type: 'exercise_completed' as const,
      title: 'Palming',
      durationSeconds: 120,
      kelvinAtTime: 3200,
      notes: '',
      createdAtMs: now - 86_400_000,
    },
  ];
  const metrics = computeUsageMetrics(logs);
  assert.equal(metrics.breaksCompleted, 1);
  assert.equal(metrics.breaksSkipped, 1);
  assert.equal(metrics.adherencePercent, 50);
  assert.equal(metrics.exerciseMinutes, 2);
  assert.equal(metrics.averageKelvin, 3400);

  const breakdown = computeSevenDayBreakdown(logs, new Date(now));
  assert.equal(breakdown.length, 7);
  assert.equal(breakdown[6].label, 'Today');
  assert.equal(breakdown[6].breaksCount, 1);
  assert.equal(breakdown[5].exercisesCount, 1);
});

test('sanitizeSettings clamps out-of-range inputs and validateCheckinInput rejects empty or oversized input', () => {
  const sanitized = sanitizeSettings({
    colorTempKelvin: 99999,
    dimnessPercent: -10,
    nightStartTime: 'invalid',
    breakIntervalMinutes: 500,
  });
  assert.equal(sanitized.colorTempKelvin, 6500);
  assert.equal(sanitized.dimnessPercent, 0);
  assert.equal(sanitized.nightStartTime, '21:30');
  assert.equal(sanitized.breakIntervalMinutes, 120);

  const badEmpty = validateCheckinInput('   ', 'ok');
  assert.equal(badEmpty.valid, false);

  const badLong = validateCheckinInput('Check-in', 'x'.repeat(300));
  assert.equal(badLong.valid, false);

  const good = validateCheckinInput('  Afternoon Check  ', '  Eyes feel great  ');
  assert.equal(good.valid, true);
});
