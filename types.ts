
export interface Habit {
  id: string;
  name: string;
  emoji: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  color: string;
  // Optional extended properties
  icon?: string;
  target?: string;
  reminder?: string;
  createdAt?: string;
}

export interface DailyLog {
  [habitId: string]: {
    [date: string]: boolean;
  };
}

export interface HabitStats {
  completionRate: number;
  currentStreak: number;
  missedDays: number;
  completedDays: number;
  daysElapsed: number;
}

export interface AIInsight {
  message: string;
  type: "motivation" | "warning" | "kudos";
}

export interface UserProfile {
    xp: number;
    level: string;
    levelProgress: number; // 0-100
    nextLevelXp: number;
}