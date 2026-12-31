"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Search,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import type { FacultyStudentScoresResponse } from "@/types/class-test";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { UserAvatar } from "@/components/layout/user-avatar";
import { TableRowsSkeleton } from "@/components/ui/skeletons";

export default function FacultyStudentsPage() {
  const { toast } = useUiFeedback();
  const [data, setData] = useState<FacultyStudentScoresResponse | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setFetching(true);
    try {
      const res = await api.listFacultyStudents({
        search: debouncedSearch,
        page,
        page_size: pageSize,
      });
      setData(res);
    } catch (err) {
      toast.error(
        "Failed to load students",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setInitialLoading(false);
      setFetching(false);
    }
  }, [debouncedSearch, page, pageSize, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const testCols = data?.tests ?? [];
  const students = data?.students ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 1;
  const startIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(page * pageSize, total);
  const totalColSpan = 5 + testCols.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
            Read-Only Score Tracker
          </p>
          <h1 className="mt-1 font-headline text-[26px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
            Students &amp; Scores
          </h1>
          <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
            Track lesson progress, quiz points, and class test marks across
            approved learners.
          </p>
        </div>

        <a
          href={getDownloadUrl("/api/v1/faculty/students/export")}
          className="inline-flex h-10 items-center gap-2 self-start rounded-[6px] bg-[#05192D] px-4 text-[13px] font-bold text-white transition hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D] sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </a>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search student name, email, or phone..."
          className="h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white pl-9 pr-3 text-[13px] text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-[#111827] dark:text-white"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827]">
        <div className="overflow-x-auto">
          <table
            className={`w-full border-collapse text-left text-[13.5px] transition-opacity ${
              fetching && !initialLoading ? "opacity-65" : "opacity-100"
            }`}
          >
            <thead className="border-b border-[#EDF2F7] bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60">
              <tr>
                <th className="px-5 py-3.5">Student</th>
                <th className="px-4 py-3.5">Lessons</th>
                <th className="px-4 py-3.5">Quiz Pts</th>
                <th className="px-4 py-3.5">Total Pts</th>
                <th className="px-4 py-3.5">Streak</th>
                {testCols.map((t) => (
                  <th key={t.id} className="px-4 py-3.5 whitespace-nowrap">
                    {t.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {initialLoading ? (
                <TableRowsSkeleton rows={5} cols={totalColSpan} />
              ) : students.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColSpan}
                    className="px-5 py-12 text-center text-[13.5px] text-[#64748B]"
                  >
                    No students found.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr
                    key={s.user_id}
                    className="hover:bg-[#F8FAFC]/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          name={s.full_name}
                          avatarUrl={s.avatar_url}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#05192D] dark:text-white">
                            {s.full_name}
                          </p>
                          <p className="truncate text-[12px] text-[#64748B]">
                            {s.whatsapp_number || s.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-[#334155] dark:text-slate-200">
                      {s.lessons_done}/{s.total_lessons}
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-[#334155] dark:text-slate-200">
                      {s.quiz_points}
                    </td>
                    <td className="px-4 py-3.5 font-bold tabular-nums text-[#059669] dark:text-[#03EF62]">
                      {s.total_points}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold tabular-nums text-[#9A3412] dark:text-amber-300">
                        <Flame className="h-3.5 w-3.5 fill-current" />
                        {s.streak}d
                      </span>
                    </td>
                    {testCols.map((t) => {
                      const score = s.test_scores[t.id];
                      return (
                        <td
                          key={t.id}
                          className="px-4 py-3.5 font-bold tabular-nums"
                        >
                          {score === null || score === undefined ? (
                            <span className="text-[#94A3B8]">—</span>
                          ) : (
                            <span className="text-[#05192D] dark:text-white">
                              {score}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2F7] px-5 py-3 text-[12.5px] text-[#64748B] dark:border-slate-800 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular-nums">
              Showing <strong>{startIdx}</strong>–<strong>{endIdx}</strong> of{" "}
              <strong>{total}</strong>
            </span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-8 rounded-[6px] border border-[#CBD5E1] bg-white px-2 text-[12px] font-semibold text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white cursor-pointer"
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#CBD5E1] bg-white text-[#05192D] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-semibold tabular-nums text-[#05192D] dark:text-white">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#CBD5E1] bg-white text-[#05192D] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
