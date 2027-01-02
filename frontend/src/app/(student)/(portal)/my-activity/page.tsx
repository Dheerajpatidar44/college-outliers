"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Flame, HelpCircle, Loader2, Trophy } from "lucide-react";
import { api } from "@/lib/api";
import type { ActivityItemDto, ActivityRange, StudentActivityDto } from "@/types/auth";
import type { StudentPublishedTestResultDto } from "@/types/class-test";
import { useApp } from "@/components/providers/app-provider";
import { ActivitySkeleton } from "@/components/ui/skeletons";
import { ConsistencyChart } from "@/components/activity/consistency-chart";
import { TestResultsCard } from "@/components/activity/test-results-card";

const FILTERS = ["All", "Lessons", "Quizzes"] as const;
type ActivityFilter = (typeof FILTERS)[number];

const FILTER_TO_TYPE: Record<ActivityFilter, "all" | "lesson" | "quiz"> = {
  All: "all",
  Lessons: "lesson",
  Quizzes: "quiz",
};

const HISTORY_PAGE_SIZE = 15;

export default function MyActivityPage() {
  const { user } = useApp();
  const [range, setRange] = useState<ActivityRange>("weekly");
  const [activity, setActivity] = useState<StudentActivityDto | null>(null);
  const [items, setItems] = useState<ActivityItemDto[]>([]);
  const [itemsTotal, setItemsTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [testResults, setTestResults] = useState<StudentPublishedTestResultDto[]>([]);
  const [activeFilter, setActiveFilter] = useState<ActivityFilter>("All");
  const [initialLoading, setInitialLoading] = useState(true);
  const [fetchingRange, setFetchingRange] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .listStudentTestResults()
      .then((res) => {
        if (active) setTestResults(res);
      })
      .catch(() => {
        if (active) setTestResults([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (activity) {
      setFetchingRange(true);
    } else {
      setInitialLoading(true);
    }
    api
      .getStudentActivity(range, {
        item_type: FILTER_TO_TYPE[activeFilter],
        limit: HISTORY_PAGE_SIZE,
        offset: 0,
      })
      .then((res) => {
        if (!active) return;
        setActivity(res);
        setItems(res.items);
        setItemsTotal(res.items_total ?? res.items.length);
        setHasMore(Boolean(res.has_more));
      })
      .catch(() => {
        if (active && !activity) {
          setActivity(null);
          setItems([]);
          setItemsTotal(0);
          setHasMore(false);
        }
      })
      .finally(() => {
        if (active) {
          setInitialLoading(false);
          setFetchingRange(false);
        }
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, activeFilter]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await api.getStudentActivity(range, {
        item_type: FILTER_TO_TYPE[activeFilter],
        limit: HISTORY_PAGE_SIZE,
        offset: items.length,
      });
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id));
        return [...prev, ...res.items.filter((i) => !seen.has(i.id))];
      });
      setItemsTotal(res.items_total ?? items.length + res.items.length);
      setHasMore(Boolean(res.has_more));
    } finally {
      setLoadingMore(false);
    }
  };

  const weekly = activity?.weekly_points ?? [];
  const periodPoints =
    activity?.period_points ?? weekly.reduce((sum, d) => sum + d.points, 0);
  const activeDays =
    activity?.active_days ?? weekly.filter((d) => d.points > 0).length;
  const totalDays =
    activity?.total_days ??
    (range === "monthly" ? 30 : range === "90d" ? 84 : 7);
  const bestLabel = activity?.best_label ?? "—";
  const bestPoints = activity?.best_points ?? 0;
  const avgPoints = activity?.avg_points ?? 0;
  const remainingItems = Math.max(0, itemsTotal - items.length);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
          My Activity
        </h1>
        <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
          Track your daily consistency, XP earned, and recent lessons.
        </p>
      </div>

      {initialLoading ? (
        <ActivitySkeleton />
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
                  Total XP
                </span>
                <Trophy className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
              </div>
              <p className="mt-2 font-headline text-[26px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white">
                {(activity?.total_points ?? user.points).toLocaleString()}
              </p>
              <p className="mt-1.5 text-[12px] text-[#5B6B7F] dark:text-slate-400">
                XP earned across courses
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

          {/* Interactive Consistency Chart (Recharts) */}
          <ConsistencyChart
            data={weekly}
            range={range}
            onRangeChange={setRange}
            fetching={fetchingRange}
            periodPoints={periodPoints}
            activeDays={activeDays}
            totalDays={totalDays}
            bestLabel={bestLabel}
            bestPoints={bestPoints}
            avgPoints={avgPoints}
          />

          {/* Published Class Test Results (auto-hidden when none published) */}
          <TestResultsCard results={testResults} />

          {/* Activity History */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
                  Recent History
                </h2>
                {itemsTotal > 0 && (
                  <span className="text-[12px] font-medium text-[#64748B] tabular-nums dark:text-slate-400">
                    Showing {items.length} of {itemsTotal}
                  </span>
                )}
              </div>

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

            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
              {items.length === 0 ? (
                <p className="px-5 py-10 text-center text-[13px] text-[#64748B]">
                  No activity recorded yet. Complete a lesson or quiz to see it here!
                </p>
              ) : (
                <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2.5 px-4 py-3.5 sm:gap-4 sm:px-5 sm:py-4"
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
                          +{item.points.toLocaleString()} XP
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {hasMore && (
                <div className="border-t border-[#EDF2F7] px-4 py-3 text-center dark:border-slate-800 sm:px-5">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void handleLoadMore()}
                    className="inline-flex items-center gap-2 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1.5 text-[12.5px] font-semibold text-[#05192D] transition hover:bg-[#EDF2F7] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>
                      {loadingMore
                        ? "Loading..."
                        : `Load more (${remainingItems} remaining)`}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
