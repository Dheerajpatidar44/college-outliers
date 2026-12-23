export interface Lesson {
  id: string;
  title: string;
  duration: string;
  xp: number;
  summary: string;
  content: string[];
  keyTakeaways: string[];
  codeSnippet?: {
    language: string;
    label: string;
    code: string;
  };
}

export interface LearningModule {
  id: string;
  title: string;
  subtitle: string;
  category: "Data Analytics";
  level: "Beginner" | "Intermediate" | "Practical";
  duration: string;
  xpReward: number;
  accent: "indigo" | "emerald" | "amber" | "sky" | "rose";
  icon: "compass" | "table" | "database" | "code" | "bar-chart";
  lessons: Lesson[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  moduleId: string;
  difficulty: "Easy" | "Medium" | "Hard";
  duration: string;
  xpReward: number;
  questions: QuizQuestion[];
}

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  icon: "flame" | "zap" | "trophy" | "database" | "target" | "sparkles" | "rocket" | "shield";
  color: "amber" | "indigo" | "emerald" | "rose" | "sky";
  requirement: string;
  unlockedByDefault?: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  college: string;
  city: string;
  xpWeekly: number;
  xpAllTime: number;
  streak: number;
  level: number;
  avatarInitials: string;
  avatarColor: string;
  isCurrentUser?: boolean;
}

export interface UserState {
  isAuthenticated: boolean;
  name: string;
  email: string;
  college: string;
  city: string;
  selectedCategory: string;
  xp: number;
  streak: number;
  completedLessons: string[];
  quizScores: Record<string, number>;
  gamesPlayed: number;
  bestGameScore: number;
  darkMode: boolean;
}
