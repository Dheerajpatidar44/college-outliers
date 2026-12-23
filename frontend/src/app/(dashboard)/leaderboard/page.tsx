"use client";

import React, { useState } from "react";
import { Flame, Trophy, Crown } from "lucide-react";
import { BASE_LEADERBOARD } from "@/data/mock-data";
import { useApp } from "@/components/providers/app-provider";
import { getLevelFromXp, cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function LeaderboardPage() {
  const { user } = useApp();
  const [period, setPeriod] = useState<"weekly" | "allTime">("weekly");
  const levelInfo = getLevelFromXp(user.xp);

  const entries = [
    ...BASE_LEADERBOARD,
    {
      id: "me",
      name: user.name,
      college: user.college,
      city: user.city,
      xpWeekly: user.xp,
      xpAllTime: user.xp + 720,
      streak: user.streak,
      level: levelInfo.level,
      avatarInitials: user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      avatarColor: "from-indigo-600 to-violet-600",
      isCurrentUser: true,
    },
  ].sort((a, b) =>
    period === "weekly" ? b.xpWeekly - a.xpWeekly : b.xpAllTime - a.xpAllTime
  );

  const topThree = entries.slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="amber" className="mb-2">
            Campus Rankings
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Leaderboard
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Complete lessons, quizzes, and games to climb past peers across
            India.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--card)] p-1">
          <button
            onClick={() => setPeriod("weekly")}
            className={cn(
              "rounded-lg px-4 py-1.5 text-xs font-bold transition cursor-pointer",
              period === "weekly"
                ? "bg-[var(--primary)] text-white"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            )}
          >
            This Week
          </button>
          <button
            onClick={() => setPeriod("allTime")}
            className={cn(
              "rounded-lg px-4 py-1.5 text-xs font-bold transition cursor-pointer",
              period === "allTime"
                ? "bg-[var(--primary)] text-white"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            )}
          >
            All Time
          </button>
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {topThree.map((student, idx) => (
          <Card
            key={student.id}
            className={cn(
              "relative p-5 text-center",
              idx === 0 && "border-amber-500/40 bg-gradient-to-b from-amber-500/8 to-transparent"
            )}
          >
            {idx === 0 && (
              <Crown className="mx-auto mb-2 h-5 w-5 text-amber-500 fill-amber-500" />
            )}
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-base font-extrabold text-white shadow-sm ${student.avatarColor}`}
            >
              {student.avatarInitials}
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
              Rank #{idx + 1}
            </p>
            <h3 className="mt-0.5 text-base font-extrabold">
              {student.name} {student.isCurrentUser && "(You)"}
            </h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              {student.college} · {student.city}
            </p>
            <p className="mt-3 text-lg font-extrabold text-[var(--primary)] tabular-nums">
              {period === "weekly" ? student.xpWeekly : student.xpAllTime} XP
            </p>
          </Card>
        ))}
      </div>

      {/* Full List */}
      <Card className="overflow-hidden">
        <div className="divide-y divide-[var(--border)]">
          {entries.map((entry, idx) => (
            <div
              key={entry.id}
              className={cn(
                "flex items-center justify-between gap-4 px-5 py-3.5 transition",
                entry.isCurrentUser && "bg-[var(--primary-soft)]"
              )}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-6 text-center text-sm font-extrabold tabular-nums text-[var(--muted-foreground)]">
                  {idx + 1}
                </span>
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white ${entry.avatarColor}`}
                >
                  {entry.avatarInitials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">
                    {entry.name} {entry.isCurrentUser && "(You)"}
                  </p>
                  <p className="truncate text-xs text-[var(--muted-foreground)]">
                    {entry.college} · {entry.city} · Level {entry.level}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-4">
                <span className="hidden items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 sm:inline-flex">
                  <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  {entry.streak}d
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-extrabold tabular-nums text-[var(--primary)]">
                  <Trophy className="h-3.5 w-3.5" />
                  {period === "weekly" ? entry.xpWeekly : entry.xpAllTime}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
