"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { UserState } from "@/types";

const STORAGE_KEY = "college-outliers-state-v3";

const DEFAULT_STATE: UserState = {
  isAuthenticated: true,
  name: "Aarav Mehta",
  email: "aarav@collegeoutliers.in",
  college: "LNCT Bhopal",
  city: "Bhopal",
  points: 120,
  streak: 3,
  completedIds: ["ch1-l1", "ch1-l2"],
  darkMode: false,
};

interface AppContextValue {
  user: UserState;
  hydrated: boolean;
  toggleDarkMode: () => void;
  completeCourseItem: (itemId: string, rewardPoints: number) => void;
  updateProfile: (payload: {
    name: string;
    college: string;
    city: string;
  }) => void;
  loginMock: (payload: {
    name?: string;
    email: string;
    college?: string;
    city?: string;
  }) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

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

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  const toggleDarkMode = () => {
    setUser((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const completeCourseItem = (itemId: string, rewardPoints: number) => {
    setUser((prev) => {
      if (prev.completedIds.includes(itemId)) return prev;
      return {
        ...prev,
        points: prev.points + rewardPoints,
        completedIds: [...prev.completedIds, itemId],
      };
    });
    showToast(`Completed! +${rewardPoints} pts earned`);
  };

  const updateProfile = (payload: {
    name: string;
    college: string;
    city: string;
  }) => {
    setUser((prev) => ({
      ...prev,
      name: payload.name.trim() || prev.name,
      college: payload.college.trim() || prev.college,
      city: payload.city.trim() || prev.city,
    }));
    showToast("Profile updated");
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
    showToast(
      `Welcome back, ${(payload.name?.trim() || user.name).split(" ")[0]}!`
    );
  };

  return (
    <AppContext.Provider
      value={{
        user,
        hydrated,
        toggleDarkMode,
        completeCourseItem,
        updateProfile,
        loginMock,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-20 right-4 z-50 md:bottom-6 md:right-6">
          <div className="flex items-center gap-2 rounded-md border border-[#03EF62]/40 bg-[#05192D] px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg">
            <span className="h-2 w-2 rounded-full bg-[#03EF62]" />
            <span>{toast}</span>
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
