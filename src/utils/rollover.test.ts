import test from 'node:test';
import assert from 'node:assert/strict';
import type { AppState } from '../types/task';
import { computeExamPacing, getCurrentLevel, getStudyDateKey } from './config';
import {
  FULL_DAY_BONUS_XP,
  applyCompletionAwardIfNeeded,
  applyRolloverIfNeeded,
  completeTaskWithGamification,
  undoCompletedTaskWithGamification,
} from './rollover';

function makeState(overrides: Partial<AppState> = {}): AppState {
  return {
    settings: {
      theme: 'dark',
      rolloverHour: 4,
      neetDate: '2027-05-02',
    },
    studyDateKey: getStudyDateKey(4),
    dayNumber: 1,
    streak: 0,
    bestStreak: 0,
    fullDaysCount: 0,
    streakSavers: 0,
    todayAwarded: false,
    xp: 0,
    tasksCompletedTotal: 0,
    studyTasksCompleted: 0,
    examCountdownClear: false,
    unlockedBadgeIds: [],
    history: [],
    tasks: [
      { id: '1', text: 'Solve 30 Physics MCQs', type: 'daily', category: 'Study', done: false, pendingDays: 0 },
      { id: '2', text: 'Revise NCERT Biology', type: 'once', category: 'Study', done: false, pendingDays: 0 },
    ],
    ...overrides,
  };
}

test('applyRolloverIfNeeded is a no-op on the same study date', () => {
  const state = makeState();
  const result = applyRolloverIfNeeded(state);
  assert.equal(result.changed, false);
  assert.equal(result.nextState.dayNumber, 1);
  assert.equal(result.nextState.tasks.length, 2);
});

test('applyRolloverIfNeeded handles multi-day gaps accurately and consumes shields per missed day', () => {
  const state = makeState({
    studyDateKey: '2026-12-01',
    dayNumber: 5,
    streak: 4,
    bestStreak: 4,
    fullDaysCount: 4,
    streakSavers: 1,
    todayAwarded: true,
    tasks: [
      { id: '1', text: 'Daily Physics', type: 'daily', category: 'Study', done: true, pendingDays: 0 },
      { id: '2', text: 'One-off notes', type: 'once', category: 'Study', done: true, pendingDays: 0 },
    ],
  });

  // 3 days elapsed: Dec 1 (done) -> Dec 2 (saved via shield) -> Dec 3 (missed, streak resets) -> Dec 4 (active)
  const result = applyRolloverIfNeeded(state, new Date('2026-12-04T12:00:00'));
  assert.equal(result.changed, true);
  assert.equal(result.nextState.dayNumber, 8);
  assert.equal(result.nextState.streakSavers, 0);
  assert.equal(result.nextState.streak, 0);
  assert.equal(result.nextState.bestStreak, 4);
  assert.equal(result.nextState.history.find((h) => h.dayNumber === 5)?.status, 'done');
  assert.equal(result.nextState.history.find((h) => h.dayNumber === 6)?.status, 'saved');
  assert.equal(result.nextState.history.find((h) => h.dayNumber === 7)?.status, 'missed');
  assert.equal(result.nextState.tasks.length, 1);
  assert.equal(result.nextState.tasks[0].done, false);
});

test('completeTaskWithGamification awards XP, badges, full-day history, and undo reverses cleanly', () => {
  const state = makeState({
    studyDateKey: '2026-12-09',
    settings: { theme: 'dark', rolloverHour: 4, neetDate: '2026-12-25' },
  });

  // Complete first task -> unlocks First Spark badge + 25 XP
  const r1 = completeTaskWithGamification(state, '1');
  assert.equal(r1.xpGained, 25);
  assert.equal(r1.fullDayAwarded, false);
  assert.ok(r1.nextState.unlockedBadgeIds.includes('first_spark'));
  assert.equal(r1.celebration?.kind, 'badge');

  // Complete second (final) task -> full day clear (+25 + 100 XP), Clean Sweep & Final Countdown badges, immediate history entry
  const r2 = completeTaskWithGamification(r1.nextState, '2');
  assert.equal(r2.fullDayAwarded, true);
  assert.equal(r2.xpGained, 25 + FULL_DAY_BONUS_XP);
  assert.equal(r2.nextState.streak, 1);
  assert.equal(r2.nextState.todayAwarded, true);
  assert.equal(r2.nextState.history.find((h) => h.dayNumber === 1)?.status, 'done');
  assert.ok(r2.nextState.unlockedBadgeIds.includes('clean_sweep'));
  assert.ok(r2.nextState.unlockedBadgeIds.includes('final_countdown'));
  assert.equal(r2.celebration?.kind, 'full-day');

  // Undo second task -> reverses today's full-day award & XP honestly
  const undone = undoCompletedTaskWithGamification(r2.nextState, '2');
  assert.equal(undone.todayAwarded, false);
  assert.equal(undone.streak, 0);
  assert.equal(undone.xp, 25);
  assert.equal(undone.history.find((h) => h.dayNumber === 1), undefined);
});

test('applyCompletionAwardIfNeeded grants a streak saver on every 14th full day', () => {
  const state = makeState({
    streak: 13,
    bestStreak: 13,
    fullDaysCount: 13,
    streakSavers: 0,
    tasks: [
      { id: '1', text: 'Task 1', type: 'daily', category: 'Study', done: true, pendingDays: 0 },
    ],
  });

  const first = applyCompletionAwardIfNeeded(state);
  assert.equal(first.awarded, true);
  assert.equal(first.nextState.streak, 14);
  assert.equal(first.nextState.streakSavers, 1);
  assert.equal(first.nextState.todayAwarded, true);
  assert.ok(first.nextState.unlockedBadgeIds.includes('shield_bearer'));
});

test('computeExamPacing adapts sprint length & phase to remaining exam time', () => {
  const shortExam = computeExamPacing('2026-12-09', '2027-01-08', 1); // 30 days left
  assert.equal(shortExam.daysLeft, 30);
  assert.equal(shortExam.sprintTotalDays, 31);
  assert.equal(shortExam.urgency, 'sprint');

  const finalWeek = computeExamPacing('2026-12-09', '2026-12-14', 5); // 5 days left
  assert.equal(finalWeek.daysLeft, 5);
  assert.equal(finalWeek.urgency, 'final-week');

  const longExam = computeExamPacing('2026-12-09', '2027-05-02', 1); // 144 days left
  assert.equal(longExam.sprintTotalDays, 100);
  assert.equal(longExam.urgency, 'foundation');

  assert.equal(getCurrentLevel(0).level, 1);
  assert.equal(getCurrentLevel(250).level, 2);
  assert.equal(getCurrentLevel(10000).level, 8);
});
