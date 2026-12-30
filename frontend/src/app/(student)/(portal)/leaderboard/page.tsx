"use client";

import React, { useEffect, useState } from "react";
import { Crown, Flame, Trophy } from "lucide-react";
import { api } from "@/lib/api";
import type { LeaderboardRowDto } from "@/types/auth";
import { getInitials } from "@/data/activity";

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<"weekly" | "allTime">("weekly");
  const [entries, setEntries] = useState<LeaderboardRowDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getStudentLeaderboard(period)
      .then((rows) => {
        if (active) setEntries(rows);
      })
      .catch(() => {
        if (active) setEntries([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period]);

  const topThree = entries.slice(0, 3);

  return (
    <div className="space-y-6">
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

      {loading ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center text-[13px] text-[#64748B] dark:border-slate-800 dark:bg-[#111827]">
          Loading rankings...
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center text-[13px] text-[#64748B] dark:border-slate-800 dark:bg-[#111827]">
          No rankings yet. Complete a lesson or quiz to claim #1!
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {topThree.map((student, idx) => (
              <div
                key={student.user_id}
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
                    Rank #{student.rank}
                  </span>
                </div>

                <div
                  className={`mx-auto mt-3 flex h-12 w-12 items-center justify-center rounded-md text-[14px] font-bold ${
                    idx === 0
                      ? "bg-[#03EF62] text-[#05192D]"
                      : "bg-[#EDF0F7] text-[#05192D] dark:bg-slate-800 dark:text-white"
                  }`}
                >
                  {getInitials(student.full_name)}
                </div>

                <h2
                  className={`mt-3 font-headline text-[16px] font-bold ${
                    idx === 0 ? "text-white" : "text-[#05192D] dark:text-white"
                  }`}
                >
                  {student.full_name} {student.is_current_user && "(You)"}
                </h2>
                <p
                  className={`mt-0.5 text-[12px] ${
                    idx === 0
                      ? "text-[#CBD5E1]"
                      : "text-[#64748B] dark:text-slate-400"
                  }`}
                >
                  {[student.college, student.city].filter(Boolean).join(" · ") ||
                    "Learner"}
                </p>

                <p
                  className={`mt-3 font-headline text-[20px] font-bold tabular-nums ${
                    idx === 0
                      ? "text-[#03EF62]"
                      : "text-[#05192D] dark:text-white"
                  }`}
                >
                  {student.points}{" "}
                  <span className="text-[12px] font-semibold opacity-75">
                    pts
                  </span>
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {entries.map((entry) => (
                <div
                  key={entry.user_id}
                  className={`flex items-center justify-between gap-4 px-5 py-3.5 ${
                    entry.is_current_user
                      ? "bg-[#E3F9F1]/75 dark:bg-emerald-500/10"
                      : ""
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="w-6 text-center text-[13px] font-bold text-[#64748B] tabular-nums dark:text-slate-400">
                      {entry.rank}
                    </span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#05192D] text-[12px] font-bold text-[#03EF62]">
                      {getInitials(entry.full_name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-[#05192D] dark:text-white">
                        {entry.full_name} {entry.is_current_user && "(You)"}
                      </p>
                      <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                        {[entry.college, entry.city].filter(Boolean).join(" · ") ||
                          "Learner"}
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
                      {entry.points} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
