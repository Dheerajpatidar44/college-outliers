"use client";

import React, { useState } from "react";
import { COHORT_PROGRAMS } from "@/data/program-manager";

const FILTERS = ["All", "Active", "Upcoming"] as const;
type CohortFilter = (typeof FILTERS)[number];

export default function ProgramsPage() {
  const [filter, setFilter] = useState<CohortFilter>("All");

  const visiblePrograms = COHORT_PROGRAMS.filter(
    (cohort) => filter === "All" || cohort.status === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Program Directory
          </p>
          <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
            Programs &amp; Cohorts
          </h1>
          <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
            Basic cohort overview — scheduling and faculty assignment can plug
            in next.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {FILTERS.map((option) => {
            const active = filter === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                className={`rounded-[6px] px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                    : "bg-[#E8ECEF] text-[#05192D] hover:bg-[#DCE2E8] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
        <table className="w-full border-collapse text-left text-[13.5px]">
          <thead className="border-b border-[#EDF2F7] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3">Cohort</th>
              <th className="px-4 py-3">Track</th>
              <th className="px-4 py-3">Lead</th>
              <th className="px-4 py-3">Students</th>
              <th className="px-4 py-3">Completion</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
            {visiblePrograms.map((cohort) => (
              <tr
                key={cohort.id}
                className="transition hover:bg-[#F8FAFC]/80 dark:hover:bg-slate-800/40"
              >
                <td className="px-5 py-4">
                  <p className="font-headline text-[14px] font-bold text-[#05192D] dark:text-white">
                    {cohort.name}
                  </p>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                    Starts {cohort.startDate}
                  </p>
                </td>
                <td className="whitespace-nowrap px-4 py-4 font-medium text-[#334155] dark:text-slate-300">
                  {cohort.track}
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-[#475569] dark:text-slate-300">
                  {cohort.lead}
                </td>
                <td className="whitespace-nowrap px-4 py-4 font-semibold tabular-nums">
                  {cohort.students}
                </td>
                <td className="whitespace-nowrap px-4 py-4">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-20 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-[#05192D] dark:bg-[#03EF62]"
                        style={{ width: `${cohort.completionRate}%` }}
                      />
                    </div>
                    <span className="text-[12px] font-semibold tabular-nums">
                      {cohort.completionRate}%
                    </span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-5 py-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                      cohort.status === "Active"
                        ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                        : "bg-[#EDF0F7] text-[#334155] dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {cohort.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
