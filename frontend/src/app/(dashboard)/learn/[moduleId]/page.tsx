"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lightbulb,
  Zap,
  Sparkles,
} from "lucide-react";
import { LEARNING_MODULES, QUIZZES } from "@/data/mock-data";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ModuleDetailPage() {
  const params = useParams<{ moduleId: string }>();
  const { user, completeLesson } = useApp();

  const mod =
    LEARNING_MODULES.find((m) => m.id === params.moduleId) ??
    LEARNING_MODULES[0];

  const [activeIndex, setActiveIndex] = useState(0);
  const activeLesson = mod.lessons[activeIndex] ?? mod.lessons[0];
  const isCompleted = user.completedLessons.includes(activeLesson.id);
  const relatedQuiz = QUIZZES.find((q) => q.moduleId === mod.id);

  const handleComplete = () => {
    completeLesson(activeLesson.id, activeLesson.xp);
    if (activeIndex < mod.lessons.length - 1) {
      setActiveIndex(activeIndex + 1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/learn"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Modules
        </Link>
        <Badge variant="default">{mod.level} · {mod.duration}</Badge>
      </div>

      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {mod.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          {mod.subtitle}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Lesson List Sidebar */}
        <Card className="h-fit p-4 lg:col-span-4">
          <p className="px-2 pb-3 text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
            Lessons ({mod.lessons.length})
          </p>
          <div className="space-y-2">
            {mod.lessons.map((lesson, idx) => {
              const done = user.completedLessons.includes(lesson.id);
              const active = idx === activeIndex;
              return (
                <button
                  key={lesson.id}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl p-3 text-left transition cursor-pointer",
                    active
                      ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                      : "hover:bg-[var(--muted)]"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      done
                        ? "bg-emerald-500 text-white"
                        : active
                          ? "bg-[var(--primary)] text-white"
                          : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                    )}
                  >
                    {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-sm font-semibold leading-snug",
                        active ? "text-[var(--primary)]" : "text-[var(--foreground)]"
                      )}
                    >
                      {lesson.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                      {lesson.duration} · +{lesson.xp} XP
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {relatedQuiz && (
            <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--muted)]/50 p-3.5">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Ready to test yourself?
              </p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                {relatedQuiz.title}
              </p>
              <Link href={`/quizzes/${relatedQuiz.id}`} className="mt-3 block">
                <Button size="sm" variant="outline" className="w-full">
                  Take Quiz (+{relatedQuiz.xpReward} XP)
                </Button>
              </Link>
            </div>
          )}
        </Card>

        {/* Active Lesson Content */}
        <Card className="p-6 sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-3 text-xs font-semibold text-[var(--muted-foreground)]">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {activeLesson.duration}
              </span>
              <span className="inline-flex items-center gap-1 text-[var(--primary)]">
                <Zap className="h-3.5 w-3.5" />+{activeLesson.xp} XP
              </span>
            </div>
            {isCompleted && (
              <Badge variant="emerald">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Completed
              </Badge>
            )}
          </div>

          <h2 className="mt-5 text-2xl font-extrabold tracking-tight">
            {activeLesson.title}
          </h2>
          <p className="mt-2 text-sm font-medium text-[var(--primary)]">
            {activeLesson.summary}
          </p>

          <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-[var(--foreground)]/90">
            {activeLesson.content.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {activeLesson.codeSnippet && (
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-slate-100">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs font-semibold text-slate-400">
                <span>{activeLesson.codeSnippet.label}</span>
                <span className="uppercase">{activeLesson.codeSnippet.language}</span>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs sm:text-sm leading-relaxed">
                <code>{activeLesson.codeSnippet.code}</code>
              </pre>
            </div>
          )}

          <div className="mt-7 rounded-2xl border border-amber-500/20 bg-[var(--accent-soft)] p-5">
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              <Lightbulb className="h-4 w-4" />
              Key Takeaways
            </p>
            <ul className="mt-3 space-y-2 text-sm text-[var(--foreground)]">
              {activeLesson.keyTakeaways.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
            <Button
              variant="outline"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </Button>

            {isCompleted ? (
              activeIndex < mod.lessons.length - 1 ? (
                <Button onClick={() => setActiveIndex((i) => i + 1)}>
                  Next Lesson
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Link href="/quizzes">
                  <Button variant="emerald">
                    Go to Quizzes
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              )
            ) : (
              <Button variant="emerald" onClick={handleComplete}>
                <CheckCircle2 className="h-4 w-4" />
                Mark Complete (+{activeLesson.xp} XP)
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
