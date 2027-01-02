"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  Clock,
  Download,
  FolderKanban,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import type {
  FacultyProjectOptionDto,
  FacultySubmissionRowDto,
  ProjectCourseOptionDto,
  ProjectSubmissionStatus,
} from "@/types/project";
import { BACKDROP_VARIANTS, DRAWER_RIGHT_VARIANTS } from "@/lib/motion";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { UserAvatar } from "@/components/layout/user-avatar";
import { TableRowsSkeleton } from "@/components/ui/skeletons";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusPill({ status }: { status: ProjectSubmissionStatus }) {
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F9F1] px-2.5 py-0.5 text-[11.5px] font-bold text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Approved
      </span>
    );
  }
  if (status === "revisions_required") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E4] px-2.5 py-0.5 text-[11.5px] font-bold text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300">
        <RotateCcw className="h-3.5 w-3.5" />
        Revisions Required
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11.5px] font-bold text-[#3730A3] dark:bg-indigo-500/15 dark:text-indigo-300">
      <Clock className="h-3.5 w-3.5" />
      Pending Review
    </span>
  );
}

export default function FacultyProjectsPage() {
  const { toast } = useUiFeedback();
  const [courses, setCourses] = useState<ProjectCourseOptionDto[]>([]);
  const [projects, setProjects] = useState<FacultyProjectOptionDto[]>([]);
  const [submissions, setSubmissions] = useState<FacultySubmissionRowDto[]>([]);
  const [counts, setCounts] = useState({
    total: 0,
    submitted: 0,
    revisions_required: 0,
    approved: 0,
  });

  const [courseFilter, setCourseFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);

  const [activeRow, setActiveRow] = useState<FacultySubmissionRowDto | null>(
    null
  );
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState<"revisions_required" | "approved" | null>(
    null
  );

  const loadData = useCallback(
    async (
      cId: string,
      pId: string,
      st: string,
      isInitial = false
    ) => {
      if (isInitial) setInitialLoading(true);
      else setFetching(true);
      try {
        const res = await api.facultyListProjects({
          course_id: cId || undefined,
          project_id: pId || undefined,
          status: st,
        });
        setCourses(res.courses);
        setProjects(res.projects);
        setCounts(res.counts);
        setSubmissions(res.submissions);
      } catch (err) {
        toast.error(
          "Could not load submissions",
          err instanceof Error ? err.message : "Please try again."
        );
      } finally {
        setInitialLoading(false);
        setFetching(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    void loadData(courseFilter, projectFilter, statusFilter, initialLoading);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseFilter, projectFilter, statusFilter]);

  const openReview = (row: FacultySubmissionRowDto) => {
    setActiveRow(row);
    setFeedback(row.feedback || "");
  };

  const handleDecision = async (decision: "revisions_required" | "approved") => {
    if (!activeRow) return;
    if (decision === "revisions_required" && !feedback.trim()) {
      toast.error(
        "Feedback required",
        "Tell the student briefly what needs to be revised."
      );
      return;
    }

    setSaving(decision);
    try {
      await api.facultyReviewProject(activeRow.id, {
        status: decision,
        feedback: feedback.trim(),
      });
      toast.success(
        decision === "approved" ? "Project approved" : "Marked for revisions"
      );
      setActiveRow(null);
      await loadData(courseFilter, projectFilter, statusFilter, false);
    } catch (err) {
      toast.error(
        "Review failed",
        err instanceof Error ? err.message : "Please try again."
      );
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#059669] dark:text-[#03EF62]">
          Project Review
        </p>
        <h1 className="mt-1 font-headline text-[26px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
          Student Projects
        </h1>
        <p className="mt-1 text-[13.5px] text-[#5B6B7F] dark:text-slate-400">
          Download submitted files, share feedback, and mark each project as
          Revisions Required or Approved.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          { label: "Pending Review", value: counts.submitted, color: "text-[#3730A3] dark:text-indigo-300" },
          { label: "Revisions Required", value: counts.revisions_required, color: "text-[#9A3412] dark:text-amber-300" },
          { label: "Approved", value: counts.approved, color: "text-[#059669] dark:text-[#03EF62]" },
          { label: "Total Submissions", value: counts.total, color: "text-[#05192D] dark:text-white" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827]"
          >
            <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#64748B] dark:text-slate-400">
              {kpi.label}
            </p>
            <p className={`mt-1.5 font-headline text-[24px] font-bold tabular-nums ${kpi.color}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827]">
        <select
          value={courseFilter}
          onChange={(e) => {
            setCourseFilter(e.target.value);
            setProjectFilter("");
          }}
          className="h-9 rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium text-[#05192D] outline-none transition focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-[#03EF62]"
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="h-9 rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium text-[#05192D] outline-none transition focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-[#03EF62]"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] font-medium text-[#05192D] outline-none transition focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-[#03EF62]"
        >
          <option value="all">All Statuses</option>
          <option value="submitted">Pending Review</option>
          <option value="revisions_required">Revisions Required</option>
          <option value="approved">Approved</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="overflow-x-auto">
          <table
            className={`w-full border-collapse text-left text-[13.5px] transition-opacity ${
              fetching && !initialLoading ? "opacity-65" : "opacity-100"
            }`}
          >
            <thead className="border-b border-[#EDF2F7] bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Student</th>
                <th className="px-4 py-3.5">Course / Project</th>
                <th className="px-4 py-3.5">Submitted File</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {initialLoading ? (
                <TableRowsSkeleton rows={5} cols={5} />
              ) : submissions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <FolderKanban className="mx-auto h-8 w-8 text-[#94A3B8] dark:text-slate-500" />
                    <p className="mt-2 text-[14px] font-semibold text-[#05192D] dark:text-white">
                      No project submissions yet
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#64748B] dark:text-slate-400">
                      Student uploads will appear here automatically.
                    </p>
                  </td>
                </tr>
              ) : (
                submissions.map((row) => (
                  <tr key={row.id} className="transition hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          name={row.student_name}
                          avatarUrl={row.student_avatar_url}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#05192D] dark:text-white">
                            {row.student_name}
                          </p>
                          <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                            {row.student_email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#05192D] dark:text-white">
                        {row.project_title}
                      </p>
                      <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                        {row.course_title}
                      </p>
                    </td>

                    <td className="px-4 py-3.5">
                      <a
                        href={getDownloadUrl(row.download_url)}
                        className="inline-flex max-w-[220px] items-center gap-1.5 font-medium text-[#05192D] hover:underline dark:text-slate-100"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                        <span className="truncate">{row.submission_filename}</span>
                      </a>
                      <p className="text-[11.5px] text-[#94A3B8] dark:text-slate-500">
                        {formatBytes(row.submission_size_bytes)} ·{" "}
                        {new Date(row.submitted_at).toLocaleDateString()}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusPill status={row.status} />
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openReview(row)}
                        className="inline-flex h-8 cursor-pointer items-center rounded-[6px] bg-[#05192D] px-3.5 text-[12px] font-bold text-white transition hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958]"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Drawer */}
      <AnimatePresence>
        {activeRow && (
          <motion.div
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={BACKDROP_VARIANTS}
            className="fixed inset-0 z-50 flex justify-end bg-[#05192D]/60 backdrop-blur-[2px]"
            onClick={() => setActiveRow(null)}
          >
            <motion.div
              variants={DRAWER_RIGHT_VARIANTS}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl dark:border-l dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
                <div>
                  <h2 className="font-headline text-[17px] font-bold text-[#05192D] dark:text-white">
                    Review Submission
                  </h2>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                    {activeRow.project_title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRow(null)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar
                      name={activeRow.student_name}
                      avatarUrl={activeRow.student_avatar_url}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#05192D] dark:text-white">
                        {activeRow.student_name}
                      </p>
                      <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                        {activeRow.student_email}
                      </p>
                    </div>
                  </div>
                  <StatusPill status={activeRow.status} />
                </div>

                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-700 dark:bg-slate-900/70">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                    Submitted File
                  </p>
                  <a
                    href={getDownloadUrl(activeRow.download_url)}
                    className="mt-1.5 flex items-center justify-between gap-2 text-[13.5px] font-semibold text-[#05192D] hover:underline dark:text-white"
                  >
                    <span className="truncate">
                      {activeRow.submission_filename}
                    </span>
                    <Download className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                  </a>
                  <p className="mt-1 text-[11.5px] text-[#64748B] dark:text-slate-400">
                    {formatBytes(activeRow.submission_size_bytes)} ·{" "}
                    {new Date(activeRow.submitted_at).toLocaleString()}
                  </p>
                </div>

                {activeRow.student_note && (
                  <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900/70">
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                      Student Note
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-[13.5px] text-[#05192D] dark:text-slate-100">
                      {activeRow.student_note}
                    </p>
                  </div>
                )}

                <div>
                  <label className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#475569] dark:text-slate-300">
                    Faculty Feedback
                  </label>
                  <p className="mt-0.5 text-[11.5px] text-[#64748B] dark:text-slate-400">
                    Required when requesting revisions. Optional when approving.
                  </p>
                  <textarea
                    rows={5}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Write clear, actionable feedback for the student..."
                    className="mt-2 w-full rounded-[6px] border border-[#CBD5E1] bg-white p-3 text-[13.5px] text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[#E2E8F0] p-4 dark:border-slate-800">
                <button
                  type="button"
                  disabled={saving !== null}
                  onClick={() => void handleDecision("revisions_required")}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-amber-300 bg-[#FFF3E4] text-[13px] font-bold text-[#9A3412] transition hover:bg-amber-100 disabled:opacity-60 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                >
                  {saving === "revisions_required" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RotateCcw className="h-4 w-4" />
                  )}
                  Revisions
                </button>
                <button
                  type="button"
                  disabled={saving !== null}
                  onClick={() => void handleDecision("approved")}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#05192D] text-[13px] font-bold text-white transition hover:bg-[#0D2B4A] disabled:opacity-60 dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958]"
                >
                  {saving === "approved" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-[#03EF62] dark:text-[#05192D]" />
                  )}
                  Approve
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
