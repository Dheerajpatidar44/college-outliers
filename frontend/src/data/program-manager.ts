export interface CohortProgram {
  id: string;
  name: string;
  track: string;
  status: "Active" | "Upcoming";
  students: number;
  completionRate: number;
  coursesAssigned: number;
  startDate: string;
  lead: string;
}

export const COHORT_PROGRAMS: CohortProgram[] = [
  {
    id: "cohort-da-1",
    name: "Data Analytics Batch A",
    track: "Data Analytics",
    status: "Active",
    students: 142,
    completionRate: 68,
    coursesAssigned: 2,
    startDate: "Dec 01, 2026",
    lead: "Meera Kulkarni",
  },
  {
    id: "cohort-xl-sprint",
    name: "Weekend Excel Sprint",
    track: "Excel",
    status: "Active",
    students: 86,
    completionRate: 79,
    coursesAssigned: 1,
    startDate: "Dec 12, 2026",
    lead: "Siddharth Rao",
  },
  {
    id: "cohort-gs-jan",
    name: "Google Sheets Starter Cohort",
    track: "Sheets",
    status: "Upcoming",
    students: 54,
    completionRate: 0,
    coursesAssigned: 1,
    startDate: "Jan 10, 2027",
    lead: "Unassigned",
  },
];

export const COURSE_COMPLETION_REPORTS = [
  {
    courseId: "data-analysis-in-excel",
    title: "Data Analysis in Excel",
    enrolled: 196,
    activeThisWeek: 138,
    avgProgress: 71,
    quizPassRate: 84,
  },
  {
    courseId: "introduction-to-google-sheets",
    title: "Introduction to Google Sheets",
    enrolled: 86,
    activeThisWeek: 61,
    avgProgress: 52,
    quizPassRate: 78,
  },
];
