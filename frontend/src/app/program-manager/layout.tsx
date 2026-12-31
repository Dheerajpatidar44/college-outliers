import { ProgramManagerShell } from "@/components/layout/role-portal-shells";

export default function ProgramManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProgramManagerShell>{children}</ProgramManagerShell>;
}
