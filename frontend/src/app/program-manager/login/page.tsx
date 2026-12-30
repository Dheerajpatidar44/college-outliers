import { StaffLoginCard } from "@/components/auth/staff-login-card";

export default function ProgramManagerLoginPage() {
  return (
    <StaffLoginCard
      expectedRole="program_manager"
      badgeLabel="Program Manager"
      portalTitle="Program Manager Login"
      portalSubtitle="Sign in to review student approvals, cohorts, and progress reports."
      redirectTo="/program-manager/students"
    />
  );
}
