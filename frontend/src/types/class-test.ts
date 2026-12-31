export type ClassTestStatus = "draft" | "published";
export type ClassTestAttemptStatus =
  | "in_progress"
  | "submitted"
  | "auto_submitted"
  | "graded";

export interface ClassTestFileDto {
  id: string;
  test_id: string;
  original_filename: string;
  content_type: string;
  file_size_bytes: number;
  download_url: string;
}

export interface ClassTestDto {
  id: string;
  course_id: string;
  course_day_id: string;
  day_number: number;
  course_title: string;
  title: string;
  set_label: string;
  paper_html: string;
  paper_filename: string | null;
  duration_minutes: number;
  core_max_marks: number;
  stretch_max_marks: number;
  max_marks: number;
  pass_marks: number;
  results_published: boolean;
  status: ClassTestStatus;
  starter_files: ClassTestFileDto[];
  active_code_expires_at: string | null;
  unlocked_count: number;
  in_progress_count: number;
  submitted_count: number;
  graded_count: number;
  created_at: string;
  updated_at: string;
}

export interface GenerateUnlockCodeResponse {
  test_id: string;
  code: string;
  valid_minutes: number;
  expires_at: string;
}

export interface StudentTestSummaryDto {
  id: string;
  course_day_id: string;
  title: string;
  set_label: string;
  duration_minutes: number;
  core_max_marks: number;
  stretch_max_marks: number;
  max_marks: number;
  pass_marks: number;
  results_published: boolean;
  is_unlocked: boolean;
  attempt_status: ClassTestAttemptStatus | null;
  started_at: string | null;
  ends_at: string | null;
  submitted_at: string | null;
  submission_filename: string | null;
  core_marks: number | null;
  stretch_marks: number | null;
  total_marks: number | null;
  percent: number | null;
  grade: string | null;
  passed: boolean | null;
  feedback: string | null;
}

export interface StudentPublishedTestResultDto {
  attempt_id: string;
  test_id: string;
  course_slug: string;
  course_title: string;
  day_number: number;
  title: string;
  set_label: string;
  core_marks: number;
  core_max_marks: number;
  stretch_marks: number;
  stretch_max_marks: number;
  total_marks: number;
  max_marks: number;
  pass_marks: number;
  percent: number;
  grade: string;
  passed: boolean;
  feedback: string;
  graded_at: string | null;
}

export interface StudentTestDetailDto extends StudentTestSummaryDto {
  paper_html: string;
  starter_files: ClassTestFileDto[];
  server_now: string;
}

export interface FacultyAttemptRowDto {
  id: string;
  test_id: string;
  user_id: string;
  student_name: string;
  student_email: string;
  student_avatar_url: string | null;
  whatsapp_number: string | null;
  status: ClassTestAttemptStatus;
  started_at: string;
  ends_at: string;
  submitted_at: string | null;
  submission_filename: string | null;
  submission_size_bytes: number | null;
  submission_download_url: string | null;
  student_note: string;
  core_marks: number | null;
  stretch_marks: number | null;
  total_marks: number | null;
  percent: number | null;
  grade: string | null;
  passed: boolean | null;
  feedback: string;
  graded_at: string | null;
}

export interface FacultyOverviewDto {
  total_tests: number;
  active_codes_count: number;
  total_submissions: number;
  pending_grading: number;
  graded_count: number;
  total_students: number;
  tests: ClassTestDto[];
  pending_preview: FacultyAttemptRowDto[];
}

export interface FacultyStudentScoreRowDto {
  user_id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  whatsapp_number: string | null;
  lessons_done: number;
  total_lessons: number;
  quiz_points: number;
  total_points: number;
  streak: number;
  test_scores: Record<string, number | null>;
}

export interface FacultyStudentScoresResponse {
  tests: { id: string; label: string }[];
  students: FacultyStudentScoreRowDto[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
