"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Activity,
  Trophy,
  BookOpen,
  FolderKanban,
  Flame,
  User,
  LogOut,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { BrandLogo } from "./brand-logo";
import { UserAvatar } from "./user-avatar";
import { StudentSearch } from "./student-search";
import { PageTransition } from "./page-transition";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { TAB_SPRING } from "@/lib/motion";
import { OnboardingGateModal } from "@/components/auth/onboarding-gate-modal";
import { useApp } from "@/components/providers/app-provider";
import { cn } from "@/lib/utils";

const NAV_ITEMS: {
  href: string;
  label: string;
  shortLabel?: string;
  icon: typeof LayoutDashboard;
}[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/my-activity", label: "My Activity", icon: Activity },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/courses", label: "Courses", icon: BookOpen },
  {
    href: "/projects",
    label: "Real World Projects",
    shortLabel: "Projects",
    icon: FolderKanban,
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/my-activity": "My Activity",
  "/leaderboard": "Leaderboard",
  "/courses": "Courses",
  "/projects": "Real World Projects",
  "/profile": "Profile",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authLoading, logoutStudent } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isAuth = user.isAuthenticated;
  const isProfileDone = user.profileCompleted;
  const approvalStatus = user.approvalStatus;

  useEffect(() => {
    if (authLoading) return;
    if (!isAuth) {
      router.replace("/login");
    }
  }, [authLoading, isAuth, router]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (authLoading || !isAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] text-[14px] font-semibold text-[#64748B] dark:bg-[#0B0F19]">
        Loading workspace...
      </div>
    );
  }

  const isLocked = !isProfileDone || approvalStatus !== "approved";

  const handleLogout = async () => {
    setMenuOpen(false);
    await logoutStudent();
    router.replace("/login");
  };

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  const currentTitle =
    PAGE_TITLES[pathname] ??
    Object.entries(PAGE_TITLES).find(([route]) =>
      pathname.startsWith(route)
    )?.[1] ??
    "Workspace";

  const firstName = user.name.trim().split(/\s+/)[0] || "Student";

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#05192D] font-body dark:bg-[#0B0F19] dark:text-slate-100">
      {/* Desktop Sidebar (Always Dark) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-white/10 bg-[#05192D] md:flex">
        <div className="flex h-16 items-center overflow-hidden px-4">
          <BrandLogo
            href="/"
            onDark
            imgClassName="h-auto max-h-10 max-w-[196px]"
          />
        </div>

        <nav className="flex-1 space-y-0.5 py-3">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 px-5 py-2.5 text-[13.5px] transition-colors",
                  active
                    ? "bg-white/[0.10] font-bold text-white"
                    : "font-medium text-[#B8C4D4] hover:bg-white/[0.05] hover:text-white"
                )}
              >
                <Icon className="h-[17px] w-[17px] shrink-0" />
                <span className="truncate whitespace-nowrap">{label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col md:pl-60">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white/95 px-3 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/95 sm:h-16 sm:gap-4 sm:px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="md:hidden">
              <BrandLogo href="/" variant="full" />
            </div>
            <div className="hidden items-center gap-2.5 md:flex">
              <span className="font-headline text-[15px] font-bold tracking-[-0.015em] text-[#05192D] dark:text-white">
                {currentTitle}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* Global Search (only for approved/unlocked students) */}
            {!isLocked && <StudentSearch />}

            {/* Streak Pill (hidden on mobile, display only) */}
            <div className="hidden items-center gap-1 rounded-full bg-[#FFF3E4] px-2.5 py-1 text-[12px] font-bold text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300 tabular-nums sm:inline-flex">
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>{user.streak}d</span>
            </div>

            {/* XP Pill (hidden on mobile, display only) */}
            <div className="hidden items-center gap-1.5 rounded-full bg-[#EDF0F7] px-3 py-1 text-[12px] font-bold text-[#05192D] dark:bg-slate-800 dark:text-white tabular-nums sm:inline-flex">
              <Trophy className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
              <span>{user.points.toLocaleString()}</span>
              <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                XP
              </span>
            </div>

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Profile Avatar + First Name (hover on mouse, clean tap on mobile) */}
            <div
              ref={menuRef}
              className="relative"
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setMenuOpen(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") setMenuOpen(false);
              }}
            >
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Open profile menu"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03EF62] cursor-pointer"
              >
                <UserAvatar
                  name={user.name}
                  avatarUrl={user.avatarUrl}
                  size="md"
                />
                <span className="hidden text-[13.5px] font-semibold text-[#05192D] dark:text-white sm:inline">
                  {firstName}
                </span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full w-60 pt-2">
                  <div
                    role="menu"
                    className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-lg dark:border-slate-700 dark:bg-[#111827]"
                  >
                  <div className="flex items-center gap-3 border-b border-[#EDF2F7] px-4 py-3 dark:border-slate-800">
                    <UserAvatar
                      name={user.name}
                      avatarUrl={user.avatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-headline text-[13.5px] font-bold text-[#05192D] dark:text-white">
                        {user.name}
                      </p>
                      <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                        {user.email}
                      </p>
                      {(user.college || user.city) && (
                        <p className="mt-0.5 truncate text-[11px] font-medium text-[#475569] dark:text-slate-300">
                          {[user.college, user.city].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-1.5">
                    <Link
                      href="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] font-semibold text-[#334155] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <User className="h-4 w-4 text-[#64748B]" />
                      <span>My Profile</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Log out</span>
                    </button>
                  </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 overflow-x-hidden px-3.5 pb-24 pt-5 sm:px-4 sm:pt-6 md:px-8 md:pb-12 md:pt-8">
          {isLocked ? (
            <div
              aria-hidden="true"
              className="pointer-events-none select-none space-y-6 opacity-75 blur-[4px]"
            >
              <div className="space-y-2">
                <div className="h-3 w-28 rounded bg-[#CBD5E1]/70" />
                <div className="h-8 w-64 rounded bg-[#CBD5E1]/80" />
                <div className="h-4 w-80 rounded bg-[#E2E8F0]" />
              </div>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-lg border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                  >
                    <div className="h-3 w-20 rounded bg-[#E2E8F0]" />
                    <div className="mt-4 h-7 w-16 rounded bg-[#CBD5E1]" />
                  </div>
                ))}
              </div>
              <div className="grid gap-5 lg:grid-cols-12">
                <div className="h-52 rounded-xl bg-[#05192D]/90 lg:col-span-7" />
                <div className="h-52 rounded-lg border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] lg:col-span-5" />
              </div>
            </div>
          ) : (
            <PageTransition
              pathname={pathname}
              navHrefs={NAV_ITEMS.map((item) => item.href)}
            >
              {children}
            </PageTransition>
          )}
        </main>
      </div>

      <AnimatePresence>{isLocked && <OnboardingGateModal />}</AnimatePresence>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-[#E2E8F0] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800 dark:bg-[#0B1220]/95 md:hidden">
        {NAV_ITEMS.map(({ href, label, shortLabel, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[10.5px] transition-colors",
                active
                  ? "font-bold text-[#05192D] dark:text-[#03EF62]"
                  : "font-medium text-[#64748B] hover:text-[#05192D] dark:text-slate-400 dark:hover:text-slate-200"
              )}
            >
              {active && (
                <>
                  <motion.span
                    layoutId="student-bottom-nav-glow"
                    transition={TAB_SPRING}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-11 bg-gradient-to-b from-[#05192D]/22 via-[#05192D]/8 to-transparent dark:from-[#03EF62]/20 dark:via-[#03EF62]/6"
                  />
                  <motion.span
                    layoutId="student-bottom-nav-bar"
                    transition={TAB_SPRING}
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[3px] rounded-b-full bg-[#05192D] shadow-[0_2px_8px_rgba(5,25,45,0.35)] dark:bg-[#03EF62] dark:shadow-[0_2px_10px_rgba(3,239,98,0.45)]"
                  />
                </>
              )}
              <Icon
                className="relative h-[19px] w-[19px]"
                strokeWidth={active ? 2.3 : 1.8}
              />
              <span className="relative truncate">{shortLabel ?? label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
