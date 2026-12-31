"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import {
  ConfettiBurst,
  playPartyPopSound,
  type CelebrationEvent,
} from "@/components/ui/confetti-burst";
import type { StudentMeDto } from "@/types/auth";
import type { UserState } from "@/types";

const THEME_KEY = "college-outliers-theme-v1";

const EMPTY_USER: UserState = {
  isAuthenticated: false,
  id: "",
  name: "",
  email: "",
  avatarUrl: null,
  whatsappNumber: null,
  whatsappVerified: false,
  whatsappOptIn: true,
  occupation: null,
  college: "",
  city: "",
  profileCompleted: false,
  approvalStatus: "incomplete",
  rejectionReason: null,
  points: 0,
  streak: 0,
  completedIds: [],
  darkMode: false,
};

function mapStudentMeToState(dto: StudentMeDto, darkMode: boolean): UserState {
  return {
    isAuthenticated: true,
    id: dto.id,
    name: dto.full_name,
    email: dto.email,
    avatarUrl: dto.avatar_url,
    whatsappNumber: dto.whatsapp_number,
    whatsappVerified: dto.whatsapp_verified,
    whatsappOptIn: dto.whatsapp_opt_in,
    occupation: dto.occupation,
    college: dto.college ?? "",
    city: dto.city ?? "",
    profileCompleted: dto.profile_completed,
    approvalStatus: dto.approval_status,
    rejectionReason: dto.rejection_reason,
    points: dto.points,
    streak: dto.streak,
    completedIds: [...dto.completed_lesson_ids, ...dto.completed_quiz_ids],
    darkMode,
  };
}

interface AppContextValue {
  user: UserState;
  hydrated: boolean;
  authLoading: boolean;
  toggleDarkMode: () => void;
  refreshStudent: () => Promise<StudentMeDto | null>;
  applyStudentDto: (dto: StudentMeDto) => void;
  logoutStudent: () => Promise<void>;
  celebrate: (points: number, label?: string) => void;
  completeCourseItem: (
    itemId: string,
    rewardPoints: number,
    kind?: "lesson" | "quiz"
  ) => Promise<void>;
  updateProfile: (payload: {
    name: string;
    occupation?: string;
    college: string;
    city: string;
    whatsappOptIn?: boolean;
  }) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { toast: globalToast } = useUiFeedback();
  const [user, setUser] = useState<UserState>(EMPTY_USER);
  const [hydrated, setHydrated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  const celebrate = useCallback((points: number, label?: string) => {
    // Fire sound synchronously inside the user gesture (0ms latency!)
    playPartyPopSound();
    setCelebration((prev) => ({
      id: (prev?.id ?? 0) + 1,
      points,
      label,
    }));
  }, []);

  const showToast = useCallback(
    (message: string) => {
      globalToast.success(message);
    },
    [globalToast]
  );

  const applyStudentDto = useCallback((dto: StudentMeDto) => {
    setUser((prev) => mapStudentMeToState(dto, prev.darkMode));
  }, []);

  const refreshStudent = useCallback(async (): Promise<StudentMeDto | null> => {
    try {
      const dto = await api.getStudentMe();
      setUser((prev) => mapStudentMeToState(dto, prev.darkMode));
      return dto;
    } catch {
      setUser((prev) => ({ ...EMPTY_USER, darkMode: prev.darkMode }));
      return null;
    }
  }, []);

  // Hydrate dark mode preference + real student session cookie
  useEffect(() => {
    let dark = false;
    try {
      dark = localStorage.getItem(THEME_KEY) === "dark";
    } catch {
      // Ignore storage issues
    }
    setUser((prev) => ({ ...prev, darkMode: dark }));
    setHydrated(true);

    let active = true;
    api
      .getStudentMe()
      .then((dto) => {
        if (active) setUser(mapStudentMeToState(dto, dark));
      })
      .catch(() => {
        if (active) setUser({ ...EMPTY_USER, darkMode: dark });
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(THEME_KEY, user.darkMode ? "dark" : "light");
    } catch {
      // Ignore storage quota issues
    }
    const root = document.documentElement;
    if (user.darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [user.darkMode, hydrated]);

  const toggleDarkMode = useCallback(() => {
    setUser((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const logoutStudent = useCallback(async () => {
    try {
      await api.studentLogout();
    } catch {
      // Clear local state regardless
    }
    setUser((prev) => ({ ...EMPTY_USER, darkMode: prev.darkMode }));
  }, []);

  const completeCourseItem = useCallback(
    async (
      itemId: string,
      rewardPoints: number,
      kind: "lesson" | "quiz" = "lesson"
    ) => {
      if (kind === "lesson") {
        // Optimistic instant UI update (DB save runs right alongside)
        setUser((prev) => {
          if (prev.completedIds.includes(itemId)) return prev;
          return {
            ...prev,
            points: prev.points + rewardPoints,
            completedIds: [...prev.completedIds, itemId],
          };
        });
        try {
          const res = await api.completeStudentLesson(itemId);
          setUser((prev) => ({
            ...prev,
            points: res.total_points,
            streak: res.streak,
          }));
        } catch {
          showToast("Could not sync lesson progress.");
          void refreshStudent();
        }
        return;
      }

      // Quiz submission is already graded & persisted server-side
      setUser((prev) => {
        if (prev.completedIds.includes(itemId)) return prev;
        return {
          ...prev,
          points: prev.points + rewardPoints,
          completedIds: [...prev.completedIds, itemId],
        };
      });
      void refreshStudent();
    },
    [refreshStudent, showToast]
  );

  const updateProfile = useCallback(
    async (payload: {
      name: string;
      occupation?: string;
      college: string;
      city: string;
      whatsappOptIn?: boolean;
    }) => {
      const dto = await api.updateStudentProfile({
        full_name: payload.name.trim(),
        occupation: payload.occupation,
        college: payload.college.trim(),
        city: payload.city.trim(),
        whatsapp_opt_in: payload.whatsappOptIn,
      });
      setUser((prev) => mapStudentMeToState(dto, prev.darkMode));
      showToast("Profile updated");
    },
    [showToast]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        hydrated,
        authLoading,
        toggleDarkMode,
        refreshStudent,
        applyStudentDto,
        logoutStudent,
        celebrate,
        completeCourseItem,
        updateProfile,
      }}
    >
      {children}
      <ConfettiBurst event={celebration} />
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
