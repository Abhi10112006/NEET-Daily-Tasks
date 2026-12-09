import type { DayHistory } from '@/types/task';
import { computeExamPacing, type ExamPacingPlan } from './config';

export interface JourneyStats {
  completedDays: number;
  savedDays: number;
  activeDay: number;
  sprintTotalDays: number;
  remainingDays: number;
  consistencyPercent: number;
  phaseName: string;
  examPacing: ExamPacingPlan;
}

export interface DayInspectorInfo {
  day: number;
  status: 'done' | 'saved' | 'today' | 'missed' | 'upcoming';
  badgeLabel: string;
  summary: string;
  isMilestone: boolean;
}

export function getPhaseForDay(day: number, sprintTotal = 100): string {
  const ratio = day / Math.max(1, sprintTotal);
  if (ratio <= 0.25) return 'Phase 1 · Foundation';
  if (ratio <= 0.5) return 'Phase 2 · Momentum';
  if (ratio <= 0.75) return 'Phase 3 · Deep Focus';
  return 'Phase 4 · Peak Sprint';
}

export function computeJourneyStats(
  dayNumber: number,
  history: DayHistory[],
  studyDateKey = '2026-12-09',
  neetDate = '2027-05-02'
): JourneyStats {
  const examPacing = computeExamPacing(studyDateKey, neetDate, dayNumber);
  const sprintTotalDays = examPacing.sprintTotalDays;
  const activeDay = Math.max(1, Math.min(sprintTotalDays, dayNumber));
  let completedDays = 0;
  let savedDays = 0;
  const seen = new Set<number>();

  for (const entry of history) {
    if (entry.dayNumber < 1 || entry.dayNumber > sprintTotalDays || seen.has(entry.dayNumber)) {
      continue;
    }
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
    sprintTotalDays,
    remainingDays: Math.max(0, sprintTotalDays - activeDay),
    consistencyPercent,
    phaseName: getPhaseForDay(activeDay, sprintTotalDays),
    examPacing,
  };
}

export function getDayInspectorInfo(
  day: number,
  currentDayNumber: number,
  status?: DayHistory['status'],
  sprintTotalDays = 100
): DayInspectorInfo {
  const isFinal = day === sprintTotalDays;
  const isMilestone = day % 14 === 0 || isFinal;
  const milestoneNote = isFinal
    ? `Final Day ${sprintTotalDays} Sprint Champion milestone`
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
        : 'Finish all tasks today to lock in your streak & +100 XP bonus.',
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
    summary:
      milestoneNote ||
      `${day - currentDayNumber} day${day - currentDayNumber === 1 ? '' : 's'} ahead in your exam sprint.`,
    isMilestone,
  };
}
