import { StaffLoginCard } from "@/components/auth/staff-login-card";

export default function ContentManagerLoginPage() {
  return (
    <StaffLoginCard
      expectedRole="content_manager"
      badgeLabel="Content Manager"
      portalTitle="Content Manager Login"
      portalSubtitle="Sign in to upload courses, lesson notes, quizzes, and practice files."
      redirectTo="/content-manager/courses"
    />
  );
}
