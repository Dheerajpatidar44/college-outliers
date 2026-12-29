"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { CourseData } from "@/data/courses";
import type {
  CourseCategory,
  CourseStatus,
} from "@/components/providers/content-provider";
import { Input } from "@/components/ui/input";

interface CourseModalProps {
  open: boolean;
  editingCourse: CourseData | null;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    category: CourseCategory;
    level: string;
    description: string;
    status: CourseStatus;
  }) => void;
}

export function CourseModal({
  open,
  editingCourse,
  onClose,
  onSubmit,
}: CourseModalProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CourseCategory>("Excel");
  const [level, setLevel] = useState("Basic");
  const [status, setStatus] = useState<CourseStatus>("Draft");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingCourse) {
      setTitle(editingCourse.title);
      setCategory(editingCourse.category);
      setLevel(editingCourse.level);
      setStatus(editingCourse.status ?? "Published");
      setDescription(editingCourse.description);
    } else {
      setTitle("");
      setCategory("Excel");
      setLevel("Basic");
      setStatus("Draft");
      setDescription("");
    }
  }, [open, editingCourse]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    onSubmit({ title, category, level, description, status });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05192D]/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl dark:border-slate-700 dark:bg-[#111827]">
        <div className="flex items-center justify-between border-b border-[#EDF2F7] px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-headline text-[17px] font-bold text-[#05192D] dark:text-white">
              {editingCourse ? "Edit Course" : "Create New Course"}
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-slate-400">
              {editingCourse
                ? "Update course metadata and publishing status."
                : "Add a new course to the student catalog."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              Course Title
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. PivotTables Mastery in Excel"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CourseCategory)}
                className="h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="Excel">Excel</option>
                <option value="Sheets">Sheets</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
                Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="Basic">Basic</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CourseStatus)}
                className="h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
              placeholder="Write a concise 1–2 sentence overview shown on the course card."
              className="w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-2 text-[13.5px] text-[#05192D] outline-none placeholder:text-[#94A3B8] focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#EDF2F7] pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[6px] border border-[#CBD5E1] bg-white px-4 py-2 text-[13px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-[6px] bg-[#03EF62] px-5 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer"
            >
              {editingCourse ? "Save Changes" : "Create Course"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
