"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function Shimmer({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "block rounded-md bg-[#E6ECF2] dark:bg-slate-800/80 co-shimmer",
        className
      )}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
          >
            <div className="flex items-center justify-between">
              <Shimmer className="h-3 w-20" />
              <Shimmer className="h-4 w-4 rounded-full" />
            </div>
            <Shimmer className="mt-3.5 h-7 w-16" />
            <Shimmer className="mt-2.5 h-3 w-24" />
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {/* Hero Course Card */}
          <div className="rounded-xl bg-[#05192D] p-6">
            <div className="flex items-center justify-between">
              <div className="h-5 w-20 rounded-full bg-white/15 animate-pulse" />
              <div className="h-3.5 w-20 rounded bg-white/10 animate-pulse" />
            </div>
            <div className="mt-4 h-6 w-56 rounded bg-white/15 animate-pulse" />
            <div className="mt-2.5 h-3.5 w-full rounded bg-white/10 animate-pulse" />
            <div className="mt-2 h-3.5 w-4/5 rounded bg-white/10 animate-pulse" />
            <div className="mt-6 flex items-center justify-between">
              <div className="h-3.5 w-28 rounded bg-white/10 animate-pulse" />
              <div className="h-8 w-32 rounded-[4px] bg-white/20 animate-pulse" />
            </div>
          </div>

          {/* Recent Activity Card */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
              <div className="space-y-1.5">
                <Shimmer className="h-4 w-32" />
                <Shimmer className="h-3 w-48" />
              </div>
              <Shimmer className="h-3.5 w-14" />
            </div>
            <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Shimmer className="h-8 w-8 rounded-md" />
                    <div className="space-y-1.5">
                      <Shimmer className="h-3.5 w-44" />
                      <Shimmer className="h-3 w-28" />
                    </div>
                  </div>
                  <Shimmer className="h-3.5 w-14" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Top Learners */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
            <div className="space-y-1.5">
              <Shimmer className="h-4 w-28" />
              <Shimmer className="h-3 w-36" />
            </div>
            <Shimmer className="h-3.5 w-12" />
          </div>
          <div className="space-y-2.5 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-3 rounded-lg bg-[#F8FAFC] px-3 py-2.5 dark:bg-slate-800/40"
              >
                <div className="flex items-center gap-3">
                  <Shimmer className="h-3.5 w-4" />
                  <Shimmer className="h-8 w-8 rounded-full" />
                  <div className="space-y-1.5">
                    <Shimmer className="h-3.5 w-32" />
                    <Shimmer className="h-2.5 w-16" />
                  </div>
                </div>
                <Shimmer className="h-3.5 w-12" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ActivitySkeleton() {
  const barHeights = ["35%", "65%", "45%", "90%", "55%", "75%", "40%"];
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading activity">
      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
          >
            <div className="flex items-center justify-between">
              <Shimmer className="h-3 w-24" />
              <Shimmer className="h-4 w-4 rounded-full" />
            </div>
            <Shimmer className="mt-3 h-7 w-20" />
            <Shimmer className="mt-2 h-3 w-36" />
          </div>
        ))}
      </div>

      {/* Weekly Consistency Chart */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827] sm:p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Shimmer className="h-4 w-36" />
            <Shimmer className="h-3 w-52" />
          </div>
          <Shimmer className="h-5 w-20 rounded-full" />
        </div>
        <div className="mt-6 grid h-36 grid-cols-7 items-end gap-2.5 sm:gap-4">
          {barHeights.map((h, i) => (
            <div key={i} className="flex h-full flex-col items-center justify-end gap-2">
              <div className="flex w-full flex-1 items-end justify-center">
                <div className="w-full max-w-[40px]" style={{ height: h }}>
                  <Shimmer className="h-full w-full rounded-t-[6px] rounded-b-none" />
                </div>
              </div>
              <Shimmer className="h-3 w-8" />
            </div>
          ))}
        </div>
      </div>

      {/* History List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Shimmer className="h-4 w-32" />
          <div className="flex gap-2">
            <Shimmer className="h-8 w-12 rounded-[6px]" />
            <Shimmer className="h-8 w-16 rounded-[6px]" />
            <Shimmer className="h-8 w-16 rounded-[6px]" />
          </div>
        </div>
        <div className="divide-y divide-[#EDF2F7] overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="flex items-center gap-3.5">
                <Shimmer className="h-9 w-9 rounded-md" />
                <div className="space-y-1.5">
                  <Shimmer className="h-3.5 w-52" />
                  <Shimmer className="h-3 w-40" />
                </div>
              </div>
              <Shimmer className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LeaderboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading leaderboard">
      {/* Top 3 Podium */}
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "flex flex-col items-center rounded-lg border p-5 text-center",
              i === 0
                ? "border-[#05192D] bg-[#05192D]"
                : "border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]"
            )}
          >
            {i === 0 ? (
              <>
                <div className="h-3 w-16 rounded bg-white/15 animate-pulse" />
                <div className="mt-3 h-14 w-14 rounded-full bg-white/15 animate-pulse" />
                <div className="mt-3 h-4 w-32 rounded bg-white/15 animate-pulse" />
                <div className="mt-1.5 h-3 w-20 rounded bg-white/10 animate-pulse" />
                <div className="mt-3 h-6 w-20 rounded bg-[#03EF62]/30 animate-pulse" />
              </>
            ) : (
              <>
                <Shimmer className="h-3 w-16" />
                <Shimmer className="mt-3 h-14 w-14 rounded-full" />
                <Shimmer className="mt-3 h-4 w-32" />
                <Shimmer className="mt-1.5 h-3 w-20" />
                <Shimmer className="mt-3 h-6 w-20" />
              </>
            )}
          </div>
        ))}
      </div>

      {/* Rankings List */}
      <div className="divide-y divide-[#EDF2F7] overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="flex items-center gap-3.5">
              <Shimmer className="h-4 w-5" />
              <Shimmer className="h-9 w-9 rounded-full" />
              <div className="space-y-1.5">
                <Shimmer className="h-3.5 w-36" />
                <Shimmer className="h-3 w-20" />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Shimmer className="hidden h-3.5 w-10 sm:block" />
              <Shimmer className="h-4 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({
  count = 3,
  cols = 3,
}: {
  count?: number;
  cols?: 2 | 3;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-5 md:grid-cols-2",
        cols === 3 ? "lg:grid-cols-3" : ""
      )}
      aria-busy="true"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-[#E2E8F0] bg-white p-6 dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="flex items-center justify-between">
            <Shimmer className="h-5 w-3/5" />
            <Shimmer className="h-5 w-16 rounded-full" />
          </div>
          <Shimmer className="mt-3 h-3.5 w-full" />
          <Shimmer className="mt-2 h-3.5 w-4/5" />
          <div className="mt-6 flex items-center justify-between border-t border-[#EDF2F7] pt-4 dark:border-slate-800">
            <Shimmer className="h-3.5 w-20" />
            <Shimmer className="h-8 w-24 rounded-[6px]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableRowsSkeleton({
  rows = 5,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} aria-busy="true">
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className={cn("py-4", c === 0 ? "px-5" : "px-4")}>
              {c === 0 ? (
                <div className="flex items-center gap-3">
                  <Shimmer className="h-8 w-8 rounded-full" />
                  <div className="space-y-1.5">
                    <Shimmer className="h-3.5 w-32" />
                    <Shimmer className="h-2.5 w-24" />
                  </div>
                </div>
              ) : (
                <Shimmer
                  className={cn(
                    "h-3.5",
                    c === cols - 1 ? "ml-auto w-20" : "w-16"
                  )}
                />
              )}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function ListRowsSkeleton({
  rows = 4,
  avatar = false,
}: {
  rows?: number;
  avatar?: boolean;
}) {
  return (
    <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            {avatar && <Shimmer className="h-8 w-8 shrink-0 rounded-full" />}
            <div className="space-y-1.5">
              <Shimmer className="h-3.5 w-40" />
              <Shimmer className="h-2.5 w-28" />
            </div>
          </div>
          <Shimmer className="h-6 w-16 rounded-[6px]" />
        </div>
      ))}
    </div>
  );
}

export function CourseViewerSkeleton() {
  return (
    <div
      className="flex h-screen flex-col bg-[#F5F7FA] dark:bg-[#0B0F19]"
      aria-busy="true"
      aria-label="Loading course"
    >
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#E2E8F0] bg-white px-5 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center gap-3">
          <Shimmer className="h-7 w-7 rounded-md" />
          <Shimmer className="h-4 w-48" />
        </div>
        <Shimmer className="h-8 w-44 rounded-[6px]" />
        <div className="flex gap-2">
          <Shimmer className="h-7 w-20 rounded-full" />
          <Shimmer className="h-7 w-14 rounded-full" />
        </div>
      </div>
      <div className="mx-auto flex min-h-0 w-full max-w-[1360px] flex-1 gap-5 px-4 py-3.5 sm:px-6">
        <div className="hidden w-[290px] shrink-0 space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827] lg:block">
          <Shimmer className="h-4 w-24" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2 pt-2">
              <Shimmer className="h-3 w-16" />
              <Shimmer className="h-4 w-4/5" />
              <Shimmer className="h-9 w-full rounded-lg" />
            </div>
          ))}
        </div>
        <div className="flex-1 rounded-xl border border-[#E2E8F0] bg-white p-8 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mx-auto max-w-3xl space-y-5">
            <div className="flex items-center justify-between">
              <Shimmer className="h-3 w-36" />
              <Shimmer className="h-5 w-16 rounded-full" />
            </div>
            <Shimmer className="h-8 w-3/4" />
            <Shimmer className="h-px w-full" />
            <Shimmer className="h-5 w-1/2" />
            <Shimmer className="h-4 w-full" />
            <Shimmer className="h-4 w-11/12" />
            <Shimmer className="h-4 w-4/5" />
            <Shimmer className="h-32 w-full rounded-lg" />
            <Shimmer className="h-4 w-full" />
            <Shimmer className="h-4 w-5/6" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudioSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-12" aria-busy="true" aria-label="Loading Content Studio">
      <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827] lg:col-span-3">
        <Shimmer className="h-4 w-28" />
        {Array.from({ length: 7 }).map((_, i) => (
          <Shimmer key={i} className="h-10 w-full rounded-lg" />
        ))}
      </div>
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827] lg:col-span-9">
        <div className="flex items-center justify-between">
          <Shimmer className="h-9 w-64 rounded-[6px]" />
          <Shimmer className="h-9 w-36 rounded-[6px]" />
        </div>
        <div className="grid gap-3 sm:grid-cols-12">
          <Shimmer className="h-10 rounded-[6px] sm:col-span-9" />
          <Shimmer className="h-10 rounded-[6px] sm:col-span-3" />
        </div>
        <Shimmer className="h-[420px] w-full rounded-xl" />
      </div>
    </div>
  );
}
