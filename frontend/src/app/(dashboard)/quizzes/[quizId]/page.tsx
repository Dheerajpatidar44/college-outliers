"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Trophy,
  RotateCcw,
  Zap,
} from "lucide-react";
import { QUIZZES } from "@/data/mock-data";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export default function QuizPlayPage() {
  const params = useParams<{ quizId: string }>();
  const { recordQuizScore } = useApp();

  const quiz = QUIZZES.find((q) => q.id === params.quizId) ?? QUIZZES[0];
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentQ = quiz.questions[index];
  const progress = Math.round(
    ((index + (selected !== null ? 1 : 0)) / quiz.questions.length) * 100
  );

  const handleSelect = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === currentQ.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNext = () => {
    if (index < quiz.questions.length - 1) {
      setIndex((i) => i + 1);
      setSelected(null);
    } else {
      const scorePercent = Math.round(
        (correctCount / quiz.questions.length) * 100
      );
      const earnedXp = Math.round((scorePercent / 100) * quiz.xpReward);
      recordQuizScore(quiz.id, scorePercent, earnedXp);
      setFinished(true);
    }
  };

  const handleRestart = () => {
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setFinished(false);
  };

  const scorePercent = Math.round((correctCount / quiz.questions.length) * 100);
  const earnedXp = Math.round((scorePercent / 100) * quiz.xpReward);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/quizzes"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft className="h-4 w-4" />
          All Quizzes
        </Link>
        <Badge variant="default">
          <Zap className="h-3 w-3" />+{quiz.xpReward} XP Max
        </Badge>
      </div>

      {!finished ? (
        <Card className="p-6 sm:p-8">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--muted-foreground)]">
            <span>{quiz.title}</span>
            <span className="tabular-nums">
              Question {index + 1} / {quiz.questions.length}
            </span>
          </div>
          <Progress value={progress} className="mt-3" />

          <AnimatePresence mode="wait">
            <motion.div
              key={currentQ.id}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.2 }}
              className="mt-6"
            >
              <h1 className="text-xl font-extrabold leading-snug sm:text-2xl">
                {currentQ.question}
              </h1>

              <div className="mt-6 space-y-3">
                {currentQ.options.map((opt, optIdx) => {
                  const isPicked = selected === optIdx;
                  const isCorrect = optIdx === currentQ.correctIndex;
                  const showResult = selected !== null;

                  return (
                    <button
                      key={optIdx}
                      onClick={() => handleSelect(optIdx)}
                      disabled={showResult}
                      className={cn(
                        "flex w-full items-center justify-between rounded-2xl border p-4 text-left text-sm font-semibold transition-all cursor-pointer",
                        !showResult &&
                          "border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]/50",
                        showResult &&
                          isCorrect &&
                          "border-emerald-500 bg-[var(--secondary-soft)] text-emerald-700 dark:text-emerald-300",
                        showResult &&
                          isPicked &&
                          !isCorrect &&
                          "border-rose-500 bg-[var(--danger-soft)] text-rose-700 dark:text-rose-300",
                        showResult &&
                          !isPicked &&
                          !isCorrect &&
                          "border-[var(--border)] opacity-60"
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--muted)] text-xs font-bold text-[var(--foreground)]">
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span>{opt}</span>
                      </span>
                      {showResult && isCorrect && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                      )}
                      {showResult && isPicked && !isCorrect && (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selected !== null && (
                <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--muted)]/60 p-4 text-sm">
                  <p className="font-bold">
                    {selected === currentQ.correctIndex
                      ? "Spot on! 🎯"
                      : "Good try — here's why:"}
                  </p>
                  <p className="mt-1 text-[var(--muted-foreground)]">
                    {currentQ.explanation}
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex justify-end">
            <Button onClick={handleNext} disabled={selected === null}>
              {index < quiz.questions.length - 1
                ? "Next Question"
                : "Finish & Claim XP"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[var(--accent-soft)] text-amber-500">
              <Trophy className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-3xl font-extrabold">
              Quiz Complete!
            </h1>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              You scored {correctCount} out of {quiz.questions.length} correctly.
            </p>

            <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[var(--secondary-soft)] p-4">
                <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {scorePercent}%
                </p>
                <p className="text-xs font-medium text-[var(--muted-foreground)]">
                  Accuracy
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--primary-soft)] p-4">
                <p className="text-2xl font-extrabold text-[var(--primary)] tabular-nums">
                  +{scorePercent >= 50 ? earnedXp : 0} XP
                </p>
                <p className="text-xs font-medium text-[var(--muted-foreground)]">
                  Earned
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button variant="outline" onClick={handleRestart}>
                <RotateCcw className="h-4 w-4" />
                Play Again
              </Button>
              <Link href="/dashboard">
                <Button>
                  Back to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
