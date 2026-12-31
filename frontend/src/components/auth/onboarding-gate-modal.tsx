"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { BACKDROP_VARIANTS, MODAL_VARIANTS } from "@/lib/motion";
import {
  ArrowRight,
  Ban,
  Clock,
  Loader2,
  LogOut,
  MessageCircle,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/layout/user-avatar";
import { useApp } from "@/components/providers/app-provider";
import { api } from "@/lib/api";

function extractIndianDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits.slice(0, 10);
}

function getMobileValidationError(digits: string): string | null {
  if (!digits) return null;
  if (!/^\d+$/.test(digits)) {
    return "Only digits (0–9) are allowed.";
  }
  if (!/^[6-9]/.test(digits)) {
    return "Enter a valid WhatsApp number.";
  }
  if (digits.length < 10) {
    return `Enter all 10 digits (${digits.length}/10).`;
  }
  if (digits.length > 10) {
    return "WhatsApp number must be exactly 10 digits.";
  }
  if (new Set(digits).size === 1) {
    return "Please enter a genuine WhatsApp number.";
  }
  return null;
}

export function OnboardingGateModal() {
  const router = useRouter();
  const { user, applyStudentDto, refreshStudent, logoutStudent } = useApp();

  const [fullName, setFullName] = useState(user.name);
  const [mobileDigits, setMobileDigits] = useState(() =>
    extractIndianDigits(user.whatsappNumber ?? "")
  );
  const [touchedMobile, setTouchedMobile] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFullName((prev) => prev || user.name);
    if (user.whatsappNumber) {
      setMobileDigits((prev) => prev || extractIndianDigits(user.whatsappNumber ?? ""));
    }
  }, [user.name, user.whatsappNumber]);

  const trimmedName = fullName.trim();
  const isNameValid = trimmedName.length >= 2 && /[A-Za-z]/.test(trimmedName);
  const mobileError = getMobileValidationError(mobileDigits);
  const isMobileValid = mobileDigits.length === 10 && !mobileError;
  const showInlineMobileError =
    Boolean(mobileError) && (touchedMobile || mobileDigits.length === 10 || /^[0-5]/.test(mobileDigits));

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouchedMobile(true);
    setError(null);

    if (!isNameValid) {
      setError("Please enter a valid full name.");
      return;
    }
    if (!isMobileValid) {
      setError(
        mobileError || "Please enter a genuine 10-digit WhatsApp number."
      );
      return;
    }

    setSubmitting(true);
    try {
      const dto = await api.completeStudentProfile({
        full_name: trimmedName,
        whatsapp_number: `+91${mobileDigits}`,
        whatsapp_opt_in: true,
      });
      applyStudentDto(dto);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your profile."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    setChecking(true);
    await refreshStudent();
    setChecking(false);
  };

  const handleLogout = async () => {
    await logoutStudent();
    router.replace("/login");
  };

  const isPendingStep = user.profileCompleted;
  const isRejected = user.approvalStatus === "rejected";
  const isSuspended = user.approvalStatus === "suspended";

  return (
    <motion.div
      variants={BACKDROP_VARIANTS}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05192D]/35 p-4 backdrop-blur-[6px]"
    >
      {!isPendingStep ? (
        <motion.form
          variants={MODAL_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onSubmit={handleCompleteProfile}
          noValidate
          className="max-h-[90dvh] w-full max-w-md space-y-5 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_24px_64px_rgba(5,25,45,0.28)] dark:border-slate-700 dark:bg-[#111827] sm:p-7"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#EDF2F7] pb-4 dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-3">
              <UserAvatar
                name={user.name}
                avatarUrl={user.avatarUrl}
                size="md"
              />
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#059669] dark:text-[#03EF62]">
                  One-Time Setup
                </p>
                <h2 className="truncate font-headline text-[20px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
                  Complete your profile
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Sign out"
              className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#E2E8F0] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#64748B] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>

          <p className="text-[13px] text-[#5B6B7F] dark:text-slate-400">
            Signed in as{" "}
            <strong className="text-[#05192D] dark:text-white">
              {user.email}
            </strong>
            . Enter your name and WhatsApp number to request dashboard access.
          </p>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              {error}
            </div>
          )}

          {/* Compulsory Field 1: Full Name */}
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <Input
              required
              minLength={2}
              maxLength={120}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter your full name"
            />
          </div>

          {/* Compulsory Field 2: 10-digit Genuine WhatsApp Number (No OTP) */}
          <div className="space-y-1.5">
            <label className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              <MessageCircle className="h-3.5 w-3.5 text-[#059669] dark:text-[#03EF62]" />
              WhatsApp Number <span className="text-rose-500">*</span>
            </label>

            <div className="flex items-center overflow-hidden rounded-[6px] border border-[#CBD5E1] bg-white transition focus-within:border-[#05192D] focus-within:ring-2 focus-within:ring-[#05192D]/10 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-[#03EF62]">
              <span className="flex h-10 shrink-0 items-center border-r border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13px] font-bold text-[#05192D] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                required
                value={mobileDigits}
                onChange={(e) => {
                  const onlyDigits = e.target.value.replace(/\D/g, "").slice(0, 10);
                  setMobileDigits(onlyDigits);
                  if (error) setError(null);
                }}
                onPaste={(e) => {
                  e.preventDefault();
                  const pasted = e.clipboardData.getData("text");
                  setMobileDigits(extractIndianDigits(pasted));
                  setTouchedMobile(true);
                  if (error) setError(null);
                }}
                onBlur={() => setTouchedMobile(true)}
                placeholder="Enter your WhatsApp number"
                className="h-10 w-full bg-transparent px-3 text-[14px] font-medium tracking-[0.04em] text-[#05192D] tabular-nums outline-none placeholder:text-[#94A3B8] dark:text-white"
              />
            </div>

            {showInlineMobileError ? (
              <p className="text-[11.5px] font-medium text-rose-600 dark:text-rose-400">
                {mobileError}
              </p>
            ) : (
              <p className="text-[11.5px] text-[#64748B] dark:text-slate-400">
                Enter your active 10-digit WhatsApp number.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={!isNameValid || !isMobileValid || submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#03EF62] px-5 py-2.5 text-[13.5px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                Continue
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </motion.form>
      ) : (
        <motion.div
          key="approval-pending-card"
          variants={MODAL_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-7 text-center shadow-[0_24px_64px_rgba(5,25,45,0.28)] dark:border-slate-700 dark:bg-[#111827] sm:p-8"
        >
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
              isRejected || isSuspended
                ? "bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300"
                : "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
            }`}
          >
            {isRejected ? (
              <XCircle className="h-7 w-7" />
            ) : isSuspended ? (
              <Ban className="h-7 w-7" />
            ) : (
              <Clock className="h-7 w-7" />
            )}
          </div>

          <h2 className="mt-4 font-headline text-[22px] font-bold tracking-[-0.02em] text-[#05192D] dark:text-white">
            {isRejected
              ? "Application Not Approved"
              : isSuspended
                ? "Account Suspended"
                : "Approval Pending"}
          </h2>

          <p className="mt-2 text-[13.5px] leading-relaxed text-[#5B6B7F] dark:text-slate-400">
            {isRejected
              ? user.rejectionReason ||
                "Your request was not approved by the Program Manager."
              : isSuspended
                ? user.rejectionReason ||
                  "Your access has been temporarily paused."
                : "Your WhatsApp is verified! Once the Program Manager approves your account, your dashboard will unlock automatically."}
          </p>

          <div className="mt-5 space-y-2 rounded-lg border border-[#EDF2F7] bg-[#F8FAFC] p-4 text-left text-[12.5px] dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B]">Name</span>
              <span className="font-semibold text-[#05192D] dark:text-white">
                {user.name}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B]">Email</span>
              <span className="truncate font-semibold text-[#05192D] dark:text-white">
                {user.email}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B]">WhatsApp</span>
              <span className="font-semibold text-[#059669] dark:text-[#03EF62]">
                {user.whatsappNumber || "—"} {user.whatsappVerified ? "✓" : ""}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              disabled={checking}
              onClick={() => void handleRefresh()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-[6px] bg-[#03EF62] px-4 py-2.5 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${checking ? "animate-spin" : ""}`}
              />
              {checking ? "Checking..." : "Refresh Status"}
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center justify-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#334155] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
