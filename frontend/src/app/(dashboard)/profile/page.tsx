"use client";

import React from "react";
import Link from "next/link";
import {
  Award,
  Flame,
  GraduationCap,
  MapPin,
  Rocket,
  Shield,
  Sparkles,
  Target,
  Trophy,
  Zap,
  Database,
  LogOut,
  Lock,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { BADGES } from "@/data/mock-data";
import { getLevelFromXp, cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

const BADGE_ICONS = {
  flame: Flame,
  zap: Zap,
  trophy: Trophy,
  database: Database,
  target: Target,
  sparkles: Sparkles,
  rocket: Rocket,
  shield: Shield,
};

export default function ProfilePage() {
  const { user, logoutMock } = useApp();
  const levelInfo = getLevelFromXp(user.xp);

  const isBadgeUnlocked = (id: string, defaultUnlocked?: boolean) => {
    if (defaultUnlocked) return true;
    if (id === "lesson-sprinter") return user.completedLessons.length >= 3;
    if (id === "quiz-ace")
      return Object.values(user.quizScores).some((s) => s >= 75);
    if (id === "outlier-hunter") return user.gamesPlayed >= 1;
    if (id === "xp-legend") return user.xp >= 1000;
    return false;
  };

  return (
    <div className="space-y-6">
      {/* Profile Header Card */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-xl font-extrabold text-white shadow-md">
              {user.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">
                {user.name}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-medium text-[var(--muted-foreground)]">
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="h-3.5 w-3.5" />
                  {user.college}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {user.city}
                </span>
              </div>
            </div>
          </div>

          <Link href="/login">
            <Button variant="outline" size="sm" onClick={logoutMock}>
              <LogOut className="h-4 w-4" />
              Switch Account
            </Button>
          </Link>
        </div>

        {/* Level Progress */}
        <div className="mt-6 rounded-2xl bg-[var(--muted)]/60 p-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[var(--primary)]">
              Level {levelInfo.level} · {levelInfo.title}
            </span>
            <span className="tabular-nums text-[var(--muted-foreground)]">
              {user.xp} Total XP ({levelInfo.currentLevelXp}/
              {levelInfo.nextLevelXp})
            </span>
          </div>
          <Progress value={levelInfo.progress} className="mt-2.5" />
        </div>
      </Card>

      {/* Badges Grid */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <Award className="h-5 w-5 text-amber-500" />
            Badges & Achievements
          </h2>
          <Badge variant="default">
            {BADGES.filter((b) => isBadgeUnlocked(b.id, b.unlockedByDefault)).length}
            /{BADGES.length} Unlocked
          </Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BADGES.map((badge) => {
            const unlocked = isBadgeUnlocked(badge.id, badge.unlockedByDefault);
            const Icon = BADGE_ICONS[badge.icon];
            return (
              <Card
                key={badge.id}
                className={cn(
                  "p-5 transition",
                  !unlocked && "opacity-65 grayscale-[0.5]"
                )}
              >
                <div className="flex items-start justify-between">
                  <div
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-2xl",
                      unlocked
                        ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                        : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  {unlocked ? (
                    <Badge variant="emerald">Unlocked</Badge>
                  ) : (
                    <Lock className="h-4 w-4 text-[var(--muted-foreground)]" />
                  )}
                </div>
                <h3 className="mt-3 text-base font-bold">{badge.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
                  {badge.description}
                </p>
                <p className="mt-3 text-[11px] font-semibold text-[var(--primary)]">
                  Goal: {badge.requirement}
                </p>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
