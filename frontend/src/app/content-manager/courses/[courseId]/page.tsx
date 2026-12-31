"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  HelpCircle,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import type {
  CourseDayDetailDto,
  CourseDetailDto,
  LessonDto,
  LessonSection,
  QuizDto,
} from "@/types/course";
import { motion } from "motion/react";
import { TAB_SPRING } from "@/lib/motion";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { StudioSkeleton } from "@/components/ui/skeletons";
import { InlineLessonEditor } from "@/components/content-manager/inline-lesson-editor";
import { ClassTestsTab } from "@/components/content-manager/class-tests-tab";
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

function getLessonHtml(lesson: LessonDto | undefined): string {
  if (!lesson) return "";
  if (lesson.content_html?.trim()) return lesson.content_html;
  if (lesson.sections_json?.length) return sectionsToHtml(lesson.sections_json);
  return "";
}

function mapQuizQuestions(quiz: QuizDto | undefined): EditableQuestion[] {
  if (!quiz) return [];
  return quiz.questions.map((q) => ({
    question_text: q.question_text,
    options_json: [...q.options_json],
    correct_index: q.correct_index,
    explanation: q.explanation ?? "",
  }));
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type SaveState = "idle" | "saving" | "saved" | "error";

export default function CourseDayStudioPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params.courseId;
  const { toast, confirm } = useUiFeedback();

  const [course, setCourse] = useState<CourseDetailDto | null>(null);
  const [selectedDayId, setSelectedDayId] = useState("");
  const [activeTab, setActiveTab] = useState<"notes" | "quiz" | "practice" | "tests">("notes");
  const [selectedLessonId, setSelectedLessonId] = useState("");
  const [selectedQuizId, setSelectedQuizId] = useState("");
  const [autoPublish, setAutoPublish] = useState(true);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);

  // Editable draft fields
  const [dayTitle, setDayTitle] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [notesHtml, setNotesHtml] = useState("");
  const [notesPoints, setNotesPoints] = useState(20);
  const [quizTitle, setQuizTitle] = useState("");
  const [quizPoints, setQuizPoints] = useState(50);
  const [quizQuestions, setQuizQuestions] = useState<EditableQuestion[]>([]);

  const skipAutoSaveRef = useRef(true);
  const saveTimerRef = useRef<number | null>(null);
  const lastNotesSnapshotRef = useRef("");
  const lastQuizSnapshotRef = useRef("");

  const hydrateDay = useCallback(
    (day: CourseDayDetailDto | undefined, preferredLessonId?: string, preferredQuizId?: string) => {
      skipAutoSaveRef.current = true;
      if (!day) {
        setDayTitle("");
        setSelectedLessonId("");
        setSelectedQuizId("");
        setLessonTitle("");
        setNotesHtml("");
        setQuizTitle("");
        setQuizQuestions([]);
        lastNotesSnapshotRef.current = "";
        lastQuizSnapshotRef.current = "";
        return;
      }

      setDayTitle(day.title);

      const lesson =
        (preferredLessonId && day.lessons.find((l) => l.id === preferredLessonId)) ||
        day.lessons[0];
      const nextLessonTitle = lesson?.title ?? day.title;
      const nextNotesHtml = getLessonHtml(lesson);
      const nextNotesPoints = lesson?.points ?? 20;
      setSelectedLessonId(lesson?.id ?? "");
      setLessonTitle(nextLessonTitle);
      setNotesHtml(nextNotesHtml);
      setNotesPoints(nextNotesPoints);
      lastNotesSnapshotRef.current = JSON.stringify({
        dayId: day.id,
        lessonId: lesson?.id ?? "",
        dayTitle: day.title,
        lessonTitle: nextLessonTitle,
        notesPoints: nextNotesPoints,
        notesHtml: nextNotesHtml,
      });

      const quiz =
        (preferredQuizId && day.quizzes.find((q) => q.id === preferredQuizId)) ||
        day.quizzes[0];
      const nextQuizTitle = quiz?.title ?? `Day ${day.day_number} Quiz`;
      const nextQuizPoints = quiz?.points ?? 50;
      const nextQuestions = mapQuizQuestions(quiz);
      setSelectedQuizId(quiz?.id ?? "");
      setQuizTitle(nextQuizTitle);
      setQuizPoints(nextQuizPoints);
      setQuizQuestions(nextQuestions);
      lastQuizSnapshotRef.current = JSON.stringify({
        dayId: day.id,
        quizId: quiz?.id ?? "",
        quizTitle: nextQuizTitle,
        quizPoints: nextQuizPoints,
        questions: nextQuestions,
      });
      setSaveState("idle");

      window.setTimeout(() => {
        skipAutoSaveRef.current = false;
      }, 120);
    },
    []
  );

  // Initial load
  useEffect(() => {
    if (!courseId) return;
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getCourse(courseId)
      .then((data) => {
        if (!active) return;
        setCourse(data);
        const firstDay = data.days[0];
        setSelectedDayId(firstDay?.id ?? "");
        hydrateDay(firstDay);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load course");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId, hydrateDay]);

  const selectedDay = course?.days.find((d) => d.id === selectedDayId) ?? null;
  const activeLesson =
    selectedDay?.lessons.find((l) => l.id === selectedLessonId) ??
    selectedDay?.lessons[0] ??
    null;
  const activeQuiz =
    selectedDay?.quizzes.find((q) => q.id === selectedQuizId) ??
    selectedDay?.quizzes[0] ??
    null;
  const practiceFiles =
    selectedDay?.materials.filter((m) => m.slot === "practice") ?? [];

  // Patch just ONE Day inside React state (no full 16-day reload!)
  const patchDayInState = useCallback(
    (updatedDay: CourseDayDetailDto, alsoPublishCourse?: boolean) => {
      setCourse((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: alsoPublishCourse ? "published" : prev.status,
          days: prev.days.map((d) => (d.id === updatedDay.id ? updatedDay : d)),
        };
      });
    },
    []
  );

  const activeLessonId = activeLesson?.id ?? "";
  const activeQuizId = activeQuiz?.id ?? "";
  const currentDayNumber = selectedDay?.day_number ?? 1;
  const currentDayServerTitle = selectedDay?.title ?? "";

  // Debounced auto-save for Notes & Day title (primitive deps + snapshot diff = zero loops)
  useEffect(() => {
    if (skipAutoSaveRef.current || !selectedDayId || activeTab !== "notes") return;
    if (!activeLessonId && !notesHtml.trim()) return;

    const snapshot = JSON.stringify({
      dayId: selectedDayId,
      lessonId: activeLessonId,
      dayTitle,
      lessonTitle,
      notesPoints,
      notesHtml,
    });
    if (snapshot === lastNotesSnapshotRef.current) return;

    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    setSaveState("saving");

    saveTimerRef.current = window.setTimeout(async () => {
      try {
        const cleanDayTitle = dayTitle.trim() || `Day ${currentDayNumber}`;
        if (cleanDayTitle !== currentDayServerTitle) {
          await api.updateDay(selectedDayId, { title: cleanDayTitle });
        }

        if (activeLessonId) {
          const safePoints = Math.min(
            10000,
            Math.max(
              0,
              Number.isFinite(Number(notesPoints))
                ? Math.round(Number(notesPoints))
                : 0
            )
          );
          const saved = await api.updateLesson(activeLessonId, {
            title: lessonTitle.trim() || cleanDayTitle,
            points: safePoints,
            content_html: notesHtml || "<p></p>",
          });
          lastNotesSnapshotRef.current = snapshot;
          setCourse((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              days: prev.days.map((d) =>
                d.id !== selectedDayId
                  ? d
                  : {
                      ...d,
                      title: cleanDayTitle,
                      lessons: d.lessons.map((l) => (l.id === saved.id ? saved : l)),
                    }
              ),
            };
          });
        } else {
          lastNotesSnapshotRef.current = snapshot;
        }
        setSaveState("saved");
      } catch (err) {
        setSaveState("error");
        setError(err instanceof Error ? err.message : "Auto-save failed");
      }
    }, 1000);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [
    dayTitle,
    lessonTitle,
    notesHtml,
    notesPoints,
    activeTab,
    selectedDayId,
    activeLessonId,
    currentDayNumber,
    currentDayServerTitle,
  ]);

  // Debounced auto-save for Quiz (primitive deps + snapshot diff + valid question check)
  useEffect(() => {
    if (skipAutoSaveRef.current || !selectedDayId || activeTab !== "quiz" || !activeQuizId) {
      return;
    }

    const snapshot = JSON.stringify({
      dayId: selectedDayId,
      quizId: activeQuizId,
      quizTitle,
      quizPoints,
      questions: quizQuestions,
    });
    if (snapshot === lastQuizSnapshotRef.current) return;

    // Avoid sending incomplete/blank questions that trigger 422 while still typing
    const hasInvalidQuestion = quizQuestions.some(
      (q) =>
        !q.question_text.trim() ||
        q.options_json.length < 2 ||
        q.options_json.some((opt) => !opt.trim())
    );
    if (hasInvalidQuestion) return;

    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    setSaveState("saving");

    saveTimerRef.current = window.setTimeout(async () => {
      try {
        const saved = await api.updateQuiz(activeQuizId, {
          title: quizTitle.trim() || `Day ${currentDayNumber} Quiz`,
          points: Number(quizPoints) || 50,
          questions: quizQuestions,
        });
        lastQuizSnapshotRef.current = snapshot;
        setCourse((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            days: prev.days.map((d) =>
              d.id !== selectedDayId
                ? d
                : {
                    ...d,
                    quizzes: d.quizzes.map((q) => (q.id === saved.id ? saved : q)),
                  }
            ),
          };
        });
        setSaveState("saved");
      } catch (err) {
        setSaveState("error");
        setError(err instanceof Error ? err.message : "Quiz auto-save failed");
      }
    }, 1000);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [quizTitle, quizPoints, quizQuestions, activeTab, selectedDayId, activeQuizId, currentDayNumber]);

  const handleSelectDay = (day: CourseDayDetailDto) => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    setSelectedDayId(day.id);
    hydrateDay(day);
    setError(null);
  };

  const handleSelectLesson = (lesson: LessonDto) => {
    skipAutoSaveRef.current = true;
    const html = getLessonHtml(lesson);
    setSelectedLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setNotesHtml(html);
    setNotesPoints(lesson.points);
    lastNotesSnapshotRef.current = JSON.stringify({
      dayId: selectedDayId,
      lessonId: lesson.id,
      dayTitle,
      lessonTitle: lesson.title,
      notesPoints: lesson.points,
      notesHtml: html,
    });
    window.setTimeout(() => {
      skipAutoSaveRef.current = false;
    }, 80);
  };

  const handleSelectQuiz = (quiz: QuizDto) => {
    skipAutoSaveRef.current = true;
    const qs = mapQuizQuestions(quiz);
    setSelectedQuizId(quiz.id);
    setQuizTitle(quiz.title);
    setQuizPoints(quiz.points);
    setQuizQuestions(qs);
    lastQuizSnapshotRef.current = JSON.stringify({
      dayId: selectedDayId,
      quizId: quiz.id,
      quizTitle: quiz.title,
      quizPoints: quiz.points,
      questions: qs,
    });
    window.setTimeout(() => {
      skipAutoSaveRef.current = false;
    }, 80);
  };

  const handleToggleDayStatus = async () => {
    if (!selectedDay || !course) return;
    const nextStatus = selectedDay.status === "published" ? "draft" : "published";
    try {
      const updatedDay = await api.updateDay(selectedDay.id, { status: nextStatus });
      if (nextStatus === "published" && course.status !== "published") {
        await api.updateCourse(course.id, { status: "published" });
      }
      patchDayInState(updatedDay, nextStatus === "published");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleAddDay = async () => {
    if (!course) return;
    setError(null);
    const nextNum = course.days.reduce((m, d) => Math.max(m, d.day_number), 0) + 1;
    try {
      const created = await api.createDay(course.id, {
        day_number: nextNum,
        title: `Day ${nextNum}`,
        status: autoPublish ? "published" : "draft",
      });
      setCourse((prev) =>
        prev ? { ...prev, total_days: Math.max(prev.total_days, nextNum), days: [...prev.days, created] } : prev
      );
      setSelectedDayId(created.id);
      hydrateDay(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add day");
    }
  };

  const handleDeleteDay = async (day: CourseDayDetailDto) => {
    const hasContent =
      day.lessons.length > 0 ||
      day.quizzes.length > 0 ||
      day.materials.length > 0;
    const ok = await confirm({
      title: `Delete Day ${day.day_number}?`,
      message: hasContent
        ? `This will permanently delete "${day.title}" and all its notes, quizzes, and practice files.`
        : `Remove empty Day ${day.day_number} from this course?`,
      confirmText: "Yes, Delete",
      tone: "danger",
    });
    if (!ok.confirmed) return;

    setError(null);
    try {
      await api.deleteDay(day.id);
      toast.warning(`Day ${day.day_number} Deleted`, day.title);
      setCourse((prev) => {
        if (!prev) return prev;
        const remaining = prev.days.filter((d) => d.id !== day.id);
        if (selectedDayId === day.id) {
          const fallback = remaining[0];
          setSelectedDayId(fallback?.id ?? "");
          hydrateDay(fallback);
        }
        return { ...prev, days: remaining };
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to delete day";
      setError(msg);
      toast.error("Delete failed", msg);
    }
  };

  const handleAddBlankNote = async () => {
    if (!selectedDay) return;
    setError(null);
    try {
      const created = await api.createDayLesson(selectedDay.id, {
        title: `Note ${selectedDay.lessons.length + 1}`,
        points: 20,
        content_html: "<p></p>",
      });
      const updatedDay: CourseDayDetailDto = {
        ...selectedDay,
        lessons: [...selectedDay.lessons, created],
      };
      patchDayInState(updatedDay);
      handleSelectLesson(created);
      setActiveTab("notes");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add note");
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!selectedDay) return;
    try {
      await api.deleteLesson(lessonId);
      const remaining = selectedDay.lessons.filter((l) => l.id !== lessonId);
      const updatedDay = { ...selectedDay, lessons: remaining };
      patchDayInState(updatedDay);
      hydrateDay(updatedDay, remaining[0]?.id, activeQuiz?.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete note");
    }
  };

  const handleAddBlankQuiz = async () => {
    if (!selectedDay) return;
    setError(null);
    try {
      const created = await api.createDayQuiz(selectedDay.id, {
        title: `Quiz ${selectedDay.quizzes.length + 1}`,
        points: 50,
        questions: [
          {
            question_text: "",
            options_json: ["", "", "", ""],
            correct_index: 0,
            explanation: "",
          },
        ],
      });
      const updatedDay: CourseDayDetailDto = {
        ...selectedDay,
        quizzes: [...selectedDay.quizzes, created],
      };
      patchDayInState(updatedDay);
      handleSelectQuiz(created);
      setActiveTab("quiz");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create quiz");
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (!selectedDay) return;
    try {
      await api.deleteQuiz(quizId);
      const remaining = selectedDay.quizzes.filter((q) => q.id !== quizId);
      const updatedDay = { ...selectedDay, quizzes: remaining };
      patchDayInState(updatedDay);
      hydrateDay(updatedDay, activeLesson?.id, remaining[0]?.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete quiz");
    }
  };

  const handleFastUpload = async (
    slot: "handout" | "quiz",
    mode: "append" | "replace",
    fileList: FileList | null
  ) => {
    if (!fileList || fileList.length === 0 || !course || !selectedDay) return;
    setUploading(true);
    setError(null);
    try {
      const updatedDay = await api.uploadToDayFast(course.id, selectedDay.id, {
        file: fileList[0],
        slot,
        mode,
        targetItemId:
          mode === "replace"
            ? slot === "handout"
              ? activeLesson?.id
              : activeQuiz?.id
            : undefined,
        autoPublish,
      });
      patchDayInState(updatedDay, autoPublish);
      const newestLessonId =
        slot === "handout"
          ? mode === "replace" && activeLesson
            ? activeLesson.id
            : updatedDay.lessons[updatedDay.lessons.length - 1]?.id
          : activeLesson?.id;
      const newestQuizId =
        slot === "quiz"
          ? mode === "replace" && activeQuiz
            ? activeQuiz.id
            : updatedDay.quizzes[updatedDay.quizzes.length - 1]?.id
          : activeQuiz?.id;
      hydrateDay(updatedDay, newestLessonId, newestQuizId);
      setActiveTab(slot === "quiz" ? "quiz" : "notes");
      setSaveState("saved");
      toast.success(
        slot === "quiz" ? "Quiz Uploaded" : "Note Uploaded",
        fileList[0].name
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setError(msg);
      toast.error("Upload failed", msg);
    } finally {
      setUploading(false);
    }
  };

  const handleUploadPracticeFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !course || !selectedDay) return;
    setUploading(true);
    setError(null);
    try {
      let latestDay = selectedDay;
      for (const file of Array.from(fileList)) {
        latestDay = await api.uploadToDayFast(course.id, selectedDay.id, {
          file,
          slot: "practice",
          mode: "append",
          autoPublish,
        });
      }
      patchDayInState(latestDay, autoPublish);
      setActiveTab("practice");
      setSaveState("saved");
      toast.success(
        "Practice Files Uploaded",
        `${fileList.length} file(s) added to Day ${selectedDay.day_number}.`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Practice file upload failed";
      setError(msg);
      toast.error("Upload failed", msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePracticeFile = async (materialId: string) => {
    if (!selectedDay) return;
    const file = selectedDay.materials.find((m) => m.id === materialId);
    const ok = await confirm({
      title: "Delete Practice File?",
      message: `Remove "${file?.original_filename ?? "this file"}" from Day ${selectedDay.day_number}?`,
      confirmText: "Delete File",
      tone: "danger",
    });
    if (!ok.confirmed) return;

    setError(null);
    try {
      await api.deleteMaterial(materialId);
      const updatedDay: CourseDayDetailDto = {
        ...selectedDay,
        materials: selectedDay.materials.filter((m) => m.id !== materialId),
      };
      patchDayInState(updatedDay);
      toast.warning("File Deleted", file?.original_filename);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to delete file";
      setError(msg);
      toast.error("Delete failed", msg);
    }
  };

  const hasDraftReadyDays =
    course?.days.some(
      (d) =>
        d.status === "draft" && (d.lessons.length > 0 || d.quizzes.length > 0)
    ) ?? false;

  const handlePublishAll = async () => {
    if (!course) return;
    setSaveState("saving");
    setError(null);
    try {
      const updated = await api.publishAllCourse(course.id);
      setCourse(updated);
      setSaveState("saved");
    } catch (err) {
      setSaveState("error");
      setError(err instanceof Error ? err.message : "Failed to publish all");
    }
  };

  if (loading && !course) {
    return <StudioSkeleton />;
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
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                course.status === "published"
                  ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                  : "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
              }`}
            >
              {course.status === "published" ? "Live" : "Draft"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hasDraftReadyDays && (
            <button
              type="button"
              onClick={() => void handlePublishAll()}
              className="rounded-[6px] bg-[#03EF62] px-3.5 py-1.5 text-[12.5px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer"
            >
              Publish All Drafts
            </button>
          )}
          <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#475569] dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoPublish}
              onChange={(e) => setAutoPublish(e.target.checked)}
              className="h-4 w-4 rounded accent-[#05192D]"
            />
            Auto-publish uploads
          </label>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* 2-Column Workspace */}
      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        {/* Left Slim Day Rail with Delete */}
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
                <div
                  key={day.id}
                  className={`group flex shrink-0 items-center justify-between gap-1 rounded-[6px] px-2.5 py-2 transition lg:w-full ${
                    active
                      ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                      : "text-[#334155] hover:bg-[#F1F5F9] dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectDay(day)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-[13px] cursor-pointer"
                  >
                    <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
                    <span className="truncate font-semibold">
                      Day {day.day_number}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteDay(day)}
                    aria-label={`Delete Day ${day.day_number}`}
                    title={`Delete Day ${day.day_number}`}
                    className={`rounded p-0.5 opacity-0 transition group-hover:opacity-100 cursor-pointer ${
                      active
                        ? "hover:bg-white/15 text-white/80 dark:text-[#05192D]"
                        : "hover:bg-rose-50 hover:text-rose-600 text-[#94A3B8]"
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => void handleAddDay()}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-dashed border-[#CBD5E1] py-2 text-[12.5px] font-semibold text-[#475569] transition hover:border-[#05192D] hover:text-[#05192D] dark:border-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Day
          </button>
        </aside>

        {/* Right Full Workspace */}
        {!selectedDay ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center dark:border-slate-700 dark:bg-[#111827]">
            <p className="font-headline text-[16px] font-bold">No days yet</p>
            <button
              type="button"
              onClick={() => void handleAddDay()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create Day 1
            </button>
          </div>
        ) : (
          <section className="min-w-0 space-y-4">
            {/* Selected Day Top Bar (Auto-save indicator + 1-click Live/Draft toggle) */}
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

              <div className="flex items-center gap-2.5">
                {saveState === "saving" && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#64748B]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </span>
                )}
                {saveState === "saved" && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#059669] dark:text-[#03EF62]">
                    <Check className="h-3.5 w-3.5" />
                    Saved
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => void handleToggleDayStatus()}
                  title="Click to toggle Live / Draft"
                  className={`rounded-full px-3 py-1 text-[12px] font-bold transition cursor-pointer ${
                    selectedDay.status === "published"
                      ? "bg-[#E3F9F1] text-[#053B2C] hover:opacity-85 dark:bg-emerald-500/15 dark:text-[#03EF62]"
                      : "bg-[#FFF3E4] text-[#9A3412] hover:opacity-85 dark:bg-amber-500/15 dark:text-amber-300"
                  }`}
                >
                  {selectedDay.status === "published" ? "Live" : "Draft"}
                </button>
              </div>
            </div>

            {/* Primary Tabs + Fast Upload Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-lg bg-[#E8ECEF] p-1 dark:bg-slate-800">
                {(
                  [
                    {
                      key: "notes" as const,
                      label: `Notes (${selectedDay.lessons.length})`,
                      icon: FileText,
                    },
                    {
                      key: "quiz" as const,
                      label: `Quiz (${selectedDay.quizzes.length})`,
                      icon: HelpCircle,
                    },
                    {
                      key: "practice" as const,
                      label: `Practice Files (${practiceFiles.length})`,
                      icon: FileSpreadsheet,
                    },
                    {
                      key: "tests" as const,
                      label: "Class Tests",
                      icon: Lock,
                    },
                  ] as const
                ).map(({ key, label, icon: Icon }) => {
                  const active = activeTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveTab(key)}
                      className={`relative inline-flex items-center gap-1.5 rounded-[6px] px-4 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? "text-[#05192D] dark:text-white"
                          : "text-[#475569] hover:text-[#05192D] dark:text-slate-300"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="cm-studio-active-tab"
                          transition={TAB_SPRING}
                          className="absolute inset-0 rounded-[6px] bg-white shadow-sm dark:bg-[#111827]"
                        />
                      )}
                      <Icon className="relative z-10 h-4 w-4" />
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeTab === "notes" ? (
                  <>
                    {activeLesson && (
                      <label className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#05192D] hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer">
                        <RefreshCw className="h-3.5 w-3.5" />
                        Replace Current
                        <input
                          type="file"
                          accept=".docx,.pdf"
                          className="hidden"
                          onChange={(e) => {
                            void handleFastUpload("handout", "replace", e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    )}
                    <label className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-3.5 py-1.5 text-[12.5px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer">
                      {uploading ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="h-3.5 w-3.5" />
                      )}
                      {uploading ? "Uploading..." : "+ Upload Note (.docx)"}
                      <input
                        type="file"
                        accept=".docx,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          void handleFastUpload("handout", "append", e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </>
                ) : activeTab === "quiz" ? (
                  <label className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-3.5 py-1.5 text-[12.5px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer">
                    {uploading ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="h-3.5 w-3.5" />
                    )}
                    {uploading ? "Extracting..." : "+ Upload Quiz (.docx / .pdf)"}
                    <input
                      type="file"
                      accept=".docx,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        void handleFastUpload("quiz", "append", e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                ) : activeTab === "practice" ? (
                  <label className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-3.5 py-1.5 text-[12.5px] font-bold text-[#05192D] transition hover:bg-[#02D958] cursor-pointer">
                    {uploading ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="h-3.5 w-3.5" />
                    )}
                    {uploading ? "Uploading..." : "+ Upload Practice Files"}
                    <input
                      type="file"
                      multiple
                      accept=".xlsx,.xls,.csv,.pdf,.docx,.doc,.pptx,.ppt,.zip,.txt,.json,.sql,.py,.ipynb,.bas"
                      className="hidden"
                      onChange={(e) => {
                        void handleUploadPracticeFiles(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                ) : null}
              </div>
            </div>

            {/* Active Tab Content */}
            {activeTab === "notes" ? (
              <div className="space-y-3">
                {/* Multi-Note Sub-Tabs */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedDay.lessons.map((lesson, idx) => {
                    const active = lesson.id === activeLesson?.id;
                    return (
                      <div
                        key={lesson.id}
                        className={`inline-flex items-center gap-1 rounded-[6px] border px-2.5 py-1 text-[12px] font-semibold transition ${
                          active
                            ? "border-[#05192D] bg-[#05192D] text-white dark:border-[#03EF62] dark:bg-[#03EF62] dark:text-[#05192D]"
                            : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectLesson(lesson)}
                          className="max-w-[180px] truncate cursor-pointer"
                        >
                          {idx + 1}.{" "}
                          {lesson.title.trim().toLowerCase() ===
                          dayTitle.trim().toLowerCase()
                            ? "Main Notes"
                            : lesson.title}
                          <span
                            className={`ml-1.5 text-[11px] font-semibold tabular-nums ${
                              active
                                ? "text-[#03EF62] dark:text-[#05192D]/80"
                                : "text-[#059669] dark:text-[#03EF62]"
                            }`}
                          >
                            +{lesson.points.toLocaleString()} XP
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteLesson(lesson.id)}
                          title="Delete this note"
                          className="ml-0.5 rounded p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => void handleAddBlankNote()}
                    className="inline-flex items-center gap-1 rounded-[6px] border border-dashed border-[#CBD5E1] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#475569] hover:border-[#05192D] hover:text-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Blank Note
                  </button>
                </div>

                {activeLesson ? (
                  <>
                    <div className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-12 dark:border-slate-800 dark:bg-[#111827]">
                      <div className="space-y-1 sm:col-span-9">
                        <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                          Lesson Title
                        </label>
                        <input
                          type="text"
                          value={lessonTitle}
                          onChange={(e) => setLessonTitle(e.target.value)}
                          placeholder="e.g. Excel — Day 1: Excel Basics"
                          className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13.5px] font-semibold text-[#05192D] outline-none transition focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62]"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-3">
                        <label className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                          <span>XP Reward</span>
                          <span className="font-bold normal-case text-[#059669] dark:text-[#03EF62] tabular-nums">
                            +{(Number.isFinite(Number(notesPoints)) ? Math.max(0, Math.round(Number(notesPoints))) : 0).toLocaleString()} XP
                          </span>
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={10000}
                          step={10}
                          value={notesPoints}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setNotesPoints(
                              raw === ""
                                ? 0
                                : Math.min(10000, Math.max(0, Math.round(Number(raw) || 0)))
                            );
                          }}
                          className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13.5px] font-semibold text-[#05192D] tabular-nums outline-none transition focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62]"
                        />
                      </div>
                    </div>
                    <InlineLessonEditor
                      key={activeLesson.id}
                      initialHtml={notesHtml}
                      onChange={setNotesHtml}
                    />
                  </>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-slate-700 dark:bg-[#111827]">
                    <FileText className="mx-auto h-9 w-9 text-[#94A3B8]" />
                    <p className="mt-3 font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                      No notes in Day {selectedDay.day_number} yet
                    </p>
                    <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
                      Click <strong>+ Upload Note (.docx)</strong> to import exact
                      tables &amp; styling (auto-publishes live!), or start a{" "}
                      <strong>Blank Note</strong>.
                    </p>
                  </div>
                )}
              </div>
            ) : activeTab === "quiz" ? (
              <div className="space-y-3">
                {/* Multi-Quiz Sub-Tabs */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedDay.quizzes.map((quiz, idx) => {
                    const active = quiz.id === activeQuiz?.id;
                    return (
                      <div
                        key={quiz.id}
                        className={`inline-flex items-center gap-1 rounded-[6px] border px-2.5 py-1 text-[12px] font-semibold transition ${
                          active
                            ? "border-[#05192D] bg-[#05192D] text-white dark:border-[#03EF62] dark:bg-[#03EF62] dark:text-[#05192D]"
                            : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectQuiz(quiz)}
                          className="max-w-[180px] truncate cursor-pointer"
                        >
                          {idx + 1}. {quiz.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteQuiz(quiz.id)}
                          title="Delete this quiz"
                          className="ml-0.5 rounded p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => void handleAddBlankQuiz()}
                    className="inline-flex items-center gap-1 rounded-[6px] border border-dashed border-[#CBD5E1] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#475569] hover:border-[#05192D] hover:text-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Blank Quiz
                  </button>
                </div>

                {activeQuiz ? (
                  <InlineQuizEditor
                    key={activeQuiz.id}
                    title={quizTitle}
                    points={quizPoints}
                    questions={quizQuestions}
                    onTitleChange={setQuizTitle}
                    onPointsChange={setQuizPoints}
                    onQuestionsChange={setQuizQuestions}
                  />
                ) : (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-slate-700 dark:bg-[#111827]">
                    <HelpCircle className="mx-auto h-9 w-9 text-[#94A3B8]" />
                    <p className="mt-3 font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                      No quizzes in Day {selectedDay.day_number} yet
                    </p>
                    <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
                      Upload a Quiz `.docx`/`.pdf` or click{" "}
                      <strong>Blank Quiz</strong> to add questions.
                    </p>
                  </div>
                )}
              </div>
            ) : activeTab === "tests" ? (
              <ClassTestsTab
                dayId={selectedDay.id}
                dayNumber={selectedDay.day_number}
              />
            ) : (
              <div className="space-y-3">
                <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                  Every file uploaded here (Excel, CSV, ZIP, PDF, SQL, Python,
                  PPTX, DOC, etc.) is directly{" "}
                  <strong>downloadable by students</strong> inside Day{" "}
                  {selectedDay.day_number}. You can upload multiple files per
                  Day.
                </p>

                {practiceFiles.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-slate-700 dark:bg-[#111827]">
                    <FolderArchive className="mx-auto h-9 w-9 text-[#94A3B8]" />
                    <p className="mt-3 font-headline text-[15px] font-bold text-[#05192D] dark:text-white">
                      No practice files for Day {selectedDay.day_number} yet
                    </p>
                    <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
                      Click <strong>+ Upload Practice Files</strong> above to
                      attach one or multiple downloadable files.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#EDF2F7] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
                    {practiceFiles.map((file) => {
                      const ext =
                        file.original_filename.split(".").pop()?.toUpperCase() ||
                        "FILE";
                      const isSheet =
                        ext === "XLSX" || ext === "XLS" || ext === "CSV";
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
                              <p className="text-[12px] text-[#64748B] tabular-nums dark:text-slate-400">
                                {ext} · {formatBytes(file.file_size_bytes)} ·
                                Downloadable by students
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <a
                              href={getDownloadUrl(file.download_url)}
                              className="inline-flex items-center gap-1 rounded-[5px] border border-[#CBD5E1] px-2.5 py-1.5 text-[12px] font-semibold text-[#05192D] hover:bg-[#F1F5F9] dark:border-slate-700 dark:text-slate-200"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeletePracticeFile(file.id)
                              }
                              aria-label={`Delete ${file.original_filename}`}
                              className="rounded p-1.5 text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
