import type { AppState, BadgeInfo, LevelInfo, RarityTier, Task } from '@/types/task';

export const STORAGE_KEY = 'm3_daily_tasks_neet_v1';

export interface RarityMetadata {
  tier: RarityTier;
  label: string;
  weight: number;
  accent: string;
  textClass: string;
}

export const RARITY_META: Record<RarityTier, RarityMetadata> = {
  common: {
    tier: 'common',
    label: 'Starter',
    weight: 1,
    accent: '#64748b',
    textClass: 'text-slate-500 dark:text-slate-400',
  },
  uncommon: {
    tier: 'uncommon',
    label: 'Uncommon',
    weight: 2,
    accent: '#d97706',
    textClass: 'text-amber-600 dark:text-amber-400',
  },
  rare: {
    tier: 'rare',
    label: 'Rare',
    weight: 3,
    accent: '#3b82f6',
    textClass: 'text-blue-600 dark:text-sky-400',
  },
  epic: {
    tier: 'epic',
    label: 'Epic',
    weight: 4,
    accent: '#a855f7',
    textClass: 'text-purple-600 dark:text-purple-400',
  },
  legendary: {
    tier: 'legendary',
    label: 'Legendary',
    weight: 5,
    accent: '#eab308',
    textClass: 'text-amber-600 dark:text-amber-300',
  },
  mythic: {
    tier: 'mythic',
    label: 'Mythic',
    weight: 6,
    accent: '#10b981',
    textClass: 'text-emerald-600 dark:text-emerald-300',
  },
};

export const LEVELS: LevelInfo[] = [
  {
    level: 1,
    name: 'Spark Seeker',
    minXp: 0,
    minDay: 0,
    range: '0 XP',
    tagline: 'Every top rank begins with day one.',
    rarity: 'common',
    emblemSrc: '/emblems/level_1.webp',
    accent: '#3b82f6',
  },
  {
    level: 2,
    name: 'Habit Builder',
    minXp: 250,
    minDay: 3,
    range: '250 XP',
    tagline: 'Consistency is starting to stick.',
    rarity: 'common',
    emblemSrc: '/emblems/level_2.webp',
    accent: '#10b981',
  },
  {
    level: 3,
    name: 'Steady Scholar',
    minXp: 700,
    minDay: 7,
    range: '700 XP',
    tagline: 'Daily discipline beats sudden bursts.',
    rarity: 'uncommon',
    emblemSrc: '/emblems/level_3.webp',
    accent: '#d97706',
  },
  {
    level: 4,
    name: 'Focus Architect',
    minXp: 1500,
    minDay: 14,
    range: '1,500 XP',
    tagline: 'You protect your focus like a pro.',
    rarity: 'rare',
    emblemSrc: '/emblems/level_4.webp',
    accent: '#2563eb',
  },
  {
    level: 5,
    name: 'Momentum Master',
    minXp: 2800,
    minDay: 30,
    range: '2,800 XP',
    tagline: 'Unstoppable daily study momentum.',
    rarity: 'rare',
    emblemSrc: '/emblems/level_5.webp',
    accent: '#a855f7',
  },
  {
    level: 6,
    name: 'Syllabus Tactician',
    minXp: 4600,
    minDay: 50,
    range: '4,600 XP',
    tagline: 'High-yield mastery in full swing.',
    rarity: 'epic',
    emblemSrc: '/emblems/level_6.webp',
    accent: '#06b6d4',
  },
  {
    level: 7,
    name: 'Top-Rank Contender',
    minXp: 7000,
    minDay: 75,
    range: '7,000 XP',
    tagline: 'Built for exam pressure and precision.',
    rarity: 'legendary',
    emblemSrc: '/emblems/level_7.webp',
    accent: '#eab308',
  },
  {
    level: 8,
    name: 'Exam Champion',
    minXp: 10000,
    minDay: 100,
    range: '10,000 XP',
    tagline: 'Peak discipline. Ready to conquer.',
    rarity: 'mythic',
    emblemSrc: '/emblems/level_8.webp',
    accent: '#f59e0b',
  },
];

export const BADGES: BadgeInfo[] = [
  {
    id: 'first_spark',
    name: 'First Spark',
    description: 'Complete your very first task',
    category: 'mastery',
    accent: '#0F6FFF',
    rarity: 'common',
    difficultyRank: 1,
    emblemSrc: '/emblems/badge_first_spark.webp',
  },
  {
    id: 'clean_sweep',
    name: 'Clean Sweep',
    description: 'Finish 100% of tasks in a day',
    category: 'mastery',
    accent: '#30d158',
    rarity: 'common',
    difficultyRank: 2,
    emblemSrc: '/emblems/badge_clean_sweep.webp',
  },
  {
    id: 'ignition_3',
    name: '3-Day Ignition',
    description: 'Build a 3-day consecutive streak',
    category: 'streak',
    accent: '#f59e0b',
    rarity: 'uncommon',
    difficultyRank: 3,
    emblemSrc: '/emblems/badge_ignition_3.webp',
  },
  {
    id: 'week_warrior',
    name: 'Week Warrior',
    description: 'Hold a 7-day study streak',
    category: 'streak',
    accent: '#f97316',
    rarity: 'uncommon',
    difficultyRank: 4,
    emblemSrc: '/emblems/badge_week_warrior.webp',
  },
  {
    id: 'shield_bearer',
    name: 'Shield Bearer',
    description: 'Complete 14 full days & earn a Streak Saver',
    category: 'streak',
    accent: '#eab308',
    rarity: 'rare',
    difficultyRank: 5,
    emblemSrc: '/emblems/badge_shield_bearer.webp',
  },
  {
    id: 'study_50',
    name: 'NCERT Tactician',
    description: 'Complete 50 Study tasks',
    category: 'mastery',
    accent: '#3b82f6',
    rarity: 'rare',
    difficultyRank: 6,
    emblemSrc: '/emblems/badge_study_50.webp',
  },
  {
    id: 'month_mastery',
    name: 'Month of Mastery',
    description: 'Achieve a 30-day streak',
    category: 'streak',
    accent: '#a855f7',
    rarity: 'epic',
    difficultyRank: 7,
    emblemSrc: '/emblems/badge_month_mastery.webp',
  },
  {
    id: 'halfway_hero',
    name: 'Halfway Hero',
    description: 'Conquer 50 full study days',
    category: 'exam',
    accent: '#06b6d4',
    rarity: 'epic',
    difficultyRank: 8,
    emblemSrc: '/emblems/badge_halfway_hero.webp',
  },
  {
    id: 'final_countdown',
    name: 'Final Countdown',
    description: 'Clear a full day within 30 days of your exam',
    category: 'exam',
    accent: '#ec4899',
    rarity: 'legendary',
    difficultyRank: 9,
    emblemSrc: '/emblems/badge_final_countdown.webp',
  },
  {
    id: 'sprint_legend',
    name: 'Sprint Legend',
    description: 'Complete 100 full days of discipline',
    category: 'exam',
    accent: '#30d158',
    rarity: 'mythic',
    difficultyRank: 10,
    emblemSrc: '/emblems/badge_sprint_legend.webp',
  },
];

export function getBadgesByPriority(mode: 'prestige' | 'journey'): BadgeInfo[] {
  if (mode === 'journey') {
    return [...BADGES].sort((a, b) => a.difficultyRank - b.difficultyRank);
  }
  return [...BADGES].sort((a, b) => b.difficultyRank - a.difficultyRank);
}

export function getHighestPrestigeBadge(unlockedBadgeIds: string[]): BadgeInfo | null {
  if (!unlockedBadgeIds || unlockedBadgeIds.length === 0) return null;
  const set = new Set(unlockedBadgeIds);
  let best: BadgeInfo | null = null;
  for (const b of BADGES) {
    if (set.has(b.id)) {
      if (!best || b.difficultyRank > best.difficultyRank) {
        best = b;
      }
    }
  }
  return best;
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function getStudyDateKey(rolloverHour = 4, dateObj: Date = new Date()): string {
  const shifted = new Date(dateObj.getTime() - rolloverHour * 3600 * 1000);
  const y = shifted.getFullYear();
  const m = String(shifted.getMonth() + 1).padStart(2, '0');
  const d = String(shifted.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKeyUTC(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return Date.UTC(2026, 0, 1);
  }
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const ms = parseDateKeyUTC(dateKey) + deltaDays * 86400000;
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function diffDateKeys(fromKey: string, toKey: string): number {
  const diffMs = parseDateKeyUTC(toKey) - parseDateKeyUTC(fromKey);
  return Math.round(diffMs / 86400000);
}

export function formatReadableDate(dateKey: string): string {
  try {
    const dt = new Date(dateKey + 'T12:00:00');
    return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return dateKey;
  }
}

export function formatFullDate(dateKey: string): string {
  try {
    const dt = new Date(dateKey + 'T12:00:00');
    return dt.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateKey;
  }
}

export function haptic(): void {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate(10);
    } catch {
      // ignore unsupported vibration errors
    }
  }
}

export function getStreakMultiplier(streak: number): number {
  if (streak >= 30) return 2.0;
  if (streak >= 14) return 1.5;
  if (streak >= 7) return 1.25;
  if (streak >= 3) return 1.1;
  return 1.0;
}

export function getTaskXpValue(task: Pick<Task, 'category'>, streak: number): number {
  const base = task.category === 'Study' ? 25 : 20;
  return Math.round(base * getStreakMultiplier(streak));
}

export function getCurrentLevel(xp: number): LevelInfo {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (xp >= lvl.minXp) current = lvl;
  }
  return current;
}

export function getLevelProgress(xp: number): {
  current: LevelInfo;
  next: LevelInfo | null;
  percent: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
} {
  const current = getCurrentLevel(xp);
  const next = LEVELS.find((l) => l.level === current.level + 1) ?? null;
  if (!next) {
    return {
      current,
      next: null,
      percent: 100,
      xpIntoLevel: xp - current.minXp,
      xpNeededForNext: 0,
    };
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const xpIntoLevel = Math.max(0, xp - current.minXp);
  const percent = Math.min(100, Math.round((xpIntoLevel / span) * 100));
  return {
    current,
    next,
    percent,
    xpIntoLevel,
    xpNeededForNext: Math.max(0, next.minXp - xp),
  };
}

export function computeDaysUntilExam(studyDateKey: string, examDateKey: string): number {
  return Math.max(0, diffDateKeys(studyDateKey, examDateKey));
}

export interface ExamPacingPlan {
  daysLeft: number;
  sprintTotalDays: number;
  sprintDay: number;
  phaseTitle: string;
  phaseAdvice: string;
  urgency: 'foundation' | 'momentum' | 'sprint' | 'final-week' | 'exam-day';
}

export function computeExamPacing(
  studyDateKey: string,
  examDateKey: string,
  dayNumber: number
): ExamPacingPlan {
  const daysLeft = computeDaysUntilExam(studyDateKey, examDateKey);
  const activeDay = Math.max(1, dayNumber);

  // If the exam is closer than the remaining 100-day window, adapt sprint length to match exam horizon
  const naturalTotal = activeDay + daysLeft;
  const sprintTotalDays =
    daysLeft === 0
      ? Math.max(1, Math.min(100, activeDay))
      : naturalTotal < 100
      ? Math.max(7, naturalTotal)
      : 100;

  const sprintDay = Math.min(sprintTotalDays, activeDay);

  if (daysLeft === 0) {
    return {
      daysLeft,
      sprintTotalDays,
      sprintDay,
      phaseTitle: 'Exam Day',
      phaseAdvice: 'Trust your preparation. Stay calm and focused.',
      urgency: 'exam-day',
    };
  }
  if (daysLeft <= 7) {
    return {
      daysLeft,
      sprintTotalDays,
      sprintDay,
      phaseTitle: 'Exam Week Taper',
      phaseAdvice: 'Light formula recall, sleep well, protect your confidence.',
      urgency: 'final-week',
    };
  }
  if (daysLeft <= 30) {
    return {
      daysLeft,
      sprintTotalDays,
      sprintDay,
      phaseTitle: 'Final 30-Day Sprint',
      phaseAdvice: 'High-yield NCERT revision, mock analysis & speed drills.',
      urgency: 'sprint',
    };
  }
  if (daysLeft <= 90) {
    return {
      daysLeft,
      sprintTotalDays,
      sprintDay,
      phaseTitle: 'Mock Acceleration',
      phaseAdvice: 'Full-length tests, mistake notebooks & weak-topic fixes.',
      urgency: 'momentum',
    };
  }
  return {
    daysLeft,
    sprintTotalDays,
    sprintDay,
    phaseTitle: 'Foundation Mastery',
    phaseAdvice: 'Build deep NCERT clarity and lock in your daily streak.',
    urgency: 'foundation',
  };
}

export function evaluateUnlockedBadges(state: AppState): {
  allUnlockedIds: string[];
  newlyUnlocked: BadgeInfo[];
} {
  const prevSet = new Set(state.unlockedBadgeIds || []);
  const bestStreak = Math.max(state.bestStreak || 0, state.streak || 0);
  const earnedIds = new Set<string>(prevSet);

  const checks: [string, boolean][] = [
    ['first_spark', (state.tasksCompletedTotal || 0) >= 1 || state.tasks.some((t) => t.done)],
    ['clean_sweep', (state.fullDaysCount || 0) >= 1],
    ['ignition_3', bestStreak >= 3],
    ['week_warrior', bestStreak >= 7],
    ['shield_bearer', (state.fullDaysCount || 0) >= 14 || (state.streakSavers || 0) >= 1],
    ['study_50', (state.studyTasksCompleted || 0) >= 50],
    ['month_mastery', bestStreak >= 30],
    ['halfway_hero', (state.fullDaysCount || 0) >= 50],
    ['final_countdown', Boolean(state.examCountdownClear)],
    ['sprint_legend', (state.fullDaysCount || 0) >= 100],
  ];

  const newlyUnlocked: BadgeInfo[] = [];
  for (const [id, ok] of checks) {
    if (ok) {
      earnedIds.add(id);
      if (!prevSet.has(id)) {
        const info = BADGES.find((b) => b.id === id);
        if (info) newlyUnlocked.push(info);
      }
    }
  }

  return {
    allUnlockedIds: Array.from(earnedIds),
    newlyUnlocked,
  };
}
