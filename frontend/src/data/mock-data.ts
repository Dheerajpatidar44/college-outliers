import type {
  BadgeItem,
  LeaderboardEntry,
  LearningModule,
  Quiz,
} from "@/types";

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: "data-foundations",
    title: "Data Analytics Foundations",
    subtitle: "Understand how raw numbers turn into real business decisions.",
    category: "Data Analytics",
    level: "Beginner",
    duration: "35 min",
    xpReward: 150,
    accent: "indigo",
    icon: "compass",
    lessons: [
      {
        id: "foundations-1",
        title: "What Does a Data Analyst Actually Do?",
        duration: "10 min",
        xp: 50,
        summary:
          "Explore the 5-step analytics workflow used by startups and product teams every day.",
        content: [
          "Every company—from Swiggy predicting delivery times to Spotify recommending playlists—relies on turning messy raw data into clear answers.",
          "As a Data Analyst, your job follows five repeatable steps: Ask the right question, Collect data, Clean & organize it, Analyze patterns, and Share the story with decision-makers.",
          "You do not need to be a math genius to start. Clarity, structured thinking, and curiosity beat memorizing formulas every time.",
        ],
        keyTakeaways: [
          "Start every analysis with a clear business question.",
          "80% of real analytics work is cleaning and structuring data.",
          "Great analysts explain findings simply using charts and stories.",
        ],
      },
      {
        id: "foundations-2",
        title: "Types of Data & Common Metrics",
        duration: "12 min",
        xp: 50,
        summary:
          "Learn quantitative vs. qualitative data, and master mean, median, and conversion rate.",
        content: [
          "Data comes in two core forms: Numerical (revenue, age, session duration) and Categorical (city, payment method, course name).",
          "Knowing when to use the median instead of the average saves you from misleading reports—especially when a few outliers skew the dataset.",
          "For example, if 9 students earn ₹0–₹10k from internships and 1 student earns ₹1.2L, the average looks huge, while the median reveals the real picture.",
        ],
        keyTakeaways: [
          "Use median when your dataset contains extreme outliers.",
          "Categorical data works great with counts, ratios, and bar charts.",
          "Conversion rate = (Completed Actions ÷ Total Visitors) × 100.",
        ],
      },
      {
        id: "foundations-3",
        title: "Spotting Outliers & Data Quality Issues",
        duration: "13 min",
        xp: 50,
        summary:
          "Catch missing values, duplicate rows, and suspicious spikes before you chart.",
        content: [
          "Bad input creates bad insight (Garbage In, Garbage Out). Before trusting any dashboard, check for blank rows, duplicate user IDs, and inconsistent date formats.",
          "An outlier is a value far away from the rest of your data. Sometimes it is a typo (age = 250), and sometimes it is your biggest insight (a viral campaign spike).",
        ],
        keyTakeaways: [
          "Always inspect min, max, and null counts first.",
          "Never delete an outlier without understanding why it happened.",
        ],
      },
    ],
  },
  {
    id: "excel-spreadsheets",
    title: "Excel & Spreadsheets Mastery",
    subtitle: "Clean, summarize, and analyze datasets using formulas and pivots.",
    category: "Data Analytics",
    level: "Beginner",
    duration: "45 min",
    xpReward: 150,
    accent: "emerald",
    icon: "table",
    lessons: [
      {
        id: "excel-1",
        title: "Essential Formulas Every Analyst Uses",
        duration: "15 min",
        xp: 50,
        summary: "Master SUMIFS, COUNTIFS, IF, and XLOOKUP in real scenarios.",
        content: [
          "Spreadsheets are the fastest sandbox for exploring datasets under 100k rows. Almost every fresher analytics interview tests practical Excel formulas.",
          "SUMIFS and COUNTIFS let you slice totals by multiple conditions—like counting orders from Pune above ₹500 in March.",
        ],
        keyTakeaways: [
          "Use XLOOKUP instead of VLOOKUP for flexible lookups.",
          "Lock cell ranges with $ when dragging formulas across rows.",
        ],
        codeSnippet: {
          language: "excel",
          label: "Sales Formula Example",
          code: `=SUMIFS(Revenue, City, "Pune", Status, "Delivered")\n=XLOOKUP(A2, Students!A:A, Students!C:C, "Not Found")`,
        },
      },
      {
        id: "excel-2",
        title: "Pivot Tables in 5 Minutes",
        duration: "15 min",
        xp: 50,
        summary: "Summarize thousands of rows instantly with zero complex formulas.",
        content: [
          "Pivot tables turn giant raw transaction logs into crisp summary matrices using drag-and-drop Rows, Columns, Values, and Filters.",
          "Group dates by month or quarter to immediately reveal seasonal trends in sales, attendance, or app usage.",
        ],
        keyTakeaways: [
          "Keep headers in a single top row with no merged cells.",
          "Use % of Grand Total to compare categories fairly.",
        ],
      },
      {
        id: "excel-3",
        title: "Cleaning Messy Text & Dates",
        duration: "15 min",
        xp: 50,
        summary: "Fix extra spaces, inconsistent casing, and broken date formats.",
        content: [
          "Real CSV exports rarely look neat. Extra trailing spaces like 'Jaipur ' break lookups and create duplicate pivot labels.",
          "Functions like TRIM, PROPER, and Text-to-Columns clean entire columns in seconds.",
        ],
        keyTakeaways: [
          "Run TRIM + PROPER on city and name columns early.",
          "Always keep a backup tab of the raw original dataset.",
        ],
      },
    ],
  },
  {
    id: "sql-basics",
    title: "SQL Basics for Analysts",
    subtitle: "Write clean queries to pull exact answers from relational databases.",
    category: "Data Analytics",
    level: "Intermediate",
    duration: "50 min",
    xpReward: 150,
    accent: "sky",
    icon: "database",
    lessons: [
      {
        id: "sql-1",
        title: "SELECT, WHERE & ORDER BY",
        duration: "15 min",
        xp: 50,
        summary: "Filter and sort real database tables with readable SQL queries.",
        content: [
          "SQL (Structured Query Language) is the universal language for talking to databases like PostgreSQL, MySQL, and BigQuery.",
          "Think of SELECT as choosing your columns, FROM as picking the table, WHERE as filtering rows, and ORDER BY as sorting the final answer.",
        ],
        keyTakeaways: [
          "Avoid SELECT * in production reports—pick needed columns.",
          "Use LIMIT while exploring large tables so queries stay fast.",
        ],
        codeSnippet: {
          language: "sql",
          label: "Filter Active Learners",
          code: `SELECT name, city, xp_points\nFROM students\nWHERE city IN ('Pune', 'Indore', 'Jaipur')\nORDER BY xp_points DESC\nLIMIT 10;`,
        },
      },
      {
        id: "sql-2",
        title: "GROUP BY & Aggregations",
        duration: "18 min",
        xp: 50,
        summary: "Compute counts, totals, and averages across categories.",
        content: [
          "GROUP BY collapses rows sharing the same category into a single summary row so you can answer questions like 'Which city has the highest average XP?'",
          "Remember the golden rule: WHERE filters raw rows before grouping; HAVING filters groups after aggregation.",
        ],
        keyTakeaways: [
          "Every non-aggregated column in SELECT belongs in GROUP BY.",
          "Use HAVING COUNT(*) > 5 to filter out tiny sample groups.",
        ],
        codeSnippet: {
          language: "sql",
          label: "XP by City",
          code: `SELECT city, COUNT(*) AS learners, ROUND(AVG(xp_points)) AS avg_xp\nFROM students\nGROUP BY city\nHAVING COUNT(*) >= 10\nORDER BY avg_xp DESC;`,
        },
      },
      {
        id: "sql-3",
        title: "Understanding JOINs Visually",
        duration: "17 min",
        xp: 50,
        summary: "Combine users, courses, and quiz scores into one unified view.",
        content: [
          "In real apps, student details live in one table and quiz attempts in another. JOINs connect them using a shared key like student_id.",
          "INNER JOIN keeps only matching records; LEFT JOIN keeps everyone from the first table even if they haven't taken a quiz yet.",
        ],
        keyTakeaways: [
          "Always verify join keys so you don't accidentally multiply rows.",
          "LEFT JOIN is perfect for finding inactive users with zero activity.",
        ],
      },
    ],
  },
  {
    id: "python-for-data",
    title: "Python for Data Analysis",
    subtitle: "Automate cleanup and uncover trends using Pandas DataFrames.",
    category: "Data Analytics",
    level: "Intermediate",
    duration: "55 min",
    xpReward: 150,
    accent: "amber",
    icon: "code",
    lessons: [
      {
        id: "python-1",
        title: "Loading & Inspecting CSVs with Pandas",
        duration: "18 min",
        xp: 50,
        summary: "Read data in two lines and inspect shape, types, and null values.",
        content: [
          "When spreadsheets get slow or repetitive, Python + Pandas takes over. A DataFrame behaves like a programmable Excel table.",
          "Start every notebook with head(), info(), and describe() to understand the shape and health of your dataset.",
        ],
        keyTakeaways: [
          "df.isna().sum() instantly reveals missing data by column.",
          "df.describe() gives count, mean, min, max, and quartiles.",
        ],
        codeSnippet: {
          language: "python",
          label: "Quick Dataset Audit",
          code: `import pandas as pd\n\ndf = pd.read_csv("students.csv")\nprint(df.shape)\nprint(df.isna().sum())\nprint(df.groupby("city")["xp"].mean().sort_values(ascending=False))`,
        },
      },
      {
        id: "python-2",
        title: "Filtering & Creating Smart Columns",
        duration: "18 min",
        xp: 50,
        summary: "Derive KPIs like completion rate and engagement tiers quickly.",
        content: [
          "Vectorized operations let you compute new columns across 1 million rows in milliseconds without writing slow for-loops.",
        ],
        keyTakeaways: [
          "Combine conditions with & and | wrapped in parentheses.",
          "Chain clean transformations for readable notebooks.",
        ],
      },
    ],
  },
  {
    id: "data-visualization",
    title: "Data Visualization & Storytelling",
    subtitle: "Design clear dashboards that persuade teams to take action.",
    category: "Data Analytics",
    level: "Practical",
    duration: "40 min",
    xpReward: 150,
    accent: "rose",
    icon: "bar-chart",
    lessons: [
      {
        id: "viz-1",
        title: "Picking the Right Chart Every Time",
        duration: "20 min",
        xp: 50,
        summary: "Bar vs. line vs. scatter—never confuse your audience again.",
        content: [
          "Line charts shine for trends over time. Bar charts compare categories accurately. Scatter plots show relationships between two numbers.",
          "Avoid pie charts with more than 4 slices—human eyes struggle to compare angles, whereas bar lengths are instantly clear.",
        ],
        keyTakeaways: [
          "Title charts with the insight, not just the axis names.",
          "Highlight only the 1–2 series that matter most with color.",
        ],
      },
      {
        id: "viz-2",
        title: "Building Executive Dashboards",
        duration: "20 min",
        xp: 50,
        summary: "Organize KPIs, filters, and trends with clean visual hierarchy.",
        content: [
          "Great dashboards answer 'Are we on track?' within 5 seconds. Put headline KPIs at the top, trends in the middle, and detailed tables below.",
        ],
        keyTakeaways: [
          "Use whitespace intentionally so insights can breathe.",
          "Limit color palettes to 1 primary accent + semantic status colors.",
        ],
      },
    ],
  },
];

export const QUIZZES: Quiz[] = [
  {
    id: "quiz-foundations",
    title: "Analytics Foundations Sprint",
    moduleId: "data-foundations",
    difficulty: "Easy",
    duration: "3 min",
    xpReward: 100,
    questions: [
      {
        id: "q1",
        question:
          "A dataset of 10 student stipends has 9 values around ₹8,000 and 1 value of ₹95,000. Which metric best represents a typical student?",
        options: ["Mean (Average)", "Median", "Range", "Sum"],
        correctIndex: 1,
        explanation:
          "The median ignores extreme outliers like ₹95,000, giving a much truer picture of what a typical student earns.",
      },
      {
        id: "q2",
        question:
          "Which step usually takes the largest share of time in a real-world Data Analytics project?",
        options: [
          "Picking dashboard colors",
          "Cleaning & preparing raw data",
          "Exporting a PDF report",
          "Naming variables",
        ],
        correctIndex: 1,
        explanation:
          "Real-world data is messy—fixing missing values, duplicates, and formatting issues typically takes 60–80% of the effort.",
      },
      {
        id: "q3",
        question:
          "Out of 400 students who opened a quiz page, 120 completed it. What is the completion conversion rate?",
        options: ["20%", "25%", "30%", "40%"],
        correctIndex: 2,
        explanation:
          "Conversion rate = (120 ÷ 400) × 100 = 30%.",
      },
      {
        id: "q4",
        question: "Which of the following is an example of Categorical data?",
        options: [
          "Time spent studying (minutes)",
          "Quiz score out of 100",
          "Student city (Indore, Pune, Jaipur)",
          "Monthly revenue in INR",
        ],
        correctIndex: 2,
        explanation:
          "City names represent distinct groups/labels rather than measurable quantities, making them categorical data.",
      },
    ],
  },
  {
    id: "quiz-sql",
    title: "SQL Query Challenge",
    moduleId: "sql-basics",
    difficulty: "Medium",
    duration: "4 min",
    xpReward: 140,
    questions: [
      {
        id: "sql-q1",
        question: "Which clause filters aggregated groups created by GROUP BY?",
        options: ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
        correctIndex: 1,
        explanation:
          "WHERE filters individual rows before grouping, while HAVING filters the resulting groups after aggregation.",
      },
      {
        id: "sql-q2",
        question:
          "You want ALL students listed, even those who have never attempted a quiz. Which JOIN should you use?",
        options: ["INNER JOIN", "CROSS JOIN", "LEFT JOIN", "SELF JOIN"],
        correctIndex: 2,
        explanation:
          "LEFT JOIN keeps every row from the left (students) table and fills missing matches from the right table with NULL.",
      },
      {
        id: "sql-q3",
        question: "What does ORDER BY xp_points DESC do?",
        options: [
          "Removes duplicate XP values",
          "Sorts learners from highest to lowest XP",
          "Shows only the top 10 rows",
          "Counts learners per XP tier",
        ],
        correctIndex: 1,
        explanation:
          "DESC stands for descending order, placing the highest XP values at the top.",
      },
      {
        id: "sql-q4",
        question: "Which SQL function counts the total number of rows in a group?",
        options: ["TOTAL()", "COUNT(*)", "LEN()", "SUM(*)"],
        correctIndex: 1,
        explanation:
          "COUNT(*) counts every row within each group (including rows with NULL values in individual columns).",
      },
    ],
  },
  {
    id: "quiz-viz",
    title: "Chart Sense & Storytelling",
    moduleId: "data-visualization",
    difficulty: "Easy",
    duration: "3 min",
    xpReward: 120,
    questions: [
      {
        id: "viz-q1",
        question:
          "You want to show how daily active learners changed over the last 30 days. Which chart fits best?",
        options: ["Pie chart", "Line chart", "Scatter plot", "Gauge"],
        correctIndex: 1,
        explanation:
          "Line charts excel at displaying trends and momentum over continuous time intervals.",
      },
      {
        id: "viz-q2",
        question:
          "Which chart is ideal for checking if study hours correlate with quiz scores?",
        options: ["Scatter plot", "Pie chart", "Donut chart", "Stacked area"],
        correctIndex: 0,
        explanation:
          "Scatter plots plot two numeric variables on X and Y axes so correlations and outliers stand out immediately.",
      },
      {
        id: "viz-q3",
        question: "Why should you avoid pie charts with 9 different categories?",
        options: [
          "They cannot show percentages",
          "Human eyes struggle to compare many narrow angles",
          "Browsers cannot render them",
          "They always hide the largest category",
        ],
        correctIndex: 1,
        explanation:
          "A sorted horizontal bar chart is far easier to scan and compare accurately when there are more than 3–4 categories.",
      },
    ],
  },
];

export const BADGES: BadgeItem[] = [
  {
    id: "first-step",
    title: "First Step",
    description: "Joined College Outliers and started the Data Analytics track.",
    icon: "rocket",
    color: "indigo",
    requirement: "Create your account",
    unlockedByDefault: true,
  },
  {
    id: "streak-starter",
    title: "Streak Igniter",
    description: "Maintained a consistent learning streak for 5+ days.",
    icon: "flame",
    color: "amber",
    requirement: "Reach a 5-day streak",
    unlockedByDefault: true,
  },
  {
    id: "lesson-sprinter",
    title: "Fast Learner",
    description: "Complete 3 or more interactive lessons.",
    icon: "zap",
    color: "emerald",
    requirement: "Complete 3 lessons",
  },
  {
    id: "quiz-ace",
    title: "Quiz Ace",
    description: "Score 75% or higher on any Data Analytics quiz.",
    icon: "target",
    color: "sky",
    requirement: "Score ≥ 75% on a quiz",
  },
  {
    id: "outlier-hunter",
    title: "Outlier Hunter",
    description: "Play a round of the Outlier Hunter mini-game.",
    icon: "sparkles",
    color: "rose",
    requirement: "Finish 1 mini-game round",
  },
  {
    id: "xp-legend",
    title: "Campus Topper",
    description: "Reach 1,000+ total XP on the leaderboard.",
    icon: "trophy",
    color: "amber",
    requirement: "Earn 1,000 XP",
  },
];

export const WEEKLY_ACTIVITY = [
  { day: "Mon", xp: 90, minutes: 25 },
  { day: "Tue", xp: 140, minutes: 38 },
  { day: "Wed", xp: 75, minutes: 20 },
  { day: "Thu", xp: 190, minutes: 52 },
  { day: "Fri", xp: 120, minutes: 34 },
  { day: "Sat", xp: 210, minutes: 60 },
  { day: "Sun", xp: 155, minutes: 44 },
];

export const SKILL_MASTERY = [
  { skill: "Foundations", score: 88 },
  { skill: "Excel", score: 62 },
  { skill: "SQL", score: 45 },
  { skill: "Python", score: 28 },
  { skill: "Data Viz", score: 70 },
];

export const BASE_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: "lb-1",
    name: "Ananya Verma",
    college: "MIT World Peace",
    city: "Pune",
    xpWeekly: 890,
    xpAllTime: 2460,
    streak: 18,
    level: 9,
    avatarInitials: "AV",
    avatarColor: "from-indigo-500 to-violet-600",
  },
  {
    id: "lb-2",
    name: "Rohan Deshmukh",
    college: "IET DAVV",
    city: "Indore",
    xpWeekly: 760,
    xpAllTime: 2110,
    streak: 14,
    level: 8,
    avatarInitials: "RD",
    avatarColor: "from-emerald-500 to-teal-600",
  },
  {
    id: "lb-3",
    name: "Ishita Sharma",
    college: "JECRC University",
    city: "Jaipur",
    xpWeekly: 710,
    xpAllTime: 1890,
    streak: 11,
    level: 7,
    avatarInitials: "IS",
    avatarColor: "from-amber-500 to-orange-500",
  },
  {
    id: "lb-4",
    name: "Karan Patel",
    college: "Nirma University",
    city: "Ahmedabad",
    xpWeekly: 640,
    xpAllTime: 1540,
    streak: 9,
    level: 6,
    avatarInitials: "KP",
    avatarColor: "from-sky-500 to-blue-600",
  },
  {
    id: "lb-5",
    name: "Sneha Nair",
    college: "SRM Institute",
    city: "Chennai",
    xpWeekly: 580,
    xpAllTime: 1320,
    streak: 7,
    level: 5,
    avatarInitials: "SN",
    avatarColor: "from-rose-500 to-pink-600",
  },
  {
    id: "lb-6",
    name: "Aditya Joshi",
    college: "Graphic Era",
    city: "Dehradun",
    xpWeekly: 495,
    xpAllTime: 1090,
    streak: 6,
    level: 4,
    avatarInitials: "AJ",
    avatarColor: "from-violet-500 to-purple-600",
  },
];

export const UPCOMING_GAMES = [
  {
    id: "sql-speedrun",
    title: "SQL Speedrun",
    description:
      "Race the clock to assemble valid SELECT, WHERE, and JOIN queries under pressure.",
    tag: "Phaser.js • Coming Soon",
    xp: "+120 XP",
    difficulty: "Medium",
    accent: "from-sky-500/15 to-indigo-500/15",
  },
  {
    id: "chart-blitz",
    title: "Chart Builder Blitz",
    description:
      "Match messy business questions to the sharpest visual chart before the timer hits zero.",
    tag: "Phaser.js • Coming Soon",
    xp: "+95 XP",
    difficulty: "Easy",
    accent: "from-emerald-500/15 to-teal-500/15",
  },
];
