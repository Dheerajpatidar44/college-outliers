import { ProgramManagerShell } from "@/components/layout/role-portal-shells";

export const instant = false;

export default function ProgramManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProgramManagerShell>{children}</ProgramManagerShell>;
}
