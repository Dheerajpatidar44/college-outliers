"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  HelpCircle,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { api } from "@/lib/api";
import type {
  CourseDayDetailDto,
  CourseDetailDto,
  LessonSection,
} from "@/types/course";
import { InlineLessonEditor } from "@/components/content-manager/inline-lesson-editor";
import {
  InlineQuizEditor,
  type EditableQuestion,
} from "@/components/content-manager/inline-quiz-editor";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sectionsToHtml(sections: LessonSection[]): string {
  return sections
    .map((s) => {
      if (s.type === "heading") return `<h2>${escapeHtml(s.title)}</h2>`;
      if (s.type === "paragraph") return `<p>${escapeHtml(s.text)}</p>`;
      if (s.type === "bullets") {
        const h = s.title ? `<h3>${escapeHtml(s.title)}</h3>` : "";
        return `${h}<ul>${s.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
      }
      if (s.type === "numbered") {
        const h = s.title ? `<h3>${escapeHtml(s.title)}</h3>` : "";
        return `${h}<ol>${s.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ol>`;
      }
      return `<blockquote><p><strong>${escapeHtml(s.label)}:</strong> ${escapeHtml(s.text)}</p></blockquote>`;
    })
    .join("\n");
}

function getLessonHtml(day: CourseDayDetailDto): string {
  const lesson = day.lessons[0];
  if (!lesson) return "";
  if (lesson.content_html?.trim()) return lesson.content_html;
  if (lesson.sections_json?.length) return sectionsToHtml(lesson.sections_json);
  return "";
}

export default function CourseDayStudioPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params.courseId;

  const [course, setCourse] = useState<CourseDetailDto | null>(null);
  const [selectedDayId, setSelectedDayId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"notes" | "quiz">("notes");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Draft state for currently selected Day
  const [dayTitle, setDayTitle] = useState("");
  const [notesHtml, setNotesHtml] = useState("");
  const [notesPoints, setNotesPoints] = useState(20);
  const [quizTitle, setQuizTitle] = useState("");
  const [quizPoints, setQuizPoints] = useState(50);
  const [quizQuestions, setQuizQuestions] = useState<EditableQuestion[]>([]);

  const hydrateDayDraft = useCallback((day: CourseDayDetailDto | undefined) => {
    if (!day) return;
    setDayTitle(day.title);
    setNotesHtml(getLessonHtml(day));
    setNotesPoints(day.lessons[0]?.points ?? 20);

    const quiz = day.quizzes[0];
    setQuizTitle(quiz?.title ?? `Day ${day.day_number} Quiz`);
    setQuizPoints(quiz?.points ?? 50);
    setQuizQuestions(
      quiz
        ? quiz.questions.map((q) => ({
            question_text: q.question_text,
            options_json: [...q.options_json],
            correct_index: q.correct_index,
            explanation: q.explanation ?? "",
          }))
        : []
    );
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const loadCourse = useCallback(
    async (keepDayId?: string) => {
      if (!courseId) return;
      setLoading(true);
      setError(null);
      try {
        const data = await api.getCourse(courseId);
        setCourse(data);
        const targetId =
          (keepDayId && data.days.some((d) => d.id === keepDayId) && keepDayId) ||
          (selectedDayId && data.days.some((d) => d.id === selectedDayId) && selectedDayId) ||
          data.days[0]?.id ||
          "";
        setSelectedDayId(targetId);
        hydrateDayDraft(data.days.find((d) => d.id === targetId));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load course");
      } finally {
        setLoading(false);
      }
    },
    [courseId, selectedDayId, hydrateDayDraft]
  );

  useEffect(() => {
    void loadCourse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const selectedDay = course?.days.find((d) => d.id === selectedDayId) ?? null;

  const handleSelectDay = (day: CourseDayDetailDto) => {
    setSelectedDayId(day.id);
    hydrateDayDraft(day);
    setError(null);
  };

  const handleAddDay = async () => {
    if (!course) return;
    setError(null);
    const nextNum =
      course.days.reduce((max, d) => Math.max(max, d.day_number), 0) + 1;
    try {
      const created = await api.createDay(course.id, {
        day_number: nextNum,
        title: `Day ${nextNum}`,
        status: "draft",
      });
      await loadCourse(created.id);
      flashNotice(`Added Day ${nextNum}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add day");
    }
  };

  const handleUploadFile = async (
    slot: "handout" | "quiz",
    fileList: FileList | null
  ) => {
    if (!fileList || fileList.length === 0 || !course || !selectedDay) return;
    setUploading(true);
    setError(null);
    try {
      await api.uploadMaterial(course.id, {
        file: fileList[0],
        slot,
        dayId: selectedDay.id,
        autoParse: true,
      });
      await loadCourse(selectedDay.id);
      setActiveTab(slot === "quiz" ? "quiz" : "notes");
      flashNotice(
        slot === "handout"
          ? "Notes imported into editor!"
          : "Quiz questions extracted!"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveDay = async (publishNow: boolean) => {
    if (!course || !selectedDay) return;
    setSaving(true);
    setError(null);
    try {
      const cleanTitle = dayTitle.trim() || `Day ${selectedDay.day_number}`;
      // 1. Update Day title & status
      await api.updateDay(selectedDay.id, {
        title: cleanTitle,
        ...(publishNow ? { status: "published" } : {}),
      });

      // 2. Save active tab content cleanly
      if (activeTab === "notes") {
        await api.upsertDayLesson(selectedDay.id, {
          title: cleanTitle,
          points: Number(notesPoints) || 20,
          content_html: notesHtml || "<p></p>",
        });
      } else if (selectedDay.quizzes[0] && quizQuestions.length > 0) {
        await api.updateQuiz(selectedDay.quizzes[0].id, {
          title: quizTitle.trim() || `Day ${selectedDay.day_number} Quiz`,
          points: Number(quizPoints) || 50,
          questions: quizQuestions,
        });
      }

      // 3. Auto-publish course when publishing a day so student sees it immediately!
      if (publishNow && course.status !== "published") {
        await api.updateCourse(course.id, { status: "published" });
      }

      await loadCourse(selectedDay.id);
      flashNotice(
        publishNow
          ? `Day ${selectedDay.day_number} saved & live for students!`
          : `Day ${selectedDay.day_number} draft saved.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuiz = async () => {
    if (!selectedDay?.quizzes[0]) return;
    try {
      await api.deleteQuiz(selectedDay.quizzes[0].id);
      await loadCourse(selectedDay.id);
      flashNotice("Quiz removed");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove quiz");
    }
  };

  if (loading && !course) {
    return (
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center text-[13px] text-[#64748B] dark:border-slate-800 dark:bg-[#111827]">
        Loading Content Studio...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="space-y-4">
        <Link
          href="/content-manager/courses"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#05192D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Courses
        </Link>
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-[13.5px] text-rose-800">
          {error || "Course not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Slim Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3.5 dark:border-slate-800">
        <div className="min-w-0">
          <Link
            href="/content-manager/courses"
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#64748B] hover:text-[#05192D] dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Courses
          </Link>
          <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
            <h1 className="truncate font-headline text-[20px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[22px]">
              {course.title}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                course.status === "published"
                  ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                  : "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
              }`}
            >
              {course.status === "published" ? "Live" : "Draft"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {course.status === "published" && (
            <Link
              href={`/courses/${course.slug}`}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#05192D] hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Student View
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-[#E3F9F1] px-4 py-2.5 text-[13px] font-semibold text-[#053B2C] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-[#03EF62]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 2-Column Workspace */}
      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        {/* Left Slim Day Rail */}
        <aside className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-2.5 dark:border-slate-800 dark:bg-[#111827] lg:sticky lg:top-20 lg:max-h-[calc(100vh-120px)]">
          <p className="px-2.5 pb-2 pt-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
            Days ({course.days.length})
          </p>

          <div className="flex gap-1.5 overflow-x-auto pb-2 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0">
            {course.days.map((day) => {
              const active = day.id === selectedDayId;
              const hasContent = day.lessons.length > 0 || day.quizzes.length > 0;
              const dotClass =
                day.status === "published"
                  ? "bg-[#03EF62]"
                  : hasContent
                    ? "bg-amber-400"
                    : "bg-[#CBD5E1] dark:bg-slate-600";

              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] transition cursor-pointer lg:w-full ${
                    active
                      ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                      : "text-[#334155] hover:bg-[#F1F5F9] dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    Day {day.day_number}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAddDay}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-dashed border-[#CBD5E1] py-2 text-[12.5px] font-semibold text-[#475569] transition hover:border-[#05192D] hover:text-[#05192D] dark:border-slate-700 dark:text-slate-300 dark:hover:border-[#03EF62] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Day
          </button>
        </aside>

        {/* Right Full Workspace for Selected Day */}
        {!selectedDay ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center dark:border-slate-700 dark:bg-[#111827]">
            <p className="font-headline text-[16px] font-bold">
              No days yet
            </p>
            <button
              type="button"
              onClick={handleAddDay}
              className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create Day 1
            </button>
          </div>
        ) : (
          <section className="min-w-0 space-y-4">
            {/* Selected Day Top Action Bar */}
            <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#05192D] text-[12.5px] font-bold text-[#03EF62]">
                  {selectedDay.day_number}
                </span>
                <input
                  value={dayTitle}
                  onChange={(e) => setDayTitle(e.target.value)}
                  placeholder={`Day ${selectedDay.day_number} title`}
                  className="w-full min-w-0 bg-transparent font-headline text-[17px] font-bold text-[#05192D] outline-none placeholder:text-[#94A3B8] dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    selectedDay.status === "published"
                      ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                      : "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
                  }`}
                >
                  {selectedDay.status === "published" ? "Live" : "Draft"}
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveDay(false)}
                  className="rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#05192D] hover:bg-[#F1F5F9] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveDay(true)}
                  className="rounded-[6px] bg-[#03EF62] px-4 py-1.5 text-[12.5px] font-bold text-[#05192D] hover:bg-[#02D958] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save & Publish"}
                </button>
              </div>
            </div>

            {/* 2 Simple Tabs + Inline Upload Button */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-lg bg-[#E8ECEF] p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab("notes")}
                  className={`inline-flex items-center gap-1.5 rounded-[6px] px-4 py-1.5 text-[13px] font-semibold transition cursor-pointer ${
                    activeTab === "notes"
                      ? "bg-white text-[#05192D] shadow-sm dark:bg-[#111827] dark:text-white"
                      : "text-[#475569] hover:text-[#05192D] dark:text-slate-300"
                  }`}
                >
                  <FileText className="h-4 w-4" />
                  Notes
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("quiz")}
                  className={`inline-flex items-center gap-1.5 rounded-[6px] px-4 py-1.5 text-[13px] font-semibold transition cursor-pointer ${
                    activeTab === "quiz"
                      ? "bg-white text-[#05192D] shadow-sm dark:bg-[#111827] dark:text-white"
                      : "text-[#475569] hover:text-[#05192D] dark:text-slate-300"
                  }`}
                >
                  <HelpCircle className="h-4 w-4" />
                  Quiz
                  {selectedDay.quizzes.length > 0 && (
                    <span className="ml-0.5 rounded-full bg-[#E3F9F1] px-1.5 text-[10.5px] font-bold text-[#053B2C]">
                      {selectedDay.quizzes[0].questions.length}
                    </span>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2">
                {activeTab === "notes" ? (
                  <label className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#05192D] bg-white px-3.5 py-1.5 text-[12.5px] font-bold text-[#05192D] transition hover:bg-[#05192D] hover:text-white dark:border-[#03EF62] dark:bg-slate-900 dark:text-[#03EF62] cursor-pointer">
                    {uploading ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="h-3.5 w-3.5" />
                    )}
                    {uploading ? "Importing..." : "Upload .docx"}
                    <input
                      type="file"
                      accept=".docx,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        void handleUploadFile("handout", e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                ) : (
                  <>
                    <label className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#05192D] bg-white px-3.5 py-1.5 text-[12.5px] font-bold text-[#05192D] transition hover:bg-[#05192D] hover:text-white dark:border-[#03EF62] dark:bg-slate-900 dark:text-[#03EF62] cursor-pointer">
                      {uploading ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="h-3.5 w-3.5" />
                      )}
                      {uploading ? "Extracting..." : "Upload Quiz .docx / .pdf"}
                      <input
                        type="file"
                        accept=".docx,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          void handleUploadFile("quiz", e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {selectedDay.quizzes.length > 0 && (
                      <button
                        type="button"
                        onClick={handleDeleteQuiz}
                        className="inline-flex items-center gap-1 rounded-[6px] border border-rose-200 px-3 py-1.5 text-[12px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Active Tab Body */}
            {activeTab === "notes" ? (
              <div className="space-y-2.5">
                <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                  Tip: Upload a <strong>Word (.docx)</strong> file so tables,
                  headings, bold text, and lists appear identically to the
                  original. Students see this exact read-only view with no PDF
                  download button.
                </p>
                <InlineLessonEditor
                  key={`${selectedDay.id}-${selectedDay.lessons[0]?.updated_at ?? "empty"}`}
                  initialHtml={notesHtml}
                  onChange={setNotesHtml}
                />
              </div>
            ) : selectedDay.quizzes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-slate-700 dark:bg-[#111827]">
                <HelpCircle className="mx-auto h-9 w-9 text-[#94A3B8]" />
                <p className="mt-3 font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                  No quiz for Day {selectedDay.day_number}
                </p>
                <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
                  Click <strong>Upload Quiz .docx / .pdf</strong> above to
                  auto-extract MCQs right here.
                </p>
              </div>
            ) : (
              <InlineQuizEditor
                title={quizTitle}
                points={quizPoints}
                questions={quizQuestions}
                onTitleChange={setQuizTitle}
                onPointsChange={setQuizPoints}
                onQuestionsChange={setQuizQuestions}
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
