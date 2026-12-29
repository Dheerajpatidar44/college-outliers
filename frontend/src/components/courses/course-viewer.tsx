"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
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
import type {
  ChapterItem,
  CourseChapter,
  CourseData,
  CourseQuizItem,
} from "@/data/courses";
import { useApp } from "@/components/providers/app-provider";

interface FlatItem {
  chapter: CourseChapter;
  item: ChapterItem;
  indexInChapter: number;
}

function QuizView({
  quiz,
  chapterNumber,
  isCompleted,
  onPassQuiz,
  onContinue,
  hasNext,
}: {
  quiz: CourseQuizItem;
  chapterNumber: number;
  isCompleted: boolean;
  onPassQuiz: (points: number) => void;
  onContinue: () => void;
  hasNext: boolean;
}) {
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentQuestion = quiz.questions[qIndex];
  const isLastQuestion = qIndex === quiz.questions.length - 1;
  const isCorrect = selected === currentQuestion.correctIndex;

  const handleCheck = () => {
    if (selected === null || checked) return;
    setChecked(true);
    if (selected === currentQuestion.correctIndex) {
      setCorrectCount((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (isLastQuestion) {
      setFinished(true);
      onPassQuiz(quiz.points);
    } else {
      setQIndex((prev) => prev + 1);
      setSelected(null);
      setChecked(false);
    }
  };

  const handleRetake = () => {
    setQIndex(0);
    setSelected(null);
    setChecked(false);
    setCorrectCount(0);
    setFinished(false);
  };

  if (finished) {
    const total = quiz.questions.length;
    const scorePct = Math.round((correctCount / total) * 100);
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center py-10 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E3F9F1] text-[#059669] dark:bg-emerald-500/15 dark:text-emerald-400">
          <Trophy className="h-7 w-7" />
        </div>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
          Chapter {chapterNumber} · Quiz Complete
        </p>
        <h2 className="mt-1.5 font-headline text-[26px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
          You scored {correctCount}/{total} ({scorePct}%)
        </h2>
        <p className="mt-2 text-[14px] text-[#5B6B7F] dark:text-slate-400">
          {isCompleted
            ? "Great practice! This chapter quiz is marked complete."
            : `Awesome work — you earned +${quiz.points} points!`}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRetake}
            className="inline-flex items-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-4 py-2 text-[13px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Retake Quiz
          </button>
          {hasNext && (
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center gap-2 rounded-[6px] bg-[#03EF62] px-5 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer"
            >
              Next Chapter
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF2F7] pb-4 dark:border-slate-800">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#059669] dark:text-[#03EF62]">
            Chapter {chapterNumber} · End-of-Chapter Quiz
          </p>
          <h2 className="mt-1 font-headline text-[24px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
            {quiz.title}
          </h2>
        </div>
        <span className="rounded-full bg-[#EDF0F7] px-3 py-1 text-[12px] font-semibold text-[#05192D] dark:bg-slate-800 dark:text-slate-200 tabular-nums">
          Question {qIndex + 1} of {quiz.questions.length}
        </span>
      </div>

      <p className="text-[16px] font-semibold leading-[1.55] text-[#05192D] dark:text-white">
        {currentQuestion.question}
      </p>

      <div className="space-y-2.5">
        {currentQuestion.options.map((option, idx) => {
          const isPicked = selected === idx;
          const isAnswer = idx === currentQuestion.correctIndex;
          let stateClasses =
            "border-[#E2E8F0] bg-white text-[#15243B] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-200 dark:hover:border-slate-500";

          if (checked) {
            if (isAnswer) {
              stateClasses =
                "border-[#059669] bg-[#E3F9F1] text-[#053B2C] dark:border-[#03EF62] dark:bg-emerald-500/15 dark:text-emerald-200";
            } else if (isPicked && !isAnswer) {
              stateClasses =
                "border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-500/15 dark:text-rose-200";
            } else {
              stateClasses =
                "border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] dark:border-slate-800 dark:bg-slate-900/30 dark:text-slate-500";
            }
          } else if (isPicked) {
            stateClasses =
              "border-[#05192D] bg-[#F1F5F9] text-[#05192D] ring-1 ring-[#05192D] dark:border-[#03EF62] dark:bg-emerald-500/10 dark:text-white dark:ring-[#03EF62]";
          }

          return (
            <button
              key={option}
              type="button"
              disabled={checked}
              onClick={() => setSelected(idx)}
              className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-[14px] font-medium transition ${stateClasses} ${
                checked ? "cursor-default" : "cursor-pointer"
              }`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current/25 text-[11px] font-bold">
                {String.fromCharCode(65 + idx)}
              </span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      {checked && (
        <div
          className={`rounded-lg border px-4 py-3 text-[13.5px] leading-[1.55] ${
            isCorrect
              ? "border-emerald-200 bg-[#E3F9F1] text-[#053B2C] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
              : "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          }`}
        >
          <p className="font-bold">
            {isCorrect ? "Correct!" : "Not quite right."}
          </p>
          <p className="mt-1">{currentQuestion.explanation}</p>
        </div>
      )}

      <div className="flex items-center justify-end pt-2">
        {!checked ? (
          <button
            type="button"
            disabled={selected === null}
            onClick={handleCheck}
            className="rounded-[6px] bg-[#05192D] px-5 py-2 text-[13px] font-bold text-white transition hover:bg-[#102A43] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958] cursor-pointer"
          >
            Check Answer
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNextQuestion}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-5 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer"
          >
            {isLastQuestion ? "Finish Quiz" : "Next Question"}
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export function CourseViewer({ course }: { course: CourseData }) {
  const flatItems = useMemo<FlatItem[]>(() => {
    const list: FlatItem[] = [];
    for (const chapter of course.chapters) {
      chapter.items.forEach((item, indexInChapter) => {
        list.push({ chapter, item, indexInChapter });
      });
    }
    return list;
  }, [course]);

  const { user, completeCourseItem } = useApp();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [panelOpen, setPanelOpen] = useState(true);
  const [outlineOpen, setOutlineOpen] = useState(false);

  const completedIds = user.completedIds;
  const points = user.points;
  const streak = user.streak;

  const current = flatItems[currentIndex];
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < flatItems.length - 1;
  const isCurrentCompleted = completedIds.includes(current.item.id);

  const markComplete = (id: string, rewardPoints: number) => {
    completeCourseItem(id, rewardPoints);
  };

  const handleGotIt = () => {
    if (current.item.type === "lesson") {
      markComplete(current.item.id, current.item.points);
    }
    if (hasNext) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const jumpToItemId = (id: string) => {
    const idx = flatItems.findIndex((entry) => entry.item.id === id);
    if (idx !== -1) {
      setCurrentIndex(idx);
      setOutlineOpen(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-[#F5F7FA] text-[#05192D] dark:bg-[#0B0F19] dark:text-slate-100">
      {/* Top Bar */}
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 dark:border-slate-800 dark:bg-[#111827] sm:px-5">
        {/* Left: Logo + Breadcrumb */}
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
              className="text-[#64748B] transition hover:text-[#05192D] dark:text-slate-400 dark:hover:text-white"
            >
              Dashboard
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
            <Link
              href="/courses"
              className="text-[#64748B] transition hover:text-[#05192D] dark:text-slate-400 dark:hover:text-white"
            >
              Courses
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
            <span className="truncate font-bold text-[#05192D] dark:text-white">
              {course.title}
            </span>
          </div>
          <span className="truncate font-bold text-[#05192D] dark:text-white sm:hidden">
            {course.title}
          </span>
        </div>

        {/* Center: Prev / Course Outline / Next */}
        <div className="inline-flex shrink-0 items-center overflow-hidden rounded-[6px] border border-[#CBD5E1] bg-white dark:border-slate-700 dark:bg-slate-900">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => hasPrev && setCurrentIndex((prev) => prev - 1)}
            aria-label="Previous lesson"
            className="flex h-8 w-8 items-center justify-center border-r border-[#CBD5E1] text-[#05192D] transition hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-35 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setOutlineOpen((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 px-3 text-[12.5px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Menu className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Course Outline</span>
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => hasNext && setCurrentIndex((prev) => prev + 1)}
            aria-label="Next lesson"
            className="flex h-8 w-8 items-center justify-center border-l border-[#CBD5E1] text-[#05192D] transition hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-35 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right: STRICTLY Points & Streak only */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF0F7] px-3 py-1 text-[12.5px] font-bold text-[#05192D] dark:bg-slate-800 dark:text-white tabular-nums">
            <Trophy className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
            <span>{points}</span>
            <span className="hidden text-[11.5px] font-medium text-[#64748B] dark:text-slate-400 sm:inline">
              pts
            </span>
          </div>
          <div className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E4] px-2.5 py-1 text-[12.5px] font-bold text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300 tabular-nums">
            <Flame className="h-3.5 w-3.5 fill-current" />
            <span>{streak}d</span>
          </div>
        </div>
      </header>

      {/* Course Outline Overlay Drawer */}
      {outlineOpen && (
        <div className="fixed inset-0 z-40 flex items-start justify-center bg-[#05192D]/35 pt-16 backdrop-blur-[1px]">
          <div className="mx-4 flex max-h-[75vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl dark:border-slate-700 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5 dark:border-slate-800">
              <div>
                <h2 className="font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                  Course Outline
                </h2>
                <p className="text-[12px] text-[#64748B] dark:text-slate-400 tabular-nums">
                  {completedIds.length}/{flatItems.length} completed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOutlineOpen(false)}
                aria-label="Close outline"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-5">
              {course.chapters.map((chapter) => (
                <div key={chapter.id} className="space-y-1.5">
                  <p className="px-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#64748B] dark:text-slate-400">
                    Chapter {chapter.number}: {chapter.title}
                  </p>
                  {chapter.items.map((item) => {
                    const active = item.id === current.item.id;
                    const done = completedIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => jumpToItemId(item.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition cursor-pointer ${
                          active
                            ? "bg-[#EFF6FF] font-semibold text-[#05192D] dark:bg-emerald-500/15 dark:text-white"
                            : "text-[#334155] hover:bg-[#F8FAFC] dark:text-slate-300 dark:hover:bg-slate-800/70"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                          ) : item.type === "quiz" ? (
                            <HelpCircle className="h-4 w-4 shrink-0 text-[#584BC6] dark:text-indigo-400" />
                          ) : (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#CBD5E1] dark:bg-slate-600" />
                          )}
                          <span className="truncate">{item.title}</span>
                        </span>
                        <span className="shrink-0 text-[11px] font-medium text-[#64748B] dark:text-slate-400 tabular-nums">
                          +{item.points}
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

      {/* Main Content Area */}
      <main className="mx-auto flex min-h-0 w-full max-w-[1360px] flex-1 gap-5 overflow-hidden px-4 py-5 sm:px-6">
        {/* Left Chapter Panel (No Transcript / Summary tabs) */}
        {panelOpen && (
          <aside className="hidden w-[290px] shrink-0 flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(5,25,45,0.03)] dark:border-slate-800 dark:bg-[#111827] lg:flex">
            <div className="flex items-center justify-between border-b border-[#EDF2F7] px-4 py-3 dark:border-slate-800">
              <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#05192D] dark:text-white">
                Chapters
              </span>
              <span className="text-[11.5px] font-semibold text-[#64748B] dark:text-slate-400 tabular-nums">
                {completedIds.length}/{flatItems.length} done
              </span>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
              {course.chapters.map((chapter) => (
                <div key={chapter.id} className="space-y-1.5">
                  <div className="px-2">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#64748B] dark:text-slate-400">
                      Chapter {chapter.number}
                    </p>
                    <p className="text-[13px] font-bold leading-snug text-[#05192D] dark:text-slate-100">
                      {chapter.title}
                    </p>
                  </div>

                  <div className="space-y-1 pt-0.5">
                    {chapter.items.map((item, idx) => {
                      const active = item.id === current.item.id;
                      const done = completedIds.includes(item.id);
                      const isQuiz = item.type === "quiz";
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => jumpToItemId(item.id)}
                          className={`relative flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition cursor-pointer ${
                            active
                              ? "bg-[#F1F5F9] text-[#05192D] dark:bg-slate-800 dark:text-white"
                              : "text-[#475569] hover:bg-[#F8FAFC] dark:text-slate-400 dark:hover:bg-slate-800/50"
                          }`}
                        >
                          {active && (
                            <span
                              className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-[#2563EB] dark:bg-[#03EF62]"
                              aria-hidden="true"
                            />
                          )}
                          <span className="mt-0.5 shrink-0">
                            {done ? (
                              <CheckCircle2 className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
                            ) : isQuiz ? (
                              <HelpCircle className="h-4 w-4 text-[#584BC6] dark:text-indigo-400" />
                            ) : (
                              <span
                                className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                                  active
                                    ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                                    : "bg-[#E2E8F0] text-[#475569] dark:bg-slate-700 dark:text-slate-300"
                                }`}
                              >
                                {idx + 1}
                              </span>
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-semibold leading-snug">
                              {item.title}
                            </span>
                            <span className="mt-0.5 inline-block text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                              {isQuiz ? "Quiz" : "Lesson"} · +{item.points} pts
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

        {/* Right Main Content Reader / Quiz Area */}
        <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_3px_rgba(5,25,45,0.04)] dark:border-slate-800 dark:bg-[#111827] sm:p-9">
            {current.item.type === "lesson" ? (
              <article className="mx-auto max-w-2xl space-y-6">
                <div className="border-b border-[#EDF2F7] pb-5 dark:border-slate-800">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
                    Chapter {current.chapter.number} · Lesson{" "}
                    {current.indexInChapter + 1}
                  </p>
                  <h1 className="mt-1.5 font-headline text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[30px]">
                    {current.item.title}
                  </h1>
                </div>

                <div className="space-y-4 text-[15px] leading-[1.72] text-[#334155] dark:text-slate-300">
                  {current.item.paragraphs.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                </div>

                {current.item.sampleTable && (
                  <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-slate-700">
                    <table className="w-full border-collapse text-left text-[13px]">
                      <thead className="bg-[#F8FAFC] text-[#475569] dark:bg-slate-800/80 dark:text-slate-300">
                        <tr>
                          {current.item.sampleTable.headers.map((header) => (
                            <th
                              key={header}
                              className="border-b border-[#E2E8F0] px-4 py-2.5 font-semibold dark:border-slate-700"
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
                        {current.item.sampleTable.rows.map((row, rowIdx) => (
                          <tr
                            key={rowIdx}
                            className="bg-white dark:bg-[#111827]"
                          >
                            {row.map((cell, cellIdx) => (
                              <td
                                key={cellIdx}
                                className="px-4 py-2.5 text-[#15243B] tabular-nums dark:text-slate-200"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {current.item.formula && (
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#05192D] p-4 text-white dark:border-slate-700">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#94A3B8]">
                      {current.item.formula.label}
                    </p>
                    <code className="mt-2 block overflow-x-auto font-mono text-[13.5px] font-medium text-[#03EF62]">
                      {current.item.formula.code}
                    </code>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-[#CBD5E1]">
                      {current.item.formula.note}
                    </p>
                  </div>
                )}

                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-slate-900/60">
                  <h2 className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#05192D] dark:text-white">
                    Key Takeaways
                  </h2>
                  <ul className="mt-3 space-y-2 text-[14px] leading-[1.55] text-[#334155] dark:text-slate-300">
                    {current.item.takeaways.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {current.item.tip && (
                  <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-[#E3F9F1] px-4 py-3.5 text-[13.5px] leading-[1.55] text-[#053B2C] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                    <p>
                      <span className="font-bold">Pro tip: </span>
                      {current.item.tip}
                    </p>
                  </div>
                )}
              </article>
            ) : (
              <QuizView
                key={current.item.id}
                quiz={current.item}
                chapterNumber={current.chapter.number}
                isCompleted={isCurrentCompleted}
                onPassQuiz={(pts) => markComplete(current.item.id, pts)}
                onContinue={() =>
                  hasNext && setCurrentIndex((prev) => prev + 1)
                }
                hasNext={hasNext}
              />
            )}
          </div>

          {/* Bottom Action Row */}
          <div className="mt-3 flex shrink-0 items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPanelOpen((v) => !v)}
              className="hidden items-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800 lg:inline-flex cursor-pointer"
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
              className="inline-flex items-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
              Chapters
            </button>

            {current.item.type === "lesson" && (
              <button
                type="button"
                onClick={handleGotIt}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-5 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer"
              >
                {isCurrentCompleted ? "Next" : "Got It!"}
                {hasNext && <ArrowRight className="h-4 w-4" />}
              </button>
            )}
          </div>
        </section>
      </main>

      {/* Bottom Thin Segmented Chapter Progress Bar */}
      <footer className="flex h-9 shrink-0 items-center justify-center border-t border-[#E2E8F0] bg-white px-4 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex w-full max-w-xs items-center gap-2">
          {current.chapter.items.map((item) => {
            const done = completedIds.includes(item.id);
            const active = item.id === current.item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToItemId(item.id)}
                aria-label={`Go to ${item.title}`}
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
