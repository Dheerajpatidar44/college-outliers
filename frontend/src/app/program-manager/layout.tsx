"use client";

import { Suspense } from "react";
import { LayoutDashboard, Layers, BarChart3 } from "lucide-react";
import {
  PortalShell,
  type PortalNavItem,
} from "@/components/layout/portal-shell";

const PM_NAV_ITEMS: PortalNavItem[] = [
  {
    href: "/program-manager",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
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

export default function ProgramManagerLayout({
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
        navItems={PM_NAV_ITEMS}
      >
        {children}
      </PortalShell>
    </Suspense>
  );
}
