"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Activity,
  Trophy,
  BookOpen,
  Sun,
  Moon,
  Flame,
  User,
  LogOut,
} from "lucide-react";
import { AnimatePresence } from "motion/react";
import { BrandLogo } from "./brand-logo";
import { UserAvatar } from "./user-avatar";
import { OnboardingGateModal } from "@/components/auth/onboarding-gate-modal";
import { useApp } from "@/components/providers/app-provider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/my-activity", label: "My Activity", icon: Activity },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/courses", label: "Courses", icon: BookOpen },
];

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/my-activity": "My Activity",
  "/leaderboard": "Leaderboard",
  "/courses": "Courses",
  "/profile": "Profile",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authLoading, toggleDarkMode, logoutStudent } = useApp();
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
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] md:flex">
        <div className="flex h-16 items-center overflow-hidden border-b border-[#E2E8F0] px-4 dark:border-slate-800">
          <BrandLogo href="/" imgClassName="h-auto max-h-10 max-w-[196px]" />
        </div>

        <nav className="flex-1 space-y-1 p-3.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-[6px] px-3.5 py-2.5 text-[13.5px] font-semibold transition-colors",
                  active
                    ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                    : "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#05192D] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                )}
              >
                <Icon className="h-[17px] w-[17px]" />
                <span>{label}</span>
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
            <div className="hidden sm:block md:hidden">
              <BrandLogo href="/" variant="full" imgClassName="h-9 max-w-[180px]" />
            </div>
            <div className="sm:hidden">
              <BrandLogo href="/" variant="short" imgClassName="h-9 w-9" />
            </div>
            <div className="hidden items-center gap-2.5 md:flex">
              <span className="font-headline text-[15px] font-bold tracking-[-0.015em] text-[#05192D] dark:text-white">
                {currentTitle}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* Streak Pill (display only) */}
            <div className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E4] px-2 py-1 text-[11.5px] font-bold text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300 tabular-nums sm:px-2.5 sm:text-[12px]">
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>{user.streak}d</span>
            </div>

            {/* XP Pill (display only) */}
            <div className="inline-flex items-center gap-1 rounded-full bg-[#EDF0F7] px-2.5 py-1 text-[11.5px] font-bold text-[#05192D] dark:bg-slate-800 dark:text-white tabular-nums sm:gap-1.5 sm:px-3 sm:text-[12px]">
              <Trophy className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
              <span>{user.points.toLocaleString()}</span>
              <span className="text-[10.5px] font-semibold text-[#64748B] dark:text-slate-400 sm:text-[11px]">
                XP
              </span>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E2E8F0] bg-white text-[#475569] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white sm:h-9 sm:w-9 cursor-pointer"
            >
              {user.darkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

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
            children
          )}
        </main>
      </div>

      <AnimatePresence>{isLocked && <OnboardingGateModal />}</AnimatePresence>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#E2E8F0] bg-white/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/95 md:hidden">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-[10px] font-semibold transition-colors",
                active
                  ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                  : "text-[#64748B] dark:text-slate-400"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
