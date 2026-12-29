"use client";

import React, { useState } from "react";
import { BookOpen, HelpCircle, Plus, Trash2, X } from "lucide-react";
import type { CourseData } from "@/data/courses";
import { useContent } from "@/components/providers/content-provider";
import { Input } from "@/components/ui/input";

interface ChapterManagerModalProps {
  course: CourseData | null;
  onClose: () => void;
}

export function ChapterManagerModal({
  course,
  onClose,
}: ChapterManagerModalProps) {
  const { addChapter, addLesson, addQuiz, deleteChapterItem } = useContent();

  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [selectedChapterId, setSelectedChapterId] = useState("");
  const [itemMode, setItemMode] = useState<"lesson" | "quiz">("lesson");

  // Lesson fields
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonContent, setLessonContent] = useState("");
  const [lessonPoints, setLessonPoints] = useState(20);

  // Quiz fields
  const [quizTitle, setQuizTitle] = useState("");
  const [quizQuestion, setQuizQuestion] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState("");

  if (!course) return null;

  const activeChapterId =
    course.chapters.find((c) => c.id === selectedChapterId)?.id ??
    course.chapters[0]?.id ??
    "";

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterTitle.trim()) return;
    addChapter(course.id, newChapterTitle);
    setNewChapterTitle("");
  };

  const handleAddLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChapterId || !lessonTitle.trim() || !lessonContent.trim())
      return;
    addLesson(course.id, activeChapterId, {
      title: lessonTitle,
      content: lessonContent,
      points: Number(lessonPoints) || 20,
    });
    setLessonTitle("");
    setLessonContent("");
  };

  const handleAddQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !activeChapterId ||
      !quizTitle.trim() ||
      !quizQuestion.trim() ||
      !optA.trim() ||
      !optB.trim()
    )
      return;
    addQuiz(course.id, activeChapterId, {
      title: quizTitle,
      question: quizQuestion,
      options: [optA, optB],
      correctIndex,
      explanation: explanation.trim() || "Great job checking the concept!",
      points: 50,
    });
    setQuizTitle("");
    setQuizQuestion("");
    setOptA("");
    setOptB("");
    setExplanation("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05192D]/45 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl dark:border-slate-700 dark:bg-[#111827]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EDF2F7] px-6 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
              Manage Content
            </p>
            <h2 className="truncate font-headline text-[18px] font-bold text-[#05192D] dark:text-white">
              {course.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close manager"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-6 md:grid-cols-12">
          {/* Left: Existing Chapters & Items */}
          <div className="space-y-4 md:col-span-6">
            <form onSubmit={handleAddChapter} className="flex gap-2">
              <Input
                value={newChapterTitle}
                onChange={(e) => setNewChapterTitle(e.target.value)}
                placeholder="New chapter title..."
                className="h-9 text-[13px]"
              />
              <button
                type="submit"
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[6px] bg-[#05192D] px-3 text-[12px] font-semibold text-white transition hover:bg-[#102A43] dark:bg-[#03EF62] dark:text-[#05192D] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Chapter
              </button>
            </form>

            <div className="space-y-3">
              {course.chapters.map((chapter) => (
                <div
                  key={chapter.id}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                    Chapter {chapter.number}
                  </p>
                  <p className="text-[13.5px] font-bold text-[#05192D] dark:text-white">
                    {chapter.title}
                  </p>

                  {chapter.items.length === 0 ? (
                    <p className="mt-2 text-[12px] text-[#64748B] dark:text-slate-400">
                      No lessons or quizzes yet.
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-1.5">
                      {chapter.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 py-2 text-[12.5px] dark:border-slate-700 dark:bg-[#111827]"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {item.type === "quiz" ? (
                              <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[#584BC6] dark:text-indigo-400" />
                            ) : (
                              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                            )}
                            <span className="truncate font-medium text-[#05192D] dark:text-slate-100">
                              {item.title}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteChapterItem(course.id, chapter.id, item.id)
                            }
                            aria-label={`Delete ${item.title}`}
                            className="shrink-0 rounded p-1 text-[#94A3B8] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right: Add Lesson / Quiz Form */}
          <div className="space-y-4 md:col-span-6">
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
                Target Chapter
              </label>
              <select
                value={activeChapterId}
                onChange={(e) => setSelectedChapterId(e.target.value)}
                className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium text-[#05192D] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {course.chapters.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>
                    Chapter {chapter.number}: {chapter.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setItemMode("lesson")}
                className={`flex-1 rounded-[6px] py-1.5 text-[12.5px] font-semibold transition cursor-pointer ${
                  itemMode === "lesson"
                    ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                    : "bg-[#E8ECEF] text-[#05192D] dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                + Add Lesson
              </button>
              <button
                type="button"
                onClick={() => setItemMode("quiz")}
                className={`flex-1 rounded-[6px] py-1.5 text-[12.5px] font-semibold transition cursor-pointer ${
                  itemMode === "quiz"
                    ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                    : "bg-[#E8ECEF] text-[#05192D] dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                + Add Quiz
              </button>
            </div>

            {itemMode === "lesson" ? (
              <form
                onSubmit={handleAddLesson}
                className="space-y-3 rounded-lg border border-[#E2E8F0] p-4 dark:border-slate-800"
              >
                <div className="space-y-1">
                  <label className="text-[12px] font-semibold">
                    Lesson Title
                  </label>
                  <Input
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    placeholder="e.g. Working with XLOOKUP"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] font-semibold">
                    Lesson Content
                  </label>
                  <textarea
                    value={lessonContent}
                    onChange={(e) => setLessonContent(e.target.value)}
                    rows={4}
                    required
                    placeholder="Write the lesson paragraphs..."
                    className="w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#05192D] outline-none placeholder:text-[#94A3B8] focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] font-semibold">Points</label>
                  <Input
                    type="number"
                    min={5}
                    max={200}
                    value={lessonPoints}
                    onChange={(e) => setLessonPoints(Number(e.target.value))}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-[6px] bg-[#03EF62] py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer"
                >
                  Save Lesson
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleAddQuiz}
                className="space-y-3 rounded-lg border border-[#E2E8F0] p-4 dark:border-slate-800"
              >
                <div className="space-y-1">
                  <label className="text-[12px] font-semibold">Quiz Title</label>
                  <Input
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    placeholder="e.g. Chapter Quiz"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] font-semibold">Question</label>
                  <Input
                    value={quizQuestion}
                    onChange={(e) => setQuizQuestion(e.target.value)}
                    placeholder="Enter question text"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-semibold">
                      Option A
                    </label>
                    <Input
                      value={optA}
                      onChange={(e) => setOptA(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-semibold">
                      Option B
                    </label>
                    <Input
                      value={optB}
                      onChange={(e) => setOptB(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] font-semibold">
                    Correct Option
                  </label>
                  <select
                    value={correctIndex}
                    onChange={(e) => setCorrectIndex(Number(e.target.value))}
                    className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value={0}>Option A</option>
                    <option value={1}>Option B</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] font-semibold">
                    Explanation
                  </label>
                  <Input
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Why is this option correct?"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-[6px] bg-[#03EF62] py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer"
                >
                  Save Quiz
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
