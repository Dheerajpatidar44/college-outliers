"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  Lock,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import type {
  StudentTestDetailDto,
  StudentTestSummaryDto,
} from "@/types/class-test";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { Shimmer } from "@/components/ui/skeletons";

function formatRemaining(ms: number): string {
  if (ms <= 0) return "00:00";
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ClassTestPanel({
  summary,
  dayNumber,
  onStatusChange,
}: {
  summary: StudentTestSummaryDto;
  dayNumber: number;
  onStatusChange?: (updated: StudentTestSummaryDto) => void;
}) {
  const { toast } = useUiFeedback();
  const [detail, setDetail] = useState<StudentTestDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [remainingMs, setRemainingMs] = useState<number>(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getStudentClassTest(summary.id)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load class test."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [summary.id]);

  // Live server-synced countdown timer while in_progress
  useEffect(() => {
    if (!detail?.ends_at || detail.attempt_status !== "in_progress") {
      setRemainingMs(0);
      return;
    }
    const serverOffset =
      new Date(detail.server_now).getTime() - Date.now();
    const endTime = new Date(detail.ends_at).getTime();

    const tick = () => {
      const approxServerNow = Date.now() + serverOffset;
      setRemainingMs(Math.max(0, endTime - approxServerNow));
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [detail?.ends_at, detail?.server_now, detail?.attempt_status]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) {
      setError("Enter the unlock code shared by your faculty.");
      return;
    }
    setUnlocking(true);
    setError(null);
    try {
      const res = await api.unlockStudentClassTest(summary.id, clean);
      setDetail(res);
      setCode("");
      onStatusChange?.(res);
      toast.success("Test unlocked!", "Your countdown timer has started. Best of luck!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid or expired unlock code."
      );
    } finally {
      setUnlocking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select your completed test file to submit.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.submitStudentClassTest(
        summary.id,
        selectedFile,
        note.trim()
      );
      setDetail(res);
      setSelectedFile(null);
      setNote("");
      onStatusChange?.(res);
      toast.success(
        "Test submitted!",
        "Your faculty will review and publish your results."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit test file."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 py-6">
        <Shimmer className="h-6 w-48" />
        <Shimmer className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  const current = detail ?? null;
  const isUnlocked = Boolean(current?.is_unlocked);
  const status = current?.attempt_status;
  const isSubmitted =
    status === "submitted" || status === "auto_submitted" || status === "graded";
  const showResults =
    Boolean(current?.results_published) && status === "graded";
  const isUrgent = remainingMs > 0 && remainingMs <= 5 * 60 * 1000;

  // LOCKED STATE — zero paper/starter file leaked
  if (!isUnlocked) {
    return (
      <div className="mx-auto max-w-lg py-8">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-center shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#05192D] text-[#03EF62]">
            <Lock className="h-6 w-6" />
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.12em] text-[#059669] dark:text-[#03EF62]">
            Day {dayNumber} · Locked Class Test
          </p>
          <h2 className="mt-1 font-headline text-[24px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
            {summary.title}
          </h2>
          <span className="mt-2 inline-block rounded-full bg-[#EDF0F7] px-3 py-0.5 text-[12px] font-bold text-[#05192D] dark:bg-slate-800 dark:text-slate-200">
            {summary.set_label}
          </span>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-[12.5px] font-semibold text-[#475569] tabular-nums dark:text-slate-300">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-3 py-1 dark:bg-slate-800/70">
              <Clock className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
              {summary.duration_minutes} minutes
            </span>
            <span className="rounded-full bg-[#F8FAFC] px-3 py-1 dark:bg-slate-800/70">
              {summary.max_marks} marks ({summary.core_max_marks} Core + {summary.stretch_max_marks} Stretch)
            </span>
            <span className="rounded-full bg-[#F8FAFC] px-3 py-1 dark:bg-slate-800/70">
              Pass: {summary.pass_marks}
            </span>
          </div>

          <p className="mt-5 text-[13px] leading-relaxed text-[#64748B] dark:text-slate-400">
            This test is locked. Enter the short-lived unlock code shared by your faculty in class to start your timer and reveal the paper &amp; starter files.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                maxLength={12}
                required
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
                  if (error) setError(null);
                }}
                placeholder="ENTER CODE"
                className="h-12 w-full rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] pl-10 pr-4 text-center font-headline text-[16px] font-bold tracking-[0.16em] text-[#05192D] outline-none transition focus:border-[#05192D] focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62] sm:text-[18px] sm:tracking-[0.28em]"
              />
            </div>

            <button
              type="submit"
              disabled={unlocking || code.trim().length < 4}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[#03EF62] px-5 text-[14px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {unlocking ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Unlocking Test...
                </>
              ) : (
                <>
                  Unlock &amp; Start Test
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header + Live Timer / Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#05192D] p-5 text-white">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#03EF62]">
            Day {dayNumber} · Class Test · {summary.set_label}
          </p>
          <h2 className="mt-1 font-headline text-[22px] font-bold tracking-[-0.02em]">
            {summary.title}
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#CBD5E1] tabular-nums">
            {summary.max_marks} marks ({summary.core_max_marks} Core + {summary.stretch_max_marks} Stretch) · Pass mark {summary.pass_marks}
          </p>
        </div>

        {status === "in_progress" ? (
          <div
            className={`rounded-xl px-4 py-2.5 text-center ${
              isUrgent
                ? "bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/60"
                : "bg-white/10 text-[#03EF62]"
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] opacity-80">
              Time Left
            </p>
            <p className="mt-0.5 font-headline text-[26px] font-bold leading-none tabular-nums">
              {formatRemaining(remainingMs)}
            </p>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#03EF62] px-3.5 py-1.5 text-[12px] font-bold text-[#05192D]">
            <CheckCircle2 className="h-4 w-4" />
            {showResults ? "Result Published" : "Submitted"}
          </span>
        )}
      </div>

      {/* Results Banner (ONLY after Faculty publishes results!) */}
      {showResults && current && (
        <div
          className={`rounded-xl border p-5 ${
            current.passed
              ? "border-[#059669] bg-[#E3F9F1] text-[#053B2C] dark:border-[#03EF62]/50 dark:bg-emerald-500/10 dark:text-emerald-100"
              : "border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-500/50 dark:bg-rose-500/10 dark:text-rose-100"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {current.passed ? (
                <CheckCircle2 className="h-8 w-8 shrink-0 text-[#059669] dark:text-[#03EF62]" />
              ) : (
                <XCircle className="h-8 w-8 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-headline text-[22px] font-bold leading-tight tabular-nums">
                    {current.total_marks} / {current.max_marks}
                  </p>
                  {current.percent !== null && (
                    <span className="text-[14px] font-bold opacity-80 tabular-nums">
                      ({current.percent}%)
                    </span>
                  )}
                  {current.grade && (
                    <span className="rounded-full bg-[#05192D] px-2.5 py-0.5 text-[11.5px] font-bold text-[#03EF62]">
                      Grade: {current.grade}
                    </span>
                  )}
                  <span className="text-[12px] font-bold uppercase tracking-wide">
                    · {current.passed ? "PASS" : "NEEDS PRACTICE"}
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] font-semibold opacity-85 tabular-nums">
                  Core (Essential): {current.core_marks}/{current.core_max_marks}{" "}
                  · Stretch (Advanced): {current.stretch_marks}/
                  {current.stretch_max_marks}
                </p>
              </div>
            </div>
          </div>
          {current.feedback && (
            <p className="mt-3 rounded-lg bg-white/75 px-3.5 py-2.5 text-[13px] leading-relaxed text-[#05192D] dark:bg-slate-900/60 dark:text-slate-200">
              <span className="font-bold">Faculty Feedback: </span>
              {current.feedback}
            </p>
          )}
        </div>
      )}

      {/* Submitted Confirmation (before results published) */}
      {isSubmitted && !showResults && (
        <div className="rounded-xl border border-emerald-200 bg-[#E3F9F1] p-5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#059669] dark:text-[#03EF62]" />
            <div>
              <p className="font-headline text-[16px] font-bold text-[#053B2C] dark:text-[#03EF62]">
                Test Submitted Successfully
              </p>
              <p className="mt-0.5 text-[13px] text-[#053B2C]/85 dark:text-emerald-100/80">
                File received: <strong>{current?.submission_filename}</strong>.
                Marks &amp; feedback will appear here once your faculty publishes
                the results.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Unlocked Starter Data Files */}
      {current && current.starter_files.length > 0 && (
        <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-slate-900/50">
          <h3 className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#05192D] dark:text-white">
            Starter Data Files
          </h3>
          <div className="space-y-2">
            {current.starter_files.map((file) => (
              <div
                key={file.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-[#111827]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                  <span className="truncate text-[13.5px] font-semibold text-[#05192D] dark:text-white">
                    {file.original_filename}
                  </span>
                  <span className="text-[11.5px] text-[#64748B] tabular-nums">
                    {formatFileSize(file.file_size_bytes)}
                  </span>
                </div>
                <a
                  href={getDownloadUrl(file.download_url)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-[#05192D] px-3 py-1.5 text-[12px] font-bold text-white hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Submit Completed Test File (while in_progress) */}
      {status === "in_progress" && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-[#03EF62]/60 bg-white p-5 dark:border-[#03EF62]/40 dark:bg-[#111827]"
        >
          <div>
            <h3 className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
              Submit Your Completed Test File
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#64748B] dark:text-slate-400">
              Upload your completed test file before time runs out.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              {error}
            </div>
          )}

          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-6 text-center transition hover:border-[#05192D] dark:border-slate-700 dark:bg-slate-900/50 cursor-pointer">
            <UploadCloud className="h-7 w-7 text-[#059669] dark:text-[#03EF62]" />
            <span className="mt-2 text-[13.5px] font-semibold text-[#05192D] dark:text-white">
              {selectedFile
                ? `${selectedFile.name} (${formatFileSize(selectedFile.size)})`
                : "Click to choose your .xlsx / .xlsm / .zip file"}
            </span>
            <input
              type="file"
              accept=".xlsx,.xlsm,.xls,.csv,.pdf,.zip"
              className="hidden"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] ?? null);
                if (error) setError(null);
              }}
            />
          </label>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note for faculty (e.g. saved formulas on all sheets)"
            className="h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />

          <button
            type="submit"
            disabled={!selectedFile || submitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-[#03EF62] px-5 text-[14px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading &amp; Submitting...
              </>
            ) : (
              <>
                <UploadCloud className="h-4 w-4" />
                Submit Test
              </>
            )}
          </button>
        </form>
      )}

      {/* Read-Only Question Paper */}
      {current?.paper_html ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827] sm:p-8">
          <p className="mb-4 border-b border-[#EDF2F7] pb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#64748B] dark:border-slate-800">
            Question Paper (Read-Only)
          </p>
          <div
            className="lesson-prose select-text"
            dangerouslySetInnerHTML={{ __html: current.paper_html }}
          />
        </div>
      ) : null}
    </div>
  );
}
