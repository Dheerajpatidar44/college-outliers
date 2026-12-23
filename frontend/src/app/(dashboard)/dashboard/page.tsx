"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Flame,
  Gamepad2,
  Trophy,
  Zap,
  CheckCircle2,
  Award,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import {
  LEARNING_MODULES,
  QUIZZES,
  BASE_LEADERBOARD,
  BADGES,
} from "@/data/mock-data";
import { getLevelFromXp } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  WeeklyXpChart,
  SkillMasteryChart,
} from "@/components/dashboard/activity-charts";

export default function DashboardPage() {
  const { user } = useApp();
  const levelInfo = getLevelFromXp(user.xp);
  const firstName = user.name.split(" ")[0];

  const totalLessons = LEARNING_MODULES.reduce(
    (sum, mod) => sum + mod.lessons.length,
    0
  );
  const completedCount = user.completedLessons.length;
  const overallProgress = Math.round((completedCount / totalLessons) * 100);

  const nextModule =
    LEARNING_MODULES.find((m) =>
      m.lessons.some((l) => !user.completedLessons.includes(l.id))
    ) ?? LEARNING_MODULES[0];

  const unlockedBadgesCount = BADGES.filter((b) => {
    if (b.unlockedByDefault) return true;
    if (b.id === "lesson-sprinter") return completedCount >= 3;
    if (b.id === "quiz-ace")
      return Object.values(user.quizScores).some((s) => s >= 75);
    if (b.id === "outlier-hunter") return user.gamesPlayed >= 1;
    if (b.id === "xp-legend") return user.xp >= 1000;
    return false;
  }).length;

  const leaderboardWithUser = [
    ...BASE_LEADERBOARD,
    {
      id: "me",
      name: user.name,
      college: user.college,
      city: user.city,
      xpWeekly: user.xp,
      xpAllTime: user.xp + 720,
      streak: user.streak,
      level: levelInfo.level,
      avatarInitials: user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      avatarColor: "from-indigo-600 to-violet-600",
      isCurrentUser: true,
    },
  ]
    .sort((a, b) => b.xpWeekly - a.xpWeekly)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <p className="text-sm font-semibold text-[var(--primary)]">
            {user.selectedCategory} Track
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Hey {firstName}, ready to level up?
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Level {levelInfo.level} · {levelInfo.title} — {levelInfo.nextLevelXp - levelInfo.currentLevelXp} XP to next level
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link href={`/learn/${nextModule.id}`}>
            <Button>
              Continue Learning
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/games">
            <Button variant="outline">
              <Gamepad2 className="h-4 w-4" />
              Play Game
            </Button>
          </Link>
        </div>
      </motion.div>

      {/* KPI Bento Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Total XP
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <Zap className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tabular-nums">{user.xp}</p>
          <div className="mt-3 space-y-1.5">
            <Progress value={levelInfo.progress} />
            <p className="text-[11px] font-medium text-[var(--muted-foreground)]">
              {levelInfo.progress}% to Level {levelInfo.level + 1}
            </p>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Active Streak
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-amber-500">
              <Flame className="h-4 w-4 fill-amber-500" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tabular-nums">
            {user.streak} <span className="text-base font-semibold text-[var(--muted-foreground)]">days</span>
          </p>
          <p className="mt-3 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Keep going! 1 lesson keeps it alive.
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Lessons Done
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--secondary-soft)] text-emerald-500">
              <BookOpen className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tabular-nums">
            {completedCount}
            <span className="text-base font-semibold text-[var(--muted-foreground)]">
              /{totalLessons}
            </span>
          </p>
          <div className="mt-3 space-y-1.5">
            <Progress value={overallProgress} indicatorClassName="bg-emerald-500" />
            <p className="text-[11px] font-medium text-[var(--muted-foreground)]">
              {overallProgress}% track completed
            </p>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Badges Earned
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-rose-500">
              <Award className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tabular-nums">
            {unlockedBadgesCount}
            <span className="text-base font-semibold text-[var(--muted-foreground)]">
              /{BADGES.length}
            </span>
          </p>
          <Link
            href="/profile"
            className="mt-3 inline-block text-xs font-semibold text-[var(--primary)] hover:underline"
          >
            View all badges →
          </Link>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Weekly XP Activity</CardTitle>
              <CardDescription>
                Your learning momentum across the past 7 days
              </CardDescription>
            </div>
            <Badge variant="emerald">980 XP wk</Badge>
          </CardHeader>
          <CardContent>
            <WeeklyXpChart />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Skill Mastery</CardTitle>
            <CardDescription>
              Progress across Data Analytics topics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SkillMasteryChart />
          </CardContent>
        </Card>
      </div>

      {/* Action Row: Continue + Daily Challenge + Leaderboard */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {/* Continue Module */}
          <Card className="overflow-hidden border-indigo-500/20 bg-gradient-to-br from-indigo-600/5 via-transparent to-violet-600/5">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="default">Up Next</Badge>
                <span className="text-xs font-semibold text-[var(--muted-foreground)]">
                  {nextModule.duration}
                </span>
              </div>
              <CardTitle className="mt-2 text-xl">{nextModule.title}</CardTitle>
              <CardDescription>{nextModule.subtitle}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--muted-foreground)]">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>
                  {
                    nextModule.lessons.filter((l) =>
                      user.completedLessons.includes(l.id)
                    ).length
                  }
                  /{nextModule.lessons.length} lessons completed
                </span>
              </div>
              <Link href={`/learn/${nextModule.id}`}>
                <Button size="sm">
                  Open Module
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Quick Quiz & Game */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="flex flex-col justify-between p-5">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--secondary-soft)] text-emerald-600 dark:text-emerald-400">
                  <BrainCircuit className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-base font-bold">
                  {QUIZZES[1].title}
                </h3>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  {QUIZZES[1].questions.length} questions · +{QUIZZES[1].xpReward} XP
                </p>
              </div>
              <Link href={`/quizzes/${QUIZZES[1].id}`} className="mt-4">
                <Button variant="outline" size="sm" className="w-full">
                  Start Quiz
                </Button>
              </Link>
            </Card>

            <Card className="flex flex-col justify-between p-5">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-amber-600 dark:text-amber-400">
                  <Gamepad2 className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-base font-bold">Outlier Hunter</h3>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Best score: {user.bestGameScore} pts · Mini-game
                </p>
              </div>
              <Link href="/games" className="mt-4">
                <Button variant="outline" size="sm" className="w-full">
                  Play Challenge
                </Button>
              </Link>
            </Card>
          </div>
        </div>

        {/* Mini Leaderboard */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                Weekly Leaderboard
              </CardTitle>
              <CardDescription>Top learners this week</CardDescription>
            </div>
            <Link
              href="/leaderboard"
              className="text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              See all
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {leaderboardWithUser.map((entry, idx) => (
              <div
                key={entry.id}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 transition ${
                  entry.isCurrentUser
                    ? "border border-indigo-500/30 bg-[var(--primary-soft)]"
                    : "bg-[var(--muted)]/50"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-5 text-center text-xs font-extrabold tabular-nums text-[var(--muted-foreground)]">
                    {idx + 1}
                  </span>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-bold text-white ${entry.avatarColor}`}
                  >
                    {entry.avatarInitials}
                  </div>
                  <div className="truncate">
                    <p className="truncate text-sm font-bold leading-tight">
                      {entry.name} {entry.isCurrentUser && "(You)"}
                    </p>
                    <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                      {entry.city}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-extrabold tabular-nums text-[var(--primary)]">
                  {entry.xpWeekly} XP
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
