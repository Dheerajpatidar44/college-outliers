export interface CourseQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CourseLessonItem {
  id: string;
  type: "lesson";
  title: string;
  points: number;
  paragraphs: string[];
  formula?: {
    label: string;
    code: string;
    note: string;
  };
  sampleTable?: {
    headers: string[];
    rows: string[][];
  };
  takeaways: string[];
  tip?: string;
}

export interface CourseQuizItem {
  id: string;
  type: "quiz";
  title: string;
  points: number;
  questions: CourseQuizQuestion[];
}

export type ChapterItem = CourseLessonItem | CourseQuizItem;

export interface CourseChapter {
  id: string;
  number: number;
  title: string;
  items: ChapterItem[];
}

export interface CourseData {
  id: string;
  category: "Excel" | "Sheets";
  title: string;
  level: string;
  description: string;
  status?: "Published" | "Draft";
  chapters: CourseChapter[];
}

export const COURSES: CourseData[] = [
  {
    id: "data-analysis-in-excel",
    category: "Excel",
    title: "Data Analysis in Excel",
    level: "Basic",
    description:
      "Learn how to analyze data with PivotTables, formulas, and logical functions to uncover practical insights.",
    chapters: [
      {
        id: "ch-1",
        number: 1,
        title: "Getting Started with Excel Data",
        items: [
          {
            id: "ch1-l1",
            type: "lesson",
            title: "Understanding Structured Data",
            points: 20,
            paragraphs: [
              "Every great analysis in Excel begins with clean, structured data. Before writing a single formula or inserting a PivotTable, your spreadsheet should be organized like a tidy table where every column holds one variable and every row represents one record.",
              "Avoid leaving blank rows or blank columns inside your dataset, and resist merging header cells. Structured tables allow Excel to sort, filter, and summarize thousands of records reliably without breaking your calculations.",
            ],
            sampleTable: {
              headers: ["Order ID", "Region", "Product", "Units", "Revenue"],
              rows: [
                ["ORD-101", "North", "Laptop Stand", "12", "₹14,400"],
                ["ORD-102", "West", "USB-C Hub", "8", "₹9,600"],
                ["ORD-103", "South", "Keyboard", "15", "₹22,500"],
                ["ORD-104", "North", "Mouse Pad", "30", "₹9,000"],
              ],
            },
            takeaways: [
              "Keep one clear header row at the top with descriptive column names.",
              "Store one observation (order, student, transaction) per row.",
              "Convert raw ranges into an official Excel Table using Ctrl + T.",
            ],
            tip: "Official Excel Tables automatically expand your formulas and charts whenever you paste new rows at the bottom.",
          },
          {
            id: "ch1-l2",
            type: "lesson",
            title: "Cleaning & Formatting Data",
            points: 20,
            paragraphs: [
              "Real-world spreadsheets rarely arrive ready for analysis. You will often run into extra spaces, inconsistent capitalization, duplicate records, or numbers accidentally stored as text.",
              "Excel gives you lightweight text functions to standardize messy columns quickly. Fixing these issues early ensures your lookups and summaries never silently miss matching records.",
            ],
            formula: {
              label: "Clean & standardize a messy text cell",
              code: "=PROPER(TRIM(A2))",
              note: "TRIM removes extra leading/trailing spaces, while PROPER capitalizes the first letter of each word.",
            },
            takeaways: [
              "Use Remove Duplicates under the Data tab to clear repeated rows safely.",
              "Apply consistent date (YYYY-MM-DD) and currency formats across columns.",
              "Use TRIM and PROPER before joining or comparing customer names.",
            ],
          },
          {
            id: "ch1-quiz",
            type: "quiz",
            title: "Chapter 1 Quiz",
            points: 50,
            questions: [
              {
                id: "ch1-q1",
                question:
                  "Which keyboard shortcut converts a normal data range into an official Excel Table?",
                options: ["Ctrl + T", "Ctrl + E", "Ctrl + M", "Ctrl + Shift + D"],
                correctIndex: 0,
                explanation:
                  "Pressing Ctrl + T (or Cmd + T on Mac) turns a structured range into an Excel Table with automatic filtering and expanding formulas.",
              },
              {
                id: "ch1-q2",
                question:
                  "Why should you avoid blank rows inside a dataset before analyzing it?",
                options: [
                  "Blank rows increase file encryption level",
                  "Excel may stop sorting, filtering, or selecting at the blank row",
                  "Excel automatically deletes blank rows on save",
                  "Formulas cannot reference columns after row 10",
                ],
                correctIndex: 1,
                explanation:
                  "Excel treats blank rows as table boundaries, which can accidentally exclude records below the gap during sorting, filtering, or PivotTable creation.",
              },
              {
                id: "ch1-q3",
                question: "What does the TRIM() function do?",
                options: [
                  "Rounds decimal numbers down to integers",
                  "Removes extra spaces from text cells",
                  "Deletes duplicate rows from a sheet",
                  "Converts formulas into static values",
                ],
                correctIndex: 1,
                explanation:
                  "TRIM removes leading, trailing, and repeated internal spaces so text values match accurately in filters and lookups.",
              },
            ],
          },
        ],
      },
      {
        id: "ch-2",
        number: 2,
        title: "Essential Formulas & Logic",
        items: [
          {
            id: "ch2-l1",
            type: "lesson",
            title: "Conditional Summaries with SUMIFS & COUNTIFS",
            points: 20,
            paragraphs: [
              "When stakeholders ask targeted questions—like total sales from the North region above ₹10,000—plain SUM and COUNT are no longer enough. Conditional aggregation formulas let you filter and calculate inside a single cell.",
              "SUMIFS adds values only for rows that match every rule you specify, while COUNTIFS counts how many rows satisfy one or more conditions simultaneously.",
            ],
            formula: {
              label: "Total revenue for the North region in Q1",
              code: '=SUMIFS(E2:E100, B2:B100, "North", F2:F100, "Q1")',
              note: "The first argument is always the sum range, followed by pairs of criteria range and condition.",
            },
            takeaways: [
              "Always check that your sum range and criteria ranges have the exact same row height.",
              "Wrap text criteria in double quotes, like \"North\".",
              "Use cell references for criteria so managers can switch regions dynamically.",
            ],
          },
          {
            id: "ch2-l2",
            type: "lesson",
            title: "Logical Decisions with IF & XLOOKUP",
            points: 20,
            paragraphs: [
              "Logical functions turn raw numbers into business labels. With IF, you can test whether a row meets a target and immediately output a status such as \"On Track\" or \"Needs Review\".",
              "When combining data across two sheets—for example pulling unit cost from a product catalog—XLOOKUP replaces fragile VLOOKUP column indexes with a direct, readable lookup that searches either direction.",
            ],
            formula: {
              label: "Flag orders that crossed the ₹15,000 target",
              code: '=IF(E2>=15000, "High Value", "Standard")',
              note: "IF evaluates a condition first, then returns the second argument if TRUE or the third if FALSE.",
            },
            takeaways: [
              "Keep IF formulas simple; switch to IFS or a lookup table when handling 4+ tiers.",
              "Prefer XLOOKUP over VLOOKUP so inserting new columns never breaks your sheet.",
              "Always include a fallback value for missing lookups to keep dashboards clean.",
            ],
          },
          {
            id: "ch2-quiz",
            type: "quiz",
            title: "Chapter 2 Quiz",
            points: 50,
            questions: [
              {
                id: "ch2-q1",
                question:
                  "Which argument comes FIRST inside a SUMIFS() formula?",
                options: [
                  "criteria_range1",
                  "criteria1",
                  "sum_range",
                  "logical_test",
                ],
                correctIndex: 2,
                explanation:
                  "Unlike SUMIF, SUMIFS always starts with sum_range so you can add as many criteria range/value pairs after it as needed.",
              },
              {
                id: "ch2-q2",
                question:
                  "You need to label sales above ₹15,000 as 'High' and others as 'Normal'. Which function fits best?",
                options: ["TRIM", "IF", "COUNT", "CONCAT"],
                correctIndex: 1,
                explanation:
                  "The IF function tests a logical condition and returns one value when true and another when false.",
              },
              {
                id: "ch2-q3",
                question: "Why is XLOOKUP generally preferred over VLOOKUP?",
                options: [
                  "It can only search the leftmost column",
                  "It works across different directions and handles column inserts safely",
                  "It disables error messages permanently",
                  "It automatically creates a bar chart",
                ],
                correctIndex: 1,
                explanation:
                  "XLOOKUP directly specifies both lookup and return arrays, so it searches left or right and stays intact when columns are rearranged.",
              },
            ],
          },
        ],
      },
      {
        id: "ch-3",
        number: 3,
        title: "PivotTables & Insights",
        items: [
          {
            id: "ch3-l1",
            type: "lesson",
            title: "Building Your First PivotTable",
            points: 20,
            paragraphs: [
              "PivotTables are Excel's fastest way to summarize thousands of rows without writing a single formula. By dragging fields into Rows, Columns, and Values, you can slice revenue by region, month, or category in seconds.",
              "Start with a clear question before placing fields: if you want to compare total revenue across regions, drag Region to Rows and Revenue to Values. Sort descending so your biggest contributors stand out instantly.",
            ],
            sampleTable: {
              headers: ["Region", "Sum of Revenue", "% of Total"],
              rows: [
                ["South", "₹1,42,500", "39.6%"],
                ["North", "₹1,28,400", "35.7%"],
                ["West", "₹89,100", "24.7%"],
              ],
            },
            takeaways: [
              "Place categories you want to compare inside the Rows area.",
              "Right-click a Values column to switch between Sum, Average, Count, or % of Grand Total.",
              "Click Refresh (Alt + F5) after adding or editing source table data.",
            ],
          },
          {
            id: "ch3-l2",
            type: "lesson",
            title: "Turning Tables into Insights",
            points: 20,
            paragraphs: [
              "A good analyst does not stop at showing a table of numbers—they highlight what changed and why it matters. Adding a clean bar chart for category comparisons or a line chart for monthly trends makes your findings effortless to scan.",
              "Keep your summary view focused on 2–3 clear metrics, write a one-line takeaway headline directly above each chart, and remove unnecessary borders or decorative clutter.",
            ],
            takeaways: [
              "Use horizontal or vertical bar charts to compare distinct categories.",
              "Use line charts when showing progress or revenue over continuous time.",
              "Lead with the insight in your title, e.g. 'South drives nearly 40% of Q1 revenue'.",
            ],
            tip: "Adding a Slicer to your PivotTable lets teammates interactively filter by Region or Quarter with a single click.",
          },
          {
            id: "ch3-quiz",
            type: "quiz",
            title: "Chapter 3 Quiz",
            points: 50,
            questions: [
              {
                id: "ch3-q1",
                question:
                  "Where do you drag a numeric field like 'Revenue' inside a PivotTable to total it?",
                options: ["Filters", "Rows", "Values", "Columns"],
                correctIndex: 2,
                explanation:
                  "The Values area aggregates numeric fields using Sum, Average, Count, or percentages.",
              },
              {
                id: "ch3-q2",
                question:
                  "Which chart type is best for comparing monthly revenue trends over 12 months?",
                options: ["Pie chart", "Line chart", "Gauge chart", "Treemap"],
                correctIndex: 1,
                explanation:
                  "Line charts clearly show direction, seasonality, and peaks across continuous time intervals.",
              },
              {
                id: "ch3-q3",
                question:
                  "What should you do after updating rows in your source Excel Table so a PivotTable reflects the changes?",
                options: [
                  "Delete and rebuild the PivotTable from scratch",
                  "Click Refresh on the PivotTable",
                  "Change the font color",
                  "Convert the sheet to CSV",
                ],
                correctIndex: 1,
                explanation:
                  "PivotTables cache data for speed, so clicking Refresh (or pressing Alt + F5) pulls in your newly updated rows.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "introduction-to-google-sheets",
    category: "Sheets",
    title: "Introduction to Google Sheets",
    level: "Basic",
    description:
      "Master collaborative spreadsheets using formulas, FILTER, QUERY, and live charts to organize and analyze data.",
    chapters: [
      {
        id: "gs-ch-1",
        number: 1,
        title: "Working with Google Sheets",
        items: [
          {
            id: "gs-ch1-l1",
            type: "lesson",
            title: "Cloud Spreadsheets & Real-Time Collaboration",
            points: 20,
            paragraphs: [
              "Google Sheets runs directly in the browser and saves every change automatically, making it ideal for college teams, event tracking, and shared dashboards. Multiple teammates can edit, comment, and filter views at the same time without emailing versions back and forth.",
              "Just like Excel, keep your raw data structured with one clear header row, consistent data types per column, and zero blank rows inside your dataset so formulas and filters stay reliable.",
            ],
            sampleTable: {
              headers: ["Member", "Task", "Status", "Hours"],
              rows: [
                ["Aditi", "Survey Cleaning", "Done", "3.5"],
                ["Kabir", "Budget Sheet", "In Progress", "2.0"],
                ["Meera", "Slide Summary", "Pending", "1.5"],
              ],
            },
            takeaways: [
              "Use Filter Views (Data → Create a filter view) so sorting does not disrupt teammates.",
              "Assign comments using @email to notify team members on specific cells.",
              "Check Version History anytime to inspect or restore earlier edits.",
            ],
            tip: "Freeze your header row under View → Freeze → 1 row so column names stay visible while scrolling.",
          },
          {
            id: "gs-ch1-l2",
            type: "lesson",
            title: "Essential Sheets Formulas & Data Validation",
            points: 20,
            paragraphs: [
              "Core formulas such as SUM, AVERAGE, COUNTIF, and IF work the exact same way in Google Sheets as they do in Excel. Combined with Data Validation dropdowns, you can prevent typos like 'Done', 'done', and 'Completed' from splitting your summaries.",
              "Use clean dropdown menus for status columns, categories, and team names before sharing a tracker with others.",
            ],
            formula: {
              label: "Count tasks marked Done",
              code: '=COUNTIF(C2:C50, "Done")',
              note: "COUNTIF counts every cell in the range that matches the exact condition you provide.",
            },
            takeaways: [
              "Insert dropdown chips via Insert → Dropdown to keep status entries uniform.",
              "Use Conditional Formatting to highlight overdue or completed rows automatically.",
              "Keep raw inputs on one tab and summary formulas on a separate Dashboard tab.",
            ],
          },
          {
            id: "gs-ch1-quiz",
            type: "quiz",
            title: "Chapter 1 Quiz",
            points: 50,
            questions: [
              {
                id: "gs-ch1-q1",
                question:
                  "Which feature lets you sort a shared Google Sheet without changing how teammates see it?",
                options: [
                  "Protect sheet",
                  "Filter View",
                  "Version History",
                  "Merge cells",
                ],
                correctIndex: 1,
                explanation:
                  "Filter Views create a personal sorting and filtering lens for your screen without altering the live layout for other collaborators.",
              },
              {
                id: "gs-ch1-q2",
                question:
                  "Why are dropdown menus useful for a 'Status' column?",
                options: [
                  "They double calculation speed automatically",
                  "They keep values consistent so formulas like COUNTIF stay accurate",
                  "They hide rows from collaborators",
                  "They convert text into numbers",
                ],
                correctIndex: 1,
                explanation:
                  "Standardized dropdown values eliminate spelling variations and trailing spaces that would otherwise break counts and filters.",
              },
              {
                id: "gs-ch1-q3",
                question: "Which menu freezes the top header row in Google Sheets?",
                options: [
                  "Format → Freeze",
                  "Data → Freeze",
                  "View → Freeze",
                  "Tools → Freeze",
                ],
                correctIndex: 2,
                explanation:
                  "Freezing rows or columns is located under View → Freeze in Google Sheets.",
              },
            ],
          },
        ],
      },
      {
        id: "gs-ch-2",
        number: 2,
        title: "Dynamic Formulas Unique to Sheets",
        items: [
          {
            id: "gs-ch2-l1",
            type: "lesson",
            title: "Filtering Dynamically with FILTER() & UNIQUE()",
            points: 20,
            paragraphs: [
              "One of Google Sheets' biggest strengths is dynamic array formulas that spill results into neighboring cells automatically. Instead of manually copying rows that meet a condition, FILTER() creates a live subset that updates the instant source data changes.",
              "Pair FILTER() with UNIQUE() to build clean lists of distinct cities, products, or departments with zero duplicate cleanup.",
            ],
            formula: {
              label: "Show all rows where Region is West",
              code: '=FILTER(A2:D100, B2:B100="West")',
              note: "The filtered rows spill automatically downward and refresh live whenever a cell changes.",
            },
            takeaways: [
              "Keep empty space below FILTER() and UNIQUE() so results do not hit a #REF! error.",
              "Combine multiple conditions in FILTER() by adding extra comma-separated rules.",
              "Wrap UNIQUE() inside SORT() to keep category lists alphabetized.",
            ],
          },
          {
            id: "gs-ch2-l2",
            type: "lesson",
            title: "SQL-Style Analysis with QUERY()",
            points: 20,
            paragraphs: [
              "The QUERY() function brings SQL-like power straight into Google Sheets. Using simple clauses like SELECT, WHERE, GROUP BY, and ORDER BY, you can filter, aggregate, and sort entire tables with a single readable formula.",
              "When building recurring weekly reports, QUERY() often replaces multiple helper columns and manual PivotTable refreshes.",
            ],
            formula: {
              label: "Sum sales per region, highest first",
              code: '=QUERY(A1:D100, "SELECT B, SUM(D) WHERE D IS NOT NULL GROUP BY B ORDER BY SUM(D) DESC", 1)',
              note: "The final argument (1) tells QUERY that the first row of A1:D100 contains column headers.",
            },
            takeaways: [
              "Always refer to column letters in UPPERCASE inside QUERY strings (e.g. SELECT B, SUM(D)).",
              "Include the header row count (1) as the third parameter so headers render cleanly.",
              "Use WHERE to exclude blank rows so totals stay crisp and clutter-free.",
            ],
          },
          {
            id: "gs-ch2-quiz",
            type: "quiz",
            title: "Chapter 2 Quiz",
            points: 50,
            questions: [
              {
                id: "gs-ch2-q1",
                question:
                  "What happens if there is already data in cells below a FILTER() formula?",
                options: [
                  "Sheets overwrites the cells silently",
                  "Sheets returns a #REF! error until space is cleared",
                  "Sheets moves the old data to a new tab",
                  "FILTER only shows the last row",
                ],
                correctIndex: 1,
                explanation:
                  "Dynamic array formulas need empty output cells; blocked cells trigger a #REF! error so your existing data isn't accidentally erased.",
              },
              {
                id: "gs-ch2-q2",
                question: "Which Sheets function lets you write SELECT, WHERE, and GROUP BY clauses?",
                options: ["LOOKUP()", "QUERY()", "SPLIT()", "INDEX()"],
                correctIndex: 1,
                explanation:
                  "QUERY() executes a SQL-like query string directly over a Google Sheets cell range.",
              },
              {
                id: "gs-ch2-q3",
                question: "In QUERY(A1:D100, \"SELECT B, SUM(D)...\", 1), what does the 1 mean?",
                options: [
                  "Limit output to 1 row",
                  "Use 1 decimal place",
                  "The range has 1 header row",
                  "Sort by column 1",
                ],
                correctIndex: 2,
                explanation:
                  "The optional third argument specifies how many header rows sit at the top of your source range.",
              },
            ],
          },
        ],
      },
      {
        id: "gs-ch-3",
        number: 3,
        title: "Connected Sheets & Live Dashboards",
        items: [
          {
            id: "gs-ch3-l1",
            type: "lesson",
            title: "Connecting Files with IMPORTRANGE()",
            points: 20,
            paragraphs: [
              "Teams often keep attendance, sales, and budgets in separate Google Sheets files. With IMPORTRANGE(), you can pull a live range from another spreadsheet directly into your master dashboard without manual copying.",
              "Once connected, clicking 'Allow access' links the two files so updates made in the source spreadsheet flow into your summary automatically.",
            ],
            formula: {
              label: "Pull A1:D50 from another Google Sheet",
              code: '=IMPORTRANGE("spreadsheet_url_or_id", "Sales!A1:D50")',
              note: "Pass the sheet URL (or just its ID) and the exact tab + range name inside quotes.",
            },
            takeaways: [
              "Import only the columns you actually need to keep large workbooks fast.",
              "Wrap IMPORTRANGE inside QUERY() to filter rows during import.",
              "Document your source sheet links on a small Notes tab for teammates.",
            ],
          },
          {
            id: "gs-ch3-l2",
            type: "lesson",
            title: "Mini Charts with SPARKLINE() & Publishing",
            points: 20,
            paragraphs: [
              "A clean Google Sheets dashboard lets readers spot patterns in five seconds. Alongside standard bar and line charts, SPARKLINE() renders tiny trend charts right inside individual table cells—perfect for compact scorecards.",
              "When sharing with non-editors, grant Viewer access or publish just the dashboard tab so raw calculations stay protected.",
            ],
            formula: {
              label: "Draw a sleek inline trendline",
              code: '=SPARKLINE(B2:M2, {"charttype","line"; "color","#03EF62"})',
              note: "Customize charttype (line, bar, column) and color using semicolon-separated options.",
            },
            takeaways: [
              "Use SPARKLINE() next to KPI rows to show monthly momentum without clutter.",
              "Set chart titles to describe the takeaway instead of generic field names.",
              "Share read-only links with stakeholders to avoid accidental formula edits.",
            ],
            tip: "Turn off gridlines (View → Show → Gridlines) on your Dashboard tab for an instant presentation-ready look.",
          },
          {
            id: "gs-ch3-quiz",
            type: "quiz",
            title: "Chapter 3 Quiz",
            points: 50,
            questions: [
              {
                id: "gs-ch3-q1",
                question:
                  "Which function pulls a live range from a completely separate Google Sheets file?",
                options: ["VLOOKUP()", "IMPORTRANGE()", "CONCATENATE()", "ARRAY()"],
                correctIndex: 1,
                explanation:
                  "IMPORTRANGE() connects two separate Google Sheets files and keeps the referenced range synced live.",
              },
              {
                id: "gs-ch3-q2",
                question: "What does SPARKLINE() create?",
                options: [
                  "A miniature chart inside a single cell",
                  "A popup alert box",
                  "A shared folder link",
                  "A pivot filter button",
                ],
                correctIndex: 0,
                explanation:
                  "SPARKLINE() draws compact line, column, or bar charts directly inside a cell to visualize trends inline.",
              },
              {
                id: "gs-ch3-q3",
                question:
                  "Which permission prevents stakeholders from accidentally editing your formulas?",
                options: ["Editor", "Owner", "Viewer", "Admin"],
                correctIndex: 2,
                explanation:
                  "Sharing a dashboard with Viewer access lets people inspect live data and charts without altering underlying formulas.",
              },
            ],
          },
        ],
      },
    ],
  },
];

export function getCourseById(courseId: string): CourseData | undefined {
  return COURSES.find((course) => course.id === courseId);
}
