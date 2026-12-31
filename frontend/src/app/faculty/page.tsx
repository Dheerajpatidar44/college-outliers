"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  KeyRound,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import type { FacultyOverviewDto } from "@/types/class-test";
import { FADE_UP_VARIANTS } from "@/lib/motion";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { UserAvatar } from "@/components/layout/user-avatar";
import { ListRowsSkeleton, Shimmer } from "@/components/ui/skeletons";

export default function FacultyOverviewPage() {
  const { toast } = useUiFeedback();
  const [overview, setOverview] = useState<FacultyOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getFacultyOverview()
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

  const kpis = [
    {
      label: "Active Live Codes",
      value: overview?.active_codes_count ?? 0,
      sub: `${overview?.total_tests ?? 0} total tests`,
      icon: KeyRound,
      iconClass: "text-[#059669] dark:text-[#03EF62]",
      href: "/faculty/tests",
    },
    {
      label: "Pending Grading",
      value: overview?.pending_grading ?? 0,
      sub: (overview?.pending_grading ?? 0) > 0 ? "Needs review" : "All caught up",
      icon: Clock,
      iconClass: "text-amber-500",
      href: "/faculty/tests",
    },
    {
      label: "Total Submissions",
      value: overview?.total_submissions ?? 0,
      sub: `${overview?.graded_count ?? 0} graded`,
      icon: CheckCircle2,
      iconClass: "text-[#059669] dark:text-[#03EF62]",
      href: "/faculty/tests",
    },
    {
      label: "Students",
      value: overview?.total_students ?? 0,
      sub: "Approved learners",
      icon: Users,
      iconClass: "text-[#584BC6] dark:text-indigo-400",
      href: "/faculty/students",
    },
  ];

  const pending = overview?.pending_preview ?? [];
  const tests = overview?.tests ?? [];

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-[#05192D] p-6 text-white sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex rounded-full bg-[#03EF62] px-2.5 py-0.5 text-[11px] font-bold text-[#05192D]">
              Faculty Console
            </span>
            <h1 className="mt-3 font-headline text-[24px] font-bold tracking-[-0.02em] sm:text-[26px]">
              Live Class Tests &amp; Grading
            </h1>
            <p className="mt-1 text-[13.5px] text-[#CBD5E1]">
              Generate short-lived unlock codes, grade student submissions, and
              publish results when ready.
            </p>
          </div>
          <Link
            href="/faculty/tests"
            className="inline-flex items-center justify-center gap-2 self-start rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] sm:self-auto"
          >
            <ClipboardCheck className="h-4 w-4" />
            Manage Class Tests
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((kpi, idx) => {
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

      {/* 2-Column Live Queue */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
            <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
              Pending Grading Queue
            </h2>
            <Link
              href="/faculty/tests"
              className="text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
            >
              Open queue →
            </Link>
          </div>
          {loading ? (
            <ListRowsSkeleton rows={3} avatar />
          ) : pending.length === 0 ? (
            <p className="px-5 py-8 text-center text-[13px] text-[#64748B]">
              No pending submissions to grade right now.
            </p>
          ) : (
            <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {pending.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar
                      name={row.student_name}
                      avatarUrl={row.student_avatar_url}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-bold text-[#05192D] dark:text-white">
                        {row.student_name}
                      </p>
                      <p className="truncate text-[12px] text-[#64748B]">
                        {row.submission_filename || "Submitted file"}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/faculty/tests"
                    className="shrink-0 rounded-[6px] bg-[#E3F9F1] px-2.5 py-1 text-[11.5px] font-bold text-[#053B2C] hover:bg-[#03EF62] dark:bg-emerald-500/20 dark:text-[#03EF62]"
                  >
                    Grade
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
            <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
              Class Tests Snapshot
            </h2>
            <Link
              href="/faculty/tests"
              className="text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
            >
              Manage all →
            </Link>
          </div>
          {loading ? (
            <ListRowsSkeleton rows={3} />
          ) : tests.length === 0 ? (
            <p className="px-5 py-8 text-center text-[13px] text-[#64748B]">
              No class tests uploaded yet. Ask Content Manager to add tests under
              a Course Day.
            </p>
          ) : (
            <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {tests.map((test) => (
                <div
                  key={test.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-bold text-[#05192D] dark:text-white">
                      {test.title} ({test.set_label})
                    </p>
                    <p className="truncate text-[12px] text-[#64748B]">
                      {test.course_title} · Day {test.day_number} ·{" "}
                      {test.duration_minutes} min · {test.max_marks} marks
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#EDF0F7] px-2.5 py-0.5 text-[11px] font-bold text-[#05192D] tabular-nums dark:bg-slate-800 dark:text-slate-200">
                    {test.submitted_count}/{test.unlocked_count} done
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
