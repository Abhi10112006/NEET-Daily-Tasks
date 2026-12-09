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
  fullDaysCount: number;
  streakSavers: number;
  todayAwarded: boolean;
  history: DayHistory[];
  tasks: Task[];
}

export interface LevelInfo {
  level: number;
  name: string;
  minDay: number;
  range: string;
}
