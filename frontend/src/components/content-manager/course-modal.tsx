"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { BACKDROP_VARIANTS, MODAL_VARIANTS } from "@/lib/motion";
import type { CourseStatus, CourseSummaryDto } from "@/types/course";
import { Input } from "@/components/ui/input";

export interface CourseFormValues {
  title: string;
  category: string;
  level: string;
  description: string;
  status: CourseStatus;
  total_days: number;
}

interface CourseModalProps {
  open: boolean;
  editingCourse: CourseSummaryDto | null;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: CourseFormValues) => Promise<void> | void;
}

export function CourseModal({
  open,
  editingCourse,
  saving = false,
  onClose,
  onSubmit,
}: CourseModalProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("Basic");
  const [status, setStatus] = useState<CourseStatus>("draft");
  const [totalDays, setTotalDays] = useState(1);
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingCourse) {
      setTitle(editingCourse.title);
      setCategory(editingCourse.category);
      setLevel(editingCourse.level);
      setStatus(editingCourse.status);
      setTotalDays(editingCourse.total_days || 0);
      setDescription(editingCourse.description);
    } else {
      setTitle("");
      setCategory("");
      setLevel("Basic");
      setStatus("draft");
      setTotalDays(1);
      setDescription("");
    }
  }, [open, editingCourse]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !category.trim() || !description.trim()) return;
    await onSubmit({
      title: title.trim(),
      category: category.trim(),
      level: level.trim() || "Basic",
      description: description.trim(),
      status,
      total_days: Number(totalDays) || 0,
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="course-modal-backdrop"
          variants={BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#05192D]/45 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            key="course-modal-card"
            variants={MODAL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl dark:border-slate-700 dark:bg-[#111827]"
          >
        <div className="flex items-center justify-between border-b border-[#EDF2F7] px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-headline text-[17px] font-bold text-[#05192D] dark:text-white">
              {editingCourse ? "Edit Course" : "Create New Course"}
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-slate-400">
              {editingCourse
                ? "Update course details and publishing status."
                : "Create a course and scaffold its Day-wise slots automatically."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#64748B] transition-all duration-200 hover:rotate-90 hover:bg-[#F1F5F9] hover:text-[#05192D] dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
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
              placeholder="e.g. Data Analysis in Excel"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
                Category / Tag
              </label>
              <Input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Excel, Data"
                required
              />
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
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              Total Days (0–60)
            </label>
            <Input
              type="number"
              min={0}
              max={60}
              value={totalDays}
              onChange={(e) => setTotalDays(Number(e.target.value))}
            />
            <p className="text-[11.5px] text-[#64748B] dark:text-slate-400">
              {editingCourse
                ? "Increase to add new Day slots, or reduce to remove empty trailing Days."
                : "Example: enter 16 to pre-create Day 1 to Day 16 slots."}
            </p>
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
              placeholder="Write a concise 1–2 sentence overview shown on the student course card."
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
              disabled={saving}
              className="rounded-[6px] bg-[#03EF62] px-5 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? "Saving..."
                : editingCourse
                  ? "Save Changes"
                  : "Create Course"}
            </button>
          </div>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
