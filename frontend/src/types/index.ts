export interface UserState {
  isAuthenticated: boolean;
  name: string;
  email: string;
  college: string;
  city: string;
  points: number;
  streak: number;
  completedIds: string[];
  darkMode: boolean;
}
