"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  HelpCircle,
  Trophy,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { api } from "@/lib/api";
import type { LeaderboardResponseDto, StudentActivityDto } from "@/types/auth";
import type { StudentPublishedTestResultDto } from "@/types/class-test";
import type { StudentCourseCardDto } from "@/types/course";
import { UserAvatar } from "@/components/layout/user-avatar";
import { DashboardSkeleton } from "@/components/ui/skeletons";
import { TestResultsCard } from "@/components/activity/test-results-card";

export default function DashboardPage() {
  const { user } = useApp();
  const [publishedCourses, setPublishedCourses] = useState<StudentCourseCardDto[]>([]);
  const [activity, setActivity] = useState<StudentActivityDto | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponseDto | null>(null);
  const [testResults, setTestResults] = useState<StudentPublishedTestResultDto[]>([]);
  const [loading, setLoading] = useState(true);
  const firstName = user.name.split(" ")[0] || "Learner";

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.listStudentCourses().catch(() => [] as StudentCourseCardDto[]),
      api.getStudentActivity("weekly", { limit: 3 }).catch(() => null),
      api.getStudentLeaderboard("weekly", { page: 1, page_size: 4 }).catch(() => null),
      api.listStudentTestResults().catch(() => [] as StudentPublishedTestResultDto[]),
    ])
      .then(([courses, act, board, tests]) => {
        if (!active) return;
        setPublishedCourses(courses);
        setActivity(act);
        setLeaderboard(board);
        setTestResults(tests);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const primaryCourse = publishedCourses[0] ?? null;
  const completedCount = activity?.completed_count ?? user.completedIds.length;
  const myRank = leaderboard?.my_rank?.rank ?? null;
  const topFour = leaderboard?.entries ?? [];
  const recentItems = activity?.items.slice(0, 3) ?? [];

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
            Keep your streak alive and pick up where you left off.
          </p>
        </div>

        <Link
          href={primaryCourse ? `/courses/${primaryCourse.slug}` : "/courses"}
          className="inline-flex items-center justify-center gap-2 self-start rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] sm:self-auto"
        >
          <span>{primaryCourse ? "Continue Learning" : "Browse Courses"}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Total XP
            </span>
            <Trophy className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
          </div>
          <p className="mt-2 font-headline text-[22px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white sm:mt-2.5 sm:text-[26px]">
            {user.points.toLocaleString()}
          </p>
          <p className="mt-2 text-[12px] font-medium text-[#5B6B7F] dark:text-slate-400">
            Total earned
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Active Streak
            </span>
            <Flame className="h-4 w-4 fill-[#EA580C] text-[#EA580C] dark:fill-amber-400 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-headline text-[22px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white sm:mt-2.5 sm:text-[26px]">
            {user.streak}{" "}
            <span className="text-[14px] font-semibold text-[#64748B] dark:text-slate-400">
              days
            </span>
          </p>
          <p className="mt-2 text-[12px] font-medium text-[#059669] dark:text-[#03EF62]">
            {user.streak > 0 ? "On track today" : "Start today"}
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Progress
            </span>
            <BookOpen className="h-4 w-4 text-[#05192D] dark:text-slate-300" />
          </div>
          <p className="mt-2 font-headline text-[22px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white sm:mt-2.5 sm:text-[26px]">
            {completedCount}
          </p>
          <p className="mt-2 text-[12px] font-medium text-[#5B6B7F] dark:text-slate-400">
            Items completed
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Weekly Rank
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#584BC6] dark:text-indigo-400" />
          </div>
          <p className="mt-2 font-headline text-[22px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white sm:mt-2.5 sm:text-[26px]">
            {myRank ? `#${myRank}` : "—"}
          </p>
          <Link
            href="/leaderboard"
            className="mt-2 inline-block text-[12px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
          >
            View rankings →
          </Link>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-7">
          <section className="min-w-0 rounded-xl bg-[#05192D] p-5 text-white sm:p-6">
            {primaryCourse ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-[#03EF62] px-2.5 py-0.5 text-[11px] font-semibold text-[#05192D]">
                    Published
                  </span>
                  <span className="text-[12px] font-medium text-[#CBD5E1] tabular-nums">
                    {primaryCourse.published_days_count} days live
                  </span>
                </div>

                <h2 className="mt-3 font-headline text-[20px] font-bold tracking-[-0.02em] text-white">
                  {primaryCourse.title}
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#CBD5E1]">
                  {primaryCourse.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[12.5px] font-medium text-[#CBD5E1]">
                    {primaryCourse.category} · {primaryCourse.level}
                  </span>
                  <Link
                    href={`/courses/${primaryCourse.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-[4px] bg-white px-4 py-1.5 text-[13px] font-bold text-[#05192D] transition hover:bg-[#E2E8F0]"
                  >
                    <span>Open Course</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </>
            ) : (
              <>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#CBD5E1]">
                  Courses Catalog
                </span>
                <h2 className="mt-3 font-headline text-[20px] font-bold text-white">
                  No published courses yet
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#CBD5E1]">
                  Courses published in Content Manager will automatically show
                  up here for students.
                </p>
              </>
            )}
          </section>

          {/* Compact Published Test Results (auto-hidden when none published) */}
          <TestResultsCard results={testResults} compact />

          {/* Recent Activity Preview */}
          <section className="min-w-0 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between gap-3 border-b border-[#EDF2F7] px-4 py-3.5 dark:border-slate-800 sm:px-5 sm:py-4">
              <div className="min-w-0">
                <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                  Recent Activity
                </h2>
                <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400 sm:text-[12.5px]">
                  Your latest completed lessons and quizzes
                </p>
              </div>
              <Link
                href="/my-activity"
                className="shrink-0 whitespace-nowrap text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
              >
                View all
              </Link>
            </div>

            {recentItems.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-[#64748B]">
                No activity yet. Start your first lesson to earn XP!
              </p>
            ) : (
              <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
                {recentItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2.5 px-4 py-3 sm:gap-4 sm:px-5 sm:py-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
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
                        <p className="truncate text-[13.5px] font-semibold text-[#05192D] dark:text-white">
                          {item.title}
                        </p>
                        <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                          {item.chapter_label} ·{" "}
                          {new Date(item.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[12.5px] font-bold text-[#059669] tabular-nums dark:text-[#03EF62]">
                      +{item.points.toLocaleString()} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Top Learners Snapshot */}
        <section className="min-w-0 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-5">
          <div className="flex items-center justify-between gap-3 border-b border-[#EDF2F7] px-4 py-3.5 dark:border-slate-800 sm:px-5 sm:py-4">
            <div className="min-w-0">
              <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                Top Learners
              </h2>
              <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400 sm:text-[12.5px]">
                Weekly XP ranking
              </p>
            </div>
            <Link
              href="/leaderboard"
              className="shrink-0 whitespace-nowrap text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
            >
              See all
            </Link>
          </div>

          <div className="space-y-2 p-4">
            {topFour.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[#64748B]">
                Rankings will appear as students complete lessons.
              </p>
            ) : (
              topFour.map((student) => (
                <div
                  key={student.user_id}
                  className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 ${
                    student.is_current_user
                      ? "border border-[#03EF62]/60 bg-[#E3F9F1] dark:border-[#03EF62]/40 dark:bg-emerald-500/10"
                      : "bg-[#F8FAFC] dark:bg-slate-800/50"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-4 text-center text-[12px] font-bold text-[#64748B] tabular-nums dark:text-slate-400">
                      {student.rank}
                    </span>
                    <UserAvatar
                      name={student.full_name}
                      avatarUrl={student.avatar_url}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-[#05192D] dark:text-white">
                        {student.full_name} {student.is_current_user && "(You)"}
                      </p>
                      <p className="truncate text-[11.5px] text-[#64748B] dark:text-slate-400">
                        {student.college || student.city || "Learner"}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[12.5px] font-bold text-[#05192D] tabular-nums dark:text-white">
                    {student.points.toLocaleString()} XP
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
        </>
      )}
    </div>
  );
}
