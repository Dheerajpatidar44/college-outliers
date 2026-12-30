"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { FADE_UP_VARIANTS } from "@/lib/motion";
import { ArrowRight, CalendarDays, Lightbulb, Play, Layers, Dumbbell } from "lucide-react";
import { api } from "@/lib/api";
import type { StudentCourseCardDto } from "@/types/course";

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
      <rect
        x="5.5"
        y="4"
        width="3"
        height="8"
        rx="1"
        className="fill-[#CBD5E1] dark:fill-slate-600"
      />
      <rect
        x="11"
        y="0"
        width="3"
        height="12"
        rx="1"
        className="fill-[#CBD5E1] dark:fill-slate-600"
      />
    </svg>
  );
}

function LearnCycleGraphic() {
  return (
    <div
      className="relative hidden h-[132px] w-[132px] shrink-0 items-center justify-center sm:flex"
      aria-hidden="true"
    >
      <svg viewBox="0 0 140 140" className="absolute inset-0 h-full w-full" fill="none">
        <path d="M 48 16 A 56 56 0 0 1 92 16" stroke="#2E4760" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M 88 12 L 94 16.5 L 87.5 20" stroke="#2E4760" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 124 48 A 56 56 0 0 1 124 92" stroke="#03EF62" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M 120 88 L 124 94 L 128 88" stroke="#03EF62" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 92 124 A 56 56 0 0 1 48 124" stroke="#2E4760" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M 52 120 L 46 124 L 52 128" stroke="#2E4760" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 16 92 A 56 56 0 0 1 16 48" stroke="#2E4760" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M 12 52 L 16 46 L 20 52" stroke="#2E4760" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#03EF62]">
        Learn
      </span>
      <span className="absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#1C334D] text-[#7D97B0]">
        <Play className="h-3.5 w-3.5" />
      </span>
      <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#03EF62] text-[#05192D] shadow-[0_0_16px_rgba(3,239,98,0.45)]">
        <Lightbulb className="h-3.5 w-3.5" />
      </span>
      <span className="absolute bottom-3 left-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#1C334D] text-[#7D97B0]">
        <Layers className="h-3.5 w-3.5" />
      </span>
      <span className="absolute bottom-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#1C334D] text-[#7D97B0]">
        <Dumbbell className="h-3.5 w-3.5" />
      </span>
    </div>
  );
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<StudentCourseCardDto[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .listStudentCourses()
      .then((data) => {
        if (active) setCourses(data);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "Failed to load courses");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const dynamicCategories = Array.from(
    new Set(courses.map((course) => course.category))
  );
  const filters = ["All", ...dynamicCategories];

  const filteredCourses =
    activeFilter === "All"
      ? courses
      : courses.filter((course) => course.category === activeFilter);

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
              Learn by doing with focused, Day-wise lessons and quizzes designed
              to help you build practical skills step by step.
            </p>
          </div>
          <LearnCycleGraphic />
        </div>
      </section>

      {/* Filter Pills */}
      {filters.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {filters.map((filter) => {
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
      )}

      {/* States */}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          Could not load courses from backend: {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]"
            />
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-slate-700 dark:bg-[#111827]">
          <p className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
            No courses published yet
          </p>
          <p className="mt-1 text-[13.5px] text-[#64748B] dark:text-slate-400">
            Once the Content Manager publishes a course, it will appear here
            automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course, idx) => (
            <motion.article
              key={course.id}
              custom={idx}
              variants={FADE_UP_VARIANTS}
              initial="hidden"
              animate="visible"
              className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white transition-all duration-200 hover:-translate-y-1 hover:border-[#05192D]/35 hover:shadow-[0_14px_32px_rgba(5,25,45,0.09)] dark:border-slate-800 dark:bg-[var(--card)] dark:hover:border-[#03EF62]/50"
            >
              <div className="p-6">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-headline text-[22px] font-bold leading-snug tracking-[-0.02em] text-[#05192D] transition-colors group-hover:text-[#0A2F54] dark:text-white dark:group-hover:text-[#03EF62]">
                    {course.title}
                  </h2>
                  <span className="mt-0.5 shrink-0 rounded-full bg-[#E3F9F1] px-2.5 py-0.5 text-[11px] font-bold text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]">
                    {course.category}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <LevelBars />
                  <span className="text-[13px] font-semibold text-[#334155] dark:text-slate-300">
                    {course.level}
                  </span>
                </div>

                <p className="mt-3.5 text-[14px] leading-[1.6] text-[#475569] line-clamp-3 dark:text-slate-400">
                  {course.description}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[#EDF2F7] px-6 py-4 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#334155] tabular-nums dark:text-slate-300">
                  <CalendarDays className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
                  {course.published_days_count}{" "}
                  {course.published_days_count === 1 ? "Day" : "Days"}
                </span>

                <Link
                  href={`/courses/${course.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#05192D] px-4 py-2 text-[13px] font-bold text-white transition-all duration-200 hover:bg-[#03EF62] hover:text-[#05192D] dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958]"
                >
                  <span>Start</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}
