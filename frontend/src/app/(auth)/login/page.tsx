"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles, Trophy, Flame, Zap } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/providers/app-provider";

export default function LoginPage() {
  const router = useRouter();
  const { loginMock } = useApp();
  const [email, setEmail] = useState("aarav@collegeoutliers.in");
  const [password, setPassword] = useState("••••••••");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMock({ email });
    router.push("/dashboard");
  };

  const handleDemo = () => {
    loginMock({
      name: "Aarav Mehta",
      email: "aarav@collegeoutliers.in",
      college: "LNCT Bhopal",
      city: "Bhopal",
    });
    router.push("/dashboard");
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-[var(--background)]">
      {/* Left Form */}
      <div className="flex flex-col justify-between p-6 sm:p-10">
        <BrandLogo href="/" />

        <div className="mx-auto w-full max-w-md py-10">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Welcome back 👋
          </h1>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            Continue your Data Analytics streak and climb the leaderboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]">
                Email Address
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]">
                Password
              </label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>

            <Button type="submit" size="lg" className="w-full">
              Log in to Dashboard
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs font-medium text-[var(--muted-foreground)]">
            <span className="h-px flex-1 bg-[var(--border)]" />
            <span>or quick preview</span>
            <span className="h-px flex-1 bg-[var(--border)]" />
          </div>

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            onClick={handleDemo}
          >
            <Sparkles className="h-4 w-4 text-[var(--primary)]" />
            Continue as Demo Student
          </Button>

          <p className="mt-6 text-center text-sm text-[var(--muted-foreground)]">
            New to College Outliers?{" "}
            <Link
              href="/signup"
              className="font-semibold text-[var(--primary)] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>

        <p className="text-xs text-[var(--muted-foreground)]">
          Mock authentication — Better Auth + FastAPI will connect in backend
          phase.
        </p>
      </div>

      {/* Right Visual Panel */}
      <div className="hidden relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold backdrop-blur-sm">
          <Zap className="h-3.5 w-3.5" />
          Gamified Skill Building
        </div>

        <div className="max-w-md space-y-6">
          <h2 className="text-4xl font-extrabold leading-tight">
            Small daily wins turn beginners into stand-out freshers.
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
              <Flame className="h-5 w-5 text-amber-300" />
              <p className="mt-2 text-2xl font-extrabold">6+ Days</p>
              <p className="text-xs text-indigo-100">Average active streak</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
              <Trophy className="h-5 w-5 text-emerald-300" />
              <p className="mt-2 text-2xl font-extrabold">5 Modules</p>
              <p className="text-xs text-indigo-100">Data Analytics starter</p>
            </div>
          </div>
        </div>

        <p className="text-sm text-indigo-100">
          “Finally a learning platform that feels fun like a game, not a
          textbook.”
        </p>
      </div>
    </div>
  );
}
