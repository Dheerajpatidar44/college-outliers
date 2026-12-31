"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import type { StaffRole } from "@/types/auth";
import { MODAL_VARIANTS } from "@/lib/motion";

function getPortalPathForRole(role: StaffRole): string | null {
  if (role === "content_manager") return "/content-manager";
  if (role === "program_manager") return "/program-manager";
  if (role === "faculty") return "/faculty";
  if (role === "admin") return "/faculty";
  return null;
}

export default function TeamLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [devRoleLoading, setDevRoleLoading] = useState<
    "content_manager" | "program_manager" | "faculty" | null
  >(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isDev = process.env.NODE_ENV !== "production";

  // If already signed in as staff, redirect straight to their role overview
  useEffect(() => {
    let active = true;
    api
      .getStaffMe()
      .then((staff) => {
        if (!active) return;
        const target = getPortalPathForRole(staff.role);
        if (target) {
          router.replace(target);
        } else {
          setCheckingSession(false);
        }
      })
      .catch(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const staff = await api.staffLogin({
        email: cleanEmail,
        password,
      });
      const target = getPortalPathForRole(staff.role);
      if (target) {
        router.replace(target);
      } else {
        setError(
          `Your ${staff.role.replace("_", " ")} portal is coming soon.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid email or password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDevSignIn = async (
    role: "content_manager" | "program_manager" | "faculty"
  ) => {
    if (!isDev) return;
    setDevRoleLoading(role);
    setError(null);
    try {
      const staff = await api.staffDevLogin(role);
      const target = getPortalPathForRole(staff.role);
      if (target) router.replace(target);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not sign in directly."
      );
    } finally {
      setDevRoleLoading(null);
    }
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#05192D] text-white">
        <Loader2 className="h-6 w-6 animate-spin text-[#03EF62]" />
      </div>
    );
  }

  return (
    <div className="relative flex h-dvh flex-col justify-between overflow-hidden bg-[#05192D] p-4 sm:p-8 lg:p-10">
      {/* Subtle geometric accents matching student login theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rotate-12 rounded-3xl bg-[#03EF62]/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 -rotate-12 rounded-full bg-sky-400/10"
      />

      <div className="relative z-10 flex items-center justify-between">
        <BrandLogo
          href="/"
          variant="responsive"
          onDark
          imgClassName="h-9 sm:h-10 max-w-[215px]"
        />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#03EF62]/30 bg-[#03EF62]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#03EF62]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Team Portal
        </span>
      </div>

      <motion.div
        variants={MODAL_VARIANTS}
        initial="hidden"
        animate="visible"
        className="relative z-10 mx-auto w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_24px_64px_rgba(0,0,0,0.35)] sm:p-8"
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#05192D] text-[#03EF62]">
            <Lock className="h-5 w-5" />
          </div>

          <h1 className="mt-3.5 font-headline text-[22px] font-bold tracking-[-0.02em] text-[#05192D] sm:text-[24px]">
            Team Sign In
          </h1>
          <p className="mt-1 text-[13px] leading-relaxed text-[#5B6B7F] sm:text-[13.5px]">
            One login for Content Managers, Program Managers &amp; Faculty. You
            will be redirected to your portal automatically.
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="team-email"
              className="text-[12px] font-semibold text-[#05192D]"
            >
              Work Email
            </label>
            <Input
              id="team-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="name@collegeoutliers.in"
              className="h-10 bg-white text-[#05192D]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="team-password"
              className="text-[12px] font-semibold text-[#05192D]"
            >
              Password
            </label>
            <div className="relative">
              <Input
                id="team-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter password"
                className="h-10 bg-white pr-10 text-[#05192D]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#05192D] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || devRoleLoading !== null}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-[#03EF62] px-4 text-[14px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {isDev && (
          <div className="mt-5 border-t border-[#EDF2F7] pt-4">
            <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
              Local Dev Quick Access
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={submitting || devRoleLoading !== null}
                onClick={() => void handleDevSignIn("content_manager")}
                className="inline-flex h-9 items-center justify-center gap-1 rounded-[6px] border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-[11.5px] font-bold text-[#05192D] transition hover:bg-[#EDF0F7] disabled:opacity-50 cursor-pointer"
              >
                {devRoleLoading === "content_manager" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  "CM"
                )}
              </button>
              <button
                type="button"
                disabled={submitting || devRoleLoading !== null}
                onClick={() => void handleDevSignIn("program_manager")}
                className="inline-flex h-9 items-center justify-center gap-1 rounded-[6px] border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-[11.5px] font-bold text-[#05192D] transition hover:bg-[#EDF0F7] disabled:opacity-50 cursor-pointer"
              >
                {devRoleLoading === "program_manager" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  "PM"
                )}
              </button>
              <button
                type="button"
                disabled={submitting || devRoleLoading !== null}
                onClick={() => void handleDevSignIn("faculty")}
                className="inline-flex h-9 items-center justify-center gap-1 rounded-[6px] border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-[11.5px] font-bold text-[#05192D] transition hover:bg-[#EDF0F7] disabled:opacity-50 cursor-pointer"
              >
                {devRoleLoading === "faculty" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  "Faculty"
                )}
              </button>
            </div>
          </div>
        )}
      </motion.div>

      <p className="relative z-10 text-center text-[12px] text-[#94A3B8]">
        Authorized team members only. Sessions are encrypted and protected.
      </p>
    </div>
  );
}
