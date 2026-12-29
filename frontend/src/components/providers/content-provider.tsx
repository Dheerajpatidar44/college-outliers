"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { COURSES, type CourseData } from "@/data/courses";

export type CourseCategory = "Excel" | "Sheets";
export type CourseStatus = "Published" | "Draft";

export interface CourseMaterial {
  id: string;
  fileName: string;
  fileType: "PDF" | "XLSX" | "CSV" | "PPTX" | "DOC";
  sizeLabel: string;
  courseId: string;
  chapterTitle: string;
  uploadedAt: string;
}

const COURSES_KEY = "college-outliers-courses-v1";
const MATERIALS_KEY = "college-outliers-materials-v1";

const SEED_COURSES: CourseData[] = COURSES.map((course) => ({
  ...course,
  status: course.status ?? "Published",
}));

const SEED_MATERIALS: CourseMaterial[] = [
  {
    id: "mat-1",
    fileName: "Sales_Practice_Dataset.xlsx",
    fileType: "XLSX",
    sizeLabel: "248 KB",
    courseId: "data-analysis-in-excel",
    chapterTitle: "Chapter 1: Getting Started with Excel Data",
    uploadedAt: "Dec 26, 2026",
  },
  {
    id: "mat-2",
    fileName: "PivotTables_Quick_Reference.pdf",
    fileType: "PDF",
    sizeLabel: "1.1 MB",
    courseId: "data-analysis-in-excel",
    chapterTitle: "Chapter 3: PivotTables & Insights",
    uploadedAt: "Dec 27, 2026",
  },
  {
    id: "mat-3",
    fileName: "Sheets_QUERY_Examples.csv",
    fileType: "CSV",
    sizeLabel: "94 KB",
    courseId: "introduction-to-google-sheets",
    chapterTitle: "Chapter 2: Dynamic Formulas Unique to Sheets",
    uploadedAt: "Dec 28, 2026",
  },
];

interface ContentContextValue {
  courses: CourseData[];
  materials: CourseMaterial[];
  addCourse: (payload: {
    title: string;
    category: CourseCategory;
    level: string;
    description: string;
    status: CourseStatus;
  }) => void;
  updateCourse: (
    courseId: string,
    payload: {
      title: string;
      category: CourseCategory;
      level: string;
      description: string;
      status: CourseStatus;
    }
  ) => void;
  deleteCourse: (courseId: string) => void;
  toggleCourseStatus: (courseId: string) => void;
  addChapter: (courseId: string, title: string) => void;
  addLesson: (
    courseId: string,
    chapterId: string,
    payload: { title: string; content: string; points: number }
  ) => void;
  addQuiz: (
    courseId: string,
    chapterId: string,
    payload: {
      title: string;
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
      points: number;
    }
  ) => void;
  deleteChapterItem: (
    courseId: string,
    chapterId: string,
    itemId: string
  ) => void;
  addMaterial: (payload: Omit<CourseMaterial, "id" | "uploadedAt">) => void;
  deleteMaterial: (materialId: string) => void;
}

const ContentContext = createContext<ContentContextValue | null>(null);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function ContentProvider({ children }: { children: React.ReactNode }) {
  const [courses, setCourses] = useState<CourseData[]>(SEED_COURSES);
  const [materials, setMaterials] = useState<CourseMaterial[]>(SEED_MATERIALS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCourses = localStorage.getItem(COURSES_KEY);
      if (savedCourses) {
        const parsed = JSON.parse(savedCourses) as CourseData[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCourses(parsed);
        }
      }
      const savedMaterials = localStorage.getItem(MATERIALS_KEY);
      if (savedMaterials) {
        const parsed = JSON.parse(savedMaterials) as CourseMaterial[];
        if (Array.isArray(parsed)) {
          setMaterials(parsed);
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(COURSES_KEY, JSON.stringify(courses));
      localStorage.setItem(MATERIALS_KEY, JSON.stringify(materials));
    } catch {
      // Ignore quota errors
    }
  }, [courses, materials, hydrated]);

  const addCourse: ContentContextValue["addCourse"] = (payload) => {
    const baseSlug = slugify(payload.title) || "new-course";
    const id = courses.some((c) => c.id === baseSlug)
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const newCourse: CourseData = {
      id,
      title: payload.title.trim(),
      category: payload.category,
      level: payload.level.trim() || "Basic",
      description: payload.description.trim(),
      status: payload.status,
      chapters: [
        {
          id: `${id}-ch-1`,
          number: 1,
          title: "Getting Started",
          items: [],
        },
      ],
    };

    setCourses((prev) => [newCourse, ...prev]);
  };

  const updateCourse: ContentContextValue["updateCourse"] = (
    courseId,
    payload
  ) => {
    setCourses((prev) =>
      prev.map((course) =>
        course.id === courseId
          ? {
              ...course,
              title: payload.title.trim(),
              category: payload.category,
              level: payload.level.trim() || "Basic",
              description: payload.description.trim(),
              status: payload.status,
            }
          : course
      )
    );
  };

  const deleteCourse = (courseId: string) => {
    setCourses((prev) => prev.filter((course) => course.id !== courseId));
    setMaterials((prev) => prev.filter((m) => m.courseId !== courseId));
  };

  const toggleCourseStatus = (courseId: string) => {
    setCourses((prev) =>
      prev.map((course) =>
        course.id === courseId
          ? {
              ...course,
              status:
                (course.status ?? "Published") === "Published"
                  ? "Draft"
                  : "Published",
            }
          : course
      )
    );
  };

  const addChapter = (courseId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setCourses((prev) =>
      prev.map((course) => {
        if (course.id !== courseId) return course;
        const nextNum = course.chapters.length + 1;
        return {
          ...course,
          chapters: [
            ...course.chapters,
            {
              id: `${courseId}-ch-${Date.now()}`,
              number: nextNum,
              title: trimmed,
              items: [],
            },
          ],
        };
      })
    );
  };

  const addLesson: ContentContextValue["addLesson"] = (
    courseId,
    chapterId,
    payload
  ) => {
    setCourses((prev) =>
      prev.map((course) => {
        if (course.id !== courseId) return course;
        return {
          ...course,
          chapters: course.chapters.map((chapter) => {
            if (chapter.id !== chapterId) return chapter;
            return {
              ...chapter,
              items: [
                ...chapter.items,
                {
                  id: `${chapterId}-l-${Date.now()}`,
                  type: "lesson",
                  title: payload.title.trim(),
                  points: payload.points || 20,
                  paragraphs: payload.content
                    .split(/\n+/)
                    .map((p) => p.trim())
                    .filter(Boolean),
                  takeaways: ["Review key concepts and practice with the sheet."],
                },
              ],
            };
          }),
        };
      })
    );
  };

  const addQuiz: ContentContextValue["addQuiz"] = (
    courseId,
    chapterId,
    payload
  ) => {
    setCourses((prev) =>
      prev.map((course) => {
        if (course.id !== courseId) return course;
        return {
          ...course,
          chapters: course.chapters.map((chapter) => {
            if (chapter.id !== chapterId) return chapter;
            return {
              ...chapter,
              items: [
                ...chapter.items,
                {
                  id: `${chapterId}-q-${Date.now()}`,
                  type: "quiz",
                  title: payload.title.trim(),
                  points: payload.points || 50,
                  questions: [
                    {
                      id: `qq-${Date.now()}`,
                      question: payload.question.trim(),
                      options: payload.options.map((o) => o.trim()),
                      correctIndex: payload.correctIndex,
                      explanation: payload.explanation.trim(),
                    },
                  ],
                },
              ],
            };
          }),
        };
      })
    );
  };

  const deleteChapterItem = (
    courseId: string,
    chapterId: string,
    itemId: string
  ) => {
    setCourses((prev) =>
      prev.map((course) => {
        if (course.id !== courseId) return course;
        return {
          ...course,
          chapters: course.chapters.map((chapter) => {
            if (chapter.id !== chapterId) return chapter;
            return {
              ...chapter,
              items: chapter.items.filter((item) => item.id !== itemId),
            };
          }),
        };
      })
    );
  };

  const addMaterial: ContentContextValue["addMaterial"] = (payload) => {
    const newItem: CourseMaterial = {
      ...payload,
      id: `mat-${Date.now()}`,
      uploadedAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };
    setMaterials((prev) => [newItem, ...prev]);
  };

  const deleteMaterial = (materialId: string) => {
    setMaterials((prev) => prev.filter((item) => item.id !== materialId));
  };

  return (
    <ContentContext.Provider
      value={{
        courses,
        materials,
        addCourse,
        updateCourse,
        deleteCourse,
        toggleCourseStatus,
        addChapter,
        addLesson,
        addQuiz,
        deleteChapterItem,
        addMaterial,
        deleteMaterial,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error("useContent must be used inside ContentProvider");
  return ctx;
}
