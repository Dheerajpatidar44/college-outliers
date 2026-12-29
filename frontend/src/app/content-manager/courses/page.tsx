"use client";

import React, { useState } from "react";
import {
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useContent } from "@/components/providers/content-provider";
import type { CourseData } from "@/data/courses";
import { CourseModal } from "@/components/content-manager/course-modal";
import { ChapterManagerModal } from "@/components/content-manager/chapter-manager-modal";
import { Input } from "@/components/ui/input";

const FILTERS = ["All", "Excel", "Sheets"] as const;
type FilterOption = (typeof FILTERS)[number];

export default function ContentManagerCoursesPage() {
  const {
    courses,
    addCourse,
    updateCourse,
    deleteCourse,
    toggleCourseStatus,
  } = useContent();

  const [filter, setFilter] = useState<FilterOption>("All");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseData | null>(null);
  const [managingCourseId, setManagingCourseId] = useState<string | null>(null);
  const [confirmDeleteCourse, setConfirmDeleteCourse] =
    useState<CourseData | null>(null);

  const visibleCourses = courses.filter((course) => {
    const matchesCategory = filter === "All" || course.category === filter;
    const matchesQuery =
      !search.trim() ||
      course.title.toLowerCase().includes(search.toLowerCase()) ||
      course.description.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  const managingCourse =
    courses.find((course) => course.id === managingCourseId) ?? null;

  const openCreateModal = () => {
    setEditingCourse(null);
    setModalOpen(true);
  };

  const openEditModal = (course: CourseData) => {
    setEditingCourse(course);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Course Library
          </p>
          <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
            Courses Manager
          </h1>
          <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
            Add new courses, edit details, manage chapters &amp; quizzes, or
            remove courses.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-1.5 self-start rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Course
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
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

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses..."
            className="h-9 pl-9 text-[13px]"
          />
        </div>
      </div>

      {/* Courses List */}
      {visibleCourses.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-slate-700 dark:bg-[#111827]">
          <p className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
            No matching courses found
          </p>
          <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
            Try changing the filter or click &quot;New Course&quot; to create
            one.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead className="border-b border-[#EDF2F7] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Course</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Structure</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {visibleCourses.map((course) => {
                const status = course.status ?? "Published";
                const lessons = course.chapters.reduce(
                  (s, ch) =>
                    s + ch.items.filter((i) => i.type === "lesson").length,
                  0
                );
                const quizzes = course.chapters.reduce(
                  (s, ch) =>
                    s + ch.items.filter((i) => i.type === "quiz").length,
                  0
                );
                return (
                  <tr
                    key={course.id}
                    className="transition hover:bg-[#F8FAFC]/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-4">
                      <p className="font-headline text-[14.5px] font-bold text-[#05192D] dark:text-white">
                        {course.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 max-w-md text-[12px] text-[#64748B] dark:text-slate-400">
                        {course.description}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="rounded-[6px] bg-[#EDF0F7] px-2.5 py-1 text-[12px] font-semibold text-[#05192D] dark:bg-slate-800 dark:text-slate-200">
                        {course.category} · {course.level}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-[12.5px] text-[#475569] tabular-nums dark:text-slate-300">
                      {course.chapters.length} ch · {lessons} lessons ·{" "}
                      {quizzes} quizzes
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <button
                        type="button"
                        onClick={() => toggleCourseStatus(course.id)}
                        title="Click to toggle status"
                        className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold transition cursor-pointer ${
                          status === "Published"
                            ? "bg-[#E3F9F1] text-[#053B2C] hover:opacity-85 dark:bg-emerald-500/15 dark:text-[#03EF62]"
                            : "bg-[#FFF3E4] text-[#9A3412] hover:opacity-85 dark:bg-amber-500/15 dark:text-amber-300"
                        }`}
                      >
                        {status}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setManagingCourseId(course.id)}
                          className="inline-flex items-center gap-1 rounded-[5px] border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <FolderKanban className="h-3.5 w-3.5" />
                          Content
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(course)}
                          aria-label={`Edit ${course.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#CBD5E1] bg-white text-[#475569] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCourse(course)}
                          aria-label={`Delete ${course.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#CBD5E1] bg-white text-[#475569] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Course Modal */}
      <CourseModal
        open={modalOpen}
        editingCourse={editingCourse}
        onClose={() => setModalOpen(false)}
        onSubmit={(payload) => {
          if (editingCourse) {
            updateCourse(editingCourse.id, payload);
          } else {
            addCourse(payload);
          }
        }}
      />

      {/* Manage Chapters, Lessons & Quizzes Modal */}
      <ChapterManagerModal
        course={managingCourse}
        onClose={() => setManagingCourseId(null)}
      />

      {/* Delete Confirmation Modal */}
      {confirmDeleteCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05192D]/45 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#111827]">
            <h3 className="font-headline text-[17px] font-bold text-[#05192D] dark:text-white">
              Delete Course?
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#5B6B7F] dark:text-slate-400">
              Are you sure you want to remove{" "}
              <span className="font-semibold text-[#05192D] dark:text-white">
                {confirmDeleteCourse.title}
              </span>
              ? This removes it from the student catalog as well.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteCourse(null)}
                className="rounded-[6px] border border-[#CBD5E1] px-4 py-2 text-[13px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCourse(confirmDeleteCourse.id);
                  setConfirmDeleteCourse(null);
                }}
                className="rounded-[6px] bg-rose-600 px-4 py-2 text-[13px] font-bold text-white transition hover:bg-rose-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
