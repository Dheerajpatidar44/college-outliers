"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  FileText,
  HelpCircle,
  Layers,
  Plus,
  UploadCloud,
} from "lucide-react";
import { api } from "@/lib/api";
import type { CourseSummaryDto } from "@/types/course";

export default function ContentManagerOverviewPage() {
  const [courses, setCourses] = useState<CourseSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .listCourses()
      .then((data) => {
        if (active) setCourses(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load courses");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalDays = courses.reduce((sum, c) => sum + c.days_count, 0);
  const totalLessons = courses.reduce((sum, c) => sum + c.lessons_count, 0);
  const totalQuizzes = courses.reduce((sum, c) => sum + c.quizzes_count, 0);
  const totalMaterials = courses.reduce((sum, c) => sum + c.materials_count, 0);
  const publishedCount = courses.filter((c) => c.status === "published").length;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="rounded-xl bg-[#05192D] px-6 py-7 text-white sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex items-center rounded-full bg-[#03EF62] px-2.5 py-0.5 text-[11px] font-bold text-[#05192D]">
              Content Manager Studio
            </span>
            <h1 className="font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-white sm:text-[28px]">
              Manage Courses &amp; Day-wise Material
            </h1>
            <p className="text-[14px] leading-[1.6] text-[#CBD5E1]">
              Create courses, bulk-upload Day 1–16 Handout &amp; Quiz PDFs or
              Word docs, verify quiz answer keys, and publish directly to Neon
              PostgreSQL.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/content-manager/courses"
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958]"
            >
              <Plus className="h-4 w-4" />
              Manage Courses
            </Link>
            <Link
              href="/content-manager/upload"
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/25 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-white/10"
            >
              <UploadCloud className="h-4 w-4" />
              Bulk Upload
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          Could not reach backend API: {error}. Make sure FastAPI is running on
          port 8000 and Neon `DATABASE_URL` is configured.
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Courses
            </span>
            <BookOpen className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums">
            {loading ? "—" : courses.length}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            {publishedCount} published
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Day Slots
            </span>
            <Layers className="h-4 w-4 text-[#05192D] dark:text-slate-300" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums">
            {loading ? "—" : totalDays}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            Across all courses
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Parsed Lessons
            </span>
            <FileText className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums">
            {loading ? "—" : totalLessons}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            {totalMaterials} uploaded files
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Quizzes
            </span>
            <HelpCircle className="h-4 w-4 text-[#584BC6] dark:text-indigo-400" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums">
            {loading ? "—" : totalQuizzes}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            Auto-extracted MCQs
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
            <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
              Courses Catalog
            </h2>
            <Link
              href="/content-manager/courses"
              className="text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
            >
              Open manager →
            </Link>
          </div>

          {loading ? (
            <p className="px-5 py-8 text-center text-[13px] text-[#64748B]">
              Loading courses...
            </p>
          ) : courses.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                No courses created yet
              </p>
              <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
                Create your first course and bulk-upload your Day 1–16 PDFs.
              </p>
              <Link
                href="/content-manager/courses"
                className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D]"
              >
                <Plus className="h-4 w-4" />
                Create Course
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-[#05192D] dark:text-white">
                      {course.title}
                    </p>
                    <p className="text-[12px] text-[#64748B] tabular-nums dark:text-slate-400">
                      {course.category} · {course.level} · {course.days_count}{" "}
                      days · {course.lessons_count} lessons ·{" "}
                      {course.quizzes_count} quizzes
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        course.status === "published"
                          ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                          : "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
                      }`}
                    >
                      {course.status}
                    </span>
                    <Link
                      href={`/content-manager/courses/${course.id}`}
                      className="rounded-[4px] border border-[#CBD5E1] px-2.5 py-1 text-[12px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Open Studio
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827] lg:col-span-4">
          <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
            Quick Actions
          </h2>
          <div className="mt-3 space-y-2">
            <Link
              href="/content-manager/courses"
              className="flex items-center justify-between rounded-[6px] border border-[#E2E8F0] px-3.5 py-2.5 text-[13px] font-semibold text-[#05192D] transition hover:bg-[#F8FAFC] dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span>Add / Edit Courses</span>
              <ArrowRight className="h-4 w-4 text-[#64748B]" />
            </Link>
            <Link
              href="/content-manager/upload"
              className="flex items-center justify-between rounded-[6px] border border-[#E2E8F0] px-3.5 py-2.5 text-[13px] font-semibold text-[#05192D] transition hover:bg-[#F8FAFC] dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span>Bulk Upload Files</span>
              <ArrowRight className="h-4 w-4 text-[#64748B]" />
            </Link>
            <Link
              href="/courses"
              className="flex items-center justify-between rounded-[6px] border border-[#E2E8F0] px-3.5 py-2.5 text-[13px] font-semibold text-[#05192D] transition hover:bg-[#F8FAFC] dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span>Preview Student Courses</span>
              <ArrowRight className="h-4 w-4 text-[#64748B]" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
