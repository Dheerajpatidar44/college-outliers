"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { TableRowsSkeleton } from "@/components/ui/skeletons";
import {
  Ban,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  Filter,
  Flame,
  FolderKanban,
  Loader2,
  Mail,
  MessageCircle,
  Search,
  ShieldCheck,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { api, getDownloadUrl } from "@/lib/api";
import type {
  ApprovalStatus,
  PMStudentDetailSummaryDto,
  PMStudentListResponse,
  PMStudentRowDto,
} from "@/types/auth";
import { BACKDROP_VARIANTS, DRAWER_RIGHT_VARIANTS } from "@/lib/motion";
import { useUiFeedback } from "@/components/providers/ui-feedback-provider";
import { UserAvatar } from "@/components/layout/user-avatar";
import { Input } from "@/components/ui/input";

const STATUS_OPTIONS = [
  { key: "all", label: "All Students" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "suspended", label: "Suspended" },
] as const;

type StatusFilter = (typeof STATUS_OPTIONS)[number]["key"];

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

const STATUS_STYLES: Record<
  ApprovalStatus,
  { label: string; className: string }
> = {
  approved: {
    label: "Approved",
    className:
      "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]",
  },
  pending: {
    label: "Pending",
    className:
      "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300",
  },
  rejected: {
    label: "Rejected",
    className:
      "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  },
  suspended: {
    label: "Suspended",
    className:
      "bg-slate-200 text-slate-700 dark:bg-slate-700/70 dark:text-slate-200",
  },
  incomplete: {
    label: "Incomplete",
    className:
      "bg-[#EDF0F7] text-[#475569] dark:bg-slate-800 dark:text-slate-300",
  },
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ProgramManagerStudentsPage() {
  const { toast, confirm } = useUiFeedback();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [data, setData] = useState<PMStudentListResponse | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewingStudent, setViewingStudent] =
    useState<PMStudentRowDto | null>(null);
  const [studentSummary, setStudentSummary] =
    useState<PMStudentDetailSummaryDto | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!viewingStudent) {
      setStudentSummary(null);
      return;
    }
    let active = true;
    setSummaryLoading(true);
    api
      .getPMStudentSummary(viewingStudent.id)
      .then((res) => {
        if (active) setStudentSummary(res);
      })
      .catch(() => {
        if (active) setStudentSummary({ tests: [], projects: [] });
      })
      .finally(() => {
        if (active) setSummaryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [viewingStudent]);

  // Debounce search cleanly & reset to page 1 only when search text actually changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadStudents = useCallback(async () => {
    setFetching(true);
    try {
      const res = await api.listPMStudents({
        status: statusFilter,
        q: debouncedSearch || undefined,
        page,
        page_size: pageSize,
      });
      setData(res);
      setSelectedIds([]);
      setViewingStudent((prev) =>
        prev ? (res.students.find((s) => s.id === prev.id) ?? prev) : null
      );
    } catch (err) {
      toast.error(
        "Failed to load students",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setInitialLoading(false);
      setFetching(false);
    }
  }, [statusFilter, debouncedSearch, page, pageSize, toast]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    if (!viewingStudent) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewingStudent(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewingStudent]);

  const handleApprove = async (student: PMStudentRowDto) => {
    const res = await confirm({
      title: "Approve Student?",
      message: `Grant ${student.full_name} full access to courses, quizzes, and practice files.`,
      confirmText: "Yes, Approve",
      tone: "success",
    });
    if (!res.confirmed) return;

    setBusyId(student.id);
    try {
      const updated = await api.approvePMStudent(student.id);
      if (viewingStudent?.id === student.id) setViewingStudent(updated);
      toast.success(
        "Student Approved",
        `${student.full_name} can now access the dashboard.`
      );
      await loadStudents();
    } catch (err) {
      toast.error(
        "Approve failed",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (student: PMStudentRowDto) => {
    const res = await confirm({
      title: "Reject Student Request?",
      message: `This will reject ${student.full_name}'s pending request.`,
      confirmText: "Reject Request",
      tone: "danger",
      inputLabel: "Reason (optional)",
      inputPlaceholder: "e.g. Not enrolled in current batch...",
    });
    if (!res.confirmed) return;

    setBusyId(student.id);
    try {
      const updated = await api.rejectPMStudent(student.id, res.value);
      if (viewingStudent?.id === student.id) setViewingStudent(updated);
      toast.warning("Request Rejected", `${student.full_name} was rejected.`);
      await loadStudents();
    } catch (err) {
      toast.error(
        "Reject failed",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSuspend = async (student: PMStudentRowDto) => {
    const res = await confirm({
      title: "Suspend Student Access?",
      message: `${student.full_name} will be signed out immediately and blocked from courses.`,
      confirmText: "Suspend Access",
      tone: "warning",
      inputLabel: "Reason (optional)",
      inputPlaceholder: "e.g. Account paused pending verification...",
    });
    if (!res.confirmed) return;

    setBusyId(student.id);
    try {
      const updated = await api.suspendPMStudent(student.id, res.value);
      if (viewingStudent?.id === student.id) setViewingStudent(updated);
      toast.warning(
        "Student Suspended",
        `${student.full_name}'s active sessions were revoked.`
      );
      await loadStudents();
    } catch (err) {
      toast.error(
        "Suspend failed",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    const res = await confirm({
      title: `Approve ${selectedIds.length} Student(s)?`,
      message:
        "All selected students will immediately get access to the student portal.",
      confirmText: `Approve ${selectedIds.length}`,
      tone: "success",
    });
    if (!res.confirmed) return;

    setBusyId("bulk");
    try {
      await api.bulkApprovePMStudents(selectedIds);
      toast.success(
        "Bulk Approved",
        `${selectedIds.length} student(s) approved successfully.`
      );
      await loadStudents();
    } catch (err) {
      toast.error(
        "Bulk approve failed",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setBusyId(null);
    }
  };

  const students = data?.students ?? [];
  const counts = data?.counts ?? {
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
  };
  const total = data?.total ?? 0;
  const currentPage = data?.page ?? page;
  const totalPages = data?.total_pages ?? 1;
  const startRow = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRow = Math.min(currentPage * pageSize, total);

  const pageNumbers: number[] = [];
  const maxVisiblePages = 5;
  let startPage = Math.max(1, currentPage - 2);
  const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
  if (endPage - startPage + 1 < maxVisiblePages) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }
  for (let p = startPage; p <= endPage; p++) {
    pageNumbers.push(p);
  }

  const allSelected =
    students.length > 0 && selectedIds.length === students.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(students.map((s) => s.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Student Management
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-headline text-[26px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
              Students
            </h1>
            {counts.pending > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3E4] px-2.5 py-0.5 text-[11.5px] font-bold text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {counts.pending} Pending
              </span>
            )}
          </div>
          <p className="mt-1 text-[13.5px] text-[#5B6B7F] dark:text-slate-400">
            Approve accounts, inspect profiles, track XP, or suspend access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <a
            href={getDownloadUrl("/api/v1/program-manager/export/students")}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 text-[12.5px] font-semibold text-[#05192D] transition hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>

          <AnimatePresence>
            {selectedIds.length > 0 && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.92, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: 6 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                disabled={busyId === "bulk"}
                onClick={() => void handleBulkApprove()}
                className="inline-flex items-center gap-2 rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] shadow-sm transition hover:bg-[#02D958] disabled:opacity-60 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve Selected ({selectedIds.length})
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Filter Dropdown + Search + Page Size */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Dropdown Filter */}
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <select
              aria-label="Filter students by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setPage(1);
              }}
              className="h-10 cursor-pointer rounded-[6px] border border-[#CBD5E1] bg-white pl-9 pr-8 text-[13px] font-semibold text-[#05192D] outline-none transition hover:border-[#94A3B8] focus:border-[#05192D] dark:border-slate-700 dark:bg-[#111827] dark:text-white dark:focus:border-[#03EF62]"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label} ({counts[opt.key]})
                </option>
              ))}
            </select>
          </div>

          {fetching && !initialLoading && (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#64748B]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#059669]" />
              Updating...
            </span>
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, WhatsApp..."
            className="pl-9"
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827]">
        <div
          className={`overflow-x-auto transition-opacity duration-150 ${
            fetching && !initialLoading ? "opacity-65" : "opacity-100"
          }`}
        >
          <table className="min-w-full divide-y divide-[#EDF2F7] text-left dark:divide-slate-800">
            <thead className="bg-[#F8FAFC] dark:bg-slate-900/60">
              <tr className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                <th className="w-11 px-4 py-3.5">
                  <input
                    type="checkbox"
                    aria-label="Select all students"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded accent-[#05192D]"
                  />
                </th>
                <th className="px-4 py-3.5">Student</th>
                <th className="px-4 py-3.5">WhatsApp</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">XP</th>
                <th className="px-4 py-3.5">Joined</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-slate-800">
              {initialLoading ? (
                <TableRowsSkeleton rows={6} cols={7} />
              ) : students.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-[13.5px] text-[#64748B]"
                  >
                    No students found for <strong>{statusFilter}</strong>.
                  </td>
                </tr>
              ) : (
                students.map((student, idx) => {
                  const statusMeta = STATUS_STYLES[student.approval_status];
                  const isBusy = busyId === student.id;
                  return (
                    <motion.tr
                      key={student.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.18,
                        delay: Math.min(idx * 0.025, 0.15),
                      }}
                      className="transition-colors hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          aria-label={`Select ${student.full_name}`}
                          checked={selectedIds.includes(student.id)}
                          onChange={() => toggleSelect(student.id)}
                          className="h-4 w-4 rounded accent-[#05192D]"
                        />
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex min-w-[200px] items-center gap-3">
                          <UserAvatar
                            name={student.full_name}
                            avatarUrl={student.avatar_url}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-bold text-[#05192D] dark:text-white">
                              {student.full_name}
                            </p>
                            <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                              {student.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {student.whatsapp_number ? (
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#334155] tabular-nums dark:text-slate-200">
                            {student.whatsapp_number}
                            {student.whatsapp_verified && (
                              <span title="WhatsApp OTP Verified">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-[12.5px] text-[#94A3B8]">
                            Not verified
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#05192D] tabular-nums dark:text-white">
                          <Trophy className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
                          {student.points.toLocaleString()}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-[12.5px] text-[#475569] tabular-nums dark:text-slate-300">
                        {formatDate(student.created_at)}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.92 }}
                            onClick={() => setViewingStudent(student)}
                            title="View Profile"
                            aria-label={`View profile of ${student.full_name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E2E8F0] bg-white text-[#334155] transition-colors hover:border-[#05192D] hover:text-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#03EF62] cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </motion.button>

                          {student.approval_status !== "approved" && (
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.08 }}
                              whileTap={{ scale: 0.92 }}
                              disabled={isBusy}
                              onClick={() => void handleApprove(student)}
                              title="Approve Student"
                              aria-label={`Approve ${student.full_name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#E3F9F1] text-[#053B2C] transition-colors hover:bg-[#03EF62] disabled:opacity-50 dark:bg-emerald-500/20 dark:text-[#03EF62] dark:hover:bg-[#03EF62] dark:hover:text-[#05192D] cursor-pointer"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </motion.button>
                          )}

                          {student.approval_status === "pending" && (
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.08 }}
                              whileTap={{ scale: 0.92 }}
                              disabled={isBusy}
                              onClick={() => void handleReject(student)}
                              title="Reject Request"
                              aria-label={`Reject ${student.full_name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-rose-50 text-rose-600 transition-colors hover:bg-rose-600 hover:text-white disabled:opacity-50 dark:bg-rose-500/15 dark:text-rose-300 cursor-pointer"
                            >
                              <XCircle className="h-4 w-4" />
                            </motion.button>
                          )}

                          {student.approval_status === "approved" && (
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.08 }}
                              whileTap={{ scale: 0.92 }}
                              disabled={isBusy}
                              onClick={() => void handleSuspend(student)}
                              title="Suspend Student"
                              aria-label={`Suspend ${student.full_name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                            >
                              <Ban className="h-4 w-4" />
                            </motion.button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EDF2F7] bg-[#F8FAFC]/70 px-5 py-3.5 text-[12.5px] text-[#475569] dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300 sm:flex-row">
          <div className="flex flex-wrap items-center gap-3">
            <p className="tabular-nums">
              Showing{" "}
              <strong className="text-[#05192D] dark:text-white">
                {startRow}
              </strong>
              –
              <strong className="text-[#05192D] dark:text-white">
                {endRow}
              </strong>{" "}
              of{" "}
              <strong className="text-[#05192D] dark:text-white">
                {total}
              </strong>{" "}
              {total === 1 ? "student" : "students"}
            </p>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-8 cursor-pointer rounded-[6px] border border-[#CBD5E1] bg-white px-2.5 text-[12px] font-semibold text-[#475569] outline-none transition hover:border-[#94A3B8] focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-[#03EF62]"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#CBD5E1] bg-white px-2.5 text-[12px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>

            {pageNumbers.map((p) => {
              const isCurrent = p === currentPage;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`flex h-8 min-w-8 items-center justify-center rounded-[6px] px-2 text-[12px] font-bold tabular-nums transition cursor-pointer ${
                    isCurrent
                      ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                      : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  {p}
                </button>
              );
            })}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#CBD5E1] bg-white px-2.5 text-[12px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Smooth Slide-Over Student Profile Drawer */}
      <AnimatePresence>
        {viewingStudent && (
          <motion.div
            key="student-drawer-backdrop"
            variants={BACKDROP_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-50 flex justify-end bg-[#05192D]/35 backdrop-blur-[2px]"
            onClick={() => setViewingStudent(null)}
          >
            <motion.aside
              key="student-drawer-panel"
              variants={DRAWER_RIGHT_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col border-l border-[#E2E8F0] bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[#EDF2F7] px-6 py-4 dark:border-slate-800">
                <h2 className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
                  Student Profile
                </h2>
                <button
                  type="button"
                  onClick={() => setViewingStudent(null)}
                  aria-label="Close drawer"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#64748B] transition-all duration-200 hover:rotate-90 hover:bg-[#F1F5F9] hover:text-[#05192D] dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 space-y-6 overflow-y-auto p-6">
                <div className="flex items-center gap-4">
                  <UserAvatar
                    name={viewingStudent.full_name}
                    avatarUrl={viewingStudent.avatar_url}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-headline text-[19px] font-bold text-[#05192D] dark:text-white">
                      {viewingStudent.full_name}
                    </p>
                    <span
                      className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        STATUS_STYLES[viewingStudent.approval_status].className
                      }`}
                    >
                      {STATUS_STYLES[viewingStudent.approval_status].label}
                    </span>
                  </div>
                </div>

                {/* Learning Stats */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center dark:border-slate-800 dark:bg-slate-900/50">
                    <Trophy className="mx-auto h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
                    <p className="mt-1 font-headline text-[18px] font-bold text-[#05192D] tabular-nums dark:text-white">
                      {viewingStudent.points.toLocaleString()}
                    </p>
                    <p className="text-[11px] font-medium text-[#64748B]">
                      XP
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center dark:border-slate-800 dark:bg-slate-900/50">
                    <Flame className="mx-auto h-4 w-4 fill-[#EA580C] text-[#EA580C]" />
                    <p className="mt-1 font-headline text-[18px] font-bold text-[#05192D] tabular-nums dark:text-white">
                      {viewingStudent.streak}d
                    </p>
                    <p className="text-[11px] font-medium text-[#64748B]">
                      Streak
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center dark:border-slate-800 dark:bg-slate-900/50">
                    <BookOpen className="mx-auto h-4 w-4 text-[#05192D] dark:text-slate-300" />
                    <p className="mt-1 font-headline text-[18px] font-bold text-[#05192D] tabular-nums dark:text-white">
                      {viewingStudent.completed_count}
                    </p>
                    <p className="text-[11px] font-medium text-[#64748B]">
                      Completed
                    </p>
                  </div>
                </div>

                {/* Account Details */}
                <div className="space-y-3 rounded-xl border border-[#EDF2F7] p-4 text-[13px] dark:border-slate-800">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                      <Mail className="h-3.5 w-3.5" />
                      Email
                    </span>
                    <span className="truncate font-semibold text-[#05192D] dark:text-white">
                      {viewingStudent.email}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#059669] tabular-nums dark:text-[#03EF62]">
                      {viewingStudent.whatsapp_number || "Not provided"}
                      {viewingStudent.whatsapp_verified && (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Joined
                    </span>
                    <span className="font-semibold text-[#05192D] dark:text-white">
                      {formatDate(viewingStudent.created_at)}
                    </span>
                  </div>
                  {viewingStudent.approved_by_name && (
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Reviewed by
                      </span>
                      <span className="text-right font-semibold text-[#05192D] dark:text-white">
                        {viewingStudent.approved_by_name}
                        {viewingStudent.approved_at
                          ? ` · ${formatDate(viewingStudent.approved_at)}`
                          : ""}
                      </span>
                    </div>
                  )}
                </div>

                {viewingStudent.rejection_reason && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[12.5px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                    <strong>Reason:</strong> {viewingStudent.rejection_reason}
                  </div>
                )}

                {/* Read-Only Class Tests & Projects Oversight */}
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#EDF2F7] p-4 dark:border-slate-800">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                      <ClipboardCheck className="h-3.5 w-3.5 text-[#584BC6] dark:text-indigo-400" />
                      Class Tests (Read-Only)
                    </p>
                    {summaryLoading ? (
                      <p className="mt-2 text-[12px] text-[#64748B]">Loading...</p>
                    ) : !studentSummary || studentSummary.tests.length === 0 ? (
                      <p className="mt-2 text-[12.5px] text-[#64748B] dark:text-slate-400">
                        No class test attempts yet.
                      </p>
                    ) : (
                      <div className="mt-2.5 space-y-2">
                        {studentSummary.tests.map((t) => (
                          <div
                            key={t.attempt_id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] px-3 py-2 text-[12.5px] dark:bg-slate-900/60"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#05192D] dark:text-white">
                                {t.test_title} ({t.set_label})
                              </p>
                              <p className="truncate text-[11px] text-[#64748B]">
                                {t.course_title}
                              </p>
                            </div>
                            <span className="shrink-0 font-bold tabular-nums text-[#05192D] dark:text-[#03EF62]">
                              {t.status === "graded" && t.total_marks !== null
                                ? `${t.total_marks}/${t.max_marks}${t.grade ? ` · ${t.grade}` : ""}`
                                : t.status.replace("_", " ")}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-[#EDF2F7] p-4 dark:border-slate-800">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                      <FolderKanban className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
                      Real World Projects (Read-Only)
                    </p>
                    {summaryLoading ? (
                      <p className="mt-2 text-[12px] text-[#64748B]">Loading...</p>
                    ) : !studentSummary || studentSummary.projects.length === 0 ? (
                      <p className="mt-2 text-[12.5px] text-[#64748B] dark:text-slate-400">
                        No project submissions yet.
                      </p>
                    ) : (
                      <div className="mt-2.5 space-y-2">
                        {studentSummary.projects.map((p) => (
                          <div
                            key={p.submission_id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] px-3 py-2 text-[12.5px] dark:bg-slate-900/60"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#05192D] dark:text-white">
                                {p.project_title}
                              </p>
                              <p className="truncate text-[11px] text-[#64748B]">
                                {p.course_title}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold capitalize ${
                                p.status === "approved"
                                  ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
                                  : p.status === "revisions_required"
                                    ? "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
                                    : "bg-[#EEF2FF] text-[#3730A3] dark:bg-indigo-500/15 dark:text-indigo-300"
                              }`}
                            >
                              {p.status.replace("_", " ")}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Drawer Footer Actions */}
              <div className="flex flex-wrap gap-2.5 border-t border-[#EDF2F7] px-6 py-4 dark:border-slate-800">
                {viewingStudent.approval_status !== "approved" && (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    disabled={busyId === viewingStudent.id}
                    onClick={() => void handleApprove(viewingStudent)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </motion.button>
                )}
                {viewingStudent.approval_status === "pending" && (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    disabled={busyId === viewingStudent.id}
                    onClick={() => void handleReject(viewingStudent)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-rose-200 bg-rose-50 px-4 py-2 text-[13px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </motion.button>
                )}
                {viewingStudent.approval_status === "approved" && (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    disabled={busyId === viewingStudent.id}
                    onClick={() => void handleSuspend(viewingStudent)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-rose-200 bg-rose-50 px-4 py-2 text-[13px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                  >
                    <Ban className="h-4 w-4" />
                    Suspend Access
                  </motion.button>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
