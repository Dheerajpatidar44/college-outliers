"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Activity,
  BookOpen,
  ClipboardCheck,
  FileText,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Loader2,
  Search,
  Trophy,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { api } from "@/lib/api";
import type { StudentSearchItemDto, StudentSearchItemType } from "@/types/auth";
import { BACKDROP_VARIANTS, MODAL_VARIANTS } from "@/lib/motion";

const TYPE_META: Record<
  StudentSearchItemType,
  { label: string; icon: typeof BookOpen; badgeClass: string }
> = {
  course: {
    label: "Course",
    icon: BookOpen,
    badgeClass:
      "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]",
  },
  lesson: {
    label: "Lesson",
    icon: FileText,
    badgeClass:
      "bg-[#EDF0F7] text-[#05192D] dark:bg-slate-800 dark:text-slate-200",
  },
  quiz: {
    label: "Quiz",
    icon: HelpCircle,
    badgeClass:
      "bg-[#F3EEFF] text-[#584BC6] dark:bg-indigo-500/15 dark:text-indigo-300",
  },
  class_test: {
    label: "Class Test",
    icon: ClipboardCheck,
    badgeClass:
      "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300",
  },
  project: {
    label: "Project",
    icon: FolderKanban,
    badgeClass:
      "bg-[#E0F2FE] text-[#075985] dark:bg-sky-500/15 dark:text-sky-300",
  },
};

const QUICK_LINKS = [
  { id: "q-dashboard", label: "Dashboard", subtitle: "Overview & streak", href: "/dashboard", icon: LayoutDashboard },
  { id: "q-courses", label: "Courses", subtitle: "Browse all tracks", href: "/courses", icon: BookOpen },
  { id: "q-projects", label: "Real World Projects", subtitle: "Hands-on practice", href: "/projects", icon: FolderKanban },
  { id: "q-activity", label: "My Activity", subtitle: "XP chart & test results", href: "/my-activity", icon: Activity },
  { id: "q-leaderboard", label: "Leaderboard", subtitle: "Weekly & all-time ranks", href: "/leaderboard", icon: Trophy },
];

export function StudentSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StudentSearchItemDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const reqIdRef = useRef(0);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setResults([]);
    setLoading(false);
    setActiveIndex(0);
  }, []);

  const navigate = useCallback(
    (href: string) => {
      close();
      router.push(href);
    },
    [close, router]
  );

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Auto-focus & lock body scroll when opened
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
    };
  }, [open]);

  // Debounced search
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const currentReq = ++reqIdRef.current;
    const timer = window.setTimeout(() => {
      setLoading(true);
      api
        .searchStudentContent(trimmed)
        .then((res) => {
          if (reqIdRef.current !== currentReq) return;
          setResults(res.results);
          setActiveIndex(0);
        })
        .catch(() => {
          if (reqIdRef.current !== currentReq) return;
          setResults([]);
        })
        .finally(() => {
          if (reqIdRef.current === currentReq) setLoading(false);
        });
    }, 200);

    return () => window.clearTimeout(timer);
  }, [query, open]);

  const trimmed = query.trim();
  const showQuickLinks = trimmed.length < 2;

  const selectableHrefs = useMemo(
    () =>
      showQuickLinks
        ? QUICK_LINKS.map((l) => l.href)
        : results.map((r) => r.href),
    [showQuickLinks, results]
  );

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (selectableHrefs.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % selectableHrefs.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + selectableHrefs.length) % selectableHrefs.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = selectableHrefs[activeIndex];
      if (target) navigate(target);
    }
  };

  return (
    <>
      {/* Desktop pill trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search courses, lessons, quizzes, and projects"
        className="hidden h-9 w-56 items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[12.5px] text-[#64748B] transition hover:border-[#CBD5E1] hover:bg-white hover:text-[#05192D] dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200 lg:inline-flex xl:w-64 cursor-pointer"
      >
        <span className="inline-flex min-w-0 items-center gap-2">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Search lessons, projects...</span>
        </span>
        <kbd className="shrink-0 rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
          Ctrl K
        </kbd>
      </button>

      {/* Mobile / Tablet icon trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E2E8F0] bg-white text-[#475569] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white sm:h-9 sm:w-9 lg:hidden cursor-pointer"
      >
        <Search className="h-4 w-4" />
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                key="student-search-backdrop"
                variants={BACKDROP_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                onClick={close}
                className="fixed inset-0 z-[100] flex items-start justify-center bg-[#05192D]/60 px-3 pt-[12vh] backdrop-blur-[3px] sm:px-4"
              >
                <motion.div
                  key="student-search-dialog"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Search learning content"
                  variants={MODAL_VARIANTS}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_24px_64px_rgba(5,25,45,0.28)] ring-1 ring-black/5 dark:border-slate-700 dark:bg-[#111827] dark:ring-white/10"
                >
              {/* Search input */}
              <div className="flex items-center gap-2.5 border-b border-[#EDF2F7] px-4 py-3 dark:border-slate-800">
                {loading ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#059669] dark:text-[#03EF62]" />
                ) : (
                  <Search className="h-4 w-4 shrink-0 text-[#64748B]" />
                )}
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    const next = e.target.value;
                    setQuery(next);
                    if (next.trim().length < 2) {
                      reqIdRef.current += 1;
                      setResults([]);
                      setLoading(false);
                      setActiveIndex(0);
                    }
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Search courses, lessons, quizzes, tests, projects..."
                  className="w-full min-w-0 bg-transparent text-[14px] text-[#05192D] outline-none placeholder:text-[#94A3B8] dark:text-white"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      reqIdRef.current += 1;
                      setQuery("");
                      setResults([]);
                      setLoading(false);
                      setActiveIndex(0);
                    }}
                    aria-label="Clear search"
                    className="rounded p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#05192D] dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={close}
                  className="hidden rounded border border-[#E2E8F0] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#64748B] hover:bg-[#F1F5F9] dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 sm:inline-block cursor-pointer"
                >
                  ESC
                </button>
              </div>

              {/* Results list */}
              <div className="max-h-[58vh] overflow-y-auto p-2">
                {showQuickLinks ? (
                  <div>
                    <p className="px-2.5 pb-1.5 pt-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#64748B] dark:text-slate-400">
                      Quick Navigation
                    </p>
                    {QUICK_LINKS.map((link, idx) => {
                      const Icon = link.icon;
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={link.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => navigate(link.href)}
                          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition cursor-pointer ${
                            active
                              ? "bg-[#EDF2F7] text-[#05192D] dark:bg-slate-800 dark:text-white"
                              : "text-[#334155] hover:bg-[#F8FAFC] dark:text-slate-300 dark:hover:bg-slate-800/60"
                          }`}
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#F1F5F9] text-[#05192D] dark:bg-slate-900 dark:text-[#03EF62]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold">
                              {link.label}
                            </p>
                            <p className="truncate text-[11.5px] text-[#64748B] dark:text-slate-400">
                              {link.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : loading && results.length === 0 ? (
                  <p className="px-4 py-10 text-center text-[13px] text-[#64748B]">
                    Searching...
                  </p>
                ) : results.length === 0 ? (
                  <p className="px-4 py-10 text-center text-[13px] text-[#64748B] dark:text-slate-400">
                    No results found for{" "}
                    <span className="font-semibold text-[#05192D] dark:text-white">
                      &ldquo;{trimmed}&rdquo;
                    </span>
                    .
                  </p>
                ) : (
                  <div className="space-y-0.5">
                    {results.map((item, idx) => {
                      const meta = TYPE_META[item.type];
                      const Icon = meta.icon;
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={`${item.type}-${item.id}`}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => navigate(item.href)}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition cursor-pointer ${
                            active
                              ? "bg-[#EDF2F7] dark:bg-slate-800"
                              : "hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#F1F5F9] text-[#05192D] dark:bg-slate-900 dark:text-[#03EF62]">
                              <Icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-semibold text-[#05192D] dark:text-white">
                                {item.title}
                              </p>
                              <p className="truncate text-[11.5px] text-[#64748B] dark:text-slate-400">
                                {item.subtitle}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tiny keyboard hint footer */}
              <div className="hidden items-center justify-between border-t border-[#EDF2F7] px-4 py-2 text-[11px] text-[#64748B] dark:border-slate-800 dark:text-slate-400 sm:flex">
                <span>Type at least 2 characters to search</span>
                <span className="inline-flex items-center gap-3">
                  <span>↑↓ Navigate</span>
                  <span>↵ Open</span>
                </span>
              </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
