"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { BACKDROP_VARIANTS, MODAL_VARIANTS } from "@/lib/motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Flame,
  HelpCircle,
  Lightbulb,
  Lock,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Trophy,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import type {
  CourseMaterial,
  LessonDto,
  StudentCourseDetailDto,
  StudentDayDto,
  StudentQuizDto,
  StudentQuizSavedAttemptDto,
  StudentQuizSubmitResponse,
} from "@/types/course";
import type { StudentTestSummaryDto } from "@/types/class-test";
import { useApp } from "@/components/providers/app-provider";
import { BrandLogo } from "@/components/layout/brand-logo";
import { unlockPartyPopAudio } from "@/components/ui/confetti-burst";
import { ClassTestPanel } from "@/components/courses/class-test-panel";

type ViewerItem =
  | { kind: "lesson"; data: LessonDto }
  | { kind: "quiz"; data: StudentQuizDto }
  | { kind: "practice"; id: string; title: string; files: CourseMaterial[] }
  | { kind: "class_test"; data: StudentTestSummaryDto };

interface FlatEntry {
  day: StudentDayDto;
  item: ViewerItem;
}

function getEntryId(entry: ViewerItem): string {
  return entry.kind === "practice" ? entry.id : entry.data.id;
}

function getDayEntries(day: StudentDayDto): ViewerItem[] {
  const entries: ViewerItem[] = [
    ...day.lessons.map((l) => ({ kind: "lesson" as const, data: l })),
    ...day.quizzes.map((q) => ({ kind: "quiz" as const, data: q })),
  ];
  if (day.materials.length > 0) {
    entries.push({
      kind: "practice",
      id: `practice-${day.id}`,
      title: "Practice Files",
      files: day.materials,
    });
  }
  if (day.class_tests && day.class_tests.length > 0) {
    for (const test of day.class_tests) {
      entries.push({ kind: "class_test", data: test });
    }
  }
  return entries;
}

function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[—–-]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function getSidebarItemLabel(
  day: StudentDayDto,
  entry: ViewerItem
): string {
  if (entry.kind === "practice") return entry.title;
  if (entry.kind === "quiz") return entry.data.title;
  if (entry.kind === "class_test") return `${entry.data.title} (${entry.data.set_label})`;
  if (
    day.lessons.length === 1 ||
    normalizeTitle(entry.data.title) === normalizeTitle(day.title)
  ) {
    return "Lesson Notes";
  }
  return entry.data.title;
}

function htmlContainsTitleAtTop(html: string, title: string): boolean {
  const normalizedTarget = normalizeTitle(title);
  if (!normalizedTarget) return false;
  const plainTop = html
    .slice(0, 600)
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ");
  return normalizeTitle(plainTop).includes(normalizedTarget);
}

function QuizPanel({
  quiz,
  dayNumber,
  isCompleted,
  savedAttempt,
  onGraded,
  onContinue,
  hasNext,
}: {
  quiz: StudentQuizDto;
  dayNumber: number;
  isCompleted: boolean;
  savedAttempt?: StudentQuizSavedAttemptDto | null;
  onGraded: (
    result: StudentQuizSubmitResponse,
    submittedAnswers: Record<string, number>,
    alreadyDoneBefore: boolean
  ) => void;
  onContinue: () => void;
  hasNext: boolean;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>(
    () => savedAttempt?.answers ?? {}
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [graded, setGraded] = useState<StudentQuizSubmitResponse | null>(
    () => savedAttempt ?? null
  );
  const [wasAlreadyDone, setWasAlreadyDone] = useState<boolean>(() =>
    Boolean(savedAttempt?.was_already_done)
  );

  const answeredCount = quiz.questions.filter(
    (q) => answers[q.id] !== undefined
  ).length;
  const allAnswered =
    quiz.questions.length > 0 && answeredCount === quiz.questions.length;
  const isReady = quiz.status === "ready";

  const handleSubmit = async () => {
    if (!isReady) return;
    unlockPartyPopAudio();
    setSubmitting(true);
    setSubmitError(null);
    const alreadyDoneBefore = isCompleted;
    try {
      const pickedSnapshot = { ...answers };
      const result = await api.submitStudentQuiz(quiz.id, pickedSnapshot);
      setWasAlreadyDone(alreadyDoneBefore);
      setGraded(result);
      onGraded(result, pickedSnapshot, alreadyDoneBefore);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit quiz"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (quiz.questions.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <HelpCircle className="mx-auto h-10 w-10 text-[#94A3B8]" />
        <h2 className="mt-3 font-headline text-[20px] font-bold text-[#05192D] dark:text-white">
          Quiz questions not ready yet
        </h2>
        <p className="mt-1 text-[13.5px] text-[#64748B] dark:text-slate-400">
          The Content Manager is still preparing this quiz.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF2F7] pb-4 dark:border-slate-800">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#059669] dark:text-[#03EF62]">
            Day {dayNumber} · Quiz
          </p>
          <h2 className="mt-1 font-headline text-[24px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
            {quiz.title}
          </h2>
        </div>
        <span className="rounded-full bg-[#EDF0F7] px-3 py-1 text-[12px] font-semibold text-[#05192D] dark:bg-slate-800 dark:text-slate-200 tabular-nums">
          {quiz.questions.length} questions · up to +{quiz.points.toLocaleString()} XP
        </span>
      </div>

      {!isReady && (
        <div className="rounded-lg border border-amber-200 bg-[#FFF3E4] px-4 py-3 text-[13px] font-medium text-[#9A3412] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Answer key for this quiz is being verified by the Content Manager. You
          can preview the questions, and submission will unlock once ready.
        </div>
      )}

      {graded && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#05192D] p-5 text-white">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#03EF62] text-[#05192D]">
              <Trophy className="h-6 w-6" />
            </span>
            <div>
              <p className="font-headline text-[20px] font-bold leading-tight tabular-nums">
                Score: {graded.correct_count}/{graded.total_questions} (
                {graded.score_percent}%)
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] font-semibold">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[#03EF62]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {graded.correct_count} Correct
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-rose-300">
                  <XCircle className="h-3.5 w-3.5" />
                  {graded.wrong_count} Wrong
                </span>
                <span className="text-[#CBD5E1] tabular-nums">
                  {wasAlreadyDone
                    ? "· Practice attempt (XP already saved)"
                    : `· +${graded.points_earned.toLocaleString()}/${graded.points_total.toLocaleString()} XP earned`}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setGraded(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/25 px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retake
            </button>
            {hasNext && (
              <button
                type="button"
                onClick={onContinue}
                className="inline-flex items-center gap-1 rounded-[6px] bg-[#03EF62] px-4 py-1.5 text-[12.5px] font-bold text-[#05192D] hover:bg-[#02D958] cursor-pointer"
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {submitError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {submitError}
        </div>
      )}

      <div className="space-y-4">
        {quiz.questions.map((q, qIdx) => {
          const result = graded?.results.find((r) => r.question_id === q.id);
          const cardBorder = result
            ? result.is_correct
              ? "border-[#059669] bg-[#F2FCF8] dark:border-[#03EF62]/60 dark:bg-emerald-500/5"
              : "border-rose-400 bg-rose-50/40 dark:border-rose-500/60 dark:bg-rose-500/5"
            : "border-[#E2E8F0] bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900/50";

          return (
            <div
              key={q.id}
              className={`space-y-3 rounded-xl border p-4 sm:p-5 transition ${cardBorder}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="flex-1 text-[14.5px] font-semibold leading-snug text-[#05192D] dark:text-white">
                  {qIdx + 1}. {q.question_text}
                </p>
                {result && (
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums ${
                      result.is_correct
                        ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/20 dark:text-[#03EF62]"
                        : "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                    }`}
                  >
                    {result.is_correct ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Correct · +{result.points_earned.toLocaleString()} XP
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" />
                        Wrong · 0 XP
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {q.options_json.map((option, optIdx) => {
                  const picked = answers[q.id] === optIdx;
                  const isAnswer = result && result.correct_index === optIdx;
                  const isWrongPick =
                    result && picked && result.correct_index !== optIdx;

                  let cls =
                    "border-[#E2E8F0] bg-white text-[#15243B] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200";
                  if (result) {
                    if (isAnswer) {
                      cls =
                        "border-[#059669] bg-[#E3F9F1] text-[#053B2C] font-semibold dark:border-[#03EF62] dark:bg-emerald-500/20 dark:text-emerald-100";
                    } else if (isWrongPick) {
                      cls =
                        "border-rose-500 bg-rose-100/80 text-rose-900 font-semibold dark:border-rose-500 dark:bg-rose-500/20 dark:text-rose-100";
                    } else {
                      cls =
                        "border-[#E2E8F0] bg-white/60 text-[#94A3B8] dark:border-slate-800 dark:bg-slate-900/30 dark:text-slate-500";
                    }
                  } else if (picked) {
                    cls =
                      "border-[#05192D] bg-[#EDF0F7] text-[#05192D] ring-1 ring-[#05192D] font-semibold dark:border-[#03EF62] dark:bg-emerald-500/10 dark:text-white dark:ring-[#03EF62]";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={Boolean(graded) || !isReady}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-[13.5px] transition ${cls} ${
                        graded || !isReady ? "cursor-default" : "cursor-pointer"
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                            isAnswer
                              ? "bg-[#059669] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                              : isWrongPick
                                ? "bg-rose-600 text-white"
                                : "border border-current/25"
                          }`}
                        >
                          {isAnswer ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : isWrongPick ? (
                            <X className="h-3.5 w-3.5" />
                          ) : (
                            String.fromCharCode(65 + optIdx)
                          )}
                        </span>
                        <span>{option}</span>
                      </span>

                      {result && isAnswer && (
                        <span className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-[#059669] dark:text-[#03EF62]">
                          Correct
                        </span>
                      )}
                      {result && isWrongPick && (
                        <span className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-rose-600 dark:text-rose-400">
                          Your pick
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {result && result.explanation && (
                <div
                  className={`flex items-start gap-2.5 rounded-md border-l-4 bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#334155] dark:bg-[#111827] dark:text-slate-300 ${
                    result.is_correct
                      ? "border-[#059669] dark:border-[#03EF62]"
                      : "border-rose-500"
                  }`}
                >
                  <Lightbulb
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      result.is_correct
                        ? "text-[#059669] dark:text-[#03EF62]"
                        : "text-rose-500"
                    }`}
                  />
                  <p>
                    <span className="font-bold text-[#05192D] dark:text-white">
                      Explanation:{" "}
                    </span>
                    {result.explanation}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!graded && isReady && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2F7] pt-4 dark:border-slate-800">
          <span className="text-[12.5px] font-semibold text-[#64748B] tabular-nums dark:text-slate-400">
            {answeredCount}/{quiz.questions.length} answered
          </span>
          <button
            type="button"
            disabled={!allAnswered || submitting}
            onClick={handleSubmit}
            className="rounded-[6px] bg-[#03EF62] px-6 py-2.5 text-[13.5px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            {submitting ? "Checking Answers..." : "Submit Quiz"}
          </button>
        </div>
      )}
    </div>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function PracticeFilesView({
  day,
  files,
}: {
  day: StudentDayDto;
  files: CourseMaterial[];
}) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF2F7] pb-4 dark:border-slate-800">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#059669] dark:text-[#03EF62]">
            Day {day.day_number} · Practice Files
          </p>
          <h2 className="mt-1 font-headline text-[24px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
            Practice Files
          </h2>
          <p className="mt-1 text-[13.5px] text-[#64748B] dark:text-slate-400">
            Download the files below to practice {day.title}.
          </p>
        </div>
        <span className="rounded-full bg-[#E3F9F1] px-3 py-1 text-[12px] font-semibold text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62] tabular-nums">
          {files.length} {files.length === 1 ? "file" : "files"}
        </span>
      </div>

      <div className="space-y-3">
        {files.map((file) => {
          const ext =
            file.original_filename.split(".").pop()?.toUpperCase() || "FILE";
          const isSheet = ext === "XLSX" || ext === "XLS" || ext === "CSV";
          return (
            <div
              key={file.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 transition hover:border-[#05192D]/30 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                    isSheet
                      ? "bg-[#E3F9F1] text-[#059669] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                      : "bg-[#EDF0F7] text-[#05192D] dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {isSheet ? (
                    <FileSpreadsheet className="h-5 w-5" />
                  ) : (
                    <FileText className="h-5 w-5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-[#05192D] dark:text-white">
                    {file.original_filename}
                  </p>
                  <p className="text-[12px] text-[#64748B] tabular-nums dark:text-slate-400">
                    {ext} · {formatFileSize(file.file_size_bytes)}
                  </p>
                </div>
              </div>

              <a
                href={getDownloadUrl(file.download_url)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-[#05192D] px-3.5 py-2 text-[12.5px] font-semibold text-white transition hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958]"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CourseViewer({ course }: { course: StudentCourseDetailDto }) {
  const { user, celebrate, completeCourseItem } = useApp();
  const flatItems = useMemo<FlatEntry[]>(() => {
    const list: FlatEntry[] = [];
    for (const day of course.days) {
      getDayEntries(day).forEach((item) => list.push({ day, item }));
    }
    return list;
  }, [course]);

  const [currentIndex, setCurrentIndex] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const itemId = new URLSearchParams(window.location.search).get("item");
    if (!itemId) return;
    const targetIdx = flatItems.findIndex(
      (entry) => getEntryId(entry.item) === itemId
    );
    if (targetIdx >= 0) {
      setCurrentIndex(targetIdx);
    }
  }, [flatItems]);
  const [panelOpen, setPanelOpen] = useState(true);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [hasReachedBottom, setHasReachedBottom] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [savedQuizAttempts, setSavedQuizAttempts] = useState<
    Record<string, StudentQuizSavedAttemptDto>
  >(() => {
    const initial: Record<string, StudentQuizSavedAttemptDto> = {};
    for (const day of course.days) {
      for (const quiz of day.quizzes) {
        if (quiz.latest_attempt) {
          initial[quiz.id] = quiz.latest_attempt;
        }
      }
    }
    return initial;
  });
  const [testSummaries, setTestSummaries] = useState<
    Record<string, StudentTestSummaryDto>
  >(() => {
    const initial: Record<string, StudentTestSummaryDto> = {};
    for (const day of course.days) {
      for (const t of day.class_tests ?? []) {
        initial[t.id] = t;
      }
    }
    return initial;
  });
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const advanceTimerRef = useRef<number | null>(null);

  const completedIds = user.completedIds;
  const current = flatItems[currentIndex];
  const currentKind = current?.item.kind ?? "lesson";
  const currentItemId = current ? getEntryId(current.item) : "";
  const currentItemDone = currentItemId
    ? completedIds.includes(currentItemId)
    : false;

  const scheduleAdvance = (delayMs: number) => {
    if (currentIndex >= flatItems.length - 1) return;
    setAdvancing(true);
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    advanceTimerRef.current = window.setTimeout(() => {
      setAdvancing(false);
      setCurrentIndex((prev) =>
        prev < flatItems.length - 1 ? prev + 1 : prev
      );
    }, delayMs);
  };

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setAdvancing(false);
    const el = contentScrollRef.current;
    if (el) {
      el.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [currentIndex]);

  useEffect(() => {
    if (currentKind !== "lesson" || currentItemDone) {
      setHasReachedBottom(true);
      return;
    }
    setHasReachedBottom(false);
    const raf = window.requestAnimationFrame(() => {
      const node = contentScrollRef.current;
      if (node && node.scrollHeight <= node.clientHeight + 32) {
        setHasReachedBottom(true);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [currentIndex, currentKind, currentItemDone]);

  const handleContentScroll = () => {
    if (hasReachedBottom || currentKind !== "lesson") return;
    const node = contentScrollRef.current;
    if (!node) return;
    if (node.scrollTop + node.clientHeight >= node.scrollHeight - 40) {
      setHasReachedBottom(true);
    }
  };

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < flatItems.length - 1;
  const completableItems = flatItems.filter(
    (f) => f.item.kind !== "practice" && f.item.kind !== "class_test"
  );

  const jumpToId = (id: string) => {
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    setAdvancing(false);
    const idx = flatItems.findIndex((entry) => getEntryId(entry.item) === id);
    if (idx !== -1) {
      setCurrentIndex(idx);
      setOutlineOpen(false);
    }
  };

  if (flatItems.length === 0) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-[#F5F7FA] p-6 text-center dark:bg-[#0B0F19]">
        <h1 className="font-headline text-[22px] font-bold text-[#05192D] dark:text-white">
          {course.title}
        </h1>
        <p className="max-w-md text-[14px] text-[#64748B] dark:text-slate-400">
          No published days or lessons yet. Check back once the Content Manager
          publishes Day 1!
        </p>
        <Link
          href="/courses"
          className="mt-2 inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Courses
        </Link>
      </div>
    );
  }

  const currentEntryId = getEntryId(current.item);
  const isCurrentCompleted = completedIds.includes(currentEntryId);

  return (
    <div className="flex h-dvh flex-col bg-white text-[#05192D] dark:bg-[#111827] dark:text-slate-100 lg:bg-[#F5F7FA] lg:dark:bg-[#0B0F19]">
      {/* Top Bar */}
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-3 dark:border-slate-800 dark:bg-[#111827] sm:gap-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 text-[13px]">
          <BrandLogo
            href="/courses"
            variant="short"
            imgClassName="h-9 w-9"
          />
          <div className="hidden min-w-0 items-center gap-1.5 sm:flex">
            <Link
              href="/dashboard"
              className="text-[#64748B] hover:text-[#05192D] dark:text-slate-400 dark:hover:text-white"
            >
              Dashboard
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
            <Link
              href="/courses"
              className="text-[#64748B] hover:text-[#05192D] dark:text-slate-400 dark:hover:text-white"
            >
              Courses
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
            <span className="truncate font-bold text-[#05192D] dark:text-white">
              {course.title}
            </span>
          </div>
        </div>

        {/* Center Outline Controls */}
        <div className="inline-flex shrink-0 items-center overflow-hidden rounded-[6px] border border-[#CBD5E1] bg-white dark:border-slate-700 dark:bg-slate-900">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => hasPrev && setCurrentIndex((prev) => prev - 1)}
            aria-label="Previous"
            className="flex h-8 w-8 items-center justify-center border-r border-[#CBD5E1] hover:bg-[#F1F5F9] disabled:opacity-35 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setOutlineOpen((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 px-3 text-[12.5px] font-semibold hover:bg-[#F1F5F9] dark:hover:bg-slate-800 cursor-pointer"
          >
            <Menu className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Course Outline</span>
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => hasNext && setCurrentIndex((prev) => prev + 1)}
            aria-label="Next"
            className="flex h-8 w-8 items-center justify-center border-l border-[#CBD5E1] hover:bg-[#F1F5F9] disabled:opacity-35 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right: STRICTLY XP & Streak */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="inline-flex items-center gap-1 rounded-full bg-[#EDF0F7] px-2 py-1 text-[11.5px] font-bold text-[#05192D] dark:bg-slate-800 dark:text-white tabular-nums sm:gap-1.5 sm:px-3 sm:text-[12.5px]">
            <Trophy className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
            <span>{user.points.toLocaleString()}</span>
            <span className="text-[10.5px] font-semibold text-[#64748B] dark:text-slate-400 sm:text-[11px]">
              XP
            </span>
          </div>
          <div className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E4] px-2 py-1 text-[11.5px] font-bold text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300 tabular-nums sm:px-2.5 sm:text-[12.5px]">
            <Flame className="h-3.5 w-3.5 fill-current" />
            <span>{user.streak}d</span>
          </div>
        </div>
      </header>

      {/* Animated Outline Drawer */}
      <AnimatePresence>
        {outlineOpen && (
          <motion.div
            key="outline-backdrop"
            variants={BACKDROP_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => setOutlineOpen(false)}
            className="fixed inset-0 z-40 flex items-start justify-center bg-[#05192D]/35 pt-16 backdrop-blur-[2px]"
          >
            <motion.div
              key="outline-card"
              variants={MODAL_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="mx-4 flex max-h-[75vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl dark:border-slate-700 dark:bg-[#111827]"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5 dark:border-slate-800">
                <h2 className="font-headline text-[15px] font-bold">
                  Course Outline
                </h2>
                <button
                  type="button"
                  onClick={() => setOutlineOpen(false)}
                  aria-label="Close outline"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#64748B] transition-all duration-200 hover:rotate-90 hover:bg-[#F1F5F9] hover:text-[#05192D] dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            <div className="space-y-4 overflow-y-auto p-4">
              {course.days.map((day) => (
                <div key={day.id} className="space-y-1">
                  <p className="px-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#05192D] dark:text-slate-100">
                    Day {day.day_number}: {day.title}
                  </p>
                  {getDayEntries(day).map((entry) => {
                    const entryId = getEntryId(entry);
                    const active = entryId === currentEntryId;
                    const done =
                      entry.kind !== "practice" &&
                      entry.kind !== "class_test" &&
                      completedIds.includes(entryId);
                    const testMeta =
                      entry.kind === "class_test"
                        ? testSummaries[entry.data.id] ?? entry.data
                        : null;
                    const testDone =
                      testMeta !== null &&
                      (testMeta.attempt_status === "submitted" ||
                        testMeta.attempt_status === "auto_submitted" ||
                        testMeta.attempt_status === "graded");
                    return (
                      <button
                        key={entryId}
                        type="button"
                        onClick={() => jumpToId(entryId)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] cursor-pointer ${
                          active
                            ? "bg-[#EDF0F7] font-semibold text-[#05192D] dark:bg-slate-800 dark:text-white"
                            : "text-[#0F172A] hover:bg-[#F8FAFC] dark:text-slate-200"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {done || testDone ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                          ) : entry.kind === "class_test" ? (
                            <Lock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          ) : entry.kind === "quiz" ? (
                            <HelpCircle className="h-4 w-4 shrink-0 text-[#584BC6]" />
                          ) : entry.kind === "practice" ? (
                            <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                          ) : (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#94A3B8]" />
                          )}
                          <span className="truncate">
                            {getSidebarItemLabel(day, entry)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main 2-Column Content */}
      <main className="mx-auto flex min-h-0 w-full max-w-[1360px] flex-1 overflow-hidden p-0 lg:gap-5 lg:px-6 lg:py-3.5">
        {panelOpen && (
          <aside className="hidden w-[290px] shrink-0 flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:flex">
            <div className="flex items-center justify-between border-b border-[#EDF2F7] px-4 py-3 dark:border-slate-800">
              <span className="text-[12px] font-bold uppercase tracking-[0.08em]">
                Days
              </span>
              <span className="text-[11.5px] font-semibold text-[#64748B] tabular-nums">
                {
                  completableItems.filter((f) =>
                    completedIds.includes(getEntryId(f.item))
                  ).length
                }
                /{completableItems.length} done
              </span>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
              {course.days.map((day) => (
                <div key={day.id} className="space-y-1.5">
                  <div className="px-2">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#334155] dark:text-slate-300">
                      Day {day.day_number}
                    </p>
                    <p className="text-[13px] font-bold leading-snug text-[#05192D] dark:text-slate-100">
                      {day.title}
                    </p>
                  </div>
                  <div className="space-y-1">
                    {getDayEntries(day).map((entry) => {
                      const entryId = getEntryId(entry);
                      const active = entryId === currentEntryId;
                      const done =
                        entry.kind !== "practice" &&
                        entry.kind !== "class_test" &&
                        completedIds.includes(entryId);
                      const testMeta =
                        entry.kind === "class_test"
                          ? testSummaries[entry.data.id] ?? entry.data
                          : null;
                      const testDone =
                        testMeta !== null &&
                        (testMeta.attempt_status === "submitted" ||
                          testMeta.attempt_status === "auto_submitted" ||
                          testMeta.attempt_status === "graded");
                      return (
                        <button
                          key={entryId}
                          type="button"
                          onClick={() => jumpToId(entryId)}
                          className={`relative flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition cursor-pointer ${
                            active
                              ? "bg-[#F1F5F9] text-[#05192D] dark:bg-slate-800 dark:text-white"
                              : "text-[#0F172A] hover:bg-[#F8FAFC] dark:text-slate-200"
                          }`}
                        >
                          {active && (
                            <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-[#2563EB] dark:bg-[#03EF62]" />
                          )}
                          <span className="mt-0.5 shrink-0">
                            {done || testDone ? (
                              <CheckCircle2 className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
                            ) : entry.kind === "class_test" ? (
                              <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                            ) : entry.kind === "quiz" ? (
                              <HelpCircle className="h-4 w-4 text-[#584BC6]" />
                            ) : entry.kind === "practice" ? (
                              <FileSpreadsheet className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
                            ) : (
                              <FileText className="h-4 w-4 text-[#334155] dark:text-slate-300" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold">
                              {getSidebarItemLabel(day, entry)}
                            </span>
                            <span className="text-[11px] text-[#475569] dark:text-slate-400">
                              {entry.kind === "class_test"
                                ? testDone
                                  ? `Submitted · ${entry.data.max_marks} marks`
                                  : testMeta?.is_unlocked
                                    ? `In progress · ${entry.data.duration_minutes}m`
                                    : `Locked · ${entry.data.duration_minutes}m · ${entry.data.max_marks}m`
                                : entry.kind === "practice"
                                  ? `${entry.files.length} ${
                                      entry.files.length === 1 ? "file" : "files"
                                    } · Download`
                                  : `${
                                      entry.kind === "quiz" ? "Quiz" : "Handout"
                                    } · +${entry.data.points.toLocaleString()} XP`}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}

        <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div
            ref={contentScrollRef}
            onScroll={handleContentScroll}
            className="flex-1 overflow-y-auto bg-white px-4 py-5 dark:bg-[#111827] sm:px-6 sm:py-6 lg:rounded-xl lg:border lg:border-[#E2E8F0] lg:p-9 lg:dark:border-slate-800"
          >
            {current.item.kind === "lesson" ? (
              <article className="mx-auto max-w-3xl space-y-6 select-text">
                {(() => {
                  const hasHtml = Boolean(current.item.data.content_html?.trim());
                  const duplicateHeading =
                    hasHtml &&
                    htmlContainsTitleAtTop(
                      current.item.data.content_html,
                      current.item.data.title
                    );
                  return (
                    <div
                      className={
                        duplicateHeading
                          ? "pb-1"
                          : "border-b border-[#EDF2F7] pb-5 dark:border-slate-800"
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
                          Day {current.day.day_number} · Lesson Notes
                        </p>
                        <span className="rounded-full bg-[#E3F9F1] px-2.5 py-0.5 text-[11.5px] font-bold text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62] tabular-nums">
                          +{current.item.data.points.toLocaleString()} XP
                        </span>
                      </div>
                      {!duplicateHeading && (
                        <h1 className="mt-1.5 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
                          {current.item.data.title}
                        </h1>
                      )}
                    </div>
                  );
                })()}

                {current.item.data.content_html ? (
                  <div
                    className="lesson-prose"
                    dangerouslySetInnerHTML={{
                      __html: current.item.data.content_html,
                    }}
                  />
                ) : (
                  <div className="space-y-4">
                    {current.item.data.sections_json.map((section, idx) => {
                      if (section.type === "heading") {
                        return (
                          <h2
                            key={idx}
                            className="pt-2 font-headline text-[18px] font-bold text-[#05192D] dark:text-white"
                          >
                            {section.title}
                          </h2>
                        );
                      }
                      if (section.type === "paragraph") {
                        return (
                          <p
                            key={idx}
                            className="text-[15px] leading-[1.7] text-[#334155] dark:text-slate-300"
                          >
                            {section.text}
                          </p>
                        );
                      }
                      if (section.type === "bullets") {
                        return (
                          <div
                            key={idx}
                            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50"
                          >
                            {section.title && (
                              <h3 className="mb-2 text-[12px] font-bold uppercase tracking-[0.1em] text-[#05192D] dark:text-white">
                                {section.title}
                              </h3>
                            )}
                            <ul className="space-y-1.5 text-[14px] text-[#334155] dark:text-slate-300">
                              {section.items.map((it, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                                  <span>{it}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      }
                      if (section.type === "numbered") {
                        return (
                          <div
                            key={idx}
                            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50"
                          >
                            {section.title && (
                              <h3 className="mb-2 text-[12px] font-bold uppercase tracking-[0.1em] text-[#05192D] dark:text-white">
                                {section.title}
                              </h3>
                            )}
                            <ol className="list-decimal space-y-1.5 pl-5 text-[14px] text-[#334155] dark:text-slate-300">
                              {section.items.map((it, i) => (
                                <li key={i}>{it}</li>
                              ))}
                            </ol>
                          </div>
                        );
                      }
                      return (
                        <div
                          key={idx}
                          className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-[#E3F9F1] px-4 py-3 text-[13.5px] text-[#053B2C] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
                        >
                          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                          <p>
                            <span className="font-bold">{section.label}: </span>
                            {section.text}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            ) : current.item.kind === "practice" ? (
              <PracticeFilesView
                day={current.day}
                files={current.item.files}
              />
            ) : current.item.kind === "class_test" ? (
              <ClassTestPanel
                key={current.item.data.id}
                summary={testSummaries[current.item.data.id] ?? current.item.data}
                dayNumber={current.day.day_number}
                onStatusChange={(updated) =>
                  setTestSummaries((prev) => ({
                    ...prev,
                    [updated.id]: updated,
                  }))
                }
              />
            ) : (
              <QuizPanel
                key={current.item.data.id}
                quiz={current.item.data}
                dayNumber={current.day.day_number}
                isCompleted={isCurrentCompleted}
                savedAttempt={
                  savedQuizAttempts[current.item.data.id] ??
                  current.item.data.latest_attempt ??
                  null
                }
                onGraded={(result, submittedAnswers, alreadyDoneBefore) => {
                  const quizId =
                    current.item.kind === "quiz" ? current.item.data.id : "";
                  const pts = result.points_earned;
                  setSavedQuizAttempts((prev) => ({
                    ...prev,
                    [quizId]: {
                      ...result,
                      answers: submittedAnswers,
                      was_already_done: alreadyDoneBefore,
                    },
                  }));
                  if (!isCurrentCompleted) {
                    celebrate(pts, "Quiz Completed");
                  }
                  void completeCourseItem(quizId, pts, "quiz");
                  // Stay on the quiz results so students can review right/wrong answers & explanations!
                  contentScrollRef.current?.scrollTo({
                    top: 0,
                    behavior: "smooth",
                  });
                }}
                onContinue={() =>
                  hasNext && setCurrentIndex((prev) => prev + 1)
                }
                hasNext={hasNext}
              />
            )}
          </div>

          {/* Bottom Bar */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#E2E8F0] bg-white px-4 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-[#111827] lg:mt-3 lg:border-t-0 lg:bg-transparent lg:p-0 lg:dark:bg-transparent">
            <button
              type="button"
              onClick={() => setPanelOpen((v) => !v)}
              className="hidden items-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#05192D] hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 lg:inline-flex cursor-pointer"
            >
              {panelOpen ? (
                <>
                  <PanelLeftClose className="h-4 w-4" />
                  Hide Side Panel
                </>
              ) : (
                <>
                  <PanelLeftOpen className="h-4 w-4" />
                  Show Side Panel
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setOutlineOpen(true)}
              className="inline-flex items-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[12.5px] font-semibold lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
              Days
            </button>

            {current.item.kind === "lesson" &&
              (isCurrentCompleted || hasReachedBottom ? (
                <button
                  type="button"
                  disabled={advancing}
                  onClick={() => {
                    if (current.item.kind !== "lesson") return;
                    if (isCurrentCompleted) {
                      if (hasNext) setCurrentIndex((prev) => prev + 1);
                      return;
                    }
                    // Fire 0ms instant party-popper confetti + sound + points popup, then advance after 2s!
                    celebrate(current.item.data.points, "Lesson Completed");
                    void completeCourseItem(
                      current.item.data.id,
                      current.item.data.points,
                      "lesson"
                    );
                    if (hasNext) scheduleAdvance(2000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-5 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:opacity-70 cursor-pointer"
                >
                  {advancing
                    ? "Great job!"
                    : isCurrentCompleted
                      ? "Next"
                      : "Got It!"}
                  {hasNext && !advancing && <ArrowRight className="h-4 w-4" />}
                </button>
              ) : null)}
            {current.item.kind === "practice" && hasNext && (
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => prev + 1)}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-5 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
