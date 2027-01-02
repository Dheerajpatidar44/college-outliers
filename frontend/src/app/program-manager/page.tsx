"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Clock,
  FolderKanban,
  TrendingUp,
  UserX,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import type { PMOverviewDto } from "@/types/auth";
import { FADE_UP_VARIANTS } from "@/lib/motion";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { UserAvatar } from "@/components/layout/user-avatar";
import { ListRowsSkeleton, Shimmer } from "@/components/ui/skeletons";

export default function ProgramManagerOverviewPage() {
  const { toast } = useUiFeedback();
  const [overview, setOverview] = useState<PMOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getPMOverview()
      .then((res) => {
        if (active) setOverview(res);
      })
      .catch((err) => {
        if (active) {
          toast.error(
            "Failed to load overview",
            err instanceof Error ? err.message : undefined
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const counts = overview?.counts ?? {
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
  };
  const courses = overview?.courses ?? [];
  const pendingPreview = overview?.pending_preview ?? [];

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="rounded-xl bg-[#05192D] px-6 py-7 text-white sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex items-center rounded-full bg-[#03EF62] px-2.5 py-0.5 text-[11px] font-bold text-[#05192D]">
              Program Manager Portal
            </span>
            <h1 className="font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-white sm:text-[28px]">
              Oversee Students &amp; Learning Progress
            </h1>
            <p className="text-[14px] leading-[1.6] text-[#CBD5E1]">
              Live overview of student approvals, active learners, courses, and
              quiz performance directly from the database.
            </p>
          </div>

          <Link
            href="/program-manager/students"
            className="inline-flex items-center gap-1.5 self-start rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] sm:self-auto"
          >
            Manage Students
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* KPI Strip (100% real DB counts) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: "Total Students",
            value: loading ? "—" : String(counts.all),
            sub: `${counts.approved} approved`,
            icon: Users,
            iconClass: "text-[#059669] dark:text-[#03EF62]",
            href: "/program-manager/students",
          },
          {
            label: "Pending Approvals",
            value: loading ? "—" : String(counts.pending),
            sub:
              counts.pending > 0 ? "Needs review" : "All caught up",
            icon: Clock,
            iconClass: "text-amber-500",
            href: "/program-manager/students",
          },
          {
            label: "Active This Week",
            value: loading ? "—" : String(overview?.active_this_week ?? 0),
            sub: "Completed lesson or quiz",
            icon: TrendingUp,
            iconClass: "text-[#059669] dark:text-[#03EF62]",
            href: "/program-manager/reports",
          },
          {
            label: "Live Courses",
            value: loading ? "—" : String(overview?.published_courses ?? 0),
            sub: `${overview?.total_courses ?? 0} total courses`,
            icon: BookOpen,
            iconClass: "text-[#584BC6] dark:text-indigo-400",
            href: "/program-manager/programs",
          },
        ].map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              custom={idx}
              variants={FADE_UP_VARIANTS}
              initial="hidden"
              animate="visible"
            >
              <Link
                href={kpi.href}
                className="block rounded-lg border border-[#E2E8F0] bg-white p-5 transition hover:border-[#CBD5E1] hover:shadow-sm dark:border-slate-800 dark:bg-[#111827]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
                    {kpi.label}
                  </span>
                  <Icon className={`h-4 w-4 ${kpi.iconClass}`} />
                </div>
                <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums text-[#05192D] dark:text-white">
                  {loading ? <Shimmer className="h-7 w-12" /> : kpi.value}
                </p>
                <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
                  {kpi.sub}
                </p>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* Live Oversight Strip: Tests, Projects, Inactive */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link
          href="/program-manager/reports"
          className="rounded-xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#CBD5E1] hover:shadow-sm dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Class Tests
            </span>
            <ClipboardCheck className="h-4 w-4 text-[#584BC6] dark:text-indigo-400" />
          </div>
          <p className="mt-2 font-headline text-[24px] font-bold leading-none tabular-nums text-[#05192D] dark:text-white">
            {loading ? (
              <Shimmer className="h-6 w-12" />
            ) : (
              `${overview?.tests_summary?.graded ?? 0} graded`
            )}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            {overview?.tests_summary?.published_tests ?? 0} live · Avg{" "}
            {overview?.tests_summary?.avg_score_percent ?? 0}%
          </p>
        </Link>

        <Link
          href="/program-manager/reports"
          className="rounded-xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#CBD5E1] hover:shadow-sm dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Real World Projects
            </span>
            <FolderKanban className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
          </div>
          <p className="mt-2 font-headline text-[24px] font-bold leading-none tabular-nums text-[#05192D] dark:text-white">
            {loading ? (
              <Shimmer className="h-6 w-12" />
            ) : (
              `${overview?.projects_summary?.approved ?? 0} approved`
            )}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            {overview?.projects_summary?.pending_review ?? 0} pending ·{" "}
            {overview?.projects_summary?.revisions_required ?? 0} revisions
          </p>
        </Link>

        <Link
          href="/program-manager/reports"
          className="rounded-xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#CBD5E1] hover:shadow-sm dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Inactive (7d+)
            </span>
            <UserX className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 font-headline text-[24px] font-bold leading-none tabular-nums text-[#05192D] dark:text-white">
            {loading ? (
              <Shimmer className="h-6 w-10" />
            ) : (
              String(overview?.inactive_students_count ?? 0)
            )}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            Approved learners needing follow-up
          </p>
        </Link>
      </div>

      {/* Bottom 2-Column Live Snapshots */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Pending Requests Snapshot */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
            <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
              Pending Approvals
            </h2>
            <Link
              href="/program-manager/students"
              className="text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
            >
              View all →
            </Link>
          </div>

          {loading ? (
            <ListRowsSkeleton rows={3} avatar />
          ) : pendingPreview.length === 0 ? (
            <p className="px-5 py-8 text-center text-[13px] text-[#64748B]">
              No pending student requests right now.
            </p>
          ) : (
            <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {pendingPreview.map((student) => (
                <div
                  key={student.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar
                      name={student.full_name}
                      avatarUrl={student.avatar_url}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-bold text-[#05192D] dark:text-white">
                        {student.full_name}
                      </p>
                      <p className="truncate text-[12px] text-[#64748B]">
                        {student.whatsapp_number || student.email}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/program-manager/students"
                    className="shrink-0 rounded-[6px] bg-[#E3F9F1] px-2.5 py-1 text-[11.5px] font-bold text-[#053B2C] hover:bg-[#03EF62] dark:bg-emerald-500/20 dark:text-[#03EF62]"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Live Courses Overview */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
            <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
              Courses &amp; Progress
            </h2>
            <Link
              href="/program-manager/reports"
              className="text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
            >
              View reports →
            </Link>
          </div>

          {loading ? (
            <ListRowsSkeleton rows={3} />
          ) : courses.length === 0 ? (
            <p className="px-5 py-8 text-center text-[13px] text-[#64748B]">
              No courses found in database yet.
            </p>
          ) : (
            <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {courses.map((course) => (
                <div key={course.id} className="space-y-2.5 px-5 py-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                        {course.title}
                      </p>
                      <p className="text-[12px] text-[#64748B]">
                        {course.category} · {course.published_days}/
                        {course.total_days} days live · {course.total_lessons}{" "}
                        lessons · {course.total_quizzes} quizzes
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                        course.status === "published"
                          ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                          : "bg-[#EDF0F7] text-[#475569] dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {course.status}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[12px] font-semibold">
                      <span className="text-[#475569] dark:text-slate-300">
                        {course.active_students} active{" "}
                        {course.active_students === 1 ? "learner" : "learners"}
                      </span>
                      <span className="tabular-nums text-[#05192D] dark:text-white">
                        {course.avg_progress_percent}% avg progress
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-[#05192D] transition-all dark:bg-[#03EF62]"
                        style={{ width: `${course.avg_progress_percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
