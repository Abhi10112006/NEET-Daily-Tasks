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

test('all levels and badges map to unique emblem assets and sort cleanly by prestige difficulty', async () => {
  const { BADGES, LEVELS, RARITY_META, getBadgesByPriority, getHighestPrestigeBadge } =
    await import('./config');

  const allPaths = [
    ...LEVELS.map((l) => l.emblemSrc),
    ...BADGES.map((b) => b.emblemSrc),
  ];
  assert.equal(allPaths.length, 18);
  assert.equal(new Set(allPaths).size, 18);
  for (const src of allPaths) {
    assert.match(src, /^\/emblems\/[a-z0-9_]+\.webp$/);
  }

  // Level rarity weights escalate monotonically from Starter to Mythic
  for (let i = 1; i < LEVELS.length; i++) {
    assert.ok(
      RARITY_META[LEVELS[i].rarity].weight >= RARITY_META[LEVELS[i - 1].rarity].weight
    );
  }
  assert.equal(LEVELS[LEVELS.length - 1].rarity, 'mythic');

  // Prestige sort places Mythic Sprint Legend first and Starter First Spark last
  const byPrestige = getBadgesByPriority('prestige');
  assert.equal(byPrestige[0].id, 'sprint_legend');
  assert.equal(byPrestige[0].rarity, 'mythic');
  assert.equal(byPrestige[1].id, 'final_countdown');
  assert.equal(byPrestige[1].rarity, 'legendary');
  assert.equal(byPrestige[byPrestige.length - 1].id, 'first_spark');

  // Journey sort places starter badge first
  const byJourney = getBadgesByPriority('journey');
  assert.equal(byJourney[0].id, 'first_spark');
  assert.equal(byJourney[byJourney.length - 1].id, 'sprint_legend');

  // Highest prestige helper selects hardest unlocked badge
  assert.equal(getHighestPrestigeBadge([]), null);
  assert.equal(getHighestPrestigeBadge(['first_spark', 'month_mastery', 'clean_sweep'])?.id, 'month_mastery');
});

