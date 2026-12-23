"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BarChart3, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/providers/app-provider";

export default function SignupPage() {
  const router = useRouter();
  const { loginMock } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [college, setCollege] = useState("");
  const [city, setCity] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMock({ name, email, college, city });
    router.push("/dashboard");
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-[var(--background)]">
      <div className="flex flex-col justify-between p-6 sm:p-10">
        <BrandLogo href="/" />

        <div className="mx-auto w-full max-w-md py-8">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            Start learning Data Analytics with interactive lessons, quizzes &
            games.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Full Name
              </label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Sharma"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Email Address
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@college.edu"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  College
                </label>
                <Input
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="Your college"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  City
                </label>
                <Input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Indore"
                />
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[var(--primary)] bg-[var(--primary-soft)] p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-white">
                    <BarChart3 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[var(--foreground)]">
                      Data Analytics
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Initial starter learning track
                    </p>
                  </div>
                </div>
                <CheckCircle2 className="h-5 w-5 text-[var(--primary)]" />
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full">
              Start Learning Free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--muted-foreground)]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[var(--primary)] hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>

        <p className="text-xs text-[var(--muted-foreground)]">
          Frontend preview mode — progress saves locally in your browser.
        </p>
      </div>

      <div className="hidden relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-indigo-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <span className="w-fit rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold backdrop-blur-sm">
          Built for Beginners & Freshers
        </span>

        <div className="max-w-md space-y-5">
          <h2 className="text-4xl font-extrabold leading-tight">
            Learn one skill at a time, with zero overwhelm.
          </h2>
          <ul className="space-y-3 text-sm text-emerald-50">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-200" />
              5 structured Data Analytics modules
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-200" />
              Interactive quizzes with instant explanations
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-200" />
              Educational mini-games & campus leaderboard
            </li>
          </ul>
        </div>

        <p className="text-xs text-emerald-100">
          More categories (Web Dev, AI, Product) coming in future phases.
        </p>
      </div>
    </div>
  );
}
