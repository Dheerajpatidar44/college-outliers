"use client";

import { Suspense } from "react";
import { LayoutDashboard, BookOpen, UploadCloud } from "lucide-react";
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
    href: "/content-manager/upload",
    label: "Upload Material",
    icon: UploadCloud,
  },
];

export default function ContentManagerLayout({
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
        navItems={CM_NAV_ITEMS}
      >
        {children}
      </PortalShell>
    </Suspense>
  );
}
