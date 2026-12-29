export interface LeaderboardStudent {
  id: string;
  name: string;
  college: string;
  city: string;
  weeklyPoints: number;
  allTimePoints: number;
  streak: number;
  initials: string;
  avatarBg: string;
  isCurrentUser?: boolean;
}

export interface ActivityLogItem {
  id: string;
  type: "lesson" | "quiz";
  title: string;
  course: string;
  chapter: string;
  points: number;
  timeAgo: string;
}

export const WEEKLY_POINTS = [
  { day: "Mon", points: 20 },
  { day: "Tue", points: 0 },
  { day: "Wed", points: 40 },
  { day: "Thu", points: 0 },
  { day: "Fri", points: 20 },
  { day: "Sat", points: 20 },
  { day: "Sun", points: 20 },
];

export const BASE_LEADERBOARD: LeaderboardStudent[] = [
  {
    id: "lb-1",
    name: "Ananya Verma",
    college: "MIT World Peace",
    city: "Pune",
    weeklyPoints: 260,
    allTimePoints: 840,
    streak: 9,
    initials: "AV",
    avatarBg: "bg-[#05192D] text-[#03EF62]",
  },
  {
    id: "lb-2",
    name: "Rohan Deshmukh",
    college: "IET DAVV",
    city: "Indore",
    weeklyPoints: 210,
    allTimePoints: 720,
    streak: 6,
    initials: "RD",
    avatarBg: "bg-[#0F766E] text-white",
  },
  {
    id: "lb-3",
    name: "Ishita Sharma",
    college: "JECRC University",
    city: "Jaipur",
    weeklyPoints: 170,
    allTimePoints: 610,
    streak: 5,
    initials: "IS",
    avatarBg: "bg-[#4338CA] text-white",
  },
  {
    id: "lb-4",
    name: "Karan Patel",
    college: "Nirma University",
    city: "Ahmedabad",
    weeklyPoints: 95,
    allTimePoints: 450,
    streak: 2,
    initials: "KP",
    avatarBg: "bg-[#334155] text-white",
  },
  {
    id: "lb-5",
    name: "Sneha Nair",
    college: "SRM Institute",
    city: "Chennai",
    weeklyPoints: 70,
    allTimePoints: 390,
    streak: 2,
    initials: "SN",
    avatarBg: "bg-[#9A3412] text-white",
  },
];

export const RECENT_ACTIVITY: ActivityLogItem[] = [
  {
    id: "act-1",
    type: "lesson",
    title: "Cleaning & Formatting Data",
    course: "Data Analysis in Excel",
    chapter: "Chapter 1",
    points: 20,
    timeAgo: "Today, 9:40 AM",
  },
  {
    id: "act-2",
    type: "lesson",
    title: "Understanding Structured Data",
    course: "Data Analysis in Excel",
    chapter: "Chapter 1",
    points: 20,
    timeAgo: "Yesterday, 6:15 PM",
  },
  {
    id: "act-3",
    type: "quiz",
    title: "Excel Basics Readiness Check",
    course: "Data Analysis in Excel",
    chapter: "Warm-up",
    points: 50,
    timeAgo: "2 days ago",
  },
  {
    id: "act-4",
    type: "lesson",
    title: "Intro to Spreadsheet Thinking",
    course: "Data Analysis in Excel",
    chapter: "Orientation",
    points: 30,
    timeAgo: "3 days ago",
  },
];

export function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "CO"
  );
}

export function buildLeaderboard(
  currentUser: {
    name: string;
    college: string;
    city: string;
    points: number;
    streak: number;
  },
  sortBy: "weekly" | "allTime" = "weekly"
): LeaderboardStudent[] {
  const me: LeaderboardStudent = {
    id: "current-user",
    name: currentUser.name,
    college: currentUser.college,
    city: currentUser.city,
    weeklyPoints: currentUser.points,
    allTimePoints: currentUser.points + 360,
    streak: currentUser.streak,
    initials: getInitials(currentUser.name),
    avatarBg: "bg-[#03EF62] text-[#05192D]",
    isCurrentUser: true,
  };

  return [...BASE_LEADERBOARD, me].sort((a, b) =>
    sortBy === "weekly"
      ? b.weeklyPoints - a.weeklyPoints
      : b.allTimePoints - a.allTimePoints
  );
}
