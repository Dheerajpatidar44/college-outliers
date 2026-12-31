import { ContentManagerShell } from "@/components/layout/role-portal-shells";

export default function ContentManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ContentManagerShell>{children}</ContentManagerShell>;
}
