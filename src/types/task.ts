export type TaskType = 'once' | 'daily';
export type TaskCategory = 'Study' | 'Home' | 'Health' | 'Other';
export type ThemeMode = 'dark' | 'light';
export type DayStatus = 'done' | 'saved' | 'missed';

export interface Task {
  id: string;
  text: string;
  type: TaskType;
  category: TaskCategory;
  done: boolean;
  pendingDays: number;
}

export interface DayHistory {
  dayNumber: number;
  dateKey: string;
  status: DayStatus;
}

export interface AppSettings {
  theme: ThemeMode;
  rolloverHour: number;
  neetDate: string;
}

export interface AppState {
  settings: AppSettings;
  studyDateKey: string;
  dayNumber: number;
  streak: number;
  bestStreak: number;
  fullDaysCount: number;
  streakSavers: number;
  todayAwarded: boolean;
  xp: number;
  tasksCompletedTotal: number;
  studyTasksCompleted: number;
  examCountdownClear: boolean;
  unlockedBadgeIds: string[];
  history: DayHistory[];
  tasks: Task[];
}

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface LevelInfo {
  level: number;
  name: string;
  minXp: number;
  minDay: number;
  range: string;
  tagline: string;
  rarity: RarityTier;
  emblemSrc: string;
  accent: string;
}

export interface BadgeInfo {
  id: string;
  name: string;
  description: string;
  category: 'streak' | 'mastery' | 'exam';
  accent: string;
  rarity: RarityTier;
  difficultyRank: number;
  emblemSrc: string;
}

export interface CelebrationPayload {
  id: string;
  kind: 'full-day' | 'level-up' | 'badge';
  title: string;
  subtitle: string;
  xpGained: number;
  unlockedBadges: BadgeInfo[];
  newLevel?: LevelInfo;
}
