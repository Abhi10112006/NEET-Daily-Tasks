import test from 'node:test';
import assert from 'node:assert/strict';
import type { AppState } from '../types/task';
import { getStudyDateKey } from './config';
import { applyCompletionAwardIfNeeded, applyRolloverIfNeeded } from './rollover';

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
    fullDaysCount: 0,
    streakSavers: 0,
    todayAwarded: false,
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

test('applyRolloverIfNeeded advances day, resets done daily tasks, and removes done once tasks', () => {
  const state = makeState({
    studyDateKey: '2020-01-01',
    dayNumber: 5,
    streak: 4,
    fullDaysCount: 4,
    todayAwarded: false,
    tasks: [
      { id: '1', text: 'Daily Physics', type: 'daily', category: 'Study', done: true, pendingDays: 0 },
      { id: '2', text: 'One-off notes', type: 'once', category: 'Study', done: true, pendingDays: 0 },
    ],
  });

  const result = applyRolloverIfNeeded(state);
  assert.equal(result.changed, true);
  assert.equal(result.nextState.dayNumber, 6);
  assert.equal(result.nextState.streak, 5);
  assert.equal(result.nextState.fullDaysCount, 5);
  assert.equal(result.nextState.history.at(-1)?.status, 'done');
  assert.equal(result.nextState.tasks.length, 1);
  assert.equal(result.nextState.tasks[0].id, '1');
  assert.equal(result.nextState.tasks[0].done, false);
});

test('applyRolloverIfNeeded uses a streak saver on missed day and sorts carried-over tasks first', () => {
  const state = makeState({
    studyDateKey: '2020-01-01',
    dayNumber: 15,
    streak: 14,
    streakSavers: 1,
    tasks: [
      { id: 'a', text: 'Fresh daily', type: 'daily', category: 'Study', done: true, pendingDays: 0 },
      { id: 'b', text: 'Unfinished task', type: 'once', category: 'Study', done: false, pendingDays: 1 },
    ],
  });

  const result = applyRolloverIfNeeded(state);
  assert.equal(result.changed, true);
  assert.equal(result.nextState.streak, 14);
  assert.equal(result.nextState.streakSavers, 0);
  assert.equal(result.nextState.history.at(-1)?.status, 'saved');
  assert.match(result.message ?? '', /Streak Saver/i);
  assert.equal(result.nextState.tasks[0].id, 'b');
  assert.equal(result.nextState.tasks[0].pendingDays, 2);
});

test('applyCompletionAwardIfNeeded awards once and grants a streak saver on every 14th full day', () => {
  const state = makeState({
    streak: 13,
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
  assert.match(first.message ?? '', /Streak Saver/i);

  const second = applyCompletionAwardIfNeeded(first.nextState);
  assert.equal(second.awarded, false);
  assert.equal(second.nextState.streak, 14);
});
