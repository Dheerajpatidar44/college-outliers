export type CourseStatus = "draft" | "published";
export type MaterialSlot = "handout" | "quiz" | "practice";
export type ParseStatus = "uploaded" | "parsed" | "not_applicable" | "failed";
export type QuizStatus = "needs_review" | "ready";

export type LessonSection =
  | { type: "heading"; title: string }
  | { type: "paragraph"; text: string }
  | { type: "bullets"; title?: string | null; items: string[] }
  | { type: "numbered"; title?: string | null; items: string[] }
  | { type: "callout"; label: string; text: string };

export interface CourseMaterial {
  id: string;
  course_id: string;
  course_day_id: string | null;
  slot: MaterialSlot;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  parse_status: ParseStatus;
  parse_error: string | null;
  download_url: string;
  created_at: string;
}

export interface LessonDto {
  id: string;
  course_day_id: string;
  source_material_id: string | null;
  order_index: number;
  title: string;
  points: number;
  sections_json: LessonSection[];
  content_html: string;
  created_at: string;
  updated_at: string;
}

export interface QuizQuestionDto {
  id: string;
  order_index: number;
  question_text: string;
  options_json: string[];
  correct_index: number | null;
  explanation: string;
}

export interface QuizDto {
  id: string;
  course_day_id: string;
  source_material_id: string | null;
  title: string;
  points: number;
  status: QuizStatus;
  questions: QuizQuestionDto[];
  created_at: string;
  updated_at: string;
}

export interface CourseSummaryDto {
  id: string;
  slug: string;
  title: string;
  category: string;
  level: string;
  description: string;
  status: CourseStatus;
  total_days: number;
  days_count: number;
  published_days_count: number;
  lessons_count: number;
  quizzes_count: number;
  materials_count: number;
  created_at: string;
  updated_at: string;
}

export interface CourseDayDetailDto {
  id: string;
  course_id: string;
  day_number: number;
  title: string;
  status: CourseStatus;
  lessons: LessonDto[];
  quizzes: QuizDto[];
  materials: CourseMaterial[];
  created_at: string;
  updated_at: string;
}

export interface CourseDetailDto {
  id: string;
  slug: string;
  title: string;
  category: string;
  level: string;
  description: string;
  status: CourseStatus;
  total_days: number;
  days: CourseDayDetailDto[];
  materials: CourseMaterial[];
  created_at: string;
  updated_at: string;
}

export interface BulkUploadItemResult {
  filename: string;
  detected_day_number: number | null;
  detected_slot: MaterialSlot | null;
  status: "success" | "skipped" | "failed";
  message: string;
  material: CourseMaterial | null;
}

export interface BulkUploadResponse {
  total_files: number;
  succeeded: number;
  skipped: number;
  failed: number;
  items: BulkUploadItemResult[];
}

export interface StudentCourseCardDto {
  id: string;
  slug: string;
  title: string;
  category: string;
  level: string;
  description: string;
  published_days_count: number;
}

export interface StudentQuizQuestionDto {
  id: string;
  order_index: number;
  question_text: string;
  options_json: string[];
}

export interface StudentQuizSavedAttemptDto extends StudentQuizSubmitResponse {
  answers: Record<string, number>;
  was_already_done?: boolean;
  submitted_at?: string | null;
}

export interface StudentQuizDto {
  id: string;
  title: string;
  points: number;
  status: QuizStatus;
  questions: StudentQuizQuestionDto[];
  latest_attempt?: StudentQuizSavedAttemptDto | null;
}

import type { StudentTestSummaryDto } from "@/types/class-test";

export interface StudentDayDto {
  id: string;
  day_number: number;
  title: string;
  lessons: LessonDto[];
  quizzes: StudentQuizDto[];
  materials: CourseMaterial[];
  class_tests?: StudentTestSummaryDto[];
}

export interface StudentCourseDetailDto {
  id: string;
  slug: string;
  title: string;
  category: string;
  level: string;
  description: string;
  days: StudentDayDto[];
}

export interface StudentQuizSubmitResponse {
  quiz_id: string;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  score_percent: number;
  points_total: number;
  points_earned: number;
  results: {
    question_id: string;
    selected_index: number | null;
    correct_index: number | null;
    is_correct: boolean;
    points_earned: number;
    explanation: string;
  }[];
}
