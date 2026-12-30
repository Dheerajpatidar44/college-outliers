"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PMOverviewDto } from "@/types/auth";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";

export default function ProgramReportsPage() {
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
            "Failed to load reports",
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

  const courses = overview?.courses ?? [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
          Analytics
        </p>
        <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
          Progress Reports
        </h1>
        <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
          Real-time course completion and quiz performance across approved
          learners.
        </p>
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-[13.5px] text-[#64748B] dark:border-slate-800 dark:bg-[#111827]">
          Loading live reports...
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center text-[13.5px] text-[#64748B] dark:border-slate-700 dark:bg-[#111827]">
          No courses available yet. Once courses are added, live reports will
          appear here.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((report) => (
            <div
              key={report.id}
              className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-headline text-[18px] font-bold text-[#05192D] dark:text-white">
                    {report.title}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#64748B]">
                    {report.category} · {report.level} · {report.published_days}{" "}
                    days live
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                    report.status === "published"
                      ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                      : "bg-[#EDF0F7] text-[#475569] dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {report.status}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 text-[12px]">
                <div className="rounded-lg bg-[#F8FAFC] p-3 dark:bg-slate-900/60">
                  <p className="text-[#64748B] dark:text-slate-400">
                    Active Learners
                  </p>
                  <p className="mt-1 font-headline text-[20px] font-bold tabular-nums text-[#05192D] dark:text-white">
                    {report.active_students}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F8FAFC] p-3 dark:bg-slate-900/60">
                  <p className="text-[#64748B] dark:text-slate-400">
                    Lessons Done
                  </p>
                  <p className="mt-1 font-headline text-[20px] font-bold tabular-nums text-[#05192D] dark:text-white">
                    {report.lesson_completions}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F8FAFC] p-3 dark:bg-slate-900/60">
                  <p className="text-[#64748B] dark:text-slate-400">
                    Quiz Attempts
                  </p>
                  <p className="mt-1 font-headline text-[20px] font-bold tabular-nums text-[#05192D] dark:text-white">
                    {report.quiz_attempts}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-[12px] font-semibold">
                    <span className="text-[#475569] dark:text-slate-300">
                      Average Progress
                    </span>
                    <span className="tabular-nums text-[#05192D] dark:text-white">
                      {report.avg_progress_percent}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#05192D] transition-all dark:bg-[#03EF62]"
                      style={{ width: `${report.avg_progress_percent}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[12px] font-semibold">
                    <span className="text-[#475569] dark:text-slate-300">
                      Average Quiz Score
                    </span>
                    <span className="tabular-nums text-[#05192D] dark:text-white">
                      {report.avg_quiz_score_percent}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#03EF62] transition-all"
                      style={{ width: `${report.avg_quiz_score_percent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
