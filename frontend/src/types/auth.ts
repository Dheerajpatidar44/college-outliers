export type ApprovalStatus =
  | "incomplete"
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";

export type StaffRole =
  | "content_manager"
  | "program_manager"
  | "admin"
  | "faculty";

export interface StudentMeDto {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  whatsapp_number: string | null;
  whatsapp_verified: boolean;
  whatsapp_opt_in: boolean;
  occupation: string | null;
  college: string | null;
  city: string | null;
  profile_completed: boolean;
  approval_status: ApprovalStatus;
  rejection_reason: string | null;
  points: number;
  streak: number;
  completed_lesson_ids: string[];
  completed_quiz_ids: string[];
  created_at: string;
}

export interface StaffMeDto {
  id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  is_active: boolean;
  last_login_at: string | null;
}

export interface SendOtpResponse {
  phone_number: string;
  resend_after_seconds: number;
  expires_in_minutes: number;
  message: string;
  dev_otp?: string | null;
}

export interface VerifyOtpResponse {
  phone_number: string;
  verified: boolean;
  message: string;
}

export interface PMStudentRowDto {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  whatsapp_number: string | null;
  whatsapp_verified: boolean;
  occupation: string | null;
  college: string | null;
  city: string | null;
  profile_completed: boolean;
  approval_status: ApprovalStatus;
  rejection_reason: string | null;
  approved_at: string | null;
  approved_by_name: string | null;
  points: number;
  streak: number;
  completed_count: number;
  created_at: string;
}

export interface PMStudentListResponse {
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
    suspended: number;
  };
  students: PMStudentRowDto[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PMCourseReportDto {
  id: string;
  slug: string;
  title: string;
  category: string;
  level: string;
  status: "draft" | "published";
  total_days: number;
  published_days: number;
  total_lessons: number;
  total_quizzes: number;
  active_students: number;
  lesson_completions: number;
  quiz_attempts: number;
  avg_progress_percent: number;
  avg_quiz_score_percent: number;
}

export interface PMProjectsSummaryDto {
  total_projects: number;
  published_projects: number;
  pending_review: number;
  revisions_required: number;
  approved: number;
}

export interface PMTestsSummaryDto {
  total_tests: number;
  published_tests: number;
  submitted: number;
  graded: number;
  avg_score_percent: number;
}

export interface PMCourseProjectBreakdownDto {
  course_id: string;
  course_title: string;
  projects_count: number;
  pending_review: number;
  revisions_required: number;
  approved: number;
}

export interface PMCourseTestBreakdownDto {
  course_id: string;
  course_title: string;
  tests_count: number;
  submitted: number;
  graded: number;
  avg_score_percent: number;
}

export interface PMInactiveStudentDto {
  user_id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  whatsapp_number: string | null;
  days_since_active: number | null;
  points: number;
}

export interface PMStudentTestAttemptSummaryDto {
  attempt_id: string;
  test_title: string;
  set_label: string;
  course_title: string;
  status: string;
  total_marks: number | null;
  max_marks: number;
  grade: string | null;
  submitted_at: string | null;
}

export interface PMStudentProjectSummaryDto {
  submission_id: string;
  project_title: string;
  course_title: string;
  status: string;
  submitted_at: string;
  reviewed_at: string | null;
}

export interface PMStudentDetailSummaryDto {
  tests: PMStudentTestAttemptSummaryDto[];
  projects: PMStudentProjectSummaryDto[];
}

export interface PMOverviewDto {
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
    suspended: number;
  };
  active_this_week: number;
  published_courses: number;
  total_courses: number;
  pending_preview: PMStudentRowDto[];
  courses: PMCourseReportDto[];
  projects_summary?: PMProjectsSummaryDto;
  tests_summary?: PMTestsSummaryDto;
  inactive_students_count?: number;
  inactive_students?: PMInactiveStudentDto[];
  project_breakdown?: PMCourseProjectBreakdownDto[];
  test_breakdown?: PMCourseTestBreakdownDto[];
}

export interface LessonCompleteResponse {
  lesson_id: string;
  already_completed: boolean;
  points_awarded: number;
  total_points: number;
  streak: number;
}

export interface ActivityItemDto {
  id: string;
  type: "lesson" | "quiz";
  title: string;
  course_title: string;
  chapter_label: string;
  points: number;
  score_percent: number | null;
  created_at: string;
}

export type ActivityRange = "weekly" | "monthly" | "90d" | "all";

export interface ActivityPointDto {
  day: string;
  date_label?: string;
  points: number;
  lessons?: number;
  quizzes?: number;
}

export interface StudentActivityDto {
  range?: ActivityRange;
  total_points: number;
  period_points?: number;
  active_days?: number;
  total_days?: number;
  best_label?: string;
  best_points?: number;
  avg_points?: number;
  streak: number;
  completed_count: number;
  weekly_points: ActivityPointDto[];
  items: ActivityItemDto[];
  items_total?: number;
  has_more?: boolean;
}

export interface LeaderboardRowDto {
  rank: number;
  user_id: string;
  full_name: string;
  college: string | null;
  city: string | null;
  avatar_url: string | null;
  points: number;
  streak: number;
  is_current_user: boolean;
}

export interface LeaderboardResponseDto {
  entries: LeaderboardRowDto[];
  my_rank: LeaderboardRowDto | null;
  total_participants: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export type StudentSearchItemType =
  | "course"
  | "lesson"
  | "quiz"
  | "class_test"
  | "project";

export interface StudentSearchItemDto {
  id: string;
  type: StudentSearchItemType;
  title: string;
  subtitle: string;
  href: string;
}

export interface StudentSearchResponseDto {
  query: string;
  results: StudentSearchItemDto[];
}
