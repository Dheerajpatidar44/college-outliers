import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";

export const instant = false;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--background)]" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
