"use client";

import React, { useEffect, useState } from "react";
import {
  ClipboardCheck,
  Download,
  FolderKanban,
  MessageCircle,
  UserX,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import type { PMOverviewDto } from "@/types/auth";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { UserAvatar } from "@/components/layout/user-avatar";
import { CardGridSkeleton } from "@/components/ui/skeletons";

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
  const projectBreakdown = overview?.project_breakdown ?? [];
  const testBreakdown = overview?.test_breakdown ?? [];
  const inactiveStudents = overview?.inactive_students ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Analytics &amp; Oversight
          </p>
          <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
            Progress Reports
          </h1>
          <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
            Real-time course completion, class tests, real world projects, and
            inactive learner follow-ups.
          </p>
        </div>

        <a
          href={getDownloadUrl("/api/v1/program-manager/export/students")}
          className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-[6px] bg-[#05192D] px-4 text-[13px] font-bold text-white transition hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958] sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Export Students CSV
        </a>
      </div>

      {loading ? (
        <CardGridSkeleton count={2} cols={2} />
      ) : (
        <>
          {/* Course Progress Cards */}
          {courses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center text-[13.5px] text-[#64748B] dark:border-slate-700 dark:bg-[#111827]">
              No courses available yet. Once courses are added, live reports
              will appear here.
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
                        {report.category} · {report.level} ·{" "}
                        {report.published_days} days live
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

          {/* Read-Only Class Tests & Real World Projects Summaries */}
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Class Tests Summary */}
            <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-[#584BC6] dark:text-indigo-400" />
                  <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                    Class Tests Summary
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-[#64748B]">
                  Read-only
                </span>
              </div>
              {testBreakdown.length === 0 ? (
                <p className="px-5 py-8 text-center text-[13px] text-[#64748B]">
                  No class tests created yet.
                </p>
              ) : (
                <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
                  {testBreakdown.map((tb) => (
                    <div
                      key={tb.course_id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 text-[13px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#05192D] dark:text-white">
                          {tb.course_title}
                        </p>
                        <p className="text-[11.5px] text-[#64748B]">
                          {tb.tests_count} tests · {tb.submitted} submitted ·{" "}
                          {tb.graded} graded
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums text-[#3730A3] dark:bg-indigo-500/15 dark:text-indigo-300">
                        Avg {tb.avg_score_percent}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Real World Projects Summary */}
            <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <FolderKanban className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
                  <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                    Real World Projects Summary
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-[#64748B]">
                  Read-only
                </span>
              </div>
              {projectBreakdown.length === 0 ? (
                <p className="px-5 py-8 text-center text-[13px] text-[#64748B]">
                  No projects created yet.
                </p>
              ) : (
                <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
                  {projectBreakdown.map((pb) => (
                    <div
                      key={pb.course_id}
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-[13px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#05192D] dark:text-white">
                          {pb.course_title}
                        </p>
                        <p className="text-[11.5px] text-[#64748B]">
                          {pb.projects_count} projects
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                        <span className="rounded bg-[#EEF2FF] px-2 py-0.5 text-[#3730A3] dark:bg-indigo-500/15 dark:text-indigo-300">
                          {pb.pending_review} Pending
                        </span>
                        <span className="rounded bg-[#FFF3E4] px-2 py-0.5 text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300">
                          {pb.revisions_required} Rev
                        </span>
                        <span className="rounded bg-[#E3F9F1] px-2 py-0.5 text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]">
                          {pb.approved} Approved
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Inactive Approved Learners (7d+) */}
          <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <UserX className="h-4 w-4 text-rose-500" />
                <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                  Inactive Learners (7+ Days)
                </h2>
              </div>
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                {overview?.inactive_students_count ?? 0} learners
              </span>
            </div>

            {inactiveStudents.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-[#059669] dark:text-[#03EF62]">
                All approved learners have been active in the last 7 days!
              </p>
            ) : (
              <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
                {inactiveStudents.map((s) => (
                  <div
                    key={s.user_id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar
                        name={s.full_name}
                        avatarUrl={s.avatar_url}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-[#05192D] dark:text-white">
                          {s.full_name}
                        </p>
                        <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                          {s.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 text-[12px]">
                      {s.whatsapp_number && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#059669] tabular-nums dark:text-[#03EF62]">
                          <MessageCircle className="h-3.5 w-3.5" />
                          {s.whatsapp_number}
                        </span>
                      )}
                      <span className="rounded-full bg-[#FFF3E4] px-2.5 py-0.5 font-bold tabular-nums text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300">
                        {s.days_since_active === null
                          ? "Never active"
                          : `${s.days_since_active}d inactive`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
