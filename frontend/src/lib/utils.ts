import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getLevelFromXp(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
} {
  const step = 300;
  const level = Math.floor(xp / step) + 1;
  const currentLevelXp = xp % step;
  const progress = Math.min(100, Math.round((currentLevelXp / step) * 100));

  const titles = [
    "Data Rookie",
    "Curious Explorer",
    "Query Builder",
    "Insight Hunter",
    "Pattern Spotter",
    "Analytics Pro",
    "College Outlier",
  ];

  const title = titles[Math.min(level - 1, titles.length - 1)];

  return {
    level,
    title,
    currentLevelXp,
    nextLevelXp: step,
    progress,
  };
}
