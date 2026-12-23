"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BrainCircuit, Clock, Trophy, Zap } from "lucide-react";
import { QUIZZES } from "@/data/mock-data";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function QuizzesPage() {
  const { user } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="emerald" className="mb-2">
          Interactive Practice
        </Badge>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Data Analytics Quizzes
        </h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Quick knowledge sprints with instant explanations and XP rewards.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {QUIZZES.map((quiz) => {
          const bestScore = user.quizScores[quiz.id];
          return (
            <Card
              key={quiz.id}
              className="flex h-full flex-col justify-between p-6 transition hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
                    <BrainCircuit className="h-5 w-5" />
                  </span>
                  <Badge
                    variant={
                      quiz.difficulty === "Easy"
                        ? "emerald"
                        : quiz.difficulty === "Medium"
                          ? "amber"
                          : "danger"
                    }
                  >
                    {quiz.difficulty}
                  </Badge>
                </div>

                <h2 className="mt-4 text-lg font-extrabold tracking-tight">
                  {quiz.title}
                </h2>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--muted-foreground)]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {quiz.duration}
                  </span>
                  <span>{quiz.questions.length} Qs</span>
                  <span className="inline-flex items-center gap-1 text-[var(--primary)]">
                    <Zap className="h-3.5 w-3.5" />+{quiz.xpReward} XP
                  </span>
                </div>

                {bestScore !== undefined && (
                  <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--secondary-soft)] px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <Trophy className="h-3.5 w-3.5" />
                    Best Score: {bestScore}%
                  </div>
                )}
              </div>

              <Link href={`/quizzes/${quiz.id}`} className="mt-6 block">
                <Button className="w-full" variant={bestScore !== undefined ? "outline" : "default"}>
                  {bestScore !== undefined ? "Retake Quiz" : "Start Quiz"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
