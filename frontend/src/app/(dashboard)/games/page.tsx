"use client";

import React from "react";
import { Lock, Gamepad2, Zap } from "lucide-react";
import { OutlierHunterGame } from "@/components/games/outlier-hunter";
import { UPCOMING_GAMES } from "@/data/mock-data";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function GamesPage() {
  const { user } = useApp();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Badge variant="amber" className="mb-2">
            Learn by Playing
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Games & Challenges Arcade
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Build sharp analytical instincts through quick interactive games.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-xs font-bold">
          <Gamepad2 className="h-4 w-4 text-[var(--primary)]" />
          <span>Best Score:</span>
          <span className="tabular-nums text-[var(--primary)]">
            {user.bestGameScore} pts
          </span>
        </div>
      </div>

      {/* Playable Starter Game */}
      <OutlierHunterGame />

      {/* Upcoming Phaser.js Games */}
      <div>
        <h2 className="mb-3 text-lg font-extrabold tracking-tight">
          Coming Next with Phaser.js
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          {UPCOMING_GAMES.map((game) => (
            <Card
              key={game.id}
              className={`relative overflow-hidden bg-gradient-to-br p-6 ${game.accent}`}
            >
              <div className="flex items-center justify-between">
                <Badge variant="muted">{game.tag}</Badge>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--card)]/80 text-[var(--muted-foreground)]">
                  <Lock className="h-4 w-4" />
                </span>
              </div>
              <h3 className="mt-4 text-lg font-extrabold">{game.title}</h3>
              <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
                {game.description}
              </p>
              <div className="mt-4 flex items-center gap-4 text-xs font-semibold text-[var(--muted-foreground)]">
                <span>{game.difficulty}</span>
                <span className="inline-flex items-center gap-1 text-[var(--primary)]">
                  <Zap className="h-3.5 w-3.5" />
                  {game.xp}
                </span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
