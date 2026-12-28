"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { UserState } from "@/types";

const STORAGE_KEY = "college-outliers-state-v2";

const DEFAULT_STATE: UserState = {
  isAuthenticated: true,
  name: "Aarav Mehta",
  email: "aarav@collegeoutliers.in",
  college: "LNCT Bhopal",
  city: "Bhopal",
  selectedCategory: "Data Analytics",
  xp: 620,
  streak: 6,
  completedLessons: ["foundations-1", "foundations-2", "excel-1"],
  quizScores: { "quiz-foundations": 100 },
  gamesPlayed: 1,
  bestGameScore: 120,
  darkMode: false,
};

interface AppContextValue {
  user: UserState;
  hydrated: boolean;
  addXp: (amount: number) => void;
  completeLesson: (lessonId: string, xp: number) => boolean;
  recordQuizScore: (quizId: string, scorePercent: number, xp: number) => void;
  recordGameResult: (score: number, xp: number) => void;
  toggleDarkMode: () => void;
  loginMock: (payload: {
    name?: string;
    email: string;
    college?: string;
    city?: string;
  }) => void;
  logoutMock: () => void;
  toast: { message: string; accent: "emerald" | "indigo" | "amber" } | null;
  clearToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<AppContextValue["toast"]>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UserState>;
        setUser({ ...DEFAULT_STATE, ...parsed });
      }
    } catch {
      // Ignore malformed localStorage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } catch {
      // Ignore storage quota issues
    }
    const root = document.documentElement;
    if (user.darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [user, hydrated]);

  const showToast = (
    message: string,
    accent: "emerald" | "indigo" | "amber" = "emerald"
  ) => {
    setToast({ message, accent });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  const addXp = (amount: number) => {
    setUser((prev) => ({ ...prev, xp: prev.xp + amount }));
  };

  const completeLesson = (lessonId: string, xp: number) => {
    if (user.completedLessons.includes(lessonId)) return false;
    setUser((prev) => ({
      ...prev,
      xp: prev.xp + xp,
      completedLessons: [...prev.completedLessons, lessonId],
    }));
    showToast(`Lesson completed! +${xp} XP earned`, "emerald");
    return true;
  };

  const recordQuizScore = (quizId: string, scorePercent: number, xp: number) => {
    setUser((prev) => {
      const prevBest = prev.quizScores[quizId] ?? -1;
      const shouldReward = scorePercent >= 50 && xp > 0;
      return {
        ...prev,
        xp: shouldReward ? prev.xp + xp : prev.xp,
        quizScores: {
          ...prev.quizScores,
          [quizId]: Math.max(prevBest, scorePercent),
        },
      };
    });
    if (scorePercent >= 50 && xp > 0) {
      showToast(`Quiz finished (${scorePercent}%)! +${xp} XP`, "indigo");
    }
  };

  const recordGameResult = (score: number, xp: number) => {
    setUser((prev) => ({
      ...prev,
      xp: prev.xp + xp,
      gamesPlayed: prev.gamesPlayed + 1,
      bestGameScore: Math.max(prev.bestGameScore, score),
    }));
    showToast(`Game complete! +${xp} XP earned`, "amber");
  };

  const toggleDarkMode = () => {
    setUser((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const loginMock = (payload: {
    name?: string;
    email: string;
    college?: string;
    city?: string;
  }) => {
    setUser((prev) => ({
      ...prev,
      isAuthenticated: true,
      name: payload.name?.trim() || prev.name,
      email: payload.email.trim() || prev.email,
      college: payload.college?.trim() || prev.college,
      city: payload.city?.trim() || prev.city,
    }));
    showToast(`Welcome back, ${payload.name?.trim() || user.name.split(" ")[0]}!`, "indigo");
  };

  const logoutMock = () => {
    setUser((prev) => ({ ...prev, isAuthenticated: false }));
  };

  return (
    <AppContext.Provider
      value={{
        user,
        hydrated,
        addXp,
        completeLesson,
        recordQuizScore,
        recordGameResult,
        toggleDarkMode,
        loginMock,
        logoutMock,
        toast,
        clearToast: () => setToast(null),
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-20 right-4 z-50 md:bottom-6 md:right-6">
          <div
            className={`flex items-center gap-2.5 rounded-md border px-4 py-3 text-sm font-semibold shadow-lg transition-all ${
              toast.accent === "emerald"
                ? "border-primary-teal/40 bg-primary-navy text-primary-teal"
                : toast.accent === "amber"
                  ? "border-accent-orange/40 bg-orange-container text-on-orange-container"
                  : "border-purple-deep/30 bg-purple-deep text-white"
            }`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
