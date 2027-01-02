"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  Paperclip,
  RotateCcw,
} from "lucide-react";
import { api } from "@/lib/api";
import type {
  ProjectCourseOptionDto,
  StudentProjectCardDto,
  StudentProjectCardStatus,
} from "@/types/project";
import { CardGridSkeleton } from "@/components/ui/skeletons";

function StatusBadge({ status }: { status: StudentProjectCardStatus }) {
  if (status === "approved") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E3F9F1] px-2.5 py-0.5 text-[11px] font-bold text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Approved
      </span>
    );
  }
  if (status === "revisions_required") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF3E4] px-2.5 py-0.5 text-[11px] font-bold text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300">
        <RotateCcw className="h-3.5 w-3.5" />
        Revisions Required
      </span>
    );
  }
  if (status === "submitted") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-bold text-[#3730A3] dark:bg-indigo-500/15 dark:text-indigo-300">
        <Clock className="h-3.5 w-3.5" />
        Submitted
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#475569] dark:bg-slate-800 dark:text-slate-300">
      Not Started
    </span>
  );
}

export default function StudentProjectsPage() {
  const [courses, setCourses] = useState<ProjectCourseOptionDto[]>([]);
  const [projects, setProjects] = useState<StudentProjectCardDto[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .studentListProjects()
      .then((res) => {
        if (!active) return;
        setCourses(res.courses);
        setProjects(res.projects);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // 100% dynamic pills matching the Courses page (All + real DB categories/titles)
  const filterLabels = useMemo(() => {
    const unique = Array.from(
      new Set(
        courses
          .map((c) => (c.category && c.category.trim()) || c.title)
          .filter(Boolean)
      )
    );
    return ["All", ...unique];
  }, [courses]);

  const filteredProjects = useMemo(() => {
    if (activeFilter === "All") return projects;
    return projects.filter((p) => {
      const label =
        (p.course_category && p.course_category.trim()) || p.course_title;
      return label === activeFilter;
    });
  }, [projects, activeFilter]);

  return (
    <div className="space-y-6">
      {/* Compact Navy Header Banner matching Courses page */}
      <section className="relative overflow-hidden rounded-xl bg-[#05192D] px-5 py-6 text-white sm:px-8 sm:py-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#03EF62]/12 blur-[70px]"
        />
        <div className="relative">
          <div className="max-w-2xl">
            <h1 className="font-headline text-[24px] font-bold leading-tight tracking-[-0.02em] sm:text-[28px]">
              Real World Projects
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-[#CBD5E1]">
              Tackle realistic scenarios with hands-on files, structured briefs,
              and guided faculty feedback. Put your skills to work and build
              portfolio-ready outcomes.
            </p>
          </div>
        </div>
      </section>

      {/* Dynamic Filter Pills (always visible when courses exist — exact Courses page style) */}
      {!loading && filterLabels.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {filterLabels.map((label) => {
            const active = activeFilter === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setActiveFilter(label)}
                className={`cursor-pointer rounded-full border px-4 py-1.5 text-[12.5px] font-semibold transition ${
                  active
                    ? "border-[#05192D] bg-[#05192D] text-white dark:border-[#03EF62] dark:bg-[#03EF62] dark:text-[#05192D]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#05192D] dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:border-slate-600"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <CardGridSkeleton count={3} />
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center dark:border-slate-800 dark:bg-[#111827]">
          <FolderKanban className="mx-auto h-9 w-9 text-[#64748B]" />
          <h2 className="mt-3 font-headline text-[17px] font-bold text-[#05192D] dark:text-white">
            No projects published yet
          </h2>
          <p className="mt-1 text-[13.5px] text-[#64748B] dark:text-slate-400">
            Projects uploaded by the Content Manager will appear here
            automatically.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="group flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#05192D]/40 hover:shadow-md dark:border-slate-800 dark:bg-[#111827] dark:hover:border-[#03EF62]/50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="truncate rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#05192D] dark:bg-slate-800 dark:text-slate-200">
                  {project.course_category || project.course_title}
                </span>
                <StatusBadge status={project.submission_status} />
              </div>

              <h2 className="mt-3.5 font-headline text-[17px] font-bold leading-snug text-[#05192D] dark:text-white">
                {project.title}
              </h2>

              {project.description && (
                <p className="mt-1.5 line-clamp-2 flex-1 text-[13px] leading-relaxed text-[#5B6B7F] dark:text-slate-400">
                  {project.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3 text-[12px] font-medium text-[#64748B] dark:text-slate-400">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Paperclip className="h-3.5 w-3.5" />
                  {project.files_count}{" "}
                  {project.files_count === 1 ? "file" : "files"}
                </span>
                {project.due_date && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Due {new Date(project.due_date).toLocaleDateString()}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#EDF2F7] pt-3.5 text-[13px] font-bold text-[#05192D] dark:border-slate-800 dark:text-[#03EF62]">
                <span>
                  {project.submission_status === "revisions_required"
                    ? "View Feedback & Resubmit"
                    : project.submission_status === "not_started"
                      ? "Open Project"
                      : "Open Workspace"}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
