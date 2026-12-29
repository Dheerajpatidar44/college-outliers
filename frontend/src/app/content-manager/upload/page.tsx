"use client";

import React, { useRef, useState } from "react";
import {
  FileSpreadsheet,
  FileText,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  useContent,
  type CourseMaterial,
} from "@/components/providers/content-provider";

function detectFileType(name: string): CourseMaterial["fileType"] {
  const lower = name.toLowerCase();
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) return "XLSX";
  if (lower.endsWith(".csv")) return "CSV";
  if (lower.endsWith(".pptx") || lower.endsWith(".ppt")) return "PPTX";
  if (lower.endsWith(".doc") || lower.endsWith(".docx")) return "DOC";
  return "PDF";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadMaterialPage() {
  const { courses, materials, addMaterial, deleteMaterial } = useContent();
  const [selectedCourseId, setSelectedCourseId] = useState(
    courses[0]?.id ?? ""
  );
  const activeCourse =
    courses.find((c) => c.id === selectedCourseId) ?? courses[0];

  const [selectedChapterTitle, setSelectedChapterTitle] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const chapterOptions = activeCourse?.chapters ?? [];
  const resolvedChapter =
    selectedChapterTitle &&
    chapterOptions.some(
      (ch) => `Chapter ${ch.number}: ${ch.title}` === selectedChapterTitle
    )
      ? selectedChapterTitle
      : chapterOptions[0]
        ? `Chapter ${chapterOptions[0].number}: ${chapterOptions[0].title}`
        : "General Material";

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !activeCourse) return;
    Array.from(fileList).forEach((file) => {
      addMaterial({
        fileName: file.name,
        fileType: detectFileType(file.name),
        sizeLabel: formatBytes(file.size),
        courseId: activeCourse.id,
        chapterTitle: resolvedChapter,
      });
    });
    setFeedback(
      `Uploaded ${fileList.length} file${fileList.length > 1 ? "s" : ""} to ${activeCourse.title} (preview mode).`
    );
    window.setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
          Course Assets
        </p>
        <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
          Upload Material
        </h1>
        <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
          Attach datasets, PDF notes, slide decks, or spreadsheets to any course
          chapter.
        </p>
      </div>

      {/* Upload Box */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              Select Course
            </label>
            <select
              value={activeCourse?.id ?? ""}
              onChange={(e) => {
                setSelectedCourseId(e.target.value);
                setSelectedChapterTitle("");
              }}
              className="h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              Target Chapter
            </label>
            <select
              value={resolvedChapter}
              onChange={(e) => setSelectedChapterTitle(e.target.value)}
              className="h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {chapterOptions.map((ch) => {
                const label = `Chapter ${ch.number}: ${ch.title}`;
                return (
                  <option key={ch.id} value={label}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`mt-5 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition cursor-pointer ${
            isDragging
              ? "border-[#03EF62] bg-[#E3F9F1]/60 dark:bg-emerald-500/10"
              : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#05192D] dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-[#03EF62]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.xlsx,.xls,.csv,.pptx,.ppt,.doc,.docx"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#05192D] text-[#03EF62]">
            <UploadCloud className="h-5 w-5" />
          </span>
          <p className="mt-3 font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
            Drag &amp; drop course files here
          </p>
          <p className="mt-1 text-[12.5px] text-[#64748B] dark:text-slate-400">
            Supports PDF, XLSX, CSV, PPTX, DOC — stored locally in mock mode
            until backend storage is connected.
          </p>
          <span className="mt-4 rounded-[6px] border border-[#05192D]/30 bg-white px-4 py-1.5 text-[12.5px] font-bold text-[#05192D] dark:border-slate-600 dark:bg-slate-800 dark:text-white">
            Browse Files
          </span>
        </div>

        {feedback && (
          <p className="mt-3 rounded-[6px] bg-[#E3F9F1] px-3.5 py-2 text-[12.5px] font-semibold text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]">
            {feedback}
          </p>
        )}
      </section>

      {/* Uploaded Materials List */}
      <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
          <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
            Uploaded Materials
          </h2>
          <span className="text-[12px] font-semibold text-[#64748B] tabular-nums dark:text-slate-400">
            {materials.length} files
          </span>
        </div>

        {materials.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13px] text-[#64748B] dark:text-slate-400">
            No materials uploaded yet.
          </p>
        ) : (
          <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
            {materials.map((file) => {
              const courseTitle =
                courses.find((c) => c.id === file.courseId)?.title ??
                "Deleted course";
              const isSheet =
                file.fileType === "XLSX" || file.fileType === "CSV";
              return (
                <div
                  key={file.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
                        isSheet
                          ? "bg-[#E3F9F1] text-[#059669] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                          : "bg-[#EDF0F7] text-[#05192D] dark:bg-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {isSheet ? (
                        <FileSpreadsheet className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-[#05192D] dark:text-white">
                        {file.fileName}
                      </p>
                      <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                        {courseTitle} · {file.chapterTitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569] tabular-nums dark:bg-slate-800 dark:text-slate-300">
                      {file.fileType} · {file.sizeLabel}
                    </span>
                    <span className="hidden text-[12px] text-[#64748B] dark:text-slate-400 sm:inline">
                      {file.uploadedAt}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteMaterial(file.id)}
                      aria-label={`Remove ${file.fileName}`}
                      className="rounded p-1.5 text-[#94A3B8] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
