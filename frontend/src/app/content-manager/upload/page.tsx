"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import type {
  BulkUploadResponse,
  CourseMaterial,
  CourseSummaryDto,
} from "@/types/course";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadMaterialPage() {
  const { toast, confirm } = useUiFeedback();
  const [courses, setCourses] = useState<CourseSummaryDto[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<BulkUploadResponse | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listCourses();
      setCourses(data);
      if (data.length > 0) {
        setSelectedCourseId((prev) => prev || data[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load courses");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMaterials = useCallback(async (courseId: string) => {
    if (!courseId) {
      setMaterials([]);
      return;
    }
    try {
      const data = await api.listCourseMaterials(courseId);
      setMaterials(data);
    } catch {
      setMaterials([]);
    }
  }, []);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  useEffect(() => {
    if (selectedCourseId) {
      void loadMaterials(selectedCourseId);
    }
  }, [selectedCourseId, loadMaterials]);

  const handleBulkFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !selectedCourseId) return;
    setUploading(true);
    setError(null);
    setReport(null);
    try {
      const res = await api.bulkUploadMaterials(
        selectedCourseId,
        Array.from(fileList),
        true
      );
      setReport(res);
      toast.success(
        "Bulk Upload Complete",
        `${res.succeeded} uploaded · ${res.skipped} skipped · ${res.failed} failed`
      );
      await loadMaterials(selectedCourseId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setError(msg);
      toast.error("Upload failed", msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
          Course Assets
        </p>
        <h1 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
          Bulk Upload Material
        </h1>
        <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
          Upload day-wise handouts, quizzes, and downloadable practice files for
          any course.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center text-[13px] text-[#64748B]">
          Loading courses...
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-slate-700 dark:bg-[#111827]">
          <p className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
            Create a course first
          </p>
          <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
            Before uploading files, create a course in the Courses Manager.
          </p>
          <Link
            href="/content-manager/courses"
            className="mt-4 inline-flex rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D]"
          >
            Go to Courses Manager
          </Link>
        </div>
      ) : (
        <>
          <section className="rounded-lg border border-[#E2E8F0] bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="w-full max-w-sm space-y-1.5">
                <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
                  Target Course
                </label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
              </div>
              <Link
                href={`/content-manager/courses/${selectedCourseId}`}
                className="text-[12.5px] font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
              >
                Open Day-wise Studio →
              </Link>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleBulkFiles(e.dataTransfer.files);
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
                accept=".pdf,.docx,.doc,.xlsx,.xls,.csv,.pptx,.ppt,.zip,.txt,.json,.sql,.py,.ipynb,.bas"
                className="hidden"
                onChange={(e) => {
                  void handleBulkFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#05192D] text-[#03EF62]">
                {uploading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  <UploadCloud className="h-5 w-5" />
                )}
              </span>
              <p className="mt-3 font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                {uploading
                  ? "Uploading & parsing files..."
                  : "Drag & drop course files here"}
              </p>
              <p className="mt-1 text-[12.5px] text-[#64748B] dark:text-slate-400">
                Supports PDF, DOCX, XLSX, CSV, PPTX, ZIP, TXT, SQL, Python, BAS
                (max 25 MB each).
              </p>
            </div>

            {report && (
              <div className="mt-4 space-y-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-[12.5px] dark:border-slate-800 dark:bg-slate-900/60">
                <p className="font-bold text-[#05192D] dark:text-white">
                  Result: {report.succeeded} uploaded · {report.skipped} skipped
                  · {report.failed} failed
                </p>
                {report.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between gap-3">
                    <span className="truncate">{item.filename}</span>
                    <span
                      className={
                        item.status === "success"
                          ? "font-semibold text-[#059669] dark:text-[#03EF62]"
                          : "font-semibold text-rose-600"
                      }
                    >
                      {item.message}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
              <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                Uploaded Files
              </h2>
              <span className="text-[12px] font-semibold text-[#64748B] tabular-nums">
                {materials.length} files
              </span>
            </div>

            {materials.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-[#64748B]">
                No materials uploaded for this course yet.
              </p>
            ) : (
              <div className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
                {materials.map((file) => {
                  const isSheet =
                    file.original_filename.toLowerCase().endsWith(".xlsx") ||
                    file.original_filename.toLowerCase().endsWith(".csv");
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
                            {file.original_filename}
                          </p>
                          <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                            Slot: {file.slot} · Status: {file.parse_status} ·{" "}
                            {formatBytes(file.file_size_bytes)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={getDownloadUrl(file.download_url)}
                          className="rounded p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#05192D] dark:hover:bg-slate-800"
                          title="Download"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: "Delete File?",
                              message: `Remove "${file.original_filename}" permanently?`,
                              confirmText: "Delete File",
                              tone: "danger",
                            });
                            if (!ok.confirmed) return;
                            try {
                              await api.deleteMaterial(file.id);
                              toast.warning(
                                "File Deleted",
                                file.original_filename
                              );
                              await loadMaterials(selectedCourseId);
                            } catch (err) {
                              toast.error(
                                "Delete failed",
                                err instanceof Error ? err.message : undefined
                              );
                            }
                          }}
                          className="rounded p-1.5 text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Delete"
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
        </>
      )}
    </div>
  );
}
