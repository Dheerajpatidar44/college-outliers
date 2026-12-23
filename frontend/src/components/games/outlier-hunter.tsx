"use client";

import React, { useState } from "react";
import { Sparkles, Play, RotateCcw, Trophy, Flame, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/components/providers/app-provider";
import { cn } from "@/lib/utils";

interface Round {
  prompt: string;
  unit: string;
  values: number[];
  outlierIndex: number;
  hint: string;
}

const ROUNDS: Round[] = [
  {
    prompt: "Spot the suspicious daily signups spike",
    unit: "users",
    values: [42, 45, 39, 44, 185, 41, 46, 40],
    outlierIndex: 4,
    hint: "185 is over 4× the normal daily average (~42 users).",
  },
  {
    prompt: "Find the typo in student age entries",
    unit: "yrs",
    values: [19, 21, 20, 22, 18, 20, 210, 19],
    outlierIndex: 6,
    hint: "210 is clearly a data-entry typo (probably meant 21).",
  },
  {
    prompt: "Which delivery time is a severe outlier?",
    unit: "min",
    values: [28, 31, 25, 29, 27, 142, 30, 26],
    outlierIndex: 5,
    hint: "142 min is almost 5× slower than typical ~28 min deliveries.",
  },
  {
    prompt: "Spot the abnormal quiz attempt duration",
    unit: "sec",
    values: [180, 195, 175, 188, 12, 190, 184, 179],
    outlierIndex: 4,
    hint: "12 seconds suggests an accidental exit or automated bot attempt.",
  },
  {
    prompt: "Identify the anomalous server latency reading",
    unit: "ms",
    values: [110, 118, 105, 112, 121, 109, 115, 890],
    outlierIndex: 7,
    hint: "890 ms indicates a major spike compared to the ~113 ms baseline.",
  },
];

export function OutlierHunterGame() {
  const { recordGameResult } = useApp();
  const [phase, setPhase] = useState<"idle" | "playing" | "done">("idle");
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const round = ROUNDS[roundIdx];

  const startGame = () => {
    setRoundIdx(0);
    setScore(0);
    setStreak(0);
    setPicked(null);
    setPhase("playing");
  };

  const handlePick = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);

    const isCorrect = idx === round.outlierIndex;
    const newStreak = isCorrect ? streak + 1 : 0;
    const points = isCorrect ? 30 + newStreak * 10 : 0;

    setStreak(newStreak);
    setScore((s) => s + points);

    window.setTimeout(() => {
      if (roundIdx < ROUNDS.length - 1) {
        setRoundIdx((r) => r + 1);
        setPicked(null);
      } else {
        const finalScore = score + points;
        const xpEarned = Math.max(25, Math.round(finalScore * 0.5));
        recordGameResult(finalScore, xpEarned);
        setPhase("done");
      }
    }, 1150);
  };

  return (
    <Card className="overflow-hidden border-indigo-500/25 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              Outlier Hunter
            </h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Interactive Data Intuition Mini-Game · 5 Quick Rounds
            </p>
          </div>
        </div>
        <Badge variant="emerald">Playable Now</Badge>
      </div>

      {phase === "idle" && (
        <div className="py-10 text-center">
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[var(--muted-foreground)]">
            Every round shows 8 real-looking metric values. Tap the{" "}
            <strong className="text-[var(--foreground)]">outlier</strong> as
            fast as you can to chain streak bonuses and earn XP!
          </p>
          <Button size="lg" className="mt-6" onClick={startGame}>
            <Play className="h-4 w-4 fill-current" />
            Start Outlier Hunter
          </Button>
        </div>
      )}

      {phase === "playing" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
            <span className="text-[var(--muted-foreground)]">
              Round {roundIdx + 1} / {ROUNDS.length}
            </span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-amber-600 dark:text-amber-400 tabular-nums">
                <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                Streak {streak}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] px-2.5 py-1 text-[var(--primary)] tabular-nums">
                <Zap className="h-3.5 w-3.5" />
                {score} pts
              </span>
            </div>
          </div>

          <h3 className="text-lg font-extrabold">{round.prompt}</h3>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {round.values.map((val, idx) => {
              const isPicked = picked === idx;
              const isOutlier = idx === round.outlierIndex;
              const reveal = picked !== null;

              return (
                <button
                  key={idx}
                  onClick={() => handlePick(idx)}
                  disabled={reveal}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-2xl border p-4 transition-all cursor-pointer",
                    !reveal &&
                      "border-[var(--border)] bg-[var(--muted)]/50 hover:-translate-y-0.5 hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]",
                    reveal &&
                      isOutlier &&
                      "border-emerald-500 bg-[var(--secondary-soft)] text-emerald-700 dark:text-emerald-300 scale-[1.03]",
                    reveal &&
                      isPicked &&
                      !isOutlier &&
                      "border-rose-500 bg-[var(--danger-soft)] text-rose-700 dark:text-rose-300",
                    reveal && !isPicked && !isOutlier && "opacity-50"
                  )}
                >
                  <span className="text-2xl font-extrabold tabular-nums">
                    {val}
                  </span>
                  <span className="mt-0.5 text-[11px] font-semibold text-[var(--muted-foreground)]">
                    {round.unit}
                  </span>
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/60 p-3 text-xs font-medium text-[var(--muted-foreground)]">
              <strong className="text-[var(--foreground)]">
                {picked === round.outlierIndex ? "Nice catch! " : "Not quite! "}
              </strong>
              {round.hint}
            </div>
          )}
        </div>
      )}

      {phase === "done" && (
        <div className="py-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-amber-500">
            <Trophy className="h-7 w-7" />
          </div>
          <h3 className="mt-3 text-2xl font-extrabold">Round Finished!</h3>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Final score:{" "}
            <strong className="text-[var(--foreground)] tabular-nums">
              {score} pts
            </strong>{" "}
            · XP awarded automatically
          </p>
          <Button className="mt-6" onClick={startGame}>
            <RotateCcw className="h-4 w-4" />
            Play Again
          </Button>
        </div>
      )}
    </Card>
  );
}
