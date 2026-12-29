"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  ChevronDown,
  Sun,
  Moon,
  LogOut,
  GraduationCap,
  Briefcase,
  FileEdit,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { useApp } from "@/components/providers/app-provider";
import { getInitials } from "@/data/activity";
import { cn } from "@/lib/utils";

export interface PortalNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const PORTAL_SWITCHER = [
  {
    href: "/dashboard",
    label: "Student Panel",
    role: "Learner View",
    icon: GraduationCap,
  },
  {
    href: "/program-manager",
    label: "Program Manager",
    role: "Cohorts & Reports",
    icon: Briefcase,
  },
  {
    href: "/content-manager",
    label: "Content Manager",
    role: "Courses & Uploads",
    icon: FileEdit,
  },
];

export function PortalShell({
  portalName,
  portalBadge,
  roleLabel,
  basePath,
  navItems,
  children,
}: {
  portalName: string;
  portalBadge: string;
  roleLabel: string;
  basePath: string;
  navItems: PortalNavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, toggleDarkMode } = useApp();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        switcherRef.current &&
        !switcherRef.current.contains(event.target as Node)
      ) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isActive = (item: PortalNavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  const initials = getInitials(user.name);

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#05192D] font-body dark:bg-[#0B0F19] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#111827] md:flex">
        <div className="flex h-16 items-center border-b border-[#E2E8F0] px-5 dark:border-slate-800">
          <BrandLogo href={basePath} />
        </div>

        <div className="px-4 pt-4 pb-1">
          <span className="inline-flex items-center rounded-full bg-[#E3F9F1] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]">
            {portalBadge}
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-[6px] px-3.5 py-2.5 text-[13.5px] font-semibold transition-colors",
                  active
                    ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                    : "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#05192D] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                )}
              >
                <Icon className="h-[17px] w-[17px]" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#E2E8F0] p-3.5 dark:border-slate-800">
          <Link
            href="/login"
            className="flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] font-semibold text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-rose-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-400"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-h-screen flex-col md:pl-60">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/95 md:px-8">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <BrandLogo href={basePath} />
            </div>
            <div className="hidden items-center gap-2.5 md:flex">
              <span className="font-headline text-[15px] font-bold tracking-[-0.015em] text-[#05192D] dark:text-white">
                {portalName}
              </span>
              <span className="h-3.5 w-px bg-[#CBD5E1] dark:bg-slate-700" />
              <span className="text-[12.5px] font-medium text-[#64748B] dark:text-slate-400">
                {roleLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Portal Switcher */}
            <div ref={switcherRef} className="relative">
              <button
                type="button"
                onClick={() => setSwitcherOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#05192D] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
                <span className="hidden sm:inline">Switch Panel</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
              </button>

              {switcherOpen && (
                <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-lg dark:border-slate-700 dark:bg-[#111827]">
                  <p className="border-b border-[#EDF2F7] px-3.5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                    Active Panels
                  </p>
                  <div className="p-1.5 space-y-0.5">
                    {PORTAL_SWITCHER.map((panel) => {
                      const Icon = panel.icon;
                      const isCurrent =
                        panel.href === "/dashboard"
                          ? pathname.startsWith("/dashboard")
                          : pathname.startsWith(panel.href);
                      return (
                        <Link
                          key={panel.href}
                          href={panel.href}
                          onClick={() => setSwitcherOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] transition",
                            isCurrent
                              ? "bg-[#E3F9F1] text-[#053B2C] font-semibold dark:bg-emerald-500/15 dark:text-[#03EF62]"
                              : "text-[#334155] hover:bg-[#F1F5F9] dark:text-slate-200 dark:hover:bg-slate-800"
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="min-w-0">
                            <span className="block font-semibold leading-tight">
                              {panel.label}
                            </span>
                            <span className="block text-[11px] font-normal text-[#64748B] dark:text-slate-400">
                              {panel.role}
                            </span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                  <p className="border-t border-[#EDF2F7] px-3.5 py-2 text-[11px] text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                    Admin &amp; Faculty panels planned next.
                  </p>
                </div>
              )}
            </div>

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

            <span
              className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#05192D] text-[11.5px] font-bold text-[#03EF62] dark:bg-[#03EF62] dark:text-[#05192D]"
              title={user.name}
            >
              {initials}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-12 md:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#E2E8F0] bg-white/95 px-2 py-2 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/95 md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 rounded-[6px] px-3 py-1.5 text-[10px] font-semibold transition-colors",
                active
                  ? "bg-[#05192D] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                  : "text-[#64748B] dark:text-slate-400"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
