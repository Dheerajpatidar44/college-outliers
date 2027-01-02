"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { BrandLogo } from "./brand-logo";
import { PageTransition } from "./page-transition";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { TAB_SPRING } from "@/lib/motion";
import { api } from "@/lib/api";
import type { StaffMeDto, StaffRole } from "@/types/auth";
import { getInitials } from "@/data/activity";
import { cn } from "@/lib/utils";

export interface PortalNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

export function PortalShell({
  portalName,
  portalBadge,
  roleLabel,
  basePath,
  expectedRole,
  loginPath,
  navItems,
  children,
}: {
  portalName: string;
  portalBadge: string;
  roleLabel: string;
  basePath: string;
  expectedRole: StaffRole;
  loginPath: string;
  navItems: PortalNavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [staff, setStaff] = useState<StaffMeDto | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const isLoginRoute = pathname === loginPath;

  useEffect(() => {
    if (isLoginRoute) {
      setCheckingAuth(false);
      return;
    }
    let active = true;
    setCheckingAuth(true);
    api
      .getStaffMe()
      .then((me) => {
        if (!active) return;
        if (me.role !== expectedRole && me.role !== "admin") {
          router.replace(loginPath);
          return;
        }
        setStaff(me);
      })
      .catch(() => {
        if (active) router.replace(loginPath);
      })
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, [isLoginRoute, expectedRole, loginPath, router]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (checkingAuth || !staff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] text-[14px] font-semibold text-[#64748B] dark:bg-[#0B0F19]">
        Checking staff session...
      </div>
    );
  }

  const handleSignOut = async () => {
    try {
      await api.staffLogout();
    } catch {
      // Redirect regardless
    }
    router.replace(loginPath);
  };

  const isActive = (item: PortalNavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  const initials = getInitials(staff.full_name);

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#05192D] font-body dark:bg-[#0B0F19] dark:text-slate-100">
      {/* Desktop Sidebar (Always Dark) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-white/10 bg-[#05192D] md:flex">
        <div className="flex h-16 items-center overflow-hidden px-4">
          <BrandLogo
            href={basePath}
            onDark
            imgClassName="h-auto max-h-10 max-w-[196px]"
          />
        </div>

        <div className="px-5 pt-4 pb-1">
          <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.07] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#CBD5E1]">
            {portalBadge}
          </span>
        </div>

        <nav className="flex-1 space-y-0.5 py-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-5 py-2.5 text-[13.5px] transition-colors",
                  active
                    ? "bg-white/[0.10] font-bold text-white"
                    : "font-medium text-[#B8C4D4] hover:bg-white/[0.05] hover:text-white"
                )}
              >
                <Icon className="h-[17px] w-[17px] shrink-0" />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] font-semibold text-[#B8C4D4] transition hover:bg-white/[0.06] hover:text-rose-400 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-h-screen flex-col md:pl-60">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/95 md:px-8">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <BrandLogo href={basePath} variant="responsive" imgClassName="h-9 max-w-[180px]" />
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
            <ThemeToggle />

            <div className="flex items-center gap-2">
              <span className="hidden max-w-[140px] truncate text-[12.5px] font-semibold text-[#05192D] dark:text-slate-200 sm:inline">
                {staff.full_name}
              </span>
              <span
                className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#05192D] text-[11.5px] font-bold text-[#03EF62] dark:bg-[#03EF62] dark:text-[#05192D]"
                title={`${staff.full_name} (${staff.email})`}
              >
                {initials}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-hidden px-4 pb-24 pt-6 md:px-8 md:pb-12 md:pt-8">
          <PageTransition
            pathname={pathname}
            navHrefs={navItems.map((item) => item.href)}
          >
            {children}
          </PageTransition>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-[#E2E8F0] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800 dark:bg-[#0B1220]/95 md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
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
                    layoutId={`portal-bottom-nav-glow-${expectedRole}`}
                    transition={TAB_SPRING}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-11 bg-gradient-to-b from-[#05192D]/22 via-[#05192D]/8 to-transparent dark:from-[#03EF62]/20 dark:via-[#03EF62]/6"
                  />
                  <motion.span
                    layoutId={`portal-bottom-nav-bar-${expectedRole}`}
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
              <span className="relative truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
