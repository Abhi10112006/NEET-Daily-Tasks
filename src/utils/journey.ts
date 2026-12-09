import type { DayHistory } from '@/types/task';

export interface JourneyStats {
  completedDays: number;
  savedDays: number;
  activeDay: number;
  remainingDays: number;
  consistencyPercent: number;
  phaseName: string;
}

export interface DayInspectorInfo {
  day: number;
  status: 'done' | 'saved' | 'today' | 'missed' | 'upcoming';
  badgeLabel: string;
  summary: string;
  isMilestone: boolean;
}

export function getPhaseForDay(day: number): string {
  if (day <= 25) return 'Phase 1 · Foundation';
  if (day <= 50) return 'Phase 2 · Momentum';
  if (day <= 75) return 'Phase 3 · Deep Focus';
  return 'Phase 4 · Peak Sprint';
}

export function computeJourneyStats(
  dayNumber: number,
  history: DayHistory[]
): JourneyStats {
  const activeDay = Math.max(1, Math.min(100, dayNumber));
  let completedDays = 0;
  let savedDays = 0;
  const seen = new Set<number>();

  for (const entry of history) {
    if (entry.dayNumber < 1 || entry.dayNumber > 100 || seen.has(entry.dayNumber)) continue;
    seen.add(entry.dayNumber);
    if (entry.status === 'done') completedDays += 1;
    else if (entry.status === 'saved') savedDays += 1;
  }

  const protectedDays = completedDays + savedDays;
  const consistencyPercent = Math.min(
    100,
    Math.round((protectedDays / Math.max(1, activeDay)) * 100)
  );

  return {
    completedDays,
    savedDays,
    activeDay,
    remainingDays: Math.max(0, 100 - activeDay),
    consistencyPercent,
    phaseName: getPhaseForDay(activeDay),
  };
}

export function getDayInspectorInfo(
  day: number,
  currentDayNumber: number,
  status?: DayHistory['status']
): DayInspectorInfo {
  const isMilestone = day % 14 === 0 || day === 100;
  const milestoneNote =
    day === 100
      ? 'Final 100-Day Champion milestone'
      : day % 14 === 0
      ? 'Streak Saver shield milestone (+1 shield)'
      : '';

  if (status === 'done') {
    return {
      day,
      status: 'done',
      badgeLabel: 'Completed',
      summary: milestoneNote || 'All scheduled tasks completed on time.',
      isMilestone,
    };
  }
  if (status === 'saved') {
    return {
      day,
      status: 'saved',
      badgeLabel: 'Shield Saved',
      summary: 'Protected by a Streak Saver shield.',
      isMilestone,
    };
  }
  if (day === currentDayNumber) {
    return {
      day,
      status: 'today',
      badgeLabel: 'Today',
      summary: milestoneNote
        ? `Finish today’s tasks to unlock: ${milestoneNote}.`
        : 'Finish all tasks today to lock in your streak.',
      isMilestone,
    };
  }
  if (day < currentDayNumber) {
    return {
      day,
      status: 'missed',
      badgeLabel: 'Missed',
      summary: 'No full completion recorded on this day.',
      isMilestone,
    };
  }
  return {
    day,
    status: 'upcoming',
    badgeLabel: 'Upcoming',
    summary: milestoneNote || `${day - currentDayNumber} day${day - currentDayNumber === 1 ? '' : 's'} ahead in your 100-day sprint.`,
    isMilestone,
  };
}
