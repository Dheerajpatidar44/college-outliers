import { ContentManagerShell } from "@/components/layout/role-portal-shells";

export const instant = false;

export default function ContentManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ContentManagerShell>{children}</ContentManagerShell>;
}
