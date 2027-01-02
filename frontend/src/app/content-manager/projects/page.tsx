"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Calendar,
  FileText,
  FolderKanban,
  FolderUp,
  Loader2,
  Paperclip,
  Plus,
  Settings2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import type { CourseSummaryDto } from "@/types/course";
import type { ProjectAdminDto, ProjectStatus } from "@/types/project";
import { BACKDROP_VARIANTS, DRAWER_RIGHT_VARIANTS } from "@/lib/motion";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { CardGridSkeleton } from "@/components/ui/skeletons";
import { StarterFilesBrowser } from "@/components/projects/starter-files-browser";
import { cn } from "@/lib/utils";

type StudioTab = "details" | "brief" | "files";

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export default function ContentManagerProjectsPage() {
  const { toast, confirm } = useUiFeedback();
  const [courses, setCourses] = useState<CourseSummaryDto[]>([]);
  const [projects, setProjects] = useState<ProjectAdminDto[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [loading, setLoading] = useState(true);

  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<StudioTab>("details");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formCourseId, setFormCourseId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formDueDate, setFormDueDate] = useState("");
  const [formStatus, setFormStatus] = useState<ProjectStatus>("published");
  const [formOrder, setFormOrder] = useState(1);

  const [uploadingBrief, setUploadingBrief] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [courseList, projectList] = await Promise.all([
        api.listCourses(),
        api.cmListProjects(),
      ]);
      setCourses(courseList);
      setProjects(projectList);
    } catch (err) {
      toast.error(
        "Could not load projects",
        err instanceof Error ? err.message : "Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  // Course lookup for dynamic category pills matching Courses page
  const courseById = useMemo(() => {
    const map = new Map<string, CourseSummaryDto>();
    courses.forEach((c) => map.set(c.id, c));
    return map;
  }, [courses]);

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
      const course = courseById.get(p.course_id);
      const label =
        (course?.category && course.category.trim()) || p.course_title;
      return label === activeFilter;
    });
  }, [projects, activeFilter, courseById]);

  const openCreateStudio = () => {
    const matchedCourse =
      activeFilter === "All"
        ? courses[0]
        : courses.find(
            (c) =>
              ((c.category && c.category.trim()) || c.title) === activeFilter
          ) ?? courses[0];
    const defaultCourseId = matchedCourse?.id ?? "";
    setActiveProjectId(null);
    setStudioTab("details");
    setFormCourseId(defaultCourseId);
    setFormTitle("");
    setFormDescription("");
    setFormDueDate("");
    setFormStatus("published");
    const countForCourse = projects.filter(
      (p) => p.course_id === defaultCourseId
    ).length;
    setFormOrder(countForCourse + 1);
    setStudioOpen(true);
  };

  const openManageStudio = (p: ProjectAdminDto, tab: StudioTab = "details") => {
    setActiveProjectId(p.id);
    setStudioTab(tab);
    setFormCourseId(p.course_id);
    setFormTitle(p.title);
    setFormDescription(p.description);
    setFormDueDate(toDateInputValue(p.due_date));
    setFormStatus(p.status);
    setFormOrder(p.order_index);
    setStudioOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCourseId) {
      toast.error(
        "Select a course",
        "Choose which course this project belongs to."
      );
      return;
    }
    if (formTitle.trim().length < 2) {
      toast.error("Project title required", "Enter a clear project title.");
      return;
    }

    setSaving(true);
    try {
      const dueIso = formDueDate
        ? new Date(`${formDueDate}T23:59:59Z`).toISOString()
        : null;

      if (activeProject) {
        await api.cmUpdateProject(activeProject.id, {
          course_id: formCourseId,
          title: formTitle.trim(),
          description: formDescription.trim(),
          due_date: dueIso,
          clear_due_date: !formDueDate,
          status: formStatus,
          order_index: Number(formOrder) || 1,
        });
        toast.success("Project updated");
        await loadData();
      } else {
        const created = await api.cmCreateProject({
          course_id: formCourseId,
          title: formTitle.trim(),
          description: formDescription.trim(),
          due_date: dueIso,
          status: formStatus,
          order_index: Number(formOrder) || 1,
        });
        await loadData();
        setActiveProjectId(created.id);
        setStudioTab("brief");
        toast.success(
          "Project created",
          "Now upload the project brief and starter files."
        );
      }
    } catch (err) {
      toast.error(
        "Save failed",
        err instanceof Error ? err.message : "Could not save project."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (p: ProjectAdminDto) => {
    const ok = await confirm({
      title: "Delete project?",
      message: `Remove "${p.title}" along with its starter files and any student submissions?`,
      confirmText: "Delete",
      tone: "danger",
    });
    if (!ok.confirmed) return;
    try {
      await api.cmDeleteProject(p.id);
      toast.success("Project deleted");
      if (activeProjectId === p.id) {
        setStudioOpen(false);
        setActiveProjectId(null);
      }
      await loadData();
    } catch (err) {
      toast.error(
        "Delete failed",
        err instanceof Error ? err.message : "Please try again."
      );
    }
  };

  const handleUploadBrief = async (file: File | undefined) => {
    if (!file || !activeProject) return;
    setUploadingBrief(true);
    try {
      await api.cmUploadProjectBrief(activeProject.id, file);
      toast.success("Project brief uploaded");
      await loadData();
    } catch (err) {
      toast.error(
        "Brief upload failed",
        err instanceof Error ? err.message : "Use a .docx or .pdf file."
      );
    } finally {
      setUploadingBrief(false);
    }
  };

  const handleUploadFiles = async (
    fileList: FileList | null,
    isFolder = false
  ) => {
    if (!fileList || fileList.length === 0 || !activeProject) return;

    const ignoredNames = new Set([".ds_store", "desktop.ini", "thumbs.db"]);
    const validFiles: File[] = [];
    const relPaths: string[] = [];
    let skippedCount = 0;

    for (const file of Array.from(fileList)) {
      const lowerName = file.name.toLowerCase();
      if (ignoredNames.has(lowerName) || file.name.startsWith("~$")) {
        skippedCount += 1;
        continue;
      }
      validFiles.push(file);
      if (isFolder) {
        const rawRel =
          (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
          file.name;
        const rel = rawRel.replace(/\\/g, "/").replace(/^\/+/, "");
        relPaths.push(rel || file.name);
      }
    }

    if (validFiles.length === 0) {
      toast.error(
        "No supported files found",
        "The selected folder only contained hidden or temporary files."
      );
      return;
    }

    setUploadingFiles(true);
    try {
      await api.cmUploadProjectFiles(
        activeProject.id,
        validFiles,
        isFolder ? relPaths : undefined
      );
      toast.success(
        validFiles.length === 1
          ? "Starter file uploaded"
          : `${validFiles.length} files uploaded`,
        skippedCount > 0 ? `${skippedCount} temp/hidden file(s) skipped.` : undefined
      );
      await loadData();
    } catch (err) {
      toast.error(
        "File upload failed",
        err instanceof Error ? err.message : "Please try again."
      );
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleDeleteStarterFile = async (fileId: string, filename: string) => {
    const ok = await confirm({
      title: "Remove starter file?",
      message: `Delete "${filename}" from this project?`,
      confirmText: "Remove",
      tone: "danger",
    });
    if (!ok.confirmed) return;
    try {
      await api.cmDeleteProjectFile(fileId);
      toast.success("File removed");
      await loadData();
    } catch (err) {
      toast.error(
        "Could not remove file",
        err instanceof Error ? err.message : "Please try again."
      );
    }
  };

  const handleDeleteStarterFolder = async (
    folderName: string,
    count: number
  ) => {
    if (!activeProject) return;
    const ok = await confirm({
      title: `Delete folder "${folderName}"?`,
      message: `Remove this folder and all ${count} ${count === 1 ? "file" : "files"} inside it?`,
      confirmText: "Delete Folder",
      tone: "danger",
    });
    if (!ok.confirmed) return;
    try {
      await api.cmDeleteProjectFolder(activeProject.id, folderName);
      toast.success(`Folder "${folderName}" deleted`);
      await loadData();
    } catch (err) {
      toast.error(
        "Could not delete folder",
        err instanceof Error ? err.message : "Please try again."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#059669] dark:text-[#03EF62]">
            Content Studio
          </p>
          <h1 className="mt-1 font-headline text-[26px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
            Manage Projects
          </h1>
          <p className="mt-1 text-[13.5px] text-[#5B6B7F] dark:text-slate-400">
            Select any project card to open its clean studio drawer for Details,
            Brief, and Starter Files &amp; Folders.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateStudio}
          disabled={courses.length === 0}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-[#05192D] px-4 text-[13px] font-bold text-white transition hover:bg-[#0D2B4A] disabled:opacity-50 dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958]"
        >
          <Plus className="h-4 w-4 text-[#03EF62] dark:text-[#05192D]" />
          Add Project
        </button>
      </div>

      {/* Dynamic Filter Pills (always visible when courses exist) */}
      {filterLabels.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {filterLabels.map((label) => {
            const active = activeFilter === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setActiveFilter(label)}
                className={cn(
                  "cursor-pointer rounded-full border px-4 py-1.5 text-[12.5px] font-semibold transition",
                  active
                    ? "border-[#05192D] bg-[#05192D] text-white dark:border-[#03EF62] dark:bg-[#03EF62] dark:text-[#05192D]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-300"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Clean Compact Project Grid */}
      {loading ? (
        <CardGridSkeleton count={3} />
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center dark:border-slate-700 dark:bg-[#111827]">
          <FolderKanban className="mx-auto h-9 w-9 text-[#64748B] dark:text-slate-500" />
          <h2 className="mt-3 font-headline text-[17px] font-bold text-[#05192D] dark:text-white">
            No projects yet
          </h2>
          <p className="mt-1 text-[13.5px] text-[#64748B] dark:text-slate-400">
            {courses.length === 0
              ? "Create a course first before adding projects."
              : "Click Add Project to publish a project brief and starter files."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => {
            const course = courseById.get(project.course_id);
            const pillLabel =
              (course?.category && course.category.trim()) ||
              project.course_title;
            return (
              <div
                key={project.id}
                className="group flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#05192D]/40 hover:shadow-md dark:border-slate-800 dark:bg-[#111827] dark:hover:border-[#03EF62]/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#05192D] text-[10px] font-extrabold text-white tabular-nums dark:bg-[#03EF62] dark:text-[#05192D]">
                      {project.order_index}
                    </span>
                    <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#05192D] dark:bg-slate-800 dark:text-slate-200">
                      {pillLabel}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                      project.status === "published"
                        ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                        : "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
                    )}
                  >
                    {project.status === "published" ? "Published" : "Draft"}
                  </span>
                </div>

                <h2 className="mt-3 font-headline text-[17px] font-bold leading-snug text-[#05192D] dark:text-white">
                  {project.title}
                </h2>
                {project.description && (
                  <p className="mt-1 line-clamp-2 flex-1 text-[13px] text-[#5B6B7F] dark:text-slate-400">
                    {project.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px] font-semibold text-[#64748B] dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
                    {project.brief_filename ? "Brief ready" : "No brief"}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Paperclip className="h-3.5 w-3.5 text-[#584BC6] dark:text-indigo-300" />
                    {project.starter_files.length} files
                  </span>
                  {project.due_date && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(project.due_date).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold">
                  <span className="rounded bg-[#EEF2FF] px-2 py-0.5 text-[#3730A3] tabular-nums dark:bg-indigo-500/15 dark:text-indigo-300">
                    {project.submitted_count} Pending
                  </span>
                  <span className="rounded bg-[#FFF3E4] px-2 py-0.5 text-[#9A3412] tabular-nums dark:bg-amber-500/15 dark:text-amber-300">
                    {project.revisions_count} Revisions
                  </span>
                  <span className="rounded bg-[#E3F9F1] px-2 py-0.5 text-[#053B2C] tabular-nums dark:bg-emerald-500/15 dark:text-[#03EF62]">
                    {project.approved_count} Approved
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EDF2F7] pt-3.5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openManageStudio(project, "details")}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#05192D] px-3 py-2 text-[12.5px] font-bold text-white transition hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958]"
                  >
                    Manage Project
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteProject(project)}
                    aria-label="Delete project"
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Clean Tabbed Project Studio Drawer */}
      <AnimatePresence>
        {studioOpen && (
          <motion.div
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={BACKDROP_VARIANTS}
            className="fixed inset-0 z-50 flex justify-end bg-[#05192D]/60 backdrop-blur-[2px]"
            onClick={() => setStudioOpen(false)}
          >
            <motion.div
              variants={DRAWER_RIGHT_VARIANTS}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl dark:border-l dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
                <div className="min-w-0">
                  <h2 className="truncate font-headline text-[17px] font-bold text-[#05192D] dark:text-white">
                    {activeProject ? activeProject.title : "New Project"}
                  </h2>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                    {activeProject
                      ? activeProject.course_title
                      : "Create project details first, then attach brief & files."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStudioOpen(false)}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 3 Clean Studio Tabs */}
              {activeProject && (
                <div className="grid grid-cols-3 border-b border-[#E2E8F0] bg-[#F8FAFC] p-1.5 dark:border-slate-800 dark:bg-slate-900/60">
                  {(
                    [
                      { key: "details", label: "Details", icon: Settings2 },
                      { key: "brief", label: "Project Brief", icon: FileText },
                      {
                        key: "files",
                        label: `Files (${activeProject.starter_files.length})`,
                        icon: Paperclip,
                      },
                    ] as const
                  ).map(({ key, label, icon: Icon }) => {
                    const active = studioTab === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setStudioTab(key)}
                        className={cn(
                          "flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-2 text-[12px] font-bold transition",
                          active
                            ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                            : "text-[#64748B] hover:text-[#05192D] dark:text-slate-400 dark:hover:text-white"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Tab Body */}
              <div className="flex-1 overflow-y-auto p-5">
                {studioTab === "details" && (
                  <form onSubmit={handleSave} className="space-y-4">
                    <div>
                      <label className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#475569] dark:text-slate-300">
                        Course *
                      </label>
                      <select
                        value={formCourseId}
                        onChange={(e) => setFormCourseId(e.target.value)}
                        required
                        className="mt-1.5 h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13.5px] font-medium text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62]"
                      >
                        <option value="">Select a course</option>
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#475569] dark:text-slate-300">
                        Project Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        placeholder="Enter project title"
                        className="mt-1.5 h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13.5px] text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62]"
                      />
                    </div>

                    <div>
                      <label className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#475569] dark:text-slate-300">
                        Short Summary
                      </label>
                      <textarea
                        rows={3}
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        placeholder="Brief overview shown on project card"
                        className="mt-1.5 w-full rounded-[6px] border border-[#CBD5E1] bg-white p-3 text-[13.5px] text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#475569] dark:text-slate-300">
                          Due Date
                        </label>
                        <input
                          type="date"
                          value={formDueDate}
                          onChange={(e) => setFormDueDate(e.target.value)}
                          className="mt-1.5 h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62]"
                        />
                      </div>
                      <div>
                        <label className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#475569] dark:text-slate-300">
                          Order
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={999}
                          value={formOrder}
                          onChange={(e) =>
                            setFormOrder(Number(e.target.value) || 1)
                          }
                          className="mt-1.5 h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#475569] dark:text-slate-300">
                        Visibility
                      </label>
                      <select
                        value={formStatus}
                        onChange={(e) =>
                          setFormStatus(e.target.value as ProjectStatus)
                        }
                        className="mt-1.5 h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[13.5px] font-medium text-[#05192D] outline-none focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62]"
                      >
                        <option value="published">
                          Published (visible to students)
                        </option>
                        <option value="draft">Draft (hidden)</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-[#EDF2F7] pt-5 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setStudioOpen(false)}
                        className="h-10 cursor-pointer rounded-[6px] border border-[#CBD5E1] px-4 text-[13px] font-semibold text-[#475569] hover:bg-[#F8FAFC] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Close
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[6px] bg-[#05192D] px-5 text-[13px] font-bold text-white hover:bg-[#0D2B4A] disabled:opacity-60 dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958]"
                      >
                        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                        {activeProject ? "Save Changes" : "Create Project"}
                      </button>
                    </div>
                  </form>
                )}

                {studioTab === "brief" && activeProject && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-700 dark:bg-slate-900/60">
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#05192D] dark:text-white">
                          Brief Document (.docx / .pdf)
                        </p>
                        <p className="mt-0.5 truncate text-[12px] text-[#64748B] dark:text-slate-400">
                          {activeProject.brief_filename ||
                            "Upload a document to auto-render for students."}
                        </p>
                      </div>
                      <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#05192D] px-3.5 text-[12.5px] font-bold text-white transition hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958]">
                        {uploadingBrief ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        {activeProject.brief_filename ? "Replace Brief" : "Upload Brief"}
                        <input
                          type="file"
                          accept=".docx,.pdf"
                          className="sr-only"
                          disabled={uploadingBrief}
                          onChange={(e) => {
                            void handleUploadBrief(e.target.files?.[0]);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>

                    {activeProject.brief_html ? (
                      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-slate-900/40">
                        <p className="mb-3 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#059669] dark:text-[#03EF62]">
                          Student Preview
                        </p>
                        <div
                          className="lesson-prose text-[13.5px]"
                          dangerouslySetInnerHTML={{
                            __html: activeProject.brief_html,
                          }}
                        />
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-[#CBD5E1] p-10 text-center dark:border-slate-700">
                        <FileText className="mx-auto h-8 w-8 text-[#94A3B8]" />
                        <p className="mt-2 text-[13.5px] font-semibold text-[#05192D] dark:text-white">
                          No brief uploaded yet
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {studioTab === "files" && activeProject && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13px] font-bold text-[#05192D] dark:text-white">
                        Starter Files &amp; Folders (
                        {activeProject.starter_files.length})
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-[12px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
                          {uploadingFiles ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                          Add Files
                          <input
                            type="file"
                            multiple
                            className="sr-only"
                            disabled={uploadingFiles}
                            onChange={(e) => {
                              void handleUploadFiles(e.target.files, false);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        <label className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#05192D] px-3 text-[12px] font-bold text-white transition hover:bg-[#0D2B4A] dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958]">
                          <FolderUp className="h-3.5 w-3.5" />
                          Upload Folder
                          <input
                            type="file"
                            multiple
                            className="sr-only"
                            disabled={uploadingFiles}
                            {...({
                              webkitdirectory: "",
                              directory: "",
                            } as React.InputHTMLAttributes<HTMLInputElement>)}
                            onChange={(e) => {
                              void handleUploadFiles(e.target.files, true);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {activeProject.starter_files.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#CBD5E1] p-10 text-center dark:border-slate-700">
                        <Paperclip className="mx-auto h-8 w-8 text-[#94A3B8]" />
                        <p className="mt-2 text-[13.5px] font-semibold text-[#05192D] dark:text-white">
                          No starter files yet
                        </p>
                        <p className="mt-1 text-[12px] text-[#64748B] dark:text-slate-400">
                          Upload individual files or an entire folder above.
                        </p>
                      </div>
                    ) : (
                      <StarterFilesBrowser
                        projectId={activeProject.id}
                        files={activeProject.starter_files}
                        onDeleteFile={(fileId, filename) =>
                          void handleDeleteStarterFile(fileId, filename)
                        }
                        onDeleteFolder={(folderName, count) =>
                          void handleDeleteStarterFolder(folderName, count)
                        }
                      />
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
