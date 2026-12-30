"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Flame, HelpCircle, Trophy } from "lucide-react";
import { api } from "@/lib/api";
import type { StudentActivityDto } from "@/types/auth";
import { useApp } from "@/components/providers/app-provider";

const FILTERS = ["All", "Lessons", "Quizzes"] as const;
type ActivityFilter = (typeof FILTERS)[number];

export default function MyActivityPage() {
  const { user } = useApp();
  const [activity, setActivity] = useState<StudentActivityDto | null>(null);
  const [activeFilter, setActiveFilter] = useState<ActivityFilter>("All");

  useEffect(() => {
    let active = true;
    api
      .getStudentActivity()
      .then((res) => {
        if (active) setActivity(res);
      })
      .catch(() => {
        if (active) setActivity(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const weekly = activity?.weekly_points ?? [];
  const maxDayPoints = Math.max(...weekly.map((d) => d.points), 20);
  const items = activity?.items ?? [];

  const filteredActivity = items.filter((item) => {
    if (activeFilter === "Lessons") return item.type === "lesson";
    if (activeFilter === "Quizzes") return item.type === "quiz";
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
          Progress Tracker
        </p>
        <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
          My Activity
        </h1>
        <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
          Track your daily consistency, points earned, and recent lessons.
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Total Points
            </span>
            <Trophy className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white">
            {activity?.total_points ?? user.points}
          </p>
          <p className="mt-1.5 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            Points earned across courses
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Active Streak
            </span>
            <Flame className="h-4 w-4 fill-[#EA580C] text-[#EA580C] dark:fill-amber-400 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white">
            {activity?.streak ?? user.streak}{" "}
            <span className="text-[14px] font-semibold text-[#64748B] dark:text-slate-400">
              days
            </span>
          </p>
          <p className="mt-1.5 text-[12px] text-[#059669] dark:text-[#03EF62]">
            {weekly.filter((d) => d.points > 0).length} active days this week
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Items Done
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#05192D] dark:text-slate-300" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white">
            {activity?.completed_count ?? user.completedIds.length}
          </p>
          <p className="mt-1.5 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            Completed lessons &amp; quizzes
          </p>
        </div>
      </div>

      {/* Weekly Consistency Bars */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
              Weekly Consistency
            </h2>
            <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">
              Points earned each day over the last 7 days
            </p>
          </div>
          <span className="rounded-full bg-[#E3F9F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#053B2C] tabular-nums dark:bg-emerald-500/15 dark:text-[#03EF62]">
            {activity?.total_points ?? user.points} pts total
          </span>
        </div>

        <div className="mt-6 grid h-36 grid-cols-7 items-end gap-2.5 sm:gap-4">
          {weekly.map((entry, idx) => {
            const heightPct =
              entry.points > 0
                ? Math.max(18, Math.round((entry.points / maxDayPoints) * 100))
                : 8;
            return (
              <div
                key={`${entry.day}-${idx}`}
                className="flex h-full flex-col items-center justify-end gap-2"
              >
                <span className="text-[11px] font-semibold text-[#64748B] tabular-nums dark:text-slate-400">
                  {entry.points > 0 ? `+${entry.points}` : "—"}
                </span>
                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className={`w-full max-w-[40px] rounded-t-[6px] transition-all ${
                      entry.points > 0
                        ? "bg-[#05192D] dark:bg-[#03EF62]"
                        : "bg-[#E2E8F0] dark:bg-slate-800"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[12px] font-semibold text-[#475569] dark:text-slate-300">
                  {entry.day}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Activity History */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
            Recent History
          </h2>

          <div className="flex items-center gap-2">
            {FILTERS.map((filter) => {
              const active = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  className={`rounded-[6px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                      : "bg-[#E8ECEF] text-[#05192D] hover:bg-[#DCE2E8] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-[#EDF2F7] overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
          {filteredActivity.length === 0 ? (
            <p className="px-5 py-10 text-center text-[13px] text-[#64748B]">
              No activity recorded yet. Complete a lesson or quiz to see it here!
            </p>
          ) : (
            filteredActivity.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
                      item.type === "quiz"
                        ? "bg-[#F3EEFF] text-[#584BC6] dark:bg-indigo-500/15 dark:text-indigo-300"
                        : "bg-[#E3F9F1] text-[#059669] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                    }`}
                  >
                    {item.type === "quiz" ? (
                      <HelpCircle className="h-4 w-4" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-[#05192D] dark:text-white">
                      {item.title}
                    </p>
                    <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                      {item.course_title} · {item.chapter_label} ·{" "}
                      {new Date(item.created_at).toLocaleDateString()}
                      {item.score_percent !== null
                        ? ` · Score ${item.score_percent}%`
                        : ""}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#475569] dark:bg-slate-800 dark:text-slate-300 sm:inline-block">
                    {item.type}
                  </span>
                  <span className="text-[13px] font-bold text-[#059669] tabular-nums dark:text-[#03EF62]">
                    +{item.points} pts
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
