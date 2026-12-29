"use client";

import React from "react";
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
import { COURSES } from "@/data/courses";
import { RECENT_ACTIVITY, buildLeaderboard } from "@/data/activity";

export default function DashboardPage() {
  const { user } = useApp();
  const firstName = user.name.split(" ")[0] || "Learner";
  const course = COURSES[0];

  const totalItems = course.chapters.reduce(
    (sum, ch) => sum + ch.items.length,
    0
  );
  const completedCount = user.completedIds.length;
  const progressPct = Math.min(
    100,
    Math.round((completedCount / totalItems) * 100)
  );

  const ranked = buildLeaderboard(user, "weekly");
  const myRank = ranked.findIndex((entry) => entry.isCurrentUser) + 1;
  const topFour = ranked.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Student Overview
          </p>
          <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
            Keep your streak alive and pick up where you left off.
          </p>
        </div>

        <Link
          href={`/courses/${course.id}`}
          className="inline-flex items-center justify-center gap-2 self-start rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] sm:self-auto"
        >
          <span>Continue Learning</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Total Points
            </span>
            <Trophy className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white">
            {user.points}
          </p>
          <p className="mt-2 text-[12px] font-medium text-[#5B6B7F] dark:text-slate-400">
            Earned this week
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Active Streak
            </span>
            <Flame className="h-4 w-4 fill-[#EA580C] text-[#EA580C] dark:fill-amber-400 dark:text-amber-400" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white">
            {user.streak}{" "}
            <span className="text-[14px] font-semibold text-[#64748B] dark:text-slate-400">
              days
            </span>
          </p>
          <p className="mt-2 text-[12px] font-medium text-[#059669] dark:text-[#03EF62]">
            On track today
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Progress
            </span>
            <BookOpen className="h-4 w-4 text-[#05192D] dark:text-slate-300" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white">
            {completedCount}
            <span className="text-[15px] font-semibold text-[#64748B] dark:text-slate-400">
              /{totalItems}
            </span>
          </p>
          <p className="mt-2 text-[12px] font-medium text-[#5B6B7F] dark:text-slate-400">
            Lessons &amp; quizzes done
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Weekly Rank
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#584BC6] dark:text-indigo-400" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none text-[#05192D] tabular-nums dark:text-white">
            #{myRank}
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
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Active Course + Recent Activity */}
        <div className="space-y-5 lg:col-span-7">
          {/* Active Course Banner Card */}
          <section className="rounded-xl bg-[#05192D] p-6 text-white">
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-full bg-[#03EF62] px-2.5 py-0.5 text-[11px] font-semibold text-[#05192D]">
                In Progress
              </span>
              <span className="text-[12px] font-medium text-[#CBD5E1] tabular-nums">
                {progressPct}% complete
              </span>
            </div>

            <h2 className="mt-3 font-headline text-[20px] font-bold tracking-[-0.02em] text-white">
              {course.title}
            </h2>
            <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#CBD5E1]">
              {course.description}
            </p>

            <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#03EF62] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[12.5px] font-medium text-[#CBD5E1] tabular-nums">
                {completedCount} of {totalItems} items completed · {course.level}
              </span>
              <Link
                href={`/courses/${course.id}`}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-white px-4 py-1.5 text-[13px] font-bold text-[#05192D] transition hover:bg-[#E2E8F0]"
              >
                <span>Resume</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          {/* Recent Activity Preview */}
          <section className="rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                  Recent Activity
                </h2>
                <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">
                  Your latest completed lessons and quizzes
                </p>
              </div>
              <Link
                href="/my-activity"
                className="text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
              >
                View all
              </Link>
            </div>

            <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {RECENT_ACTIVITY.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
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
                        {item.chapter} · {item.timeAgo}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[12.5px] font-bold text-[#059669] tabular-nums dark:text-[#03EF62]">
                    +{item.points} pts
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Top Learners Snapshot */}
        <section className="rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                Top Learners
              </h2>
              <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">
                Weekly points ranking
              </p>
            </div>
            <Link
              href="/leaderboard"
              className="text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
            >
              See all
            </Link>
          </div>

          <div className="space-y-2 p-4">
            {topFour.map((student, idx) => (
              <div
                key={student.id}
                className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 ${
                  student.isCurrentUser
                    ? "border border-[#03EF62]/60 bg-[#E3F9F1] dark:border-[#03EF62]/40 dark:bg-emerald-500/10"
                    : "bg-[#F8FAFC] dark:bg-slate-800/50"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-4 text-center text-[12px] font-bold text-[#64748B] tabular-nums dark:text-slate-400">
                    {idx + 1}
                  </span>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${student.avatarBg}`}
                  >
                    {student.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-[#05192D] dark:text-white">
                      {student.name} {student.isCurrentUser && "(You)"}
                    </p>
                    <p className="truncate text-[11.5px] text-[#64748B] dark:text-slate-400">
                      {student.college}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[12.5px] font-bold text-[#05192D] tabular-nums dark:text-white">
                  {student.weeklyPoints} pts
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
