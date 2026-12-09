import type { AppState, CelebrationPayload, DayHistory, DayStatus, Task } from '@/types/task';
import {
  addDaysToDateKey,
  computeDaysUntilExam,
  diffDateKeys,
  evaluateUnlockedBadges,
  getCurrentLevel,
  getStudyDateKey,
  getTaskXpValue,
  uid,
} from './config';

export const FULL_DAY_BONUS_XP = 100;

export interface RolloverResult {
  nextState: AppState;
  changed: boolean;
  message?: string;
}

function upsertHistory(history: DayHistory[], entry: DayHistory): DayHistory[] {
  const idx = history.findIndex((h) => h.dayNumber === entry.dayNumber);
  if (idx === -1) return [...history, entry];
  const copy = [...history];
  copy[idx] = entry;
  return copy;
}

export function applyRolloverIfNeeded(
  state: AppState,
  nowDate: Date = new Date()
): RolloverResult {
  const todayKey = getStudyDateKey(state.settings.rolloverHour, nowDate);

  // Sanitize any future date without wiping tasks or streak
  if (state.studyDateKey > todayKey) {
    return {
      changed: true,
      nextState: {
        ...state,
        studyDateKey: todayKey,
      },
    };
  }

  const elapsed = diffDateKeys(state.studyDateKey, todayKey);
  if (elapsed <= 0) {
    return { nextState: state, changed: false };
  }

  const cappedElapsed = Math.min(elapsed, 365);
  const total = state.tasks.length;
  const doneCount = state.tasks.filter((t) => t.done).length;

  let streak = state.streak;
  let bestStreak = Math.max(state.bestStreak || 0, streak);
  let fullDaysCount = state.fullDaysCount;
  let streakSavers = state.streakSavers;
  let xp = state.xp || 0;
  let examCountdownClear = Boolean(state.examCountdownClear);
  let history = [...state.history];
  let saversUsed = 0;

  // Step 1: Close out the previous active study day (`state.studyDateKey`)
  if (total > 0) {
    let status: DayStatus = 'missed';
    if (doneCount === total) {
      status = 'done';
      if (!state.todayAwarded) {
        streak += 1;
        bestStreak = Math.max(bestStreak, streak);
        fullDaysCount += 1;
        xp += FULL_DAY_BONUS_XP;
        if (fullDaysCount % 14 === 0) {
          streakSavers += 1;
        }
        const daysLeftThen = computeDaysUntilExam(state.studyDateKey, state.settings.neetDate);
        if (daysLeftThen <= 30) {
          examCountdownClear = true;
        }
      }
    } else {
      if (streakSavers > 0 && streak > 0) {
        streakSavers -= 1;
        saversUsed += 1;
        status = 'saved';
      } else {
        streak = 0;
        status = 'missed';
      }
    }
    history = upsertHistory(history, {
      dayNumber: state.dayNumber,
      dateKey: state.studyDateKey,
      status,
    });
  }

  // Step 2: Account for any intermediate skipped calendar days between studyDateKey and todayKey
  for (let gap = 1; gap < cappedElapsed; gap++) {
    const gapDayNumber = state.dayNumber + gap;
    const gapDateKey = addDaysToDateKey(state.studyDateKey, gap);
    if (total > 0) {
      if (streakSavers > 0 && streak > 0) {
        streakSavers -= 1;
        saversUsed += 1;
        history = upsertHistory(history, {
          dayNumber: gapDayNumber,
          dateKey: gapDateKey,
          status: 'saved',
        });
      } else {
        streak = 0;
        history = upsertHistory(history, {
          dayNumber: gapDayNumber,
          dateKey: gapDateKey,
          status: 'missed',
        });
      }
    }
  }

  // Step 3: Roll tasks forward (daily tasks reset; unfinished tasks carry forward with accurate pendingDays)
  const nextTasks: Task[] = [];
  for (const t of state.tasks) {
    if (t.done) {
      if (t.type === 'daily') {
        nextTasks.push({ ...t, done: false, pendingDays: 0 });
      }
    } else {
      nextTasks.push({ ...t, pendingDays: (t.pendingDays || 0) + cappedElapsed });
    }
  }

  // Sort unfinished carried-over tasks to the top
  nextTasks.sort((a, b) => (b.pendingDays || 0) - (a.pendingDays || 0));

  const nextStateBase: AppState = {
    ...state,
    streak,
    bestStreak,
    fullDaysCount,
    streakSavers,
    xp,
    examCountdownClear,
    history,
    tasks: nextTasks,
    dayNumber: state.dayNumber + cappedElapsed,
    studyDateKey: todayKey,
    todayAwarded: false,
  };

  const { allUnlockedIds } = evaluateUnlockedBadges(nextStateBase);
  const message =
    saversUsed > 0
      ? saversUsed === 1
        ? 'A Streak Saver protected your streak.'
        : `${saversUsed} Streak Savers protected your streak.`
      : undefined;

  return {
    changed: true,
    message,
    nextState: {
      ...nextStateBase,
      unlockedBadgeIds: allUnlockedIds,
    },
  };
}

export interface TaskCompletionResult {
  nextState: AppState;
  xpGained: number;
  fullDayAwarded: boolean;
  celebration?: CelebrationPayload;
  message?: string;
}

export function completeTaskWithGamification(
  state: AppState,
  taskId: string
): TaskCompletionResult {
  const target = state.tasks.find((t) => t.id === taskId);
  if (!target || target.done) {
    return { nextState: state, xpGained: 0, fullDayAwarded: false };
  }

  const prevLevel = getCurrentLevel(state.xp || 0);
  const taskXp = getTaskXpValue(target, state.streak);
  const nextTasks = state.tasks.map((t) => (t.id === taskId ? { ...t, done: true } : t));

  const total = nextTasks.length;
  const doneCount = nextTasks.filter((t) => t.done).length;
  const fullDayNow = total > 0 && doneCount === total && !state.todayAwarded;

  let xp = (state.xp || 0) + taskXp;
  let streak = state.streak;
  let bestStreak = Math.max(state.bestStreak || 0, streak);
  let fullDaysCount = state.fullDaysCount;
  let streakSavers = state.streakSavers;
  let todayAwarded = state.todayAwarded;
  let history = state.history;
  let examCountdownClear = Boolean(state.examCountdownClear);
  let earnedSaver = false;

  if (fullDayNow) {
    todayAwarded = true;
    streak += 1;
    bestStreak = Math.max(bestStreak, streak);
    fullDaysCount += 1;
    xp += FULL_DAY_BONUS_XP;
    earnedSaver = fullDaysCount % 14 === 0;
    if (earnedSaver) {
      streakSavers += 1;
    }
    const daysLeft = computeDaysUntilExam(state.studyDateKey, state.settings.neetDate);
    if (daysLeft <= 30) {
      examCountdownClear = true;
    }
    history = upsertHistory(history, {
      dayNumber: state.dayNumber,
      dateKey: state.studyDateKey,
      status: 'done',
    });
  }

  const candidate: AppState = {
    ...state,
    tasks: nextTasks,
    xp,
    streak,
    bestStreak,
    fullDaysCount,
    streakSavers,
    todayAwarded,
    examCountdownClear,
    history,
    tasksCompletedTotal: (state.tasksCompletedTotal || 0) + 1,
    studyTasksCompleted:
      (state.studyTasksCompleted || 0) + (target.category === 'Study' ? 1 : 0),
  };

  const { allUnlockedIds, newlyUnlocked } = evaluateUnlockedBadges(candidate);
  const nextState: AppState = {
    ...candidate,
    unlockedBadgeIds: allUnlockedIds,
  };

  const nextLevel = getCurrentLevel(xp);
  const leveledUp = nextLevel.level > prevLevel.level;
  const totalXpGained = taskXp + (fullDayNow ? FULL_DAY_BONUS_XP : 0);

  let celebration: CelebrationPayload | undefined;
  if (fullDayNow || leveledUp || newlyUnlocked.length > 0) {
    const daysLeft = computeDaysUntilExam(state.studyDateKey, state.settings.neetDate);
    const kind = fullDayNow ? 'full-day' : leveledUp ? 'level-up' : 'badge';
    const title = fullDayNow
      ? earnedSaver
        ? 'Day Cleared + Shield Earned!'
        : `Day ${state.dayNumber} Conquered!`
      : leveledUp
      ? `Level ${nextLevel.level} · ${nextLevel.name}`
      : `Badge Unlocked: ${newlyUnlocked[0].name}`;

    const subtitle = fullDayNow
      ? daysLeft === 0
        ? 'Exam day clear! You showed up at your very best.'
        : `${streak}-day streak locked in · ${daysLeft} days to your target exam.`
      : leveledUp
      ? nextLevel.tagline
      : newlyUnlocked[0].description;

    celebration = {
      id: uid(),
      kind,
      title,
      subtitle,
      xpGained: totalXpGained,
      unlockedBadges: newlyUnlocked,
      newLevel: leveledUp ? nextLevel : undefined,
    };
  }

  return {
    nextState,
    xpGained: totalXpGained,
    fullDayAwarded: fullDayNow,
    celebration,
    message: earnedSaver
      ? '14 full days done! You earned a Streak Saver shield.'
      : fullDayNow
      ? 'All tasks done for today!'
      : undefined,
  };
}

export function undoCompletedTaskWithGamification(
  state: AppState,
  taskId: string
): AppState {
  const target = state.tasks.find((t) => t.id === taskId);
  if (!target || !target.done) return state;

  const nextTasks = state.tasks.map((t) => (t.id === taskId ? { ...t, done: false } : t));
  let streak = state.streak;
  let fullDaysCount = state.fullDaysCount;
  let streakSavers = state.streakSavers;
  let todayAwarded = state.todayAwarded;
  let history = state.history;
  let xp = state.xp || 0;

  if (todayAwarded) {
    const earnedSaverToday = fullDaysCount > 0 && fullDaysCount % 14 === 0;
    todayAwarded = false;
    streak = Math.max(0, streak - 1);
    fullDaysCount = Math.max(0, fullDaysCount - 1);
    if (earnedSaverToday) {
      streakSavers = Math.max(0, streakSavers - 1);
    }
    xp = Math.max(0, xp - FULL_DAY_BONUS_XP);
    history = history.filter((h) => h.dayNumber !== state.dayNumber);
  }

  const taskXp = getTaskXpValue(target, streak);
  xp = Math.max(0, xp - taskXp);

  return {
    ...state,
    tasks: nextTasks,
    xp,
    streak,
    fullDaysCount,
    streakSavers,
    todayAwarded,
    history,
    tasksCompletedTotal: Math.max(0, (state.tasksCompletedTotal || 0) - 1),
    studyTasksCompleted: Math.max(
      0,
      (state.studyTasksCompleted || 0) - (target.category === 'Study' ? 1 : 0)
    ),
  };
}

export interface AwardResult {
  nextState: AppState;
  awarded: boolean;
  message?: string;
}

export function applyCompletionAwardIfNeeded(state: AppState): AwardResult {
  const total = state.tasks.length;
  const doneCount = state.tasks.filter((t) => t.done).length;

  if (total > 0 && doneCount === total && !state.todayAwarded) {
    const streak = state.streak + 1;
    const bestStreak = Math.max(state.bestStreak || 0, streak);
    const fullDaysCount = state.fullDaysCount + 1;
    const earnedSaver = fullDaysCount % 14 === 0;
    const streakSavers = state.streakSavers + (earnedSaver ? 1 : 0);
    const xp = (state.xp || 0) + FULL_DAY_BONUS_XP;
    const daysLeft = computeDaysUntilExam(state.studyDateKey, state.settings.neetDate);
    const history = upsertHistory(state.history, {
      dayNumber: state.dayNumber,
      dateKey: state.studyDateKey,
      status: 'done',
    });

    const candidate: AppState = {
      ...state,
      todayAwarded: true,
      streak,
      bestStreak,
      fullDaysCount,
      streakSavers,
      xp,
      examCountdownClear: Boolean(state.examCountdownClear) || daysLeft <= 30,
      history,
    };
    const { allUnlockedIds } = evaluateUnlockedBadges(candidate);

    return {
      awarded: true,
      message: earnedSaver
        ? '14 full days done! You earned a Streak Saver.'
        : 'All tasks done for today!',
      nextState: {
        ...candidate,
        unlockedBadgeIds: allUnlockedIds,
      },
    };
  }

  return { nextState: state, awarded: false };
}
