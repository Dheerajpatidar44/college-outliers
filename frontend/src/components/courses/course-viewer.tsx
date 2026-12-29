"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  FileText,
  Flame,
  HelpCircle,
  Lightbulb,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import type {
  LessonDto,
  StudentCourseDetailDto,
  StudentDayDto,
  StudentQuizDto,
  StudentQuizSubmitResponse,
} from "@/types/course";
import { useApp } from "@/components/providers/app-provider";

type ViewerItem =
  | { kind: "lesson"; data: LessonDto }
  | { kind: "quiz"; data: StudentQuizDto };

interface FlatEntry {
  day: StudentDayDto;
  item: ViewerItem;
}

function QuizPanel({
  quiz,
  dayNumber,
  isCompleted,
  onGraded,
  onContinue,
  hasNext,
}: {
  quiz: StudentQuizDto;
  dayNumber: number;
  isCompleted: boolean;
  onGraded: (pointsEarned: number) => void;
  onContinue: () => void;
  hasNext: boolean;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [graded, setGraded] = useState<StudentQuizSubmitResponse | null>(null);

  const allAnswered =
    quiz.questions.length > 0 &&
    quiz.questions.every((q) => answers[q.id] !== undefined);

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await api.submitStudentQuiz(quiz.id, answers);
      setGraded(result);
      onGraded(result.points_earned);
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
          {quiz.questions.length} questions · +{quiz.points} pts
        </span>
      </div>

      {graded && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#05192D] p-5 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#03EF62] text-[#05192D]">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <p className="font-headline text-[18px] font-bold">
                Score: {graded.correct_count}/{graded.total_questions} (
                {graded.score_percent}%)
              </p>
              <p className="text-[12.5px] text-[#CBD5E1]">
                {isCompleted
                  ? "Quiz already completed."
                  : `Earned +${graded.points_earned} points!`}
              </p>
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
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] text-rose-800">
          {submitError}
        </div>
      )}

      <div className="space-y-5">
        {quiz.questions.map((q, qIdx) => {
          const result = graded?.results.find((r) => r.question_id === q.id);
          return (
            <div
              key={q.id}
              className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <p className="text-[14.5px] font-semibold text-[#05192D] dark:text-white">
                {qIdx + 1}. {q.question_text}
              </p>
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
                        "border-[#059669] bg-[#E3F9F1] text-[#053B2C] dark:border-[#03EF62] dark:bg-emerald-500/15 dark:text-emerald-200";
                    } else if (isWrongPick) {
                      cls =
                        "border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-500/15 dark:text-rose-200";
                    } else {
                      cls =
                        "border-[#E2E8F0] bg-white/60 text-[#94A3B8] dark:border-slate-800 dark:bg-slate-900/30";
                    }
                  } else if (picked) {
                    cls =
                      "border-[#05192D] bg-[#EDF0F7] text-[#05192D] ring-1 ring-[#05192D] dark:border-[#03EF62] dark:bg-emerald-500/10 dark:text-white dark:ring-[#03EF62]";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={Boolean(graded)}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`flex w-full items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-[13.5px] font-medium transition ${cls} ${
                        graded ? "cursor-default" : "cursor-pointer"
                      }`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current/25 text-[11px] font-bold">
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>
              {result?.explanation && (
                <p className="rounded bg-white px-3 py-2 text-[12.5px] text-[#475569] dark:bg-[#111827] dark:text-slate-300">
                  <span className="font-bold">Explanation: </span>
                  {result.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {!graded && (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={!allAnswered || submitting}
            onClick={handleSubmit}
            className="rounded-[6px] bg-[#03EF62] px-6 py-2.5 text-[13.5px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            {submitting ? "Grading..." : "Submit Quiz"}
          </button>
        </div>
      )}
    </div>
  );
}

export function CourseViewer({ course }: { course: StudentCourseDetailDto }) {
  const { user, completeCourseItem } = useApp();
  const flatItems = useMemo<FlatEntry[]>(() => {
    const list: FlatEntry[] = [];
    for (const day of course.days) {
      day.lessons.forEach((lesson) =>
        list.push({ day, item: { kind: "lesson", data: lesson } })
      );
      day.quizzes.forEach((quiz) =>
        list.push({ day, item: { kind: "quiz", data: quiz } })
      );
    }
    return list;
  }, [course]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [panelOpen, setPanelOpen] = useState(true);
  const [outlineOpen, setOutlineOpen] = useState(false);

  const completedIds = user.completedIds;
  const current = flatItems[currentIndex];
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < flatItems.length - 1;

  const jumpToId = (id: string) => {
    const idx = flatItems.findIndex((entry) => entry.item.data.id === id);
    if (idx !== -1) {
      setCurrentIndex(idx);
      setOutlineOpen(false);
    }
  };

  if (flatItems.length === 0) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-[#F5F7FA] p-6 text-center dark:bg-[#0B0F19]">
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

  const isCurrentCompleted = completedIds.includes(current.item.data.id);

  return (
    <div className="flex h-screen flex-col bg-[#F5F7FA] text-[#05192D] dark:bg-[#0B0F19] dark:text-slate-100">
      {/* Top Bar */}
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 dark:border-slate-800 dark:bg-[#111827] sm:px-5">
        <div className="flex min-w-0 items-center gap-2 text-[13px]">
          <Link
            href="/courses"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#05192D] text-[#03EF62]"
            aria-label="College Outliers Courses"
          >
            <Zap className="h-3.5 w-3.5 fill-current" />
          </Link>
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
          <span className="truncate font-bold sm:hidden">{course.title}</span>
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

        {/* Right: STRICTLY Points & Streak */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF0F7] px-3 py-1 text-[12.5px] font-bold text-[#05192D] dark:bg-slate-800 dark:text-white tabular-nums">
            <Trophy className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
            <span>{user.points}</span>
            <span className="hidden text-[11.5px] font-medium text-[#64748B] dark:text-slate-400 sm:inline">
              pts
            </span>
          </div>
          <div className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E4] px-2.5 py-1 text-[12.5px] font-bold text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300 tabular-nums">
            <Flame className="h-3.5 w-3.5 fill-current" />
            <span>{user.streak}d</span>
          </div>
        </div>
      </header>

      {/* Outline Drawer */}
      {outlineOpen && (
        <div className="fixed inset-0 z-40 flex items-start justify-center bg-[#05192D]/35 pt-16 backdrop-blur-[1px]">
          <div className="mx-4 flex max-h-[75vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl dark:border-slate-700 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5 dark:border-slate-800">
              <h2 className="font-headline text-[15px] font-bold">
                Course Outline
              </h2>
              <button
                type="button"
                onClick={() => setOutlineOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto p-4">
              {course.days.map((day) => (
                <div key={day.id} className="space-y-1">
                  <p className="px-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#64748B]">
                    Day {day.day_number}: {day.title}
                  </p>
                  {[
                    ...day.lessons.map((l) => ({ kind: "lesson" as const, data: l })),
                    ...day.quizzes.map((q) => ({ kind: "quiz" as const, data: q })),
                  ].map((entry) => {
                    const active = entry.data.id === current.item.data.id;
                    const done = completedIds.includes(entry.data.id);
                    return (
                      <button
                        key={entry.data.id}
                        type="button"
                        onClick={() => jumpToId(entry.data.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] cursor-pointer ${
                          active
                            ? "bg-[#EDF0F7] font-semibold text-[#05192D] dark:bg-slate-800 dark:text-white"
                            : "text-[#334155] hover:bg-[#F8FAFC] dark:text-slate-300"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                          ) : entry.kind === "quiz" ? (
                            <HelpCircle className="h-4 w-4 shrink-0 text-[#584BC6]" />
                          ) : (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#CBD5E1]" />
                          )}
                          <span className="truncate">{entry.data.title}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main 2-Column Content */}
      <main className="mx-auto flex min-h-0 w-full max-w-[1360px] flex-1 gap-5 overflow-hidden px-4 py-5 sm:px-6">
        {panelOpen && (
          <aside className="hidden w-[290px] shrink-0 flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:flex">
            <div className="flex items-center justify-between border-b border-[#EDF2F7] px-4 py-3 dark:border-slate-800">
              <span className="text-[12px] font-bold uppercase tracking-[0.08em]">
                Days
              </span>
              <span className="text-[11.5px] font-semibold text-[#64748B] tabular-nums">
                {flatItems.filter((f) => completedIds.includes(f.item.data.id)).length}/
                {flatItems.length} done
              </span>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
              {course.days.map((day) => (
                <div key={day.id} className="space-y-1.5">
                  <div className="px-2">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
                      Day {day.day_number}
                    </p>
                    <p className="text-[13px] font-bold leading-snug text-[#05192D] dark:text-slate-100">
                      {day.title}
                    </p>
                  </div>
                  <div className="space-y-1">
                    {[
                      ...day.lessons.map((l) => ({ kind: "lesson" as const, data: l })),
                      ...day.quizzes.map((q) => ({ kind: "quiz" as const, data: q })),
                    ].map((entry) => {
                      const active = entry.data.id === current.item.data.id;
                      const done = completedIds.includes(entry.data.id);
                      return (
                        <button
                          key={entry.data.id}
                          type="button"
                          onClick={() => jumpToId(entry.data.id)}
                          className={`relative flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition cursor-pointer ${
                            active
                              ? "bg-[#F1F5F9] text-[#05192D] dark:bg-slate-800 dark:text-white"
                              : "text-[#475569] hover:bg-[#F8FAFC] dark:text-slate-400"
                          }`}
                        >
                          {active && (
                            <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-[#2563EB] dark:bg-[#03EF62]" />
                          )}
                          <span className="mt-0.5 shrink-0">
                            {done ? (
                              <CheckCircle2 className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
                            ) : entry.kind === "quiz" ? (
                              <HelpCircle className="h-4 w-4 text-[#584BC6]" />
                            ) : (
                              <FileText className="h-4 w-4 text-[#64748B]" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold">
                              {entry.data.title}
                            </span>
                            <span className="text-[11px] text-[#64748B]">
                              {entry.kind === "quiz" ? "Quiz" : "Handout"} · +
                              {entry.data.points} pts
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
          <div className="flex-1 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 dark:border-slate-800 dark:bg-[#111827] sm:p-9">
            {current.item.kind === "lesson" ? (
              <article className="mx-auto max-w-3xl space-y-6 select-none">
                <div className="border-b border-[#EDF2F7] pb-5 dark:border-slate-800">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
                    Day {current.day.day_number} · Lesson Notes
                  </p>
                  <h1 className="mt-1.5 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
                    {current.item.data.title}
                  </h1>
                </div>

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
            ) : (
              <QuizPanel
                key={current.item.data.id}
                quiz={current.item.data}
                dayNumber={current.day.day_number}
                isCompleted={isCurrentCompleted}
                onGraded={(pts) =>
                  completeCourseItem(current.item.data.id, pts)
                }
                onContinue={() =>
                  hasNext && setCurrentIndex((prev) => prev + 1)
                }
                hasNext={hasNext}
              />
            )}
          </div>

          {/* Bottom Bar */}
          <div className="mt-3 flex shrink-0 items-center justify-between gap-3">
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

            {current.item.kind === "lesson" && (
              <button
                type="button"
                onClick={() => {
                  completeCourseItem(
                    current.item.data.id,
                    current.item.data.points
                  );
                  if (hasNext) setCurrentIndex((prev) => prev + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-5 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer"
              >
                {isCurrentCompleted ? "Next" : "Got It!"}
                {hasNext && <ArrowRight className="h-4 w-4" />}
              </button>
            )}
          </div>
        </section>
      </main>

      {/* Bottom Thin Progress Bar */}
      <footer className="flex h-9 shrink-0 items-center justify-center border-t border-[#E2E8F0] bg-white px-4 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex w-full max-w-xs items-center gap-2">
          {flatItems.map((entry) => {
            const done = completedIds.includes(entry.item.data.id);
            const active = entry.item.data.id === current.item.data.id;
            return (
              <button
                key={entry.item.data.id}
                type="button"
                onClick={() => jumpToId(entry.item.data.id)}
                aria-label={entry.item.data.title}
                className={`h-1.5 flex-1 rounded-full transition-colors cursor-pointer ${
                  done
                    ? "bg-[#03EF62]"
                    : active
                      ? "bg-[#2563EB] dark:bg-[#60A5FA]"
                      : "bg-[#E2E8F0] dark:bg-slate-700"
                }`}
              />
            );
          })}
        </div>
      </footer>
    </div>
  );
}
