"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Lightbulb, Play, Layers, Dumbbell } from "lucide-react";
import { useContent } from "@/components/providers/content-provider";

const FILTERS = ["All", "Excel", "Sheets"] as const;
type CourseFilter = (typeof FILTERS)[number];

function LevelBars() {
  return (
    <svg
      width="14"
      height="12"
      viewBox="0 0 14 12"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="0" y="7" width="3" height="5" rx="1" fill="#03EF62" />
      <rect x="5.5" y="4" width="3" height="8" rx="1" className="fill-[#CBD5E1] dark:fill-slate-600" />
      <rect x="11" y="0" width="3" height="12" rx="1" className="fill-[#CBD5E1] dark:fill-slate-600" />
    </svg>
  );
}

function LearnCycleGraphic() {
  return (
    <div
      className="relative hidden h-[132px] w-[132px] shrink-0 items-center justify-center sm:flex"
      aria-hidden="true"
    >
      {/* Subtle circular arrows */}
      <svg
        viewBox="0 0 140 140"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        <path
          d="M 48 16 A 56 56 0 0 1 92 16"
          stroke="#2E4760"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M 88 12 L 94 16.5 L 87.5 20" stroke="#2E4760" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

        <path
          d="M 124 48 A 56 56 0 0 1 124 92"
          stroke="#03EF62"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path d="M 120 88 L 124 94 L 128 88" stroke="#03EF62" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />

        <path
          d="M 92 124 A 56 56 0 0 1 48 124"
          stroke="#2E4760"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M 52 120 L 46 124 L 52 128" stroke="#2E4760" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

        <path
          d="M 16 92 A 56 56 0 0 1 16 48"
          stroke="#2E4760"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M 12 52 L 16 46 L 20 52" stroke="#2E4760" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      {/* Center label */}
      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#03EF62]">
        Learn
      </span>

      {/* Top-left node */}
      <span className="absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#1C334D] text-[#7D97B0]">
        <Play className="h-3.5 w-3.5" />
      </span>

      {/* Top-right active node */}
      <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#03EF62] text-[#05192D] shadow-[0_0_16px_rgba(3,239,98,0.45)]">
        <Lightbulb className="h-3.5 w-3.5" />
      </span>

      {/* Bottom-left node */}
      <span className="absolute bottom-3 left-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#1C334D] text-[#7D97B0]">
        <Layers className="h-3.5 w-3.5" />
      </span>

      {/* Bottom-right node */}
      <span className="absolute bottom-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#1C334D] text-[#7D97B0]">
        <Dumbbell className="h-3.5 w-3.5" />
      </span>
    </div>
  );
}

export default function CoursesPage() {
  const { courses } = useContent();
  const [activeFilter, setActiveFilter] = useState<CourseFilter>("All");

  const publishedCourses = courses.filter(
    (course) => (course.status ?? "Published") === "Published"
  );

  const filteredCourses =
    activeFilter === "All"
      ? publishedCourses
      : publishedCourses.filter((course) => course.category === activeFilter);

  return (
    <div className="space-y-6">
      {/* Top Dark Navy Banner */}
      <section className="relative overflow-hidden rounded-xl bg-[#05192D] px-6 py-7 text-white sm:px-8 sm:py-8">
        <div className="flex items-center justify-between gap-6">
          <div className="max-w-lg space-y-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-white sm:text-[28px]">
                Courses
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#03EF62] px-2.5 py-0.5 text-[11px] font-semibold text-[#05192D]">
                <Lightbulb className="h-3 w-3" strokeWidth={2.2} />
                Hands-on learning
              </span>
            </div>
            <p className="text-[14px] leading-[1.6] text-[#CBD5E1]">
              Learn by doing with focused, interactive lessons designed to help
              you build practical skills step by step.
            </p>
          </div>

          <LearnCycleGraphic />
        </div>
      </section>

      {/* Filter Pills (All & Excel only) */}
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((filter) => {
          const isActive = activeFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`rounded-[6px] px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                  : "bg-[#E8ECEF] text-[#05192D] hover:bg-[#DCE2E8] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>

      {/* Single Clean Course Card */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filteredCourses.map((course) => (
          <article
            key={course.id}
            className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white transition-all hover:border-[#CBD5E1] hover:shadow-sm dark:border-slate-800 dark:bg-[var(--card)]"
          >
            <div className="p-5 pb-5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
                Course
              </p>

              <h2 className="mt-1.5 font-headline text-[16px] font-bold leading-snug tracking-[-0.015em] text-[#05192D] dark:text-white">
                {course.title}
              </h2>

              <div className="mt-2.5 flex items-center gap-2">
                <LevelBars />
                <span className="text-[13px] font-medium text-[#475569] dark:text-slate-300">
                  {course.level}
                </span>
              </div>

              <p className="mt-3 text-[13.5px] leading-[1.6] text-[#5B6B7F] dark:text-slate-400">
                {course.description}
              </p>
            </div>

            <div className="flex items-center justify-end border-t border-[#EDF2F7] px-5 py-3.5 dark:border-slate-800">
              <Link
                href={`/courses/${course.id}`}
                className="rounded-[4px] border border-[#05192D]/35 bg-transparent px-4 py-1.5 text-[13px] font-bold text-[#05192D] transition-colors hover:border-[#05192D] hover:bg-[#05192D] hover:text-white dark:border-slate-600 dark:text-white dark:hover:border-white dark:hover:bg-white dark:hover:text-[#05192D]"
              >
                Start
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
