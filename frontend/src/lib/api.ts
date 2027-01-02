 import type {
  ClassTestDto,
  ClassTestFileDto,
  FacultyAttemptRowDto,
  FacultyOverviewDto,
  FacultyStudentScoresResponse,
  GenerateUnlockCodeResponse,
  StudentPublishedTestResultDto,
  StudentTestDetailDto,
} from "@/types/class-test";
import type {
  LeaderboardResponseDto,
  LessonCompleteResponse,
  PMOverviewDto,
  PMStudentDetailSummaryDto,
  PMStudentListResponse,
  PMStudentRowDto,
  SendOtpResponse,
  StaffMeDto,
  StaffRole,
  StudentActivityDto,
  StudentMeDto,
  StudentSearchResponseDto,
  VerifyOtpResponse,
} from "@/types/auth";
import type {
  FacultyProjectsResponseDto,
  FacultySubmissionRowDto,
  ProjectAdminDto,
  ProjectStatus,
  StudentProjectDetailDto,
  StudentProjectsListDto,
} from "@/types/project";
import type {
  BulkUploadResponse,
  CourseDayDetailDto,
  CourseDetailDto,
  CourseMaterial,
  CourseStatus,
  CourseSummaryDto,
  LessonDto,
  MaterialSlot,
  QuizDto,
  StudentCourseCardDto,
  StudentCourseDetailDto,
  StudentQuizSubmitResponse,
} from "@/types/course";

const RAW_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, "");

// Server origin for download links returned as "/api/v1/materials/{id}/download"
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1$/, "");

export function getDownloadUrl(downloadPath: string): string {
  if (downloadPath.startsWith("http://") || downloadPath.startsWith("https://")) {
    return downloadPath;
  }
  return `${API_ORIGIN}${downloadPath.startsWith("/") ? "" : "/"}${downloadPath}`;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = "REQUEST_FAILED") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Lightweight in-memory GET cache (30s TTL) + in-flight request deduplication.
// Automatically cleared on every mutation (POST/PATCH/PUT/DELETE) so data stays fresh.
const GET_CACHE_TTL_MS = 30_000;
const NO_CACHE_PATHS = new Set(["/auth/student/me", "/auth/staff/me"]);
const _getCache = new Map<string, { data: unknown; expiresAt: number }>();
const _inFlightGets = new Map<string, Promise<unknown>>();

export function invalidateApiCache() {
  _getCache.clear();
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  const isGet = method === "GET";
  const cacheable = isGet && !NO_CACHE_PATHS.has(path);

  if (cacheable) {
    const hit = _getCache.get(path);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.data as T;
    }
  }

  if (isGet) {
    const existing = _inFlightGets.get(path);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const exec = (async () => {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: "include",
      cache: "no-store",
    });

    if (!response.ok) {
      let message = `Request failed (${response.status})`;
      let code = "REQUEST_FAILED";
      try {
        const body = (await response.json()) as {
          error?: { code?: string; message?: string };
          detail?: string;
        };
        if (body.error?.message) {
          message = body.error.message;
          code = body.error.code ?? code;
        } else if (typeof body.detail === "string") {
          message = body.detail;
        }
      } catch {
        // Keep default error message
      }
      throw new ApiError(message, response.status, code);
    }

    if (response.status === 204 || response.headers.get("content-length") === "0") {
      if (!isGet) {
        _getCache.clear();
      }
      return undefined as T;
    }

    const text = await response.text();
    const data = (text ? JSON.parse(text) : undefined) as T;
    if (cacheable) {
      _getCache.set(path, { data, expiresAt: Date.now() + GET_CACHE_TTL_MS });
    } else if (!isGet) {
      // Any mutation clears cached GETs immediately so UI never shows stale records
      _getCache.clear();
    }
    return data;
  })();

  if (isGet) {
    _inFlightGets.set(path, exec);
    try {
      return await exec;
    } finally {
      _inFlightGets.delete(path);
    }
  }

  return exec;
}

export const api = {
  // Content Manager — Courses
  listCourses: (params?: { category?: string; status?: CourseStatus; q?: string }) => {
    const query = new URLSearchParams();
    if (params?.category && params.category !== "All") query.set("category", params.category);
    if (params?.status) query.set("status", params.status);
    if (params?.q?.trim()) query.set("q", params.q.trim());
    const qs = query.toString();
    return request<CourseSummaryDto[]>(`/courses${qs ? `?${qs}` : ""}`);
  },

  createCourse: (payload: {
    title: string;
    category: string;
    level: string;
    description: string;
    status: CourseStatus;
    total_days: number;
  }) =>
    request<CourseDetailDto>("/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getCourse: (courseId: string) => request<CourseDetailDto>(`/courses/${courseId}`),

  updateCourse: (
    courseId: string,
    payload: Partial<{
      title: string;
      category: string;
      level: string;
      description: string;
      status: CourseStatus;
      total_days: number;
    }>
  ) =>
    request<CourseDetailDto>(`/courses/${courseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  deleteCourse: (courseId: string) =>
    request<{ message: string }>(`/courses/${courseId}`, { method: "DELETE" }),

  publishAllCourse: (courseId: string) =>
    request<CourseDetailDto>(`/courses/${courseId}/publish-all`, {
      method: "POST",
    }),

  // Days
  createDay: (
    courseId: string,
    payload: { day_number: number; title: string; status?: CourseStatus }
  ) =>
    request<CourseDayDetailDto>(`/courses/${courseId}/days`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  updateDay: (dayId: string, payload: { title?: string; status?: CourseStatus }) =>
    request<CourseDayDetailDto>(`/days/${dayId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  deleteDay: (dayId: string) =>
    request<{ message: string }>(`/days/${dayId}`, { method: "DELETE" }),

  // Materials
  listCourseMaterials: (courseId: string) =>
    request<CourseMaterial[]>(`/courses/${courseId}/materials`),

  uploadToDayFast: (
    courseId: string,
    dayId: string,
    payload: {
      file: File;
      slot: MaterialSlot;
      mode: "replace" | "append";
      targetItemId?: string;
      autoPublish?: boolean;
    }
  ) => {
    const form = new FormData();
    form.append("file", payload.file);
    form.append("slot", payload.slot);
    form.append("mode", payload.mode);
    if (payload.targetItemId) form.append("target_item_id", payload.targetItemId);
    form.append("auto_publish", String(payload.autoPublish ?? true));
    return request<CourseDayDetailDto>(
      `/courses/${courseId}/days/${dayId}/upload-fast`,
      { method: "POST", body: form }
    );
  },

  uploadMaterial: (
    courseId: string,
    payload: { file: File; slot: MaterialSlot; dayId?: string; dayNumber?: number; autoParse?: boolean }
  ) => {
    const form = new FormData();
    form.append("file", payload.file);
    form.append("slot", payload.slot);
    if (payload.dayId) form.append("day_id", payload.dayId);
    if (payload.dayNumber !== undefined) form.append("day_number", String(payload.dayNumber));
    form.append("auto_parse", String(payload.autoParse ?? true));
    return request<CourseMaterial>(`/courses/${courseId}/materials/upload`, {
      method: "POST",
      body: form,
    });
  },

  bulkUploadMaterials: (courseId: string, files: File[], autoParse = true) => {
    const form = new FormData();
    files.forEach((file) => form.append("files", file));
    form.append("auto_parse", String(autoParse));
    return request<BulkUploadResponse>(`/courses/${courseId}/materials/bulk-upload`, {
      method: "POST",
      body: form,
    });
  },

  reparseMaterial: (materialId: string) =>
    request<CourseMaterial>(`/materials/${materialId}/parse`, { method: "POST" }),

  deleteMaterial: (materialId: string) =>
    request<{ message: string }>(`/materials/${materialId}`, { method: "DELETE" }),

  // Lessons & Quizzes
  createDayLesson: (
    dayId: string,
    payload: { title: string; points?: number; content_html: string }
  ) =>
    request<LessonDto>(`/days/${dayId}/lessons`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  createDayQuiz: (
    dayId: string,
    payload: {
      title?: string;
      points?: number;
      questions: {
        question_text: string;
        options_json: string[];
        correct_index: number | null;
        explanation: string;
      }[];
    }
  ) =>
    request<QuizDto>(`/days/${dayId}/quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  upsertDayLesson: (
    dayId: string,
    payload: { title: string; points?: number; content_html: string }
  ) =>
    request<LessonDto>(`/days/${dayId}/lesson`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  updateLesson: (
    lessonId: string,
    payload: { title?: string; points?: number; content_html?: string }
  ) =>
    request<LessonDto>(`/lessons/${lessonId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  deleteLesson: (lessonId: string) =>
    request<{ message: string }>(`/lessons/${lessonId}`, { method: "DELETE" }),

  updateQuiz: (
    quizId: string,
    payload: {
      title?: string;
      points?: number;
      questions: {
        question_text: string;
        options_json: string[];
        correct_index: number | null;
        explanation: string;
      }[];
    }
  ) =>
    request<QuizDto>(`/quizzes/${quizId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  deleteQuiz: (quizId: string) =>
    request<{ message: string }>(`/quizzes/${quizId}`, { method: "DELETE" }),

  // Student
  listStudentCourses: (category?: string) => {
    const query = new URLSearchParams();
    if (category && category !== "All") query.set("category", category);
    const qs = query.toString();
    return request<StudentCourseCardDto[]>(`/student/courses${qs ? `?${qs}` : ""}`);
  },

  getStudentCourse: (slug: string) =>
    request<StudentCourseDetailDto>(`/student/courses/${encodeURIComponent(slug)}`),

  submitStudentQuiz: (quizId: string, answers: Record<string, number>) =>
    request<StudentQuizSubmitResponse>(`/student/quizzes/${quizId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    }),

  completeStudentLesson: (lessonId: string) =>
    request<LessonCompleteResponse>(`/student/lessons/${lessonId}/complete`, {
      method: "POST",
    }),

  getStudentActivity: (
    range: "weekly" | "monthly" | "90d" | "all" = "weekly",
    options?: {
      item_type?: "all" | "lesson" | "quiz";
      limit?: number;
      offset?: number;
    }
  ) => {
    const query = new URLSearchParams({ range });
    if (options?.item_type && options.item_type !== "all") {
      query.set("item_type", options.item_type);
    }
    if (options?.limit !== undefined) query.set("limit", String(options.limit));
    if (options?.offset !== undefined) query.set("offset", String(options.offset));
    return request<StudentActivityDto>(`/student/activity?${query.toString()}`);
  },

  getStudentLeaderboard: (
    period: "weekly" | "allTime",
    options?: { page?: number; page_size?: number }
  ) => {
    const query = new URLSearchParams({ period });
    if (options?.page !== undefined) query.set("page", String(options.page));
    if (options?.page_size !== undefined) {
      query.set("page_size", String(options.page_size));
    }
    return request<LeaderboardResponseDto>(
      `/student/leaderboard?${query.toString()}`
    );
  },

  searchStudentContent: (q: string) =>
    request<StudentSearchResponseDto>(
      `/student/search?q=${encodeURIComponent(q.trim())}`
    ),

  // Student Auth (Google + WhatsApp OTP)
  studentGoogleLogin: (credential: string) =>
    request<StudentMeDto>("/auth/student/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential }),
    }),

  getStudentMe: () => request<StudentMeDto>("/auth/student/me"),

  sendWhatsAppOtp: (whatsapp_number: string) =>
    request<SendOtpResponse>("/auth/student/whatsapp/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ whatsapp_number }),
    }),

  verifyWhatsAppOtp: (whatsapp_number: string, otp_code: string) =>
    request<VerifyOtpResponse>("/auth/student/whatsapp/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ whatsapp_number, otp_code }),
    }),

  completeStudentProfile: (payload: {
    full_name: string;
    whatsapp_number: string;
    occupation?: string;
    college?: string;
    city?: string;
    whatsapp_opt_in?: boolean;
  }) =>
    request<StudentMeDto>("/auth/student/complete-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  updateStudentProfile: (payload: {
    full_name?: string;
    occupation?: string;
    college?: string;
    city?: string;
    whatsapp_opt_in?: boolean;
  }) =>
    request<StudentMeDto>("/auth/student/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  studentLogout: () =>
    request<{ message: string }>("/auth/student/logout", { method: "POST" }),

  // Staff Auth (Separate Content Manager & Program Manager Login)
  staffLogin: (payload: {
    email: string;
    password: string;
    expected_role?: StaffRole;
  }) =>
    request<StaffMeDto>("/auth/staff/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  staffDevLogin: (role: "content_manager" | "program_manager" | "faculty") =>
    request<StaffMeDto>("/auth/staff/dev-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    }),

  getStaffMe: () => request<StaffMeDto>("/auth/staff/me"),

  staffLogout: () =>
    request<{ message: string }>("/auth/staff/logout", { method: "POST" }),

  // Program Manager — Real Overview & Student Management
  getPMOverview: () => request<PMOverviewDto>("/program-manager/overview"),

  getPMStudentSummary: (userId: string) =>
    request<PMStudentDetailSummaryDto>(
      `/program-manager/students/${userId}/summary`
    ),

  listPMStudents: (params?: {
    status?: string;
    q?: string;
    page?: number;
    page_size?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.q?.trim()) query.set("q", params.q.trim());
    if (params?.page) query.set("page", String(params.page));
    if (params?.page_size) query.set("page_size", String(params.page_size));
    const qs = query.toString();
    return request<PMStudentListResponse>(
      `/program-manager/students${qs ? `?${qs}` : ""}`
    );
  },

  approvePMStudent: (userId: string) =>
    request<PMStudentRowDto>(`/program-manager/students/${userId}/approve`, {
      method: "POST",
    }),

  rejectPMStudent: (userId: string, reason: string) =>
    request<PMStudentRowDto>(`/program-manager/students/${userId}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }),

  suspendPMStudent: (userId: string, reason: string) =>
    request<PMStudentRowDto>(`/program-manager/students/${userId}/suspend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }),

  bulkApprovePMStudents: (user_ids: string[]) =>
    request<{ message: string }>("/program-manager/students/bulk-approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_ids }),
    }),

  // Class Tests — Content Manager
  listDayClassTests: (dayId: string) =>
    request<ClassTestDto[]>(`/days/${dayId}/class-tests`),

  createDayClassTest: (
    dayId: string,
    payload: {
      title: string;
      set_label: string;
      duration_minutes: number;
      core_max_marks: number;
      stretch_max_marks: number;
      pass_marks: number;
      status?: "draft" | "published";
    }
  ) =>
    request<ClassTestDto>(`/days/${dayId}/class-tests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  updateClassTest: (
    testId: string,
    payload: {
      title?: string;
      set_label?: string;
      paper_html?: string;
      duration_minutes?: number;
      core_max_marks?: number;
      stretch_max_marks?: number;
      pass_marks?: number;
      status?: "draft" | "published";
      results_published?: boolean;
    }
  ) =>
    request<ClassTestDto>(`/class-tests/${testId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  deleteClassTest: (testId: string) =>
    request<{ message: string }>(`/class-tests/${testId}`, {
      method: "DELETE",
    }),

  uploadClassTestPaper: (testId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<ClassTestDto>(`/class-tests/${testId}/upload-paper`, {
      method: "POST",
      body: form,
    });
  },

  uploadClassTestStarterFiles: (testId: string, files: File[]) => {
    const form = new FormData();
    for (const f of files) form.append("files", f);
    return request<ClassTestFileDto[]>(`/class-tests/${testId}/upload-files`, {
      method: "POST",
      body: form,
    });
  },

  deleteClassTestFile: (fileId: string) =>
    request<{ message: string }>(`/class-tests/files/${fileId}`, {
      method: "DELETE",
    }),

  // Faculty Portal — Live Unlock Codes, Grading & Scores Tracker
  getFacultyOverview: () => request<FacultyOverviewDto>("/faculty/overview"),

  listFacultyTests: () => request<ClassTestDto[]>("/faculty/tests"),

  generateTestUnlockCode: (testId: string, valid_minutes: number) =>
    request<GenerateUnlockCodeResponse>(`/faculty/tests/${testId}/unlock-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ valid_minutes }),
    }),

  lockTestUnlockCode: (testId: string) =>
    request<{ message: string }>(`/faculty/tests/${testId}/lock-code`, {
      method: "POST",
    }),

  togglePublishTestResults: (testId: string, published: boolean) =>
    request<ClassTestDto>(
      `/faculty/tests/${testId}/publish-results?published=${published}`,
      { method: "POST" }
    ),

  listFacultyTestAttempts: (testId: string) =>
    request<FacultyAttemptRowDto[]>(`/faculty/tests/${testId}/attempts`),

  gradeFacultyTestAttempt: (
    attemptId: string,
    payload: { core_marks: number; stretch_marks: number; feedback: string }
  ) =>
    request<FacultyAttemptRowDto>(`/faculty/attempts/${attemptId}/grade`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  resetFacultyTestAttempt: (attemptId: string) =>
    request<{ message: string }>(`/faculty/attempts/${attemptId}`, {
      method: "DELETE",
    }),

  listFacultyStudents: (params?: {
    search?: string;
    page?: number;
    page_size?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set("search", params.search.trim());
    if (params?.page) query.set("page", String(params.page));
    if (params?.page_size) query.set("page_size", String(params.page_size));
    const qs = query.toString();
    return request<FacultyStudentScoresResponse>(
      `/faculty/students${qs ? `?${qs}` : ""}`
    );
  },

  // Student Class Tests
  listStudentTestResults: () =>
    request<StudentPublishedTestResultDto[]>("/student/test-results"),

  getStudentClassTest: (testId: string) =>
    request<StudentTestDetailDto>(`/student/tests/${testId}`),

  unlockStudentClassTest: (testId: string, code: string) =>
    request<StudentTestDetailDto>(`/student/tests/${testId}/unlock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    }),

  submitStudentClassTest: (testId: string, file: File, note = "") => {
    const form = new FormData();
    form.append("file", file);
    form.append("note", note);
    return request<StudentTestDetailDto>(`/student/tests/${testId}/submit`, {
      method: "POST",
      body: form,
    });
  },

  // Course Projects — Content Manager
  cmListProjects: (courseId?: string) =>
    request<ProjectAdminDto[]>(
      `/projects/cm${courseId ? `?course_id=${encodeURIComponent(courseId)}` : ""}`
    ),

  cmCreateProject: (payload: {
    course_id: string;
    title: string;
    description?: string;
    brief_html?: string;
    due_date?: string | null;
    status?: ProjectStatus;
    order_index?: number;
  }) =>
    request<ProjectAdminDto>("/projects/cm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  cmUpdateProject: (
    projectId: string,
    payload: {
      course_id?: string;
      title?: string;
      description?: string;
      brief_html?: string;
      due_date?: string | null;
      clear_due_date?: boolean;
      status?: ProjectStatus;
      order_index?: number;
    }
  ) =>
    request<ProjectAdminDto>(`/projects/cm/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  cmDeleteProject: (projectId: string) =>
    request<void>(`/projects/cm/${projectId}`, { method: "DELETE" }),

  cmUploadProjectBrief: (projectId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<ProjectAdminDto>(`/projects/cm/${projectId}/brief`, {
      method: "POST",
      body: form,
    });
  },

  cmUploadProjectFiles: (
    projectId: string,
    files: File[],
    relativePaths?: string[]
  ) => {
    const form = new FormData();
    files.forEach((f, idx) => {
      form.append("files", f);
      if (relativePaths && relativePaths[idx]) {
        form.append("relative_paths", relativePaths[idx]);
      }
    });
    return request<ProjectAdminDto>(`/projects/cm/${projectId}/files`, {
      method: "POST",
      body: form,
    });
  },

  cmDeleteProjectFile: (fileId: string) =>
    request<void>(`/projects/cm/files/${fileId}`, { method: "DELETE" }),

  cmDeleteProjectFolder: (projectId: string, folder: string) =>
    request<void>(
      `/projects/cm/${projectId}/folders?folder=${encodeURIComponent(folder)}`,
      { method: "DELETE" }
    ),

  // Course Projects — Student
  studentListProjects: (courseId?: string) =>
    request<StudentProjectsListDto>(
      `/student/projects${courseId ? `?course_id=${encodeURIComponent(courseId)}` : ""}`
    ),

  studentGetProject: (projectId: string) =>
    request<StudentProjectDetailDto>(`/student/projects/${projectId}`),

  studentSubmitProject: (projectId: string, file: File, note = "") => {
    const form = new FormData();
    form.append("file", file);
    form.append("note", note);
    return request<StudentProjectDetailDto>(
      `/student/projects/${projectId}/submit`,
      {
        method: "POST",
        body: form,
      }
    );
  },

  // Course Projects — Faculty
  facultyListProjects: (params?: {
    course_id?: string;
    project_id?: string;
    status?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.course_id) query.set("course_id", params.course_id);
    if (params?.project_id) query.set("project_id", params.project_id);
    if (params?.status && params.status !== "all")
      query.set("status", params.status);
    const qs = query.toString();
    return request<FacultyProjectsResponseDto>(
      `/faculty/projects${qs ? `?${qs}` : ""}`
    );
  },

  facultyReviewProject: (
    submissionId: string,
    payload: { status: "revisions_required" | "approved"; feedback: string }
  ) =>
    request<FacultySubmissionRowDto>(
      `/faculty/projects/submissions/${submissionId}/review`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    ),
};
