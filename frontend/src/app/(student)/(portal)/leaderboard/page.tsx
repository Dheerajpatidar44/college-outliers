"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Crown, Flame, Trophy } from "lucide-react";
import { api } from "@/lib/api";
import type { LeaderboardResponseDto } from "@/types/auth";
import { UserAvatar } from "@/components/layout/user-avatar";
import { LeaderboardSkeleton } from "@/components/ui/skeletons";

const PAGE_SIZE = 25;

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<"weekly" | "allTime">("weekly");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LeaderboardResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getStudentLeaderboard(period, { page, page_size: PAGE_SIZE })
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period, page]);

  const handlePeriodChange = (next: "weekly" | "allTime") => {
    if (next === period) return;
    setPeriod(next);
    setPage(1);
  };

  const entries = data?.entries ?? [];
  const myRank = data?.my_rank ?? null;
  const totalParticipants = data?.total_participants ?? 0;
  const totalPages = data?.total_pages ?? 1;
  const topThree = page === 1 ? entries.slice(0, 3) : [];
  const isMeOnPage = entries.some((entry) => entry.is_current_user);
  const showPinnedMe = Boolean(myRank && !isMeOnPage);
  const startRow = totalParticipants === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endRow = Math.min(page * PAGE_SIZE, totalParticipants);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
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
            onClick={() => handlePeriodChange("weekly")}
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
            onClick={() => handlePeriodChange("allTime")}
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
        <LeaderboardSkeleton />
      ) : entries.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center text-[13px] text-[#64748B] dark:border-slate-800 dark:bg-[#111827]">
          No rankings yet. Complete a lesson or quiz to claim #1!
        </div>
      ) : (
        <>
          {topThree.length > 0 && (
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

                  <div className="mt-3 flex justify-center">
                    <UserAvatar
                      name={student.full_name}
                      avatarUrl={student.avatar_url}
                      size="lg"
                      className={
                        idx === 0
                          ? "ring-2 ring-[#03EF62] ring-offset-2 ring-offset-[#05192D]"
                          : "ring-1 ring-[#E2E8F0] dark:ring-slate-700"
                      }
                    />
                  </div>

                  <h2
                    className={`mt-3 font-headline text-[16px] font-bold ${
                      idx === 0
                        ? "text-white"
                        : "text-[#05192D] dark:text-white"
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
                    {student.points.toLocaleString()}{" "}
                    <span className="text-[12px] font-semibold opacity-75">
                      XP
                    </span>
                  </p>
                </div>
              ))}
            </div>
          )}

          {showPinnedMe && myRank && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#03EF62]/60 bg-[#E3F9F1] px-4 py-3 dark:border-[#03EF62]/40 dark:bg-emerald-500/10 sm:px-5">
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="w-8 shrink-0 text-center text-[13px] font-bold text-[#053B2C] tabular-nums dark:text-[#03EF62]">
                  #{myRank.rank}
                </span>
                <UserAvatar
                  name={myRank.full_name}
                  avatarUrl={myRank.avatar_url}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold text-[#05192D] dark:text-white">
                    {myRank.full_name} (You)
                  </p>
                  <p className="truncate text-[12px] text-[#475569] dark:text-slate-300">
                    Your current rank out of {totalParticipants.toLocaleString()} learners
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-4">
                <span className="hidden items-center gap-1 text-[12px] font-semibold text-[#9A3412] tabular-nums dark:text-amber-300 sm:inline-flex">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  {myRank.streak}d
                </span>
                <span className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#05192D] tabular-nums dark:text-white">
                  <Trophy className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
                  {myRank.points.toLocaleString()} XP
                </span>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {entries.map((entry) => (
                <div
                  key={entry.user_id}
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-3 sm:gap-4 sm:px-5 sm:py-3.5 ${
                    entry.is_current_user
                      ? "bg-[#E3F9F1]/75 dark:bg-emerald-500/10"
                      : ""
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="w-7 text-center text-[13px] font-bold text-[#64748B] tabular-nums dark:text-slate-400">
                      {entry.rank}
                    </span>
                    <UserAvatar
                      name={entry.full_name}
                      avatarUrl={entry.avatar_url}
                      size="md"
                    />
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
                      {entry.points.toLocaleString()} XP
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2F7] px-4 py-3 text-[12.5px] dark:border-slate-800 sm:px-5">
                <span className="text-[#64748B] tabular-nums dark:text-slate-400">
                  Showing {startRow}–{endRow} of {totalParticipants.toLocaleString()} learners
                </span>
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-1.5 font-semibold text-[#05192D] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <span className="px-1 font-semibold tabular-nums text-[#475569] dark:text-slate-300">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-1.5 font-semibold text-[#05192D] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
