import { FacultyShell } from "@/components/layout/role-portal-shells";

export default function FacultyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <FacultyShell>{children}</FacultyShell>;
}
