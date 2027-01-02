"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageSquareText,
  XCircle,
} from "lucide-react";
import type { StudentPublishedTestResultDto } from "@/types/class-test";

function gradeBadgeClass(grade: string, passed: boolean): string {
  if (!passed) {
    return "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300";
  }
  if (grade === "A+" || grade === "A") {
    return "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/20 dark:text-[#03EF62]";
  }
  return "bg-[#EDF0F7] text-[#05192D] dark:bg-slate-800 dark:text-slate-200";
}

export function TestResultsCard({
  results,
  compact = false,
}: {
  results: StudentPublishedTestResultDto[];
  compact?: boolean;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(5);

  if (results.length === 0) return null;

  const visible = compact ? results.slice(0, 3) : results.slice(0, visibleCount);
  const remaining = Math.max(0, results.length - visible.length);

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
      <div className="flex items-center justify-between gap-3 border-b border-[#EDF2F7] px-4 py-3.5 dark:border-slate-800 sm:px-5 sm:py-4">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#05192D] text-[#03EF62]">
            <Award className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
              Class Test Results
            </h2>
            <p className="truncate text-[11.5px] text-[#64748B] dark:text-slate-400 sm:text-[12px]">
              Published marks, grades &amp; feedback
            </p>
          </div>
        </div>
        {compact && (
          <Link
            href="/my-activity"
            className="shrink-0 whitespace-nowrap text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
          >
            View all
          </Link>
        )}
      </div>

      <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
        {visible.map((r) => {
          const isOpen = expandedId === r.attempt_id;
          return (
            <div key={r.attempt_id} className="px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex flex-wrap items-start justify-between gap-2.5 sm:items-center sm:gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center sm:gap-3">
                  {r.passed ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#059669] dark:text-[#03EF62] sm:mt-0" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500 sm:mt-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold text-[#05192D] dark:text-white sm:text-[14px]">
                      {r.title}{" "}
                      <span className="text-[12px] font-semibold text-[#64748B]">
                        ({r.set_label})
                      </span>
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-[#64748B] dark:text-slate-400 sm:text-[12px]">
                      {r.course_title} · Day {r.day_number} · Core{" "}
                      {r.core_marks}/{r.core_max_marks} · Stretch{" "}
                      {r.stretch_marks}/{r.stretch_max_marks}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${gradeBadgeClass(
                      r.grade,
                      r.passed
                    )}`}
                  >
                    {r.grade}
                  </span>
                  <span className="font-headline text-[15px] font-bold tabular-nums text-[#05192D] dark:text-white">
                    {r.total_marks}/{r.max_marks}
                  </span>
                  <span className="text-[12px] font-semibold tabular-nums text-[#64748B]">
                    ({r.percent}%)
                  </span>
                  {r.feedback && !compact && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isOpen ? null : r.attempt_id)
                      }
                      aria-label="Toggle feedback"
                      className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {r.feedback && !compact && isOpen && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#334155] dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                  <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                  <p>
                    <span className="font-bold text-[#05192D] dark:text-white">
                      Faculty Feedback:{" "}
                    </span>
                    {r.feedback}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!compact && results.length > 5 && (
        <div className="border-t border-[#EDF2F7] px-4 py-3 text-center dark:border-slate-800 sm:px-5">
          <button
            type="button"
            onClick={() =>
              setVisibleCount((prev) =>
                remaining > 0 ? Math.min(results.length, prev + 5) : 5
              )
            }
            className="text-[12.5px] font-semibold text-[#05192D] transition hover:underline dark:text-[#03EF62] cursor-pointer"
          >
            {remaining > 0
              ? `Show more (${remaining} remaining)`
              : "Show less"}
          </button>
        </div>
      )}
    </section>
  );
}
