"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Clock,
  Code2,
  Compass,
  Database,
  Table2,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { LEARNING_MODULES } from "@/data/mock-data";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

const ICON_MAP = {
  compass: Compass,
  table: Table2,
  database: Database,
  code: Code2,
  "bar-chart": BarChart3,
};

const ACCENT_MAP = {
  indigo: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
  emerald: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  sky: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
  rose: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
};

export default function LearnPage() {
  const { user } = useApp();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="default" className="mb-2">
            Category: Data Analytics
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Learning Modules
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Step-by-step bite-sized lessons. Finish each lesson to earn XP and
            track mastery.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {LEARNING_MODULES.map((mod, idx) => {
          const Icon = ICON_MAP[mod.icon];
          const done = mod.lessons.filter((l) =>
            user.completedLessons.includes(l.id)
          ).length;
          const pct = Math.round((done / mod.lessons.length) * 100);
          const finished = pct === 100;

          return (
            <Link key={mod.id} href={`/learn/${mod.id}`} className="group block">
              <Card className="flex h-full flex-col justify-between p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-md">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl ${ACCENT_MAP[mod.accent]}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="muted">{mod.level}</Badge>
                      {finished && (
                        <Badge variant="emerald">
                          <CheckCircle2 className="h-3 w-3" />
                          Done
                        </Badge>
                      )}
                    </div>
                  </div>

                  <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Module {String(idx + 1).padStart(2, "0")}
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold tracking-tight group-hover:text-[var(--primary)] transition-colors">
                    {mod.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted-foreground)]">
                    {mod.subtitle}
                  </p>
                </div>

                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--muted-foreground)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {mod.duration}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--primary)]">
                      <Zap className="h-3.5 w-3.5" />+{mod.xpReward} XP
                    </span>
                  </div>

                  <Progress
                    value={pct}
                    indicatorClassName={finished ? "bg-emerald-500" : undefined}
                  />

                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[var(--muted-foreground)]">
                      {done}/{mod.lessons.length} lessons done
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--primary)] group-hover:translate-x-0.5 transition-transform">
                      {done === 0 ? "Start" : finished ? "Review" : "Continue"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
