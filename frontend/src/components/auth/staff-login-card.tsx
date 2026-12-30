"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Lock, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import type { StaffRole } from "@/types/auth";

export function StaffLoginCard({
  expectedRole,
  portalTitle,
  portalSubtitle,
  redirectTo,
  badgeLabel,
}: {
  expectedRole: StaffRole;
  portalTitle: string;
  portalSubtitle: string;
  redirectTo: string;
  badgeLabel: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [devLoading, setDevLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDev = process.env.NODE_ENV !== "production";

  const handleDevSignIn = async () => {
    if (
      expectedRole !== "content_manager" &&
      expectedRole !== "program_manager"
    ) {
      return;
    }
    setDevLoading(true);
    setError(null);
    try {
      await api.staffDevLogin(expectedRole);
      router.replace(redirectTo);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not sign in directly."
      );
    } finally {
      setDevLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.staffLogin({
        email: email.trim(),
        password,
        expected_role: expectedRole,
      });
      router.replace(redirectTo);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid email or password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F5F7FA] p-6 dark:bg-[#0B0F19] sm:p-10">
      <div className="flex items-center justify-between">
        <BrandLogo href={redirectTo} />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F9F1] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]">
          <ShieldCheck className="h-3.5 w-3.5" />
          {badgeLabel}
        </span>
      </div>

      <div className="mx-auto w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#05192D] text-[#03EF62]">
          <Lock className="h-5 w-5" />
        </div>

        <h1 className="mt-4 font-headline text-[24px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
          {portalTitle}
        </h1>
        <p className="mt-1 text-[13.5px] text-[#64748B] dark:text-slate-400">
          {portalSubtitle}
        </p>

        {error && (
          <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              Work Email
            </label>
            <Input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@collegeoutliers.in"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              Password
            </label>
            <Input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || devLoading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#05192D] px-4 py-2.5 text-[13.5px] font-bold text-white transition hover:bg-[#0D2B4A] disabled:opacity-60 dark:bg-[#03EF62] dark:text-[#05192D] dark:hover:bg-[#02D958] cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in to Portal
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {isDev &&
          (expectedRole === "content_manager" ||
            expectedRole === "program_manager") && (
            <div className="mt-4 border-t border-[#EDF2F7] pt-4 dark:border-slate-800">
              <button
                type="button"
                disabled={submitting || devLoading}
                onClick={() => void handleDevSignIn()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#03EF62] px-4 py-2.5 text-[13.5px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:opacity-60 cursor-pointer"
              >
                {devLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Entering portal...
                  </>
                ) : (
                  <>
                    Enter Portal Directly (Dev)
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          )}
      </div>

      <p className="text-center text-[12px] text-[#64748B] dark:text-slate-400">
        Authorized staff only. All sessions are encrypted and monitored.
      </p>
    </div>
  );
}
