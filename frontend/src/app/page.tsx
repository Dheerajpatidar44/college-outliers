"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Flame,
  Gamepad2,
  GraduationCap,
  Layers,
  Play,
  Sparkles,
  Sun,
  Moon,
  Trophy,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/components/providers/app-provider";

const FLOW_STEPS = [
  { step: "01", title: "Sign Up", desc: "Create your student profile in seconds." },
  { step: "02", title: "Pick Track", desc: "Start with Data Analytics fundamentals." },
  { step: "03", title: "Learn Fast", desc: "Bite-sized lessons with real examples." },
  { step: "04", title: "Play & Quiz", desc: "Reinforce skills with games & sprints." },
  { step: "05", title: "Earn XP", desc: "Unlock badges, levels & daily streaks." },
  { step: "06", title: "Track Growth", desc: "Watch mastery charts climb every week." },
];

export default function LandingPage() {
  const { user, toggleDarkMode } = useApp();

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--card)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLogo href="/" />

          <nav className="hidden items-center gap-6 text-sm font-semibold text-[var(--muted-foreground)] md:flex">
            <a href="#features" className="transition hover:text-[var(--foreground)]">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-[var(--foreground)]">
              How it works
            </a>
            <a href="#track" className="transition hover:text-[var(--foreground)]">
              Data Analytics
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleDarkMode}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
            >
              {user.darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">
                Get Started
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[var(--border)] bg-grid-pattern">
        <div className="pointer-events-none absolute -top-28 left-1/2 h-80 w-[680px] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-3xl dark:bg-indigo-500/20" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <Badge variant="default" className="mb-5 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" />
              Built for Tier-1 & Tier-2 College Students
            </Badge>

            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Learn real skills.{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-500 bg-clip-text text-transparent">
                Play like a pro.
              </span>{" "}
              Stand out early.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--muted-foreground)] sm:text-lg">
              College Outliers turns boring prep into an interactive adventure.
              Master <strong className="text-[var(--foreground)]">Data Analytics</strong>{" "}
              through bite-sized lessons, timed quizzes, mini-games, streaks, and
              campus leaderboards.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link href="/dashboard">
                <Button size="lg">
                  Explore Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/games">
                <Button size="lg" variant="outline">
                  <Play className="h-4 w-4 fill-current" />
                  Try Outlier Hunter
                </Button>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-[var(--muted-foreground)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Beginner & Fresher Friendly
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Interactive Quizzes & Games
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Live XP & Streak Tracking
              </span>
            </div>
          </motion.div>

          {/* Hero Interactive Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-xl shadow-indigo-500/8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Student Preview
                  </p>
                  <h3 className="mt-0.5 text-lg font-extrabold">
                    Data Analytics Track
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                  <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  6 Day Streak
                </span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-[var(--primary-soft)] p-3">
                  <Zap className="h-4 w-4 text-[var(--primary)]" />
                  <p className="mt-2 text-lg font-extrabold tabular-nums">620</p>
                  <p className="text-[11px] font-medium text-[var(--muted-foreground)]">
                    Total XP
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--secondary-soft)] p-3">
                  <GraduationCap className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <p className="mt-2 text-lg font-extrabold tabular-nums">Lvl 3</p>
                  <p className="text-[11px] font-medium text-[var(--muted-foreground)]">
                    Query Builder
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--accent-soft)] p-3">
                  <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <p className="mt-2 text-lg font-extrabold tabular-nums">#5</p>
                  <p className="text-[11px] font-medium text-[var(--muted-foreground)]">
                    Weekly Rank
                  </p>
                </div>
              </div>

              {/* Mini Visual Bar Preview */}
              <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--muted)]/50 p-4">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Weekly XP Activity</span>
                  <span className="text-emerald-600 dark:text-emerald-400">+28%</span>
                </div>
                <div className="mt-4 flex h-20 items-end justify-between gap-2">
                  {[42, 68, 36, 92, 58, 100, 74].map((height, idx) => (
                    <div key={idx} className="flex flex-1 flex-col items-center gap-1.5">
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600 to-violet-500 transition-all"
                        style={{ height: `${height}%` }}
                      />
                      <span className="text-[10px] font-medium text-[var(--muted-foreground)]">
                        {["M", "T", "W", "T", "F", "S", "S"][idx]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-2xl bg-[var(--muted)]/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <Gamepad2 className="h-4 w-4" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-bold">Outlier Hunter</p>
                    <p className="text-[11px] text-[var(--muted-foreground)]">
                      Spot spikes & earn bonus XP
                    </p>
                  </div>
                </div>
                <Link
                  href="/games"
                  className="text-xs font-bold text-[var(--primary)] hover:underline"
                >
                  Play →
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Bento Features Section */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="max-w-2xl">
          <Badge variant="emerald">Everything You Need</Badge>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Designed so learning actually sticks.
          </h2>
          <p className="mt-3 text-[var(--muted-foreground)]">
            No hour-long passive lectures. Every concept turns into hands-on
            practice, fast quizzes, and visible progress.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-6 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold">Structured Modules</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
              Go from zero to confident across Foundations, Excel, SQL, Python,
              and Data Visualization in crisp 10–15 min lessons.
            </p>
          </div>

          <div className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-6 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--secondary-soft)] text-emerald-600 dark:text-emerald-400">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold">Instant-Feedback Quizzes</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
              Test yourself right after lessons with clear explanations, live XP
              rewards, and accuracy tracking.
            </p>
          </div>

          <div className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-6 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-amber-600 dark:text-amber-400">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold">Educational Mini-Games</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
              Play data-themed challenges like Outlier Hunter to sharpen intuition
              while earning streaks and badges.
            </p>
          </div>
        </div>
      </section>

      {/* 6-Step User Flow */}
      <section id="how-it-works" className="border-y border-[var(--border)] bg-[var(--card)]/50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <div className="text-center">
            <Badge variant="amber">Simple Flow</Badge>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              From curious beginner to confident outlier.
            </h2>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5"
              >
                <span className="text-xs font-extrabold tracking-wider text-[var(--primary)]">
                  STEP {item.step}
                </span>
                <h3 className="mt-1.5 text-base font-bold">{item.title}</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data Analytics Track CTA */}
      <section id="track" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-700 p-8 text-white shadow-xl sm:p-12">
          <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                <BarChart3 className="h-3.5 w-3.5" />
                Launch Track: Data Analytics
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Ready to start your streak today?
              </h2>
              <p className="mt-3 text-indigo-100">
                Jump straight into the interactive dashboard, finish your first
                lesson, play Outlier Hunter, and claim your first badge.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup">
                <Button
                  size="lg"
                  className="bg-white text-indigo-700 hover:bg-indigo-50"
                >
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/learn">
                <Button
                  size="lg"
                  variant="ghost"
                  className="border border-white/25 text-white hover:bg-white/10 hover:text-white"
                >
                  Browse Modules
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-[var(--muted-foreground)] sm:flex-row sm:px-6">
          <BrandLogo href="/" />
          <p>
            College Outliers · Learning + Games + Skill Development (Initial
            Frontend)
          </p>
        </div>
      </footer>
    </div>
  );
}
