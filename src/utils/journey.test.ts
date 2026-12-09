import test from 'node:test';
import assert from 'node:assert/strict';
import { computeJourneyStats, getDayInspectorInfo, getPhaseForDay } from './journey';

test('computeJourneyStats counts completed and saved days accurately and adapts to exam horizon', () => {
  const stats = computeJourneyStats(
    10,
    [
      { dayNumber: 1, dateKey: '2026-12-01', status: 'done' },
      { dayNumber: 2, dateKey: '2026-12-02', status: 'done' },
      { dayNumber: 3, dateKey: '2026-12-03', status: 'saved' },
      { dayNumber: 4, dateKey: '2026-12-04', status: 'done' },
      { dayNumber: 4, dateKey: '2026-12-04', status: 'done' },
    ],
    '2026-12-09',
    '2027-05-02'
  );
  assert.equal(stats.completedDays, 3);
  assert.equal(stats.savedDays, 1);
  assert.equal(stats.activeDay, 10);
  assert.equal(stats.sprintTotalDays, 100);
  assert.equal(stats.remainingDays, 90);
  assert.equal(stats.consistencyPercent, 40);
  assert.equal(stats.phaseName, 'Phase 1 · Foundation');

  // Short exam horizon (25 days remaining from day 1 -> 26-day adapted sprint)
  const shortStats = computeJourneyStats(1, [], '2026-12-09', '2027-01-03');
  assert.equal(shortStats.sprintTotalDays, 26);
  assert.equal(shortStats.examPacing.urgency, 'sprint');
});

test('getDayInspectorInfo classifies done, saved, today, missed, upcoming, and milestones', () => {
  const todayInfo = getDayInspectorInfo(5, 5);
  assert.equal(todayInfo.status, 'today');
  assert.equal(todayInfo.badgeLabel, 'Today');

  const missedInfo = getDayInspectorInfo(2, 5);
  assert.equal(missedInfo.status, 'missed');

  const milestoneInfo = getDayInspectorInfo(14, 5);
  assert.equal(milestoneInfo.status, 'upcoming');
  assert.equal(milestoneInfo.isMilestone, true);
  assert.match(milestoneInfo.summary, /Streak Saver/i);

  const doneInfo = getDayInspectorInfo(1, 5, 'done');
  assert.equal(doneInfo.status, 'done');

  assert.equal(getPhaseForDay(60, 100), 'Phase 3 · Deep Focus');
  assert.equal(getPhaseForDay(100, 100), 'Phase 4 · Peak Sprint');
});
