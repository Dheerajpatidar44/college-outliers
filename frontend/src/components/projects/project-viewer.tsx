"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Loader2,
  Paperclip,
  RotateCcw,
  Upload,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import type { StudentProjectDetailDto } from "@/types/project";
import { BrandLogo } from "@/components/layout/brand-logo";
import { StarterFilesBrowser } from "@/components/projects/starter-files-browser";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { cn } from "@/lib/utils";

type TabKey = "brief" | "files" | "submit";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ProjectViewer({
  initialProject,
}: {
  initialProject: StudentProjectDetailDto;
}) {
  const { toast } = useUiFeedback();
  const [project, setProject] = useState<StudentProjectDetailDto>(initialProject);
  const [activeTab, setActiveTab] = useState<TabKey>("brief");

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [note, setNote] = useState(initialProject.submission?.student_note ?? "");
  const [submitting, setSubmitting] = useState(false);

  const sub = project.submission;
  const isApproved = sub?.status === "approved";
  const needsRevision = sub?.status === "revisions_required";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error(
        "Attach your file",
        "Please select your completed project file before submitting."
      );
      return;
    }

    setSubmitting(true);
    try {
      const updated = await api.studentSubmitProject(
        project.id,
        selectedFile,
        note
      );
      setProject(updated);
      setSelectedFile(null);
      toast.success(
        "Project submitted",
        "Your submission has been sent to Faculty for review."
      );
    } catch (err) {
      toast.error(
        "Submission failed",
        err instanceof Error ? err.message : "Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const statusPill = sub ? (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold sm:px-3 sm:text-[11.5px]",
        isApproved
          ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
          : needsRevision
            ? "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
            : "bg-[#EEF2FF] text-[#3730A3] dark:bg-indigo-500/15 dark:text-indigo-300"
      )}
    >
      {isApproved ? (
        <>
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Approved</span>
        </>
      ) : needsRevision ? (
        <>
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Revisions</span>
        </>
      ) : (
        <>
          <Clock className="h-3.5 w-3.5" />
          <span>Submitted</span>
        </>
      )}
    </span>
  ) : (
    <span className="inline-flex shrink-0 items-center rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-bold text-[#475569] dark:bg-slate-800 dark:text-slate-300">
      Not Started
    </span>
  );

  const tabs: {
    key: TabKey;
    label: string;
    shortLabel: string;
    subtitle: string;
    icon: typeof FileText;
    badge?: string;
  }[] = [
    {
      key: "brief",
      label: "Project Brief",
      shortLabel: "Brief",
      subtitle: project.brief_filename ? "Document ready" : "Overview",
      icon: FileText,
    },
    {
      key: "files",
      label: "Starter Files",
      shortLabel: "Files",
      subtitle: `${project.starter_files.length} ${
        project.starter_files.length === 1 ? "item" : "items"
      }`,
      icon: Paperclip,
      badge: String(project.starter_files.length),
    },
    {
      key: "submit",
      label: "Submit Work",
      shortLabel: "Submit",
      subtitle: isApproved
        ? "Approved"
        : needsRevision
          ? "Needs revision"
          : sub
            ? "Awaiting review"
            : "Upload solution",
      icon: Upload,
    },
  ];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-[#05192D] dark:bg-[#0B0F19] dark:text-slate-100 lg:bg-[#F5F7FA]">
      {/* Slim Top Header matching Course Viewer */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-3 dark:border-slate-800 dark:bg-[#111827] sm:h-16 sm:gap-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            href="/projects"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[12px] font-semibold text-[#05192D] transition hover:bg-[#EDF2F7] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:h-9 sm:px-3 sm:text-[13px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Projects</span>
          </Link>
          <div className="hidden sm:block">
            <BrandLogo href="/" variant="short" imgClassName="h-8 w-8" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-headline text-[14px] font-bold leading-tight text-[#05192D] dark:text-white sm:text-[15.5px]">
              {project.title}
            </p>
            <p className="hidden truncate text-[11.5px] font-medium text-[#64748B] dark:text-slate-400 sm:block">
              {project.course_category || project.course_title}
              {project.due_date
                ? ` · Due ${new Date(project.due_date).toLocaleDateString()}`
                : ""}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">{statusPill}</div>
      </header>

      {/* Mobile Tab Switcher (< lg) */}
      <div className="grid shrink-0 grid-cols-3 border-b border-[#E2E8F0] bg-[#F8FAFC] p-1.5 dark:border-slate-800 dark:bg-[#111827] lg:hidden">
        {tabs.map(({ key, shortLabel, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={cn(
                "flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-2 text-[12px] font-bold transition",
                active
                  ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                  : "text-[#64748B] dark:text-slate-400"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="mx-auto flex w-full max-w-[1440px] min-h-0 flex-1 gap-5 lg:p-5">
        {/* Desktop Outline Sidebar (lg+) */}
        <aside className="hidden w-72 shrink-0 flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:flex">
          <div className="border-b border-[#EDF2F7] px-4 py-3.5 dark:border-slate-800">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#059669] dark:text-[#03EF62]">
              Project Workspace
            </p>
            <p className="mt-1 truncate text-[13.5px] font-bold text-[#05192D] dark:text-white">
              {project.course_title}
            </p>
            {project.due_date && (
              <p className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-[#64748B] dark:text-slate-400">
                <Calendar className="h-3 w-3" />
                Due {new Date(project.due_date).toLocaleDateString()}
              </p>
            )}
          </div>

          <nav className="flex-1 space-y-1.5 p-3">
            {tabs.map(({ key, label, subtitle, icon: Icon, badge }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3.5 py-3 text-left transition",
                    active
                      ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                      : "text-[#334155] hover:bg-[#F1F5F9] dark:text-slate-300 dark:hover:bg-slate-800"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
                      active
                        ? "bg-white/15 text-[#03EF62] dark:bg-[#05192D]/15 dark:text-[#05192D]"
                        : "bg-[#F1F5F9] text-[#05192D] dark:bg-slate-800 dark:text-slate-200"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-bold leading-tight">
                      {label}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 block truncate text-[11.5px]",
                        active
                          ? "text-[#CBD5E1] dark:text-[#05192D]/75"
                          : "text-[#64748B] dark:text-slate-400"
                      )}
                    >
                      {subtitle}
                    </span>
                  </span>
                  {badge && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums",
                        active
                          ? "bg-[#03EF62] text-[#05192D] dark:bg-[#05192D] dark:text-white"
                          : "bg-[#EDF2F7] text-[#475569] dark:bg-slate-800 dark:text-slate-300"
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {sub && (needsRevision || isApproved) && (
            <div className="border-t border-[#EDF2F7] p-3 dark:border-slate-800">
              <div
                className={cn(
                  "rounded-lg p-3 text-[12px] font-semibold",
                  isApproved
                    ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                    : "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
                )}
              >
                {isApproved
                  ? "Approved by Faculty"
                  : "Faculty requested revisions — check Submit Work tab."}
              </div>
            </div>
          )}
        </aside>

        {/* Focused Reading / Action Panel */}
        <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto bg-white px-4 py-5 dark:bg-[#111827] sm:px-6 sm:py-6 lg:rounded-xl lg:border lg:border-[#E2E8F0] lg:p-9 lg:dark:border-slate-800">
            {activeTab === "brief" && (
              <article className="mx-auto max-w-3xl select-text space-y-5">
                <div className="border-b border-[#EDF2F7] pb-4 dark:border-slate-800">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#059669] dark:text-[#03EF62]">
                    {project.course_category || project.course_title} · Project Brief
                  </p>
                  <h1 className="mt-1.5 font-headline text-[24px] font-bold leading-tight tracking-[-0.02em] text-[#05192D] dark:text-white sm:text-[28px]">
                    {project.title}
                  </h1>
                  {project.description && (
                    <p className="mt-2 text-[14.5px] leading-relaxed text-[#5B6B7F] dark:text-slate-400">
                      {project.description}
                    </p>
                  )}
                </div>

                {sub && (needsRevision || isApproved) && sub.feedback && (
                  <div
                    className={cn(
                      "rounded-xl border p-4",
                      isApproved
                        ? "border-[#059669]/40 bg-[#E3F9F1]/70 dark:border-[#03EF62]/40 dark:bg-emerald-500/10"
                        : "border-amber-300 bg-[#FFF3E4] dark:border-amber-500/40 dark:bg-amber-500/10"
                    )}
                  >
                    <p
                      className={cn(
                        "text-[11px] font-bold uppercase tracking-[0.08em]",
                        isApproved
                          ? "text-[#053B2C] dark:text-[#03EF62]"
                          : "text-[#9A3412] dark:text-amber-300"
                      )}
                    >
                      Faculty Feedback
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#05192D] dark:text-slate-100">
                      {sub.feedback}
                    </p>
                  </div>
                )}

                {project.brief_html ? (
                  <div
                    className="lesson-prose"
                    dangerouslySetInnerHTML={{ __html: project.brief_html }}
                  />
                ) : (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
                    <FileText className="mx-auto h-8 w-8 text-[#94A3B8]" />
                    <p className="mt-2 text-[14px] font-semibold text-[#05192D] dark:text-white">
                      No brief document uploaded yet
                    </p>
                    <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
                      Open the Starter Files tab to download your project kit.
                    </p>
                  </div>
                )}
              </article>
            )}

            {activeTab === "files" && (
              <div className="mx-auto max-w-3xl space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF2F7] pb-4 dark:border-slate-800">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#059669] dark:text-[#03EF62]">
                      Project Kit
                    </p>
                    <h2 className="mt-1 font-headline text-[22px] font-bold text-[#05192D] dark:text-white">
                      Starter Files &amp; Folders ({project.starter_files.length})
                    </h2>
                  </div>
                  {project.starter_files.length > 1 && (
                    <a
                      href={getDownloadUrl(
                        `/api/v1/projects/${project.id}/files/download-all`
                      )}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#05192D] px-3.5 text-[12.5px] font-bold text-white transition hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download All (.zip)
                    </a>
                  )}
                </div>

                {project.starter_files.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-10 text-center dark:border-slate-700 dark:bg-slate-900/40">
                    <Paperclip className="mx-auto h-8 w-8 text-[#94A3B8]" />
                    <p className="mt-2 text-[14px] font-semibold text-[#05192D] dark:text-white">
                      No starter files attached yet
                    </p>
                  </div>
                ) : (
                  <StarterFilesBrowser
                    projectId={project.id}
                    files={project.starter_files}
                  />
                )}
              </div>
            )}

            {activeTab === "submit" && (
              <div className="mx-auto max-w-2xl space-y-5">
                <div className="border-b border-[#EDF2F7] pb-4 dark:border-slate-800">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#059669] dark:text-[#03EF62]">
                    Final Deliverable
                  </p>
                  <h2 className="mt-1 font-headline text-[22px] font-bold text-[#05192D] dark:text-white">
                    Submit Your Work
                  </h2>
                </div>

                {sub && (needsRevision || isApproved) && sub.feedback && (
                  <div
                    className={cn(
                      "rounded-xl border p-4",
                      isApproved
                        ? "border-[#059669]/40 bg-[#E3F9F1]/70 dark:border-[#03EF62]/40 dark:bg-emerald-500/10"
                        : "border-amber-300 bg-[#FFF3E4] dark:border-amber-500/40 dark:bg-amber-500/10"
                    )}
                  >
                    <p
                      className={cn(
                        "text-[11px] font-bold uppercase tracking-[0.08em]",
                        isApproved
                          ? "text-[#053B2C] dark:text-[#03EF62]"
                          : "text-[#9A3412] dark:text-amber-300"
                      )}
                    >
                      Faculty Feedback
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-[14px] leading-relaxed text-[#05192D] dark:text-slate-100">
                      {sub.feedback}
                    </p>
                  </div>
                )}

                {sub && (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-700 dark:bg-slate-900/60">
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                      Last Uploaded File
                    </p>
                    <a
                      href={getDownloadUrl(sub.download_url)}
                      className="mt-1.5 flex items-center justify-between gap-2 text-[14px] font-semibold text-[#05192D] hover:underline dark:text-white"
                    >
                      <span className="truncate">{sub.submission_filename}</span>
                      <Download className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#03EF62]" />
                    </a>
                    <p className="mt-1 text-[12px] text-[#64748B] dark:text-slate-400">
                      {formatBytes(sub.submission_size_bytes)} · Submitted{" "}
                      {new Date(sub.submitted_at).toLocaleString()}
                    </p>
                  </div>
                )}

                {isApproved ? (
                  <div className="flex items-start gap-2.5 rounded-xl bg-[#E3F9F1] p-4 text-[13.5px] font-semibold text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      This project has been approved by Faculty. Great work!
                    </span>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#475569] dark:text-slate-300">
                        {sub
                          ? "Upload Updated Solution File *"
                          : "Upload Solution File *"}
                      </label>
                      <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-8 text-center transition hover:border-[#05192D] dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-[#03EF62]">
                        <Upload className="h-7 w-7 text-[#059669] dark:text-[#03EF62]" />
                        <span className="mt-2.5 max-w-full truncate text-[13.5px] font-semibold text-[#05192D] dark:text-white">
                          {selectedFile
                            ? selectedFile.name
                            : "Click to choose your completed file"}
                        </span>
                        <span className="mt-1 text-[12px] text-[#64748B] dark:text-slate-400">
                          {selectedFile
                            ? formatBytes(selectedFile.size)
                            : "Supported: .xlsx, .xlsm, .docx, .pdf, .zip, .csv, .py, .sql"}
                        </span>
                        <input
                          type="file"
                          className="sr-only"
                          onChange={(e) =>
                            setSelectedFile(e.target.files?.[0] ?? null)
                          }
                        />
                      </label>
                    </div>

                    <div>
                      <label className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#475569] dark:text-slate-300">
                        Note for Faculty (Optional)
                      </label>
                      <textarea
                        rows={4}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Add a brief note about your work or any changes made..."
                        className="mt-1.5 w-full rounded-[6px] border border-[#CBD5E1] bg-white p-3 text-[13.5px] text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || !selectedFile}
                      className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-[#05192D] text-[14px] font-bold text-white transition hover:bg-[#0D2B4A] disabled:opacity-50 dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958]"
                    >
                      {submitting && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      {sub ? "Submit Updated Work" : "Submit Project"}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
