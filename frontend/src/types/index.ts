export interface UserState {
  isAuthenticated: boolean;
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  whatsappNumber: string | null;
  whatsappVerified: boolean;
  whatsappOptIn: boolean;
  occupation: string | null;
  college: string;
  city: string;
  profileCompleted: boolean;
  approvalStatus: "incomplete" | "pending" | "approved" | "rejected" | "suspended";
  rejectionReason: string | null;
  points: number;
  streak: number;
  completedIds: string[];
  darkMode: boolean;
}
