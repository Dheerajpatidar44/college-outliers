"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import type { ClassTestDto, FacultyAttemptRowDto } from "@/types/class-test";
import { BACKDROP_VARIANTS, DRAWER_RIGHT_VARIANTS } from "@/lib/motion";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { UserAvatar } from "@/components/layout/user-avatar";
import { Shimmer, TableRowsSkeleton } from "@/components/ui/skeletons";

function formatCountdown(expiresAtIso: string | null): string {
  if (!expiresAtIso) return "";
  const ms = new Date(expiresAtIso).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const sec = Math.floor(ms / 1000);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function FacultyTestsPage() {
  const { toast, confirm } = useUiFeedback();
  const [tests, setTests] = useState<ClassTestDto[]>([]);
  const [selectedTestId, setSelectedTestId] = useState("");
  const [loadingTests, setLoadingTests] = useState(true);

  const [validMinutes, setValidMinutes] = useState(5);
  const [liveCode, setLiveCode] = useState<{
    testId: string;
    code: string;
    expiresAt: string;
  } | null>(null);
  const [countdownText, setCountdownText] = useState("");
  const [generatingCode, setGeneratingCode] = useState(false);

  const [attempts, setAttempts] = useState<FacultyAttemptRowDto[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "graded" | "in_progress"
  >("all");

  // Grading Drawer
  const [gradingRow, setGradingRow] = useState<FacultyAttemptRowDto | null>(null);
  const [coreMarks, setCoreMarks] = useState(0);
  const [stretchMarks, setStretchMarks] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [savingGrade, setSavingGrade] = useState(false);

  const loadTests = useCallback(async () => {
    setLoadingTests(true);
    try {
      const data = await api.listFacultyTests();
      setTests(data);
      setSelectedTestId((prev) => prev || data[0]?.id || "");
    } catch (err) {
      toast.error(
        "Failed to load tests",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setLoadingTests(false);
    }
  }, [toast]);

  const loadAttempts = useCallback(
    async (testId: string) => {
      if (!testId) return;
      setLoadingAttempts(true);
      try {
        const rows = await api.listFacultyTestAttempts(testId);
        setAttempts(rows);
      } catch (err) {
        toast.error(
          "Failed to load submissions",
          err instanceof Error ? err.message : undefined
        );
      } finally {
        setLoadingAttempts(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    void loadTests();
  }, [loadTests]);

  useEffect(() => {
    if (selectedTestId) {
      void loadAttempts(selectedTestId);
    }
  }, [selectedTestId, loadAttempts]);

  const selectedTest = tests.find((t) => t.id === selectedTestId) ?? null;

  // Countdown tick for active code
  const activeExpiry =
    (liveCode?.testId === selectedTestId ? liveCode.expiresAt : null) ??
    selectedTest?.active_code_expires_at ??
    null;

  useEffect(() => {
    if (!activeExpiry) {
      setCountdownText("");
      return;
    }
    const tick = () => setCountdownText(formatCountdown(activeExpiry));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeExpiry]);

  const handleGenerateCode = async () => {
    if (!selectedTest) return;
    setGeneratingCode(true);
    try {
      const res = await api.generateTestUnlockCode(selectedTest.id, validMinutes);
      setLiveCode({
        testId: selectedTest.id,
        code: res.code,
        expiresAt: res.expires_at,
      });
      setTests((prev) =>
        prev.map((t) =>
          t.id === selectedTest.id
            ? { ...t, active_code_expires_at: res.expires_at }
            : t
        )
      );
      toast.success("Unlock code generated", `Valid for ${validMinutes} minutes.`);
    } catch (err) {
      toast.error(
        "Failed to generate code",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleLockCode = async () => {
    if (!selectedTest) return;
    try {
      await api.lockTestUnlockCode(selectedTest.id);
      if (liveCode?.testId === selectedTest.id) setLiveCode(null);
      setTests((prev) =>
        prev.map((t) =>
          t.id === selectedTest.id ? { ...t, active_code_expires_at: null } : t
        )
      );
      toast.success("Code locked", "No new students can unlock this test now.");
    } catch (err) {
      toast.error("Lock failed", err instanceof Error ? err.message : undefined);
    }
  };

  const handleTogglePublish = async () => {
    if (!selectedTest) return;
    const nextVal = !selectedTest.results_published;
    const ok = await confirm({
      title: nextVal ? "Publish test results?" : "Hide test results?",
      message: nextVal
        ? "Graded students will immediately see their Core, Stretch, Total marks and feedback."
        : "Marks and feedback will be hidden from students until published again.",
      confirmText: nextVal ? "Publish Results" : "Hide Results",
    });
    if (!ok.confirmed) return;
    try {
      const updated = await api.togglePublishTestResults(selectedTest.id, nextVal);
      setTests((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success(nextVal ? "Results published!" : "Results hidden");
    } catch (err) {
      toast.error("Update failed", err instanceof Error ? err.message : undefined);
    }
  };

  const openGrading = (row: FacultyAttemptRowDto) => {
    setGradingRow(row);
    setCoreMarks(row.core_marks ?? 0);
    setStretchMarks(row.stretch_marks ?? 0);
    setFeedback(row.feedback ?? "");
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingRow || !selectedTest) return;
    setSavingGrade(true);
    try {
      const updated = await api.gradeFacultyTestAttempt(gradingRow.id, {
        core_marks: Math.min(selectedTest.core_max_marks, Math.max(0, coreMarks)),
        stretch_marks: Math.min(
          selectedTest.stretch_max_marks,
          Math.max(0, stretchMarks)
        ),
        feedback: feedback.trim(),
      });
      setAttempts((prev) =>
        prev.map((a) => (a.id === updated.id ? updated : a))
      );
      setGradingRow(null);
      void loadTests();
      toast.success("Grade saved", `${updated.student_name}: ${updated.total_marks}/${selectedTest.max_marks}`);
    } catch (err) {
      toast.error("Save failed", err instanceof Error ? err.message : undefined);
    } finally {
      setSavingGrade(false);
    }
  };

  const handleResetAttempt = async (row: FacultyAttemptRowDto) => {
    const ok = await confirm({
      title: "Reset student attempt?",
      message: `This clears ${row.student_name}'s submission & timer so they can unlock again with a valid code.`,
      confirmText: "Reset Attempt",
      tone: "danger",
    });
    if (!ok.confirmed) return;
    try {
      await api.resetFacultyTestAttempt(row.id);
      setAttempts((prev) => prev.filter((a) => a.id !== row.id));
      void loadTests();
      toast.success("Attempt reset");
    } catch (err) {
      toast.error("Reset failed", err instanceof Error ? err.message : undefined);
    }
  };

  const filteredAttempts = attempts.filter((a) => {
    if (statusFilter === "pending")
      return a.status === "submitted" || a.status === "auto_submitted";
    if (statusFilter === "graded") return a.status === "graded";
    if (statusFilter === "in_progress") return a.status === "in_progress";
    return true;
  });

  const codeExpired = countdownText === "Expired" || !countdownText;
  const displayCode =
    liveCode?.testId === selectedTestId && !codeExpired ? liveCode.code : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
            Live Exam Control &amp; Grading
          </p>
          <h1 className="mt-1 font-headline text-[26px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
            Class Tests
          </h1>
          <p className="mt-1 text-[14px] text-[#5B6B7F] dark:text-slate-400">
            Generate short-lived classroom unlock codes and grade student test
            submissions.
          </p>
        </div>

        {selectedTest && (
          <button
            type="button"
            onClick={() => void loadAttempts(selectedTest.id)}
            className="inline-flex items-center gap-1.5 self-start rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#05192D] hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Live Counts
          </button>
        )}
      </div>

      {loadingTests ? (
        <div className="space-y-4">
          <Shimmer className="h-36 w-full rounded-xl" />
          <Shimmer className="h-64 w-full rounded-xl" />
        </div>
      ) : tests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center dark:border-slate-700 dark:bg-[#111827]">
          <ClipboardCheck className="mx-auto h-10 w-10 text-[#94A3B8]" />
          <p className="mt-3 font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
            No class tests uploaded yet
          </p>
          <p className="mt-1 text-[13.5px] text-[#64748B]">
            Once Content Manager adds tests under any course day, they will
            appear here automatically.
          </p>
        </div>
      ) : (
        <>
          {/* Test Selector Pills */}
          <div className="flex flex-wrap gap-2">
            {tests.map((test) => {
              const active = test.id === selectedTestId;
              return (
                <button
                  key={test.id}
                  type="button"
                  onClick={() => setSelectedTestId(test.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[13px] font-semibold transition cursor-pointer ${
                    active
                      ? "border-[#05192D] bg-[#05192D] text-white dark:border-[#03EF62] dark:bg-[#03EF62] dark:text-[#05192D]"
                      : "border-[#E2E8F0] bg-white text-[#334155] hover:border-[#94A3B8] dark:border-slate-800 dark:bg-[#111827] dark:text-slate-200"
                  }`}
                >
                  <span>
                    Day {test.day_number}: {test.title} ({test.set_label})
                  </span>
                </button>
              );
            })}
          </div>

          {selectedTest && (
            <>
              {/* Live Unlock Code Card */}
              <section className="rounded-xl bg-[#05192D] p-6 text-white">
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#03EF62] px-2.5 py-0.5 text-[11px] font-bold text-[#05192D]">
                        {selectedTest.set_label}
                      </span>
                      <span className="text-[12px] text-[#CBD5E1] tabular-nums">
                        {selectedTest.duration_minutes} min ·{" "}
                        {selectedTest.max_marks} marks (Pass{" "}
                        {selectedTest.pass_marks})
                      </span>
                    </div>
                    <h2 className="font-headline text-[22px] font-bold">
                      {selectedTest.title}
                    </h2>
                    <div className="flex flex-wrap gap-3 pt-1 text-[12.5px] font-semibold tabular-nums text-[#CBD5E1]">
                      <span>Unlocked: {selectedTest.unlocked_count}</span>
                      <span>·</span>
                      <span>In Progress: {selectedTest.in_progress_count}</span>
                      <span>·</span>
                      <span>Submitted: {selectedTest.submitted_count}</span>
                      <span>·</span>
                      <span>Graded: {selectedTest.graded_count}</span>
                    </div>
                  </div>

                  {/* Active Code Display + Controls */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    {!codeExpired && (
                      <div className="flex items-center gap-3 rounded-xl border border-[#03EF62]/40 bg-white/10 px-4 py-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#03EF62]">
                            {displayCode ? "Share This Code" : "Code Active"}
                          </p>
                          <p className="mt-0.5 font-headline text-[26px] font-bold leading-none tracking-[0.22em] text-white tabular-nums">
                            {displayCode ?? "••••••"}
                          </p>
                        </div>
                        {displayCode && (
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard.writeText(displayCode);
                              toast.success("Code copied!");
                            }}
                            title="Copy code"
                            className="rounded-lg bg-white/15 p-2 text-white hover:bg-white/25 cursor-pointer"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                        )}
                        <div className="border-l border-white/15 pl-3 text-center">
                          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#CBD5E1]">
                            Expires
                          </p>
                          <p className="font-headline text-[16px] font-bold text-[#03EF62] tabular-nums">
                            {countdownText}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Code validity duration"
                        value={validMinutes}
                        onChange={(e) => setValidMinutes(Number(e.target.value))}
                        className="h-10 rounded-[6px] border border-white/20 bg-white/10 px-2.5 text-[12.5px] font-semibold text-white outline-none cursor-pointer"
                      >
                        <option value={3} className="text-[#05192D]">
                          3 min
                        </option>
                        <option value={5} className="text-[#05192D]">
                          5 min
                        </option>
                        <option value={10} className="text-[#05192D]">
                          10 min
                        </option>
                      </select>

                      <button
                        type="button"
                        disabled={generatingCode}
                        onClick={() => void handleGenerateCode()}
                        className="inline-flex h-10 items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-4 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer"
                      >
                        {generatingCode ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <KeyRound className="h-4 w-4" />
                        )}
                        {codeExpired ? "Generate Code" : "New Code"}
                      </button>

                      {!codeExpired && (
                        <button
                          type="button"
                          onClick={() => void handleLockCode()}
                          className="inline-flex h-10 items-center gap-1.5 rounded-[6px] border border-rose-400/50 bg-rose-500/20 px-3 text-[12.5px] font-bold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Lock Now
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleTogglePublish()}
                        className={`inline-flex h-10 items-center gap-1.5 rounded-[6px] border px-3 text-[12.5px] font-bold cursor-pointer ${
                          selectedTest.results_published
                            ? "border-[#03EF62]/50 bg-[#03EF62]/15 text-[#03EF62]"
                            : "border-white/25 bg-white/10 text-white hover:bg-white/15"
                        }`}
                      >
                        {selectedTest.results_published ? (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Results Live
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Publish Results
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Submissions Table */}
              <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF2F7] px-5 py-4 dark:border-slate-800">
                  <h3 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                    Student Submissions ({filteredAttempts.length})
                  </h3>

                  <select
                    aria-label="Filter submissions"
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(
                        e.target.value as "all" | "pending" | "graded" | "in_progress"
                      )
                    }
                    className="h-9 rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[12.5px] font-semibold text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white cursor-pointer"
                  >
                    <option value="all">All Attempts</option>
                    <option value="pending">Pending Grading</option>
                    <option value="graded">Graded</option>
                    <option value="in_progress">In Progress</option>
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[13.5px]">
                    <thead className="border-b border-[#EDF2F7] bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60">
                      <tr>
                        <th className="px-5 py-3">Student</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Submitted File</th>
                        <th className="px-4 py-3">Marks</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
                      {loadingAttempts ? (
                        <TableRowsSkeleton rows={4} cols={5} />
                      ) : filteredAttempts.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-5 py-10 text-center text-[13px] text-[#64748B]"
                          >
                            No attempts yet for this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredAttempts.map((row) => (
                          <tr
                            key={row.id}
                            className="hover:bg-[#F8FAFC]/80 dark:hover:bg-slate-800/40"
                          >
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3">
                                <UserAvatar
                                  name={row.student_name}
                                  avatarUrl={row.student_avatar_url}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <p className="truncate font-bold text-[#05192D] dark:text-white">
                                    {row.student_name}
                                  </p>
                                  <p className="truncate text-[12px] text-[#64748B]">
                                    {row.whatsapp_number || row.student_email}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                                  row.status === "graded"
                                    ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                                    : row.status === "in_progress"
                                      ? "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300"
                                      : "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
                                }`}
                              >
                                {row.status === "graded" ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : (
                                  <Clock className="h-3 w-3" />
                                )}
                                {row.status.replace("_", " ")}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              {row.submission_download_url ? (
                                <a
                                  href={getDownloadUrl(row.submission_download_url)}
                                  className="inline-flex max-w-[220px] items-center gap-1.5 truncate font-semibold text-[#05192D] hover:underline dark:text-[#03EF62]"
                                >
                                  <Download className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">
                                    {row.submission_filename}
                                  </span>
                                </a>
                              ) : (
                                <span className="text-[12px] text-[#94A3B8]">
                                  Not uploaded yet
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 font-bold tabular-nums">
                              {row.status === "graded" ? (
                                <span
                                  className={
                                    row.passed
                                      ? "text-[#059669] dark:text-[#03EF62]"
                                      : "text-rose-600 dark:text-rose-400"
                                  }
                                >
                                  {row.total_marks}/{selectedTest.max_marks}{" "}
                                  {row.grade && (
                                    <span className="ml-1 rounded-full bg-current/10 px-2 py-0.5 text-[10.5px] font-bold">
                                      {row.grade}
                                    </span>
                                  )}
                                </span>
                              ) : (
                                <span className="text-[#94A3B8]">—</span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {row.status !== "in_progress" && (
                                  <button
                                    type="button"
                                    onClick={() => openGrading(row)}
                                    className="rounded-[6px] bg-[#05192D] px-3 py-1.5 text-[12px] font-bold text-white hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D] cursor-pointer"
                                  >
                                    {row.status === "graded" ? "Edit Grade" : "Grade"}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleResetAttempt(row)}
                                  title="Reset attempt"
                                  className="rounded-[6px] border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 cursor-pointer"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}

      {/* Slide-Over Grading Drawer */}
      <AnimatePresence>
        {gradingRow && selectedTest && (
          <motion.div
            key="grade-backdrop"
            variants={BACKDROP_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => setGradingRow(null)}
            className="fixed inset-0 z-50 flex justify-end bg-[#05192D]/35 backdrop-blur-[2px]"
          >
            <motion.form
              key="grade-drawer"
              variants={DRAWER_RIGHT_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveGrade}
              className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto bg-white p-6 shadow-2xl dark:bg-[#111827]"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between border-b border-[#EDF2F7] pb-4 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      name={gradingRow.student_name}
                      avatarUrl={gradingRow.student_avatar_url}
                      size="md"
                    />
                    <div>
                      <h2 className="font-headline text-[18px] font-bold text-[#05192D] dark:text-white">
                        {gradingRow.student_name}
                      </h2>
                      <p className="text-[12px] text-[#64748B]">
                        {selectedTest.title} ({selectedTest.set_label})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGradingRow(null)}
                    aria-label="Close drawer"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#64748B] transition-all hover:rotate-90 hover:bg-[#F1F5F9] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {gradingRow.submission_download_url && (
                  <a
                    href={getDownloadUrl(gradingRow.submission_download_url)}
                    className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[13px] font-semibold text-[#05192D] hover:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <span className="truncate">{gradingRow.submission_filename}</span>
                    <Download className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                  </a>
                )}

                {gradingRow.student_note && (
                  <div className="rounded-lg bg-[#FFF3E4] px-3.5 py-2.5 text-[12.5px] text-[#9A3412] dark:bg-amber-500/10 dark:text-amber-200">
                    <strong>Student note:</strong> {gradingRow.student_note}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
                      Core (Essential) · 0–{selectedTest.core_max_marks}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={selectedTest.core_max_marks}
                      required
                      value={coreMarks}
                      onChange={(e) => setCoreMarks(Number(e.target.value) || 0)}
                      className="h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[14px] font-bold tabular-nums text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
                      Stretch (Advanced) · 0–{selectedTest.stretch_max_marks}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={selectedTest.stretch_max_marks}
                      required
                      value={stretchMarks}
                      onChange={(e) => setStretchMarks(Number(e.target.value) || 0)}
                      className="h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[14px] font-bold tabular-nums text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-[#05192D] px-4 py-3 text-white">
                  <span className="text-[12.5px] font-semibold text-[#CBD5E1]">
                    Auto Total
                  </span>
                  <span className="font-headline text-[20px] font-bold tabular-nums text-[#03EF62]">
                    {coreMarks + stretchMarks} / {selectedTest.max_marks}{" "}
                    <span className="text-[12px]">
                      (
                      {Math.round(
                        ((coreMarks + stretchMarks) /
                          Math.max(selectedTest.max_marks, 1)) *
                          100
                      )}
                      % ·{" "}
                      {coreMarks + stretchMarks < selectedTest.pass_marks
                        ? "Needs Practice"
                        : Math.round(
                              ((coreMarks + stretchMarks) /
                                Math.max(selectedTest.max_marks, 1)) *
                                100
                            ) >= 90
                          ? "A+"
                          : Math.round(
                                ((coreMarks + stretchMarks) /
                                  Math.max(selectedTest.max_marks, 1)) *
                                  100
                              ) >= 75
                            ? "A"
                            : Math.round(
                                  ((coreMarks + stretchMarks) /
                                    Math.max(selectedTest.max_marks, 1)) *
                                    100
                                ) >= 60
                              ? "B"
                              : "C"}
                      )
                    </span>
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
                    Feedback for Student
                  </label>
                  <textarea
                    rows={4}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Write clear feedback on formulas, cleaning, or stretch tasks..."
                    className="w-full rounded-[6px] border border-[#CBD5E1] bg-white p-3 text-[13px] text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="mt-6 flex gap-2 border-t border-[#EDF2F7] pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setGradingRow(null)}
                  className="h-10 flex-1 rounded-[6px] border border-[#CBD5E1] text-[13px] font-semibold text-[#334155] hover:bg-[#F1F5F9] dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGrade}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-[#03EF62] text-[13px] font-bold text-[#05192D] hover:bg-[#02D958] disabled:opacity-55 cursor-pointer"
                >
                  {savingGrade ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Save Grade"
                  )}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
