"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Layers,
  TrendingUp,
  Users,
} from "lucide-react";
import { COHORT_PROGRAMS } from "@/data/program-manager";
import { api } from "@/lib/api";

export default function ProgramManagerOverviewPage() {
  const [publishedCourses, setPublishedCourses] = useState<number | null>(null);
  const activeCohorts = COHORT_PROGRAMS.filter((c) => c.status === "Active");
  const totalStudents = COHORT_PROGRAMS.reduce((s, c) => s + c.students, 0);
  const avgCompletion = Math.round(
    activeCohorts.reduce((s, c) => s + c.completionRate, 0) /
      Math.max(1, activeCohorts.length)
  );

  useEffect(() => {
    let active = true;
    api
      .listStudentCourses()
      .then((data) => {
        if (active) setPublishedCourses(data.length);
      })
      .catch(() => {
        if (active) setPublishedCourses(0);
      });
    return () => {
      active = false;
    };
  }, []);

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
              Oversee Cohorts &amp; Learning Progress
            </h1>
            <p className="text-[14px] leading-[1.6] text-[#CBD5E1]">
              Monitor active batches, assigned courses, and overall completion
              health across your programs.
            </p>
          </div>

          <Link
            href="/program-manager/programs"
            className="inline-flex items-center gap-1.5 self-start rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] sm:self-auto"
          >
            View Programs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Active Cohorts
            </span>
            <Layers className="h-4 w-4 text-[#05192D] dark:text-slate-300" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums">
            {activeCohorts.length}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            {COHORT_PROGRAMS.length} total programs
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Students
            </span>
            <Users className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums">
            {totalStudents}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            Across all batches
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Avg Completion
            </span>
            <TrendingUp className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums">
            {avgCompletion}%
          </p>
          <p className="mt-2 text-[12px] text-[#059669] dark:text-[#03EF62]">
            Active batches
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Live Courses
            </span>
            <BookOpen className="h-4 w-4 text-[#584BC6] dark:text-indigo-400" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums">
            {publishedCourses === null ? "—" : publishedCourses}
          </p>
          <Link
            href="/content-manager/courses"
            className="mt-2 inline-block text-[12px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
          >
            Content Studio →
          </Link>
        </div>
      </div>

      {/* Active Cohorts */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
            Active Cohorts
          </h2>
          <Link
            href="/program-manager/reports"
            className="text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
          >
            View reports →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {activeCohorts.map((cohort) => (
            <div
              key={cohort.id}
              className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#E3F9F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]">
                  {cohort.status}
                </span>
                <span className="text-[12px] font-medium text-[#64748B] dark:text-slate-400">
                  Started {cohort.startDate}
                </span>
              </div>

              <h3 className="mt-3 font-headline text-[17px] font-bold text-[#05192D] dark:text-white">
                {cohort.name}
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[#5B6B7F] dark:text-slate-400">
                Track: {cohort.track} · Lead: {cohort.lead}
              </p>

              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-[12px] font-semibold">
                  <span className="text-[#475569] dark:text-slate-300">
                    Completion
                  </span>
                  <span className="tabular-nums text-[#05192D] dark:text-white">
                    {cohort.completionRate}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-[#05192D] dark:bg-[#03EF62]"
                    style={{ width: `${cohort.completionRate}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#EDF2F7] pt-3 text-[12px] font-medium text-[#64748B] tabular-nums dark:border-slate-800 dark:text-slate-400">
                <span>{cohort.students} students</span>
                <span>{cohort.coursesAssigned} assigned courses</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
