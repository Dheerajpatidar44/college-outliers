"use client";

import { Suspense } from "react";
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FolderKanban,
  GraduationCap,
  Layers,
  LayoutDashboard,
  UploadCloud,
  Users,
} from "lucide-react";
import {
  PortalShell,
  type PortalNavItem,
} from "@/components/layout/portal-shell";

const CM_NAV_ITEMS: PortalNavItem[] = [
  {
    href: "/content-manager",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/content-manager/courses",
    label: "Courses",
    icon: BookOpen,
  },
  {
    href: "/content-manager/projects",
    label: "Projects",
    icon: FolderKanban,
  },
  {
    href: "/content-manager/upload",
    label: "Upload Material",
    icon: UploadCloud,
  },
];

const PM_NAV_ITEMS: PortalNavItem[] = [
  {
    href: "/program-manager",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/program-manager/students",
    label: "Students",
    icon: Users,
  },
  {
    href: "/program-manager/programs",
    label: "Programs",
    icon: Layers,
  },
  {
    href: "/program-manager/reports",
    label: "Reports",
    icon: BarChart3,
  },
];

export function ContentManagerShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FA]" />}>
      <PortalShell
        portalName="Content Manager"
        portalBadge="Content Studio"
        roleLabel="Courses & Material Management"
        basePath="/content-manager"
        expectedRole="content_manager"
        loginPath="/team"
        navItems={CM_NAV_ITEMS}
      >
        {children}
      </PortalShell>
    </Suspense>
  );
}

const FACULTY_NAV_ITEMS: PortalNavItem[] = [
  {
    href: "/faculty",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/faculty/tests",
    label: "Class Tests",
    icon: ClipboardCheck,
  },
  {
    href: "/faculty/projects",
    label: "Projects",
    icon: FolderKanban,
  },
  {
    href: "/faculty/students",
    label: "Students & Scores",
    icon: GraduationCap,
  },
];

export function ProgramManagerShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FA]" />}>
      <PortalShell
        portalName="Program Manager"
        portalBadge="Program Portal"
        roleLabel="Cohorts & Progress Oversight"
        basePath="/program-manager"
        expectedRole="program_manager"
        loginPath="/team"
        navItems={PM_NAV_ITEMS}
      >
        {children}
      </PortalShell>
    </Suspense>
  );
}

export function FacultyShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FA]" />}>
      <PortalShell
        portalName="Faculty Portal"
        portalBadge="Faculty Console"
        roleLabel="Live Class Tests & Grading"
        basePath="/faculty"
        expectedRole="faculty"
        loginPath="/team"
        navItems={FACULTY_NAV_ITEMS}
      >
        {children}
      </PortalShell>
    </Suspense>
  );
}
