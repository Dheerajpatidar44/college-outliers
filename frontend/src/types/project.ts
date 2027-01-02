export type ProjectStatus = "draft" | "published";
export type ProjectSubmissionStatus =
  | "submitted"
  | "revisions_required"
  | "approved";
export type StudentProjectCardStatus = "not_started" | ProjectSubmissionStatus;

export interface ProjectFileDto {
  id: string;
  project_id: string;
  original_filename: string;
  content_type: string;
  file_size_bytes: number;
  download_url: string;
}

export interface ProjectCourseOptionDto {
  id: string;
  slug: string;
  title: string;
  category?: string;
  project_count: number;
}

export interface ProjectAdminDto {
  id: string;
  course_id: string;
  course_title: string;
  title: string;
  description: string;
  brief_html: string;
  brief_filename: string | null;
  due_date: string | null;
  status: ProjectStatus;
  order_index: number;
  starter_files: ProjectFileDto[];
  submitted_count: number;
  revisions_count: number;
  approved_count: number;
  created_at: string;
  updated_at: string;
}

export interface StudentSubmissionDto {
  id: string;
  project_id: string;
  submission_filename: string;
  submission_content_type: string;
  submission_size_bytes: number;
  student_note: string;
  status: ProjectSubmissionStatus;
  feedback: string;
  submitted_at: string;
  reviewed_at: string | null;
  download_url: string;
}

export interface StudentProjectCardDto {
  id: string;
  course_id: string;
  course_slug: string;
  course_title: string;
  course_category?: string;
  title: string;
  description: string;
  brief_filename: string | null;
  due_date: string | null;
  order_index: number;
  files_count: number;
  submission_status: StudentProjectCardStatus;
  has_feedback: boolean;
}

export interface StudentProjectsListDto {
  courses: ProjectCourseOptionDto[];
  projects: StudentProjectCardDto[];
}

export interface StudentProjectDetailDto {
  id: string;
  course_id: string;
  course_slug: string;
  course_title: string;
  course_category?: string;
  title: string;
  description: string;
  brief_html: string;
  brief_filename: string | null;
  due_date: string | null;
  order_index: number;
  starter_files: ProjectFileDto[];
  submission: StudentSubmissionDto | null;
}

export interface FacultyProjectOptionDto {
  id: string;
  course_id: string;
  title: string;
}

export interface FacultySubmissionRowDto {
  id: string;
  project_id: string;
  project_title: string;
  course_id: string;
  course_title: string;
  user_id: string;
  student_name: string;
  student_email: string;
  student_avatar_url: string | null;
  submission_filename: string;
  submission_size_bytes: number;
  student_note: string;
  status: ProjectSubmissionStatus;
  feedback: string;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by_name: string | null;
  download_url: string;
}

export interface FacultyProjectsResponseDto {
  courses: ProjectCourseOptionDto[];
  projects: FacultyProjectOptionDto[];
  counts: {
    total: number;
    submitted: number;
    revisions_required: number;
    approved: number;
  };
  submissions: FacultySubmissionRowDto[];
}
