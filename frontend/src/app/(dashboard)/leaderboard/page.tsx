"use client";

import React, { useState } from "react";
import { Crown, Flame, Trophy } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { buildLeaderboard } from "@/data/activity";

export default function LeaderboardPage() {
  const { user } = useApp();
  const [period, setPeriod] = useState<"weekly" | "allTime">("weekly");

  const entries = buildLeaderboard(user, period);
  const topThree = entries.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header + Toggle */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Campus Rankings
          </p>
          <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
            Leaderboard
          </h1>
          <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
            Complete lessons and chapter quizzes to climb the rankings.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setPeriod("weekly")}
            className={`rounded-[6px] px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
              period === "weekly"
                ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                : "bg-[#E8ECEF] text-[#05192D] hover:bg-[#DCE2E8] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            This Week
          </button>
          <button
            type="button"
            onClick={() => setPeriod("allTime")}
            className={`rounded-[6px] px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
              period === "allTime"
                ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                : "bg-[#E8ECEF] text-[#05192D] hover:bg-[#DCE2E8] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {/* Top 3 Podium */}
      <div className="grid gap-4 md:grid-cols-3">
        {topThree.map((student, idx) => (
          <div
            key={student.id}
            className={`rounded-lg border p-5 text-center transition ${
              idx === 0
                ? "border-[#05192D] bg-[#05192D] text-white dark:border-[#03EF62]/50"
                : "border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]"
            }`}
          >
            <div className="flex items-center justify-center gap-1.5">
              {idx === 0 && (
                <Crown className="h-4 w-4 fill-[#03EF62] text-[#03EF62]" />
              )}
              <span
                className={`text-[10.5px] font-semibold uppercase tracking-[0.12em] ${
                  idx === 0
                    ? "text-[#03EF62]"
                    : "text-[#64748B] dark:text-slate-400"
                }`}
              >
                Rank #{idx + 1}
              </span>
            </div>

            <div
              className={`mx-auto mt-3 flex h-12 w-12 items-center justify-center rounded-md text-[14px] font-bold ${
                idx === 0
                  ? "bg-[#03EF62] text-[#05192D]"
                  : student.avatarBg
              }`}
            >
              {student.initials}
            </div>

            <h2
              className={`mt-3 font-headline text-[16px] font-bold ${
                idx === 0 ? "text-white" : "text-[#05192D] dark:text-white"
              }`}
            >
              {student.name} {student.isCurrentUser && "(You)"}
            </h2>
            <p
              className={`mt-0.5 text-[12px] ${
                idx === 0
                  ? "text-[#CBD5E1]"
                  : "text-[#64748B] dark:text-slate-400"
              }`}
            >
              {student.college} · {student.city}
            </p>

            <p
              className={`mt-3 font-headline text-[20px] font-bold tabular-nums ${
                idx === 0
                  ? "text-[#03EF62]"
                  : "text-[#05192D] dark:text-white"
              }`}
            >
              {period === "weekly"
                ? student.weeklyPoints
                : student.allTimePoints}{" "}
              <span className="text-[12px] font-semibold opacity-75">pts</span>
            </p>
          </div>
        ))}
      </div>

      {/* Full Rankings Table */}
      <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
          {entries.map((entry, idx) => (
            <div
              key={entry.id}
              className={`flex items-center justify-between gap-4 px-5 py-3.5 ${
                entry.isCurrentUser
                  ? "bg-[#E3F9F1]/75 dark:bg-emerald-500/10"
                  : ""
              }`}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="w-6 text-center text-[13px] font-bold text-[#64748B] tabular-nums dark:text-slate-400">
                  {idx + 1}
                </span>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[12px] font-bold ${entry.avatarBg}`}
                >
                  {entry.initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-[#05192D] dark:text-white">
                    {entry.name} {entry.isCurrentUser && "(You)"}
                  </p>
                  <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                    {entry.college} · {entry.city}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-4">
                <span className="hidden items-center gap-1 text-[12px] font-semibold text-[#9A3412] tabular-nums dark:text-amber-300 sm:inline-flex">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  {entry.streak}d
                </span>
                <span className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#05192D] tabular-nums dark:text-white">
                  <Trophy className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
                  {period === "weekly"
                    ? entry.weeklyPoints
                    : entry.allTimePoints}{" "}
                  pts
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
