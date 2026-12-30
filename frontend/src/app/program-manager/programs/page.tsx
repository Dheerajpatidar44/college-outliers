"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PMCourseReportDto } from "@/types/auth";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";

const FILTERS = ["all", "published", "draft"] as const;
type ProgramFilter = (typeof FILTERS)[number];

export default function ProgramsPage() {
  const { toast } = useUiFeedback();
  const [courses, setCourses] = useState<PMCourseReportDto[]>([]);
  const [filter, setFilter] = useState<ProgramFilter>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getPMOverview()
      .then((res) => {
        if (active) setCourses(res.courses);
      })
      .catch((err) => {
        if (active) {
          toast.error(
            "Failed to load programs",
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

  const visibleCourses = courses.filter(
    (c) => filter === "all" || c.status === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Program Directory
          </p>
          <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
            Programs &amp; Courses
          </h1>
          <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
            Live courses from the database with real learner counts and
            completion progress.
          </p>
        </div>

        <select
          aria-label="Filter programs by status"
          value={filter}
          onChange={(e) => setFilter(e.target.value as ProgramFilter)}
          className="h-10 self-start rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] font-semibold text-[#05192D] outline-none sm:self-auto dark:border-slate-700 dark:bg-[#111827] dark:text-white cursor-pointer"
        >
          {FILTERS.map((opt) => (
            <option key={opt} value={opt} className="capitalize">
              {opt === "all"
                ? `All (${courses.length})`
                : opt === "published"
                  ? `Published (${courses.filter((c) => c.status === "published").length})`
                  : `Draft (${courses.filter((c) => c.status === "draft").length})`}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead className="border-b border-[#EDF2F7] bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Course</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Days Live</th>
                <th className="px-4 py-3.5">Content</th>
                <th className="px-4 py-3.5">Active Learners</th>
                <th className="px-4 py-3.5">Avg Progress</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-[13px] text-[#64748B]"
                  >
                    Loading programs...
                  </td>
                </tr>
              ) : visibleCourses.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-[13px] text-[#64748B]"
                  >
                    No programs found.
                  </td>
                </tr>
              ) : (
                visibleCourses.map((course) => (
                  <tr
                    key={course.id}
                    className="transition hover:bg-[#F8FAFC]/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-4">
                      <p className="font-headline text-[14.5px] font-bold text-[#05192D] dark:text-white">
                        {course.title}
                      </p>
                      <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                        {course.level}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-medium text-[#334155] dark:text-slate-300">
                      {course.category}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold tabular-nums text-[#05192D] dark:text-white">
                      {course.published_days} / {course.total_days}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-[12.5px] text-[#475569] tabular-nums dark:text-slate-300">
                      {course.total_lessons} lessons · {course.total_quizzes}{" "}
                      quizzes
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold tabular-nums">
                      {course.active_students}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-[#05192D] dark:bg-[#03EF62]"
                            style={{
                              width: `${course.avg_progress_percent}%`,
                            }}
                          />
                        </div>
                        <span className="text-[12px] font-semibold tabular-nums">
                          {course.avg_progress_percent}%
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-bold capitalize ${
                          course.status === "published"
                            ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                            : "bg-[#EDF0F7] text-[#334155] dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {course.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
