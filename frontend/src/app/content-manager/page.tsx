"use client";

import React from "react";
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
import { useContent } from "@/components/providers/content-provider";

export default function ContentManagerOverviewPage() {
  const { courses, materials } = useContent();

  const totalChapters = courses.reduce(
    (sum, course) => sum + course.chapters.length,
    0
  );
  const totalLessons = courses.reduce(
    (sum, course) =>
      sum +
      course.chapters.reduce(
        (cSum, ch) =>
          cSum + ch.items.filter((item) => item.type === "lesson").length,
        0
      ),
    0
  );
  const totalQuizzes = courses.reduce(
    (sum, course) =>
      sum +
      course.chapters.reduce(
        (cSum, ch) =>
          cSum + ch.items.filter((item) => item.type === "quiz").length,
        0
      ),
    0
  );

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
              Manage Courses &amp; Learning Material
            </h1>
            <p className="text-[14px] leading-[1.6] text-[#CBD5E1]">
              Create, update, publish, or remove courses, chapters, quizzes, and
              downloadable practice files from one place.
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
              Upload Material
            </Link>
          </div>
        </div>
      </section>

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
            {courses.length}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            {courses.filter((c) => (c.status ?? "Published") === "Published").length}{" "}
            published
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Chapters
            </span>
            <Layers className="h-4 w-4 text-[#05192D] dark:text-slate-300" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums">
            {totalChapters}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            Across all courses
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Lessons
            </span>
            <FileText className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
          </div>
          <p className="mt-2.5 font-headline text-[26px] font-bold leading-none tabular-nums">
            {totalLessons}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            Text lessons live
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
            {totalQuizzes}
          </p>
          <p className="mt-2 text-[12px] text-[#5B6B7F] dark:text-slate-400">
            {materials.length} uploaded files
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
          <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
            {courses.map((course) => {
              const status = course.status ?? "Published";
              const itemCount = course.chapters.reduce(
                (s, ch) => s + ch.items.length,
                0
              );
              return (
                <div
                  key={course.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-[#05192D] dark:text-white">
                      {course.title}
                    </p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-400 tabular-nums">
                      {course.category} · {course.level} ·{" "}
                      {course.chapters.length} chapters · {itemCount} items
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        status === "Published"
                          ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                          : "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
                      }`}
                    >
                      {status}
                    </span>
                    <Link
                      href="/content-manager/courses"
                      className="rounded-[4px] border border-[#CBD5E1] px-2.5 py-1 text-[12px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Edit
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-4 lg:col-span-4">
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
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
                <span>Upload Practice Files</span>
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
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-headline text-[14px] font-bold text-[#05192D] dark:text-white">
              Recent Uploads
            </h2>
            <ul className="mt-3 space-y-2.5">
              {materials.slice(0, 3).map((file) => (
                <li key={file.id} className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#05192D] dark:text-slate-100">
                    {file.fileName}
                  </p>
                  <p className="text-[11.5px] text-[#64748B] dark:text-slate-400">
                    {file.fileType} · {file.sizeLabel} · {file.uploadedAt}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
