"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  ChevronDown,
  Briefcase,
  FileEdit,
} from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { useApp } from "@/components/providers/app-provider";
import { getInitials } from "@/data/activity";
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
  const { user, toggleDarkMode } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  const currentTitle =
    PAGE_TITLES[pathname] ??
    Object.entries(PAGE_TITLES).find(([route]) =>
      pathname.startsWith(route)
    )?.[1] ??
    "Workspace";

  const initials = getInitials(user.name);

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#05192D] font-body dark:bg-[#0B0F19] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] md:flex">
        <div className="flex h-16 items-center border-b border-[#E2E8F0] px-5 dark:border-slate-800">
          <BrandLogo href="/" />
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
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/95 md:px-8">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <BrandLogo href="/" />
            </div>
            <div className="hidden items-center gap-2.5 md:flex">
              <span className="font-headline text-[15px] font-bold tracking-[-0.015em] text-[#05192D] dark:text-white">
                {currentTitle}
              </span>
              <span className="h-3.5 w-px bg-[#CBD5E1] dark:bg-slate-700" />
              <span className="rounded-full bg-[#E3F9F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]">
                Data Analytics
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Streak Pill */}
            <Link
              href="/my-activity"
              className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E4] px-2.5 py-1 text-[12px] font-bold text-[#9A3412] transition hover:opacity-90 dark:bg-amber-500/15 dark:text-amber-300 tabular-nums"
              title="Current streak"
            >
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>{user.streak}d</span>
            </Link>

            {/* Points Pill */}
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF0F7] px-3 py-1 text-[12px] font-bold text-[#05192D] transition hover:bg-[#E2E8F0] dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700 tabular-nums"
              title="Total points"
            >
              <Trophy className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
              <span>{user.points}</span>
              <span className="hidden text-[11px] font-medium text-[#64748B] dark:text-slate-400 sm:inline">
                pts
              </span>
            </Link>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#E2E8F0] bg-white text-[#475569] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            >
              {user.darkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Profile Dropdown */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-[6px] border border-[#E2E8F0] bg-white py-1 pl-1.5 pr-2 transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#05192D] text-[11px] font-bold text-[#03EF62] dark:bg-[#03EF62] dark:text-[#05192D]">
                  {initials}
                </span>
                <span className="hidden max-w-[110px] truncate text-[12.5px] font-semibold text-[#05192D] dark:text-white sm:inline">
                  {user.name.split(" ")[0]}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-lg dark:border-slate-700 dark:bg-[#111827]"
                >
                  <div className="border-b border-[#EDF2F7] px-4 py-3 dark:border-slate-800">
                    <p className="truncate font-headline text-[13.5px] font-bold text-[#05192D] dark:text-white">
                      {user.name}
                    </p>
                    <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                      {user.email}
                    </p>
                    <p className="mt-1 truncate text-[11px] font-medium text-[#475569] dark:text-slate-300">
                      {user.college} · {user.city}
                    </p>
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
                    <Link
                      href="/my-activity"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] font-semibold text-[#334155] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Activity className="h-4 w-4 text-[#64748B]" />
                      <span>My Activity</span>
                    </Link>
                    <Link
                      href="/leaderboard"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] font-semibold text-[#334155] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Trophy className="h-4 w-4 text-[#64748B]" />
                      <span>Leaderboard</span>
                    </Link>
                  </div>

                  <div className="border-t border-[#EDF2F7] p-1.5 dark:border-slate-800">
                    <p className="px-3 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#64748B] dark:text-slate-400">
                      Switch Panel
                    </p>
                    <Link
                      href="/program-manager"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[6px] px-3 py-1.5 text-[12.5px] font-semibold text-[#334155] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Briefcase className="h-3.5 w-3.5 text-[#64748B]" />
                      <span>Program Manager</span>
                    </Link>
                    <Link
                      href="/content-manager"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[6px] px-3 py-1.5 text-[12.5px] font-semibold text-[#334155] transition hover:bg-[#F1F5F9] hover:text-[#05192D] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <FileEdit className="h-3.5 w-3.5 text-[#64748B]" />
                      <span>Content Manager</span>
                    </Link>
                  </div>

                  <div className="border-t border-[#EDF2F7] p-1.5 dark:border-slate-800">
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Log out</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-12 md:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#E2E8F0] bg-white/95 px-2 py-2 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/95 md:hidden">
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
