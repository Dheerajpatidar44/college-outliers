"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Lock,
  Plus,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import type { ClassTestDto } from "@/types/class-test";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { Shimmer } from "@/components/ui/skeletons";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ClassTestsTab({
  dayId,
  dayNumber,
}: {
  dayId: string;
  dayNumber: number;
}) {
  const { toast, confirm } = useUiFeedback();
  const [tests, setTests] = useState<ClassTestDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [uploadingPaperId, setUploadingPaperId] = useState<string | null>(null);
  const [uploadingFilesId, setUploadingFilesId] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newSet, setNewSet] = useState("Set A");
  const [newDuration, setNewDuration] = useState(45);
  const [newCoreMax, setNewCoreMax] = useState(35);
  const [newStretchMax, setNewStretchMax] = useState(15);
  const [newPassMarks, setNewPassMarks] = useState(30);

  const loadTests = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listDayClassTests(dayId);
      setTests(data);
    } catch (err) {
      toast.error(
        "Failed to load class tests",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setLoading(false);
    }
  }, [dayId, toast]);

  useEffect(() => {
    void loadTests();
  }, [loadTests]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const created = await api.createDayClassTest(dayId, {
        title: newTitle.trim(),
        set_label: newSet.trim() || "Set A",
        duration_minutes: Math.max(5, Number(newDuration) || 45),
        core_max_marks: Math.max(0, Number(newCoreMax) || 35),
        stretch_max_marks: Math.max(0, Number(newStretchMax) || 15),
        pass_marks: Math.max(0, Number(newPassMarks) || 30),
        status: "published",
      });
      setTests((prev) => [...prev, created]);
      setNewSet((prev) => (prev === "Set A" ? "Set B" : "Set A"));
      toast.success("Class test created", `${created.title} (${created.set_label}) — locked until faculty code.`);
    } catch (err) {
      toast.error(
        "Create failed",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setCreating(false);
    }
  };

  const handleUploadPaper = async (testId: string, files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setUploadingPaperId(testId);
    try {
      const updated = await api.uploadClassTestPaper(testId, file);
      setTests((prev) => prev.map((t) => (t.id === testId ? updated : t)));
      toast.success("Test paper uploaded", `${file.name} converted to read-only view.`);
    } catch (err) {
      toast.error(
        "Paper upload failed",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setUploadingPaperId(null);
    }
  };

  const handleUploadStarterFiles = async (testId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingFilesId(testId);
    try {
      const added = await api.uploadClassTestStarterFiles(testId, Array.from(files));
      setTests((prev) =>
        prev.map((t) =>
          t.id === testId
            ? { ...t, starter_files: [...t.starter_files, ...added] }
            : t
        )
      );
      toast.success("Starter files added", `${added.length} file(s) ready (locked until code).`);
    } catch (err) {
      toast.error(
        "Upload failed",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setUploadingFilesId(null);
    }
  };

  const handleDeleteStarterFile = async (testId: string, fileId: string, filename: string) => {
    const ok = await confirm({
      title: "Remove starter file?",
      message: `Delete "${filename}" from this test?`,
      confirmText: "Delete",
      tone: "danger",
    });
    if (!ok.confirmed) return;
    try {
      await api.deleteClassTestFile(fileId);
      setTests((prev) =>
        prev.map((t) =>
          t.id === testId
            ? { ...t, starter_files: t.starter_files.filter((f) => f.id !== fileId) }
            : t
        )
      );
      toast.success("File removed");
    } catch (err) {
      toast.error("Delete failed", err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteTest = async (test: ClassTestDto) => {
    const ok = await confirm({
      title: "Delete class test?",
      message: `This removes "${test.title} (${test.set_label})", its starter files, and student submissions.`,
      confirmText: "Delete Test",
      tone: "danger",
    });
    if (!ok.confirmed) return;
    try {
      await api.deleteClassTest(test.id);
      setTests((prev) => prev.filter((t) => t.id !== test.id));
      toast.success("Class test deleted");
    } catch (err) {
      toast.error("Delete failed", err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="space-y-4">
      {/* Add Class Test Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827]"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#05192D] dark:text-white">
              <Lock className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
              Add Locked Class Test (Day {dayNumber})
            </p>
            <p className="text-[12px] text-[#64748B] dark:text-slate-400">
              Stays locked on student side until Faculty generates a short-lived unlock code.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-12">
          <div className="space-y-1 sm:col-span-4">
            <label className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Test Title
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Enter test title"
              className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-semibold text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Set
            </label>
            <input
              type="text"
              required
              value={newSet}
              onChange={(e) => setNewSet(e.target.value)}
              placeholder="Set A"
              className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-1 sm:col-span-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Min
            </label>
            <input
              type="number"
              min={5}
              max={240}
              value={newDuration}
              onChange={(e) => setNewDuration(Number(e.target.value) || 45)}
              className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-2 text-[13px] tabular-nums text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-1 sm:col-span-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Core
            </label>
            <input
              type="number"
              min={0}
              value={newCoreMax}
              onChange={(e) => setNewCoreMax(Number(e.target.value) || 0)}
              className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-2 text-[13px] tabular-nums text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-1 sm:col-span-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Stretch
            </label>
            <input
              type="number"
              min={0}
              value={newStretchMax}
              onChange={(e) => setNewStretchMax(Number(e.target.value) || 0)}
              className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-2 text-[13px] tabular-nums text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-1 sm:col-span-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Pass
            </label>
            <input
              type="number"
              min={0}
              value={newPassMarks}
              onChange={(e) => setNewPassMarks(Number(e.target.value) || 0)}
              className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-2 text-[13px] tabular-nums text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#03EF62] px-3 text-[12.5px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:opacity-55 cursor-pointer"
            >
              {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Add Test
            </button>
          </div>
        </div>
      </form>

      {/* Existing Tests */}
      {loading ? (
        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <Shimmer className="h-5 w-48" />
          <Shimmer className="h-16 w-full rounded-lg" />
        </div>
      ) : tests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center dark:border-slate-700 dark:bg-[#111827]">
          <Lock className="mx-auto h-8 w-8 text-[#94A3B8]" />
          <p className="mt-2 font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
            No class tests in Day {dayNumber} yet
          </p>
          <p className="mt-1 text-[12.5px] text-[#64748B]">
            Add Set A / Set B above, then upload each Question Paper and Starter Data Files.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tests.map((test) => (
            <div
              key={test.id}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EDF2F7] pb-3.5 dark:border-slate-800">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
                      {test.title}
                    </h3>
                    <span className="rounded-full bg-[#05192D] px-2.5 py-0.5 text-[11px] font-bold text-[#03EF62]">
                      {test.set_label}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E4] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300">
                      <Lock className="h-3 w-3" />
                      Locked until code
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-3 text-[12px] text-[#64748B] tabular-nums dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {test.duration_minutes} min
                    </span>
                    <span>
                      {test.max_marks} marks ({test.core_max_marks} Core + {test.stretch_max_marks} Stretch)
                    </span>
                    <span>Pass: {test.pass_marks}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDeleteTest(test)}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-rose-200 px-2.5 py-1.5 text-[12px] font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {/* Question Paper */}
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#05192D] dark:text-white">
                      <FileText className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
                      Question Paper (Read-Only)
                    </span>
                    <label className="inline-flex items-center gap-1 rounded-[6px] bg-[#05192D] px-2.5 py-1 text-[11.5px] font-bold text-white hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D] cursor-pointer">
                      {uploadingPaperId === test.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <UploadCloud className="h-3 w-3" />
                      )}
                      {test.paper_filename ? "Replace" : "Upload .docx/.pdf"}
                      <input
                        type="file"
                        accept=".docx,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          void handleUploadPaper(test.id, e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  <p className="mt-2 truncate text-[12px] text-[#64748B] dark:text-slate-400">
                    {test.paper_filename
                      ? `Uploaded: ${test.paper_filename} (inline view ready)`
                      : "No paper uploaded yet."}
                  </p>
                </div>

                {/* Starter Data Files */}
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#05192D] dark:text-white">
                      <FileSpreadsheet className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
                      Starter Data Files ({test.starter_files.length})
                    </span>
                    <label className="inline-flex items-center gap-1 rounded-[6px] bg-[#05192D] px-2.5 py-1 text-[11.5px] font-bold text-white hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D] cursor-pointer">
                      {uploadingFilesId === test.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Plus className="h-3 w-3" />
                      )}
                      Add Files
                      <input
                        type="file"
                        multiple
                        accept=".xlsx,.xlsm,.xls,.csv,.zip,.pdf,.docx,.txt,.bas"
                        className="hidden"
                        onChange={(e) => {
                          void handleUploadStarterFiles(test.id, e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>

                  {test.starter_files.length === 0 ? (
                    <p className="mt-2 text-[12px] text-[#64748B] dark:text-slate-400">
                      Upload starter data files (unlocked only after faculty code).
                    </p>
                  ) : (
                    <div className="mt-2.5 space-y-1.5">
                      {test.starter_files.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between gap-2 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12px] dark:border-slate-700 dark:bg-slate-800/70"
                        >
                          <span className="min-w-0 truncate font-medium text-[#05192D] dark:text-slate-200">
                            {file.original_filename}{" "}
                            <span className="text-[11px] text-[#64748B]">
                              ({formatFileSize(file.file_size_bytes)})
                            </span>
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            <a
                              href={getDownloadUrl(file.download_url)}
                              title="Download"
                              className="rounded p-1 text-[#475569] hover:bg-[#F1F5F9] dark:text-slate-300"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteStarterFile(
                                  test.id,
                                  file.id,
                                  file.original_filename
                                )
                              }
                              title="Remove file"
                              className="rounded p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
