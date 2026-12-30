"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import type { CourseSummaryDto } from "@/types/course";
import {
  CourseModal,
  type CourseFormValues,
} from "@/components/content-manager/course-modal";
import { Input } from "@/components/ui/input";

const FILTERS = ["All", "Excel", "Sheets", "SQL", "Python"] as const;

export default function ContentManagerCoursesPage() {
  const [courses, setCourses] = useState<CourseSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseSummaryDto | null>(
    null
  );
  const [confirmDeleteCourse, setConfirmDeleteCourse] =
    useState<CourseSummaryDto | null>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listCourses({
        category: filter,
        q: search,
      });
      setCourses(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load courses");
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCourses();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadCourses]);

  const handleSaveCourse = async (payload: CourseFormValues) => {
    setSaving(true);
    setError(null);
    try {
      if (editingCourse) {
        await api.updateCourse(editingCourse.id, {
          title: payload.title,
          category: payload.category,
          level: payload.level,
          description: payload.description,
          status: payload.status,
          total_days: payload.total_days,
        });
      } else {
        await api.createCourse(payload);
      }
      setModalOpen(false);
      await loadCourses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save course");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (course: CourseSummaryDto) => {
    setError(null);
    try {
      await api.updateCourse(course.id, {
        status: course.status === "published" ? "draft" : "published",
      });
      await loadCourses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleDelete = async () => {
    if (!confirmDeleteCourse) return;
    setError(null);
    try {
      await api.deleteCourse(confirmDeleteCourse.id);
      setConfirmDeleteCourse(null);
      await loadCourses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete course");
    }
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
            Manage live courses in Neon PostgreSQL and open the Day-wise Content
            Studio to bulk-upload PDFs &amp; quizzes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingCourse(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 self-start rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Course
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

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

      {/* Table */}
      {loading ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center text-[13px] text-[#64748B] dark:border-slate-800 dark:bg-[#111827]">
          Loading courses from backend...
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-slate-700 dark:bg-[#111827]">
          <p className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
            No courses found
          </p>
          <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
            Click &quot;New Course&quot; to create your first course and start
            uploading Day-wise PDFs.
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
              {courses.map((course) => (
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
                    {course.days_count} days · {course.lessons_count} lessons ·{" "}
                    {course.quizzes_count} quizzes
                  </td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(course)}
                      title="Click to toggle status"
                      className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold capitalize transition cursor-pointer ${
                        course.status === "published"
                          ? "bg-[#E3F9F1] text-[#053B2C] hover:opacity-85 dark:bg-emerald-500/15 dark:text-[#03EF62]"
                          : "bg-[#FFF3E4] text-[#9A3412] hover:opacity-85 dark:bg-amber-500/15 dark:text-amber-300"
                      }`}
                    >
                      {course.status}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        href={`/content-manager/courses/${course.id}`}
                        className="inline-flex items-center gap-1 rounded-[5px] border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <FolderKanban className="h-3.5 w-3.5" />
                        Days &amp; Files
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCourse(course);
                          setModalOpen(true);
                        }}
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
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CourseModal
        open={modalOpen}
        editingCourse={editingCourse}
        saving={saving}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveCourse}
      />

      {confirmDeleteCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05192D]/45 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#111827]">
            <h3 className="font-headline text-[17px] font-bold text-[#05192D] dark:text-white">
              Delete Course?
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#5B6B7F] dark:text-slate-400">
              Delete{" "}
              <span className="font-semibold text-[#05192D] dark:text-white">
                {confirmDeleteCourse.title}
              </span>{" "}
              and all its days, parsed lessons, quizzes, and uploaded files?
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteCourse(null)}
                className="rounded-[6px] border border-[#CBD5E1] px-4 py-2 text-[13px] font-semibold text-[#05192D] hover:bg-[#F1F5F9] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-[6px] bg-rose-600 px-4 py-2 text-[13px] font-bold text-white hover:bg-rose-700 cursor-pointer"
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
