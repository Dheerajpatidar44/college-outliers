"use client";

import React from "react";
import { COURSE_COMPLETION_REPORTS } from "@/data/program-manager";

export default function ProgramReportsPage() {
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
          Course-level completion and quiz performance across active learners
          (mock data).
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {COURSE_COMPLETION_REPORTS.map((report) => (
          <div
            key={report.courseId}
            className="rounded-lg border border-[#E2E8F0] bg-white p-6 dark:border-slate-800 dark:bg-[#111827]"
          >
            <h2 className="font-headline text-[17px] font-bold text-[#05192D] dark:text-white">
              {report.title}
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-3 text-[12.5px]">
              <div className="rounded-md bg-[#F8FAFC] p-3 dark:bg-slate-900/60">
                <p className="text-[#64748B] dark:text-slate-400">Enrolled</p>
                <p className="mt-1 font-headline text-[20px] font-bold tabular-nums">
                  {report.enrolled}
                </p>
              </div>
              <div className="rounded-md bg-[#F8FAFC] p-3 dark:bg-slate-900/60">
                <p className="text-[#64748B] dark:text-slate-400">
                  Active This Week
                </p>
                <p className="mt-1 font-headline text-[20px] font-bold tabular-nums">
                  {report.activeThisWeek}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-[12px] font-semibold">
                  <span className="text-[#475569] dark:text-slate-300">
                    Average Progress
                  </span>
                  <span className="tabular-nums">{report.avgProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-[#05192D] dark:bg-[#03EF62]"
                    style={{ width: `${report.avgProgress}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[12px] font-semibold">
                  <span className="text-[#475569] dark:text-slate-300">
                    Quiz Pass Rate
                  </span>
                  <span className="tabular-nums">{report.quizPassRate}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-[#03EF62]"
                    style={{ width: `${report.quizPassRate}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
