"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Code2,
  Compass,
  Database,
  Flame,
  Gamepad2,
  LineChart,
  Mail,
  Menu,
  PieChart,
  Play,
  PlaySquare,
  Share2,
  Sparkles,
  Table2,
  Trophy,
  Video,
  X,
  Zap,
} from "lucide-react";

const CATEGORIES = [
  {
    title: "Excel",
    desc: "Formulas, Pivot Tables & XLOOKUP",
    icon: Table2,
    iconBox: "bg-[#E3FBF7] text-[#003732]",
    href: "/learn/excel-spreadsheets",
  },
  {
    title: "SQL",
    desc: "Queries, JOINs & Window Functions",
    icon: Database,
    iconBox: "bg-[#F3EEFF] text-[#280D98]",
    href: "/learn/sql-basics",
  },
  {
    title: "Python",
    desc: "Pandas, NumPy & Data Cleaning",
    icon: Code2,
    iconBox: "bg-[#FFF3E4] text-[#4D2700]",
    href: "/learn/python-for-data",
  },
  {
    title: "Power BI",
    desc: "DAX, Data Modeling & Reports",
    icon: LineChart,
    iconBox: "bg-[#E3FBF7] text-[#003732]",
    href: "/learn/data-visualization",
  },
  {
    title: "Data Visualization",
    desc: "Storytelling & Chart Selection",
    icon: PieChart,
    iconBox: "bg-[#F3EEFF] text-[#280D98]",
    href: "/learn/data-visualization",
  },
];

const LEARNING_PATHS = [
  {
    badge: "Beginner",
    badgeClass: "bg-[#E3FBF7] text-[#003732]",
    meta: "12 Lessons · 3h 40m",
    title: "Excel Fundamentals",
    desc: "Clean messy college fest budgets, build Pivot Tables, and automate lookups.",
    xp: "+600 XP",
    cta: "Enroll Free",
    ctaClass: "bg-[#101D35] text-white",
    href: "/learn/excel-spreadsheets",
  },
  {
    badge: "Beginner",
    badgeClass: "bg-[#F3EEFF] text-[#280D98]",
    meta: "16 Lessons · 5h 10m",
    title: "SQL Fundamentals",
    desc: "Query real e-commerce & fintech tables using SELECT, GROUP BY, and JOINs.",
    xp: "+850 XP",
    cta: "Continue (65%)",
    ctaClass: "bg-[#62D6C8] text-[#00201D]",
    href: "/learn/sql-basics",
  },
  {
    badge: "Intermediate",
    badgeClass: "bg-[#FFF3E4] text-[#4D2700]",
    meta: "18 Lessons · 6h 15m",
    title: "Python for Data Analytics",
    desc: "Analyze IPL & Swiggy-style datasets with Pandas DataFrames and visualizations.",
    xp: "+1,100 XP",
    cta: "Enroll Free",
    ctaClass: "bg-[#101D35] text-white",
    href: "/learn/python-for-data",
  },
];

const ARCADE_GAMES = [
  {
    image: "/images/game-sql.jpg",
    alt: "SQL Challenge game illustration",
    badge: "Intermediate",
    badgeClass: "bg-[#F3EEFF] text-[#280D98]",
    xp: "+150 XP",
    title: "SQL Challenge",
    desc: "Write live queries to unlock new case levels.",
    href: "/games",
  },
  {
    image: "/images/game-detective.jpg",
    alt: "Data Detective game illustration",
    badge: "Beginner",
    badgeClass: "bg-[#FFF3E4] text-[#4D2700]",
    xp: "+100 XP",
    title: "Data Detective",
    desc: "Spot missing values and corrupted records fast.",
    href: "/games",
  },
  {
    image: "/images/game-chart.jpg",
    alt: "Chart Master game illustration",
    badge: "Beginner",
    badgeClass: "bg-[#E3FBF7] text-[#003732]",
    xp: "+120 XP",
    title: "Chart Master",
    desc: "Match the right visualization to business metrics.",
    href: "/games",
  },
  {
    image: "/images/landing-b64-1.png",
    alt: "Analytics Quiz game illustration",
    badge: "Timed",
    badgeClass: "bg-[#F3EEFF] text-[#280D98]",
    xp: "+90 XP",
    title: "Analytics Quiz",
    desc: "Beat the 60-second clock on core data concepts.",
    href: "/quizzes",
  },
];

const HOW_IT_WORKS = [
  {
    icon: Compass,
    iconBox: "bg-[#E3FBF7] text-[#003732]",
    title: "1. Choose Your Skill",
    desc: "Pick Excel, SQL, Python, or Power BI based on your career goal.",
  },
  {
    icon: Video,
    iconBox: "bg-[#F3EEFF] text-[#280D98]",
    title: "2. Interactive Lessons",
    desc: "Watch crisp 8-minute videos with downloadable practice sheets.",
  },
  {
    icon: Gamepad2,
    iconBox: "bg-[#FFF3E4] text-[#4D2700]",
    title: "3. Play & Practice",
    desc: "Apply what you learned inside SQL Challenge and Data Detective.",
  },
  {
    icon: Trophy,
    iconBox: "bg-[#E3F9F1] text-[#053B2C]",
    title: "4. Earn & Level Up",
    desc: "Build daily streaks, unlock badges, and climb the campus leaderboard.",
  },
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA] text-[#15243B] antialiased">
      {/* Global Desktop & Mobile Navbar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E5EAF1]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#62D6C8] rounded-lg"
          >
            <span className="w-9 h-9 rounded-lg bg-[#101D35] text-[#62D6C8] flex items-center justify-center">
              <Zap className="h-[18px] w-[18px] fill-current" aria-hidden="true" />
            </span>
            <span className="font-headline text-[18px] font-bold text-[#101D35] leading-none">
              College Outliers
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
            <a href="#top" className="text-[14px] font-semibold text-[#101D35]">
              Home
            </a>
            <a
              href="#categories"
              className="text-[14px] font-semibold text-[#657287] hover:text-[#101D35] transition-colors"
            >
              Learn
            </a>
            <a
              href="#games"
              className="text-[14px] font-semibold text-[#657287] hover:text-[#101D35] transition-colors"
            >
              Games
            </a>
            <a
              href="#gamification"
              className="text-[14px] font-semibold text-[#657287] hover:text-[#101D35] transition-colors"
            >
              Leaderboard
            </a>
            <a
              href="#how-it-works"
              className="text-[14px] font-semibold text-[#657287] hover:text-[#101D35] transition-colors"
            >
              About
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-white text-[#15243B] border border-[#CBD5E1] text-[14px] font-semibold hover:bg-[#EDF0F7] transition-colors"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-1 px-4 md:px-5 py-2 rounded-lg bg-[#62D6C8] text-[#00201D] text-[14px] font-semibold hover:opacity-95 transition-transform active:scale-95"
            >
              Get Started
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Open menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#EDF0F7] text-[#15243B] border border-[#E5EAF1] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Compact Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5EAF1] bg-white px-4 py-4">
            <nav className="flex flex-col gap-2">
              <a
                href="#top"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg bg-[#E3FBF7] text-[#003732] text-[14px] font-semibold"
              >
                Home
              </a>
              <a
                href="#categories"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-[#15243B] text-[14px] font-semibold"
              >
                Learn
              </a>
              <a
                href="#games"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-[#15243B] text-[14px] font-semibold"
              >
                Games
              </a>
              <a
                href="#gamification"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-[#15243B] text-[14px] font-semibold"
              >
                Leaderboard
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-[#15243B] text-[14px] font-semibold"
              >
                About
              </a>
            </nav>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-[#E3FBF7] text-[#003732] border border-[#E5EAF1]">
                <Sparkles className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span className="text-[12px] font-semibold tracking-[0.2px]">
                  Learn. Play. Grow. · Data Analytics Track Live
                </span>
              </div>

              <h1 className="font-headline text-[34px] leading-[40px] tracking-[-0.5px] md:text-[48px] md:leading-[54px] md:tracking-[-0.75px] font-extrabold text-[#101D35] text-balance">
                Learning Should Be More Than Just Studying.
              </h1>

              <p className="text-[16px] leading-[24px] text-[#657287] max-w-prose">
                Discover new skills, solve exciting challenges, play educational
                games, and turn your learning journey into an achievement.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#62D6C8] text-[#00201D] text-[14px] font-semibold hover:opacity-95 transition-transform active:scale-95"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Start Learning</span>
                </Link>
                <Link
                  href="/games"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#101D35] border border-[#CBD5E1] text-[14px] font-semibold hover:bg-[#EDF0F7] transition-colors"
                >
                  <Gamepad2 className="h-4 w-4 text-[#584BC6]" aria-hidden="true" />
                  <span>Explore Games</span>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[#E5EAF1] max-w-lg">
                <div>
                  <p className="font-headline text-[20px] leading-[26px] font-bold text-[#101D35] tabular-nums">
                    18,400+
                  </p>
                  <p className="text-[13px] leading-[18px] text-[#657287]">
                    Active Students
                  </p>
                </div>
                <div>
                  <p className="font-headline text-[20px] leading-[26px] font-bold text-[#101D35] tabular-nums">
                    45+
                  </p>
                  <p className="text-[13px] leading-[18px] text-[#657287]">
                    Interactive Lessons
                  </p>
                </div>
                <div>
                  <p className="font-headline text-[20px] leading-[26px] font-bold text-[#101D35] tabular-nums">
                    6 Games
                  </p>
                  <p className="text-[13px] leading-[18px] text-[#657287]">
                    Real Skill Challenges
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-white border border-[#E5EAF1] rounded-[24px] p-4 shadow-sm">
                <img
                  src="/images/hero-analytics.jpg"
                  alt="Interactive data analytics learning, SQL puzzles, progress rings, and achievement badges"
                  className="w-full aspect-[4/3] object-cover rounded-[16px]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Learning Categories */}
        <section
          id="categories"
          className="bg-white border-y border-[#E5EAF1] py-10 md:py-16"
        >
          <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col gap-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="text-[12px] font-semibold tracking-[0.3px] text-[#003732] uppercase">
                  Initial Track · Data Analytics
                </span>
                <h2 className="font-headline text-[24px] leading-[30px] md:text-[32px] md:leading-[38px] font-bold tracking-[-0.4px] text-[#101D35] mt-1">
                  Master In-Demand Analytics Skills
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#EDF0F7] text-[#15243B] text-[12px] font-semibold">
                  Coming Soon: Programming
                </span>
                <span className="px-3 py-1 rounded-full bg-[#EDF0F7] text-[#15243B] text-[12px] font-semibold">
                  Aptitude
                </span>
                <span className="px-3 py-1 rounded-full bg-[#EDF0F7] text-[#15243B] text-[12px] font-semibold">
                  Career Dev
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
              {CATEGORIES.map(({ title, desc, icon: Icon, iconBox, href }) => (
                <Link
                  key={title}
                  href={href}
                  className="bg-[#F4F6FA] border border-[#E5EAF1] rounded-[16px] p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5 hover:border-[#62D6C8] transition-all"
                >
                  <span
                    className={`w-11 h-11 rounded-lg flex items-center justify-center ${iconBox}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-headline text-[18px] leading-[24px] font-bold text-[#101D35]">
                      {title}
                    </h3>
                    <p className="text-[13px] leading-[18px] text-[#657287] mt-1">
                      {desc}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Popular Learning Paths */}
        <section
          id="paths"
          className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-16 flex flex-col gap-6"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-headline text-[24px] leading-[30px] md:text-[32px] md:leading-[38px] font-bold tracking-[-0.4px] text-[#101D35]">
                Popular Learning Paths
              </h2>
              <p className="text-[14px] leading-[20px] text-[#657287] mt-1">
                Structured video lessons paired with hands-on datasets and XP
                checkpoints.
              </p>
            </div>
            <Link
              href="/learn"
              className="text-[14px] font-semibold text-[#003732] hover:underline inline-flex items-center gap-1"
            >
              <span>View All Courses</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {LEARNING_PATHS.map((path) => (
              <article
                key={path.title}
                className="bg-white border border-[#E5EAF1] rounded-[16px] p-6 flex flex-col justify-between gap-4 shadow-sm"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[12px] font-semibold ${path.badgeClass}`}
                    >
                      {path.badge}
                    </span>
                    <span className="text-[12px] font-semibold text-[#657287] tabular-nums">
                      {path.meta}
                    </span>
                  </div>
                  <h3 className="font-headline text-[18px] leading-[24px] font-bold text-[#101D35] mt-1">
                    {path.title}
                  </h3>
                  <p className="text-[14px] leading-[20px] text-[#657287]">
                    {path.desc}
                  </p>
                </div>
                <footer className="pt-4 border-t border-[#E5EAF1] flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#003732] tabular-nums">
                    {path.xp}
                  </span>
                  <Link
                    href={path.href}
                    className={`px-4 py-2 rounded-lg text-[14px] font-semibold hover:opacity-95 ${path.ctaClass}`}
                  >
                    {path.cta}
                  </Link>
                </footer>
              </article>
            ))}
          </div>
        </section>

        {/* Games Arcade Preview */}
        <section
          id="games"
          className="bg-[#101D35] text-white py-10 md:py-16"
        >
          <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col gap-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="text-[12px] font-semibold tracking-[0.3px] text-[#62D6C8] uppercase">
                  Games Arcade Preview
                </span>
                <h2 className="font-headline text-[24px] leading-[30px] md:text-[32px] md:leading-[38px] font-bold tracking-[-0.4px] text-white mt-1">
                  Play Real Analytics Challenges
                </h2>
              </div>
              <Link
                href="/games"
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#62D6C8] text-[#00201D] text-[14px] font-semibold self-start md:self-auto hover:opacity-95"
              >
                Open Games Arcade
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              {ARCADE_GAMES.map((game) => (
                <article
                  key={game.title}
                  className="bg-white text-[#15243B] rounded-[16px] overflow-hidden flex flex-col justify-between border border-[#E5EAF1]"
                >
                  <img
                    src={game.image}
                    alt={game.alt}
                    className="w-full h-36 object-cover bg-[#F8FAFC]"
                  />
                  <div className="p-4 flex flex-col flex-1 justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${game.badgeClass}`}
                        >
                          {game.badge}
                        </span>
                        <span className="text-[12px] font-semibold text-[#003732] tabular-nums">
                          {game.xp}
                        </span>
                      </div>
                      <h3 className="font-headline text-[18px] leading-[24px] font-bold text-[#101D35]">
                        {game.title}
                      </h3>
                      <p className="text-[13px] leading-[18px] text-[#657287] mt-1">
                        {game.desc}
                      </p>
                    </div>
                    <Link
                      href={game.href}
                      className="w-full py-2 text-center rounded-lg bg-[#584BC6] text-white text-[14px] font-semibold hover:opacity-95"
                    >
                      Play Now
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works + Gamification Preview */}
        <section
          id="how-it-works"
          className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-16 flex flex-col gap-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 flex flex-col gap-4">
              <h2 className="font-headline text-[24px] leading-[30px] md:text-[32px] md:leading-[38px] font-bold tracking-[-0.4px] text-[#101D35]">
                How College Outliers Works
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {HOW_IT_WORKS.map(({ icon: Icon, iconBox, title, desc }) => (
                  <div
                    key={title}
                    className="bg-white border border-[#E5EAF1] rounded-[16px] p-4 flex flex-col gap-1.5"
                  >
                    <span
                      className={`w-9 h-9 rounded-lg flex items-center justify-center mb-1 ${iconBox}`}
                    >
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <h3 className="text-[16px] leading-[22px] font-semibold text-[#101D35]">
                      {title}
                    </h3>
                    <p className="text-[13px] leading-[18px] text-[#657287]">
                      {desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Gamification Preview Card */}
            <div
              id="gamification"
              className="lg:col-span-6 bg-white border border-[#E5EAF1] rounded-[24px] p-6 flex flex-col gap-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-[18px] leading-[24px] font-bold text-[#101D35]">
                  Your Learning Momentum
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF3E4] text-[#4D2700] text-[12px] font-semibold tabular-nums">
                  <Flame className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>12 Day Streak</span>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-[#F4F6FA] rounded-lg p-4 border border-[#E5EAF1]">
                  <p className="text-[12px] font-semibold text-[#657287]">
                    TOTAL XP
                  </p>
                  <p className="font-headline text-[20px] leading-[26px] font-bold text-[#101D35] tabular-nums mt-1">
                    4,850
                  </p>
                </div>
                <div className="bg-[#F4F6FA] rounded-lg p-4 border border-[#E5EAF1]">
                  <p className="text-[12px] font-semibold text-[#657287]">
                    LEVEL
                  </p>
                  <p className="font-headline text-[20px] leading-[26px] font-bold text-[#584BC6] tabular-nums mt-1">
                    Lvl 14
                  </p>
                </div>
                <div className="bg-[#F4F6FA] rounded-lg p-4 border border-[#E5EAF1]">
                  <p className="text-[12px] font-semibold text-[#657287]">
                    BADGES
                  </p>
                  <p className="font-headline text-[20px] leading-[26px] font-bold text-[#003732] tabular-nums mt-1">
                    9 Earned
                  </p>
                </div>
              </div>

              <div className="bg-[#F4F6FA] rounded-lg p-4 border border-[#E5EAF1] flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#101D35]">
                    Weekly Leaderboard Snapshot
                  </span>
                  <span className="text-[12px] font-semibold text-[#003732]">
                    Top 5%
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#E5EAF1]">
                  <span className="text-[13px] text-[#101D35] tabular-nums">
                    1. @priya_data (IIT BHU)
                  </span>
                  <span className="text-[12px] font-semibold text-[#101D35] tabular-nums">
                    2,410 XP
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#E5EAF1]">
                  <span className="text-[13px] text-[#101D35] tabular-nums">
                    2. @rohan_sql (NIT Trichy)
                  </span>
                  <span className="text-[12px] font-semibold text-[#101D35] tabular-nums">
                    2,180 XP
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 bg-[#E3FBF7] px-2.5 rounded-md">
                  <span className="text-[12px] font-semibold text-[#003732] tabular-nums">
                    3. @alex_outlier (You)
                  </span>
                  <span className="text-[12px] font-semibold text-[#003732] tabular-nums">
                    1,950 XP
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Final CTA */}
          <div className="bg-[#101D35] text-white rounded-[24px] p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[24px] leading-[30px] md:text-[32px] md:leading-[38px] font-bold tracking-[-0.4px] text-white">
                Your Next Skill Starts Here.
              </h2>
              <p className="text-[14px] leading-[20px] text-[#D8E2FF]">
                Join thousands of college students turning daily practice into
                career-ready analytics skills.
              </p>
            </div>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#62D6C8] text-[#00201D] text-[14px] font-semibold shrink-0 hover:opacity-95"
            >
              <span>Create Free Account</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {/* Complete Footer */}
      <footer className="bg-white border-t border-[#E5EAF1] py-10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-[#101D35] text-[#62D6C8] flex items-center justify-center">
                <Zap className="h-4 w-4 fill-current" aria-hidden="true" />
              </span>
              <span className="font-headline text-[18px] font-bold text-[#101D35]">
                College Outliers
              </span>
            </div>
            <p className="text-[13px] leading-[18px] text-[#657287]">
              Learn. Play. Grow. Gamified Data Analytics education for ambitious
              students and freshers.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <h3 className="text-[12px] font-semibold text-[#101D35] mb-1">
              Explore
            </h3>
            <a
              href="#categories"
              className="text-[13px] text-[#657287] hover:text-[#101D35]"
            >
              Learning Categories
            </a>
            <a
              href="#paths"
              className="text-[13px] text-[#657287] hover:text-[#101D35]"
            >
              Data Analytics Path
            </a>
            <a
              href="#games"
              className="text-[13px] text-[#657287] hover:text-[#101D35]"
            >
              Games Arcade
            </a>
          </div>

          <div className="flex flex-col gap-1.5">
            <h3 className="text-[12px] font-semibold text-[#101D35] mb-1">
              Company
            </h3>
            <a
              href="#how-it-works"
              className="text-[13px] text-[#657287] hover:text-[#101D35]"
            >
              About Us
            </a>
            <a
              href="#contact"
              className="text-[13px] text-[#657287] hover:text-[#101D35]"
            >
              Contact
            </a>
            <a
              href="#privacy"
              className="text-[13px] text-[#657287] hover:text-[#101D35]"
            >
              Privacy Policy
            </a>
            <a
              href="#terms"
              className="text-[13px] text-[#657287] hover:text-[#101D35]"
            >
              Terms &amp; Conditions
            </a>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-[12px] font-semibold text-[#101D35]">
              Connect
            </h3>
            <div className="flex items-center gap-2">
              <a
                href="#social-x"
                aria-label="X / Twitter"
                className="w-9 h-9 rounded-lg bg-[#EDF0F7] text-[#101D35] flex items-center justify-center hover:bg-[#E5EAF1]"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#social-yt"
                aria-label="YouTube"
                className="w-9 h-9 rounded-lg bg-[#EDF0F7] text-[#101D35] flex items-center justify-center hover:bg-[#E5EAF1]"
              >
                <PlaySquare className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#social-mail"
                aria-label="Email"
                className="w-9 h-9 rounded-lg bg-[#EDF0F7] text-[#101D35] flex items-center justify-center hover:bg-[#E5EAF1]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
            <p className="text-[13px] text-[#657287] mt-1">
              © 2026 College Outliers. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
