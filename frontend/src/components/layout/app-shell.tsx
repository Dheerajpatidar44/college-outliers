"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  BrainCircuit,
  Gamepad2,
  Trophy,
  User,
  Flame,
  Zap,
  Sun,
  Moon,
} from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { useApp } from "@/components/providers/app-provider";
import { cn, getLevelFromXp } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/quizzes", label: "Quizzes", icon: BrainCircuit },
  { href: "/games", label: "Games", icon: Gamepad2 },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, toggleDarkMode } = useApp();
  const levelInfo = getLevelFromXp(user.xp);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-body">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[var(--border)] bg-[var(--card)] md:flex">
        <div className="flex h-16 items-center px-5 border-b border-[var(--border)]">
          <BrandLogo href="/" />
        </div>

        <nav className="flex-1 space-y-1 p-3.5">
          <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Workspace
          </p>
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3.5 py-2.5 text-[14px] font-label font-semibold transition-all duration-150",
                  active
                    ? "bg-teal-container text-on-teal-container"
                    : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-primary-navy dark:hover:text-white"
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Level Card */}
        <div className="p-4 border-t border-[var(--border)]">
          <div className="rounded-md bg-primary-navy p-4 text-white">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-primary-teal">
                Level {levelInfo.level}
              </span>
              <span className="tabular-nums text-white/75">
                {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp} XP
              </span>
            </div>
            <p className="mt-1 font-headline text-sm font-bold text-white">
              {levelInfo.title}
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-primary-teal transition-all duration-500"
                style={{ width: `${levelInfo.progress}%` }}
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col md:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--card)]/95 px-4 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <BrandLogo href="/" />
            </div>
            <div className="hidden md:flex items-center gap-2 rounded-full border border-[var(--border)] bg-teal-container px-3 py-1 text-[12px] font-semibold text-on-teal-container">
              <span className="h-2 w-2 rounded-full bg-teal-deep" />
              Track: {user.selectedCategory}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-container px-3 py-1.5 text-[12px] font-semibold text-on-orange-container tabular-nums">
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>{user.streak}d</span>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-container px-3 py-1.5 text-[12px] font-semibold text-on-purple-container tabular-nums">
              <Zap className="h-3.5 w-3.5 fill-current" />
              <span>{user.xp} XP</span>
            </div>

            <button
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
            >
              {user.darkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/profile"
              className="hidden h-9 w-9 items-center justify-center rounded-md bg-primary-navy text-xs font-bold text-primary-teal sm:flex"
              title={user.name}
            >
              {user.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-12 md:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--border)] bg-[var(--card)]/95 px-2 py-2 backdrop-blur-md md:hidden">
        {NAV_ITEMS.slice(0, 5).map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-1 rounded-md px-2.5 py-1.5 text-[10px] font-semibold transition-colors",
                active
                  ? "text-on-teal-container bg-teal-container"
                  : "text-[var(--muted-foreground)]"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
