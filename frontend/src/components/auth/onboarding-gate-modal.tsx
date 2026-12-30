"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { BACKDROP_VARIANTS, MODAL_VARIANTS } from "@/lib/motion";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/layout/user-avatar";
import { useApp } from "@/components/providers/app-provider";
import { api } from "@/lib/api";

export function OnboardingGateModal() {
  const router = useRouter();
  const { user, applyStudentDto, refreshStudent, logoutStudent } = useApp();

  const [fullName, setFullName] = useState(user.name);
  const [whatsappNumber, setWhatsappNumber] = useState(
    user.whatsappNumber ?? ""
  );
  const [otpCode, setOtpCode] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(
    user.whatsappVerified ? user.whatsappNumber : null
  );
  const [cooldown, setCooldown] = useState(0);

  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    setFullName((prev) => prev || user.name);
    if (user.whatsappVerified && user.whatsappNumber) {
      setWhatsappNumber(user.whatsappNumber);
      setVerifiedPhone(user.whatsappNumber);
    }
  }, [user.name, user.whatsappVerified, user.whatsappNumber]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async () => {
    setError(null);
    setInfo(null);
    setSendingOtp(true);
    try {
      const res = await api.sendWhatsAppOtp(whatsappNumber.trim());
      setWhatsappNumber(res.phone_number);
      setOtpSent(true);
      setCooldown(res.resend_after_seconds);
      if (res.dev_otp) {
        setOtpCode(res.dev_otp);
        setInfo(
          `Dev Mode OTP: ${res.dev_otp} (auto-filled). Click Verify OTP.`
        );
      } else {
        setInfo(
          `6-digit OTP sent to ${res.phone_number} on WhatsApp. Valid for ${res.expires_in_minutes} minutes.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    setInfo(null);
    setVerifyingOtp(true);
    try {
      const res = await api.verifyWhatsAppOtp(
        whatsappNumber.trim(),
        otpCode.trim()
      );
      setVerifiedPhone(res.phone_number);
      setWhatsappNumber(res.phone_number);
      setOtpSent(false);
      setOtpCode("");
      setInfo("WhatsApp number verified! Now submit to continue.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedPhone) {
      setError("Please verify your WhatsApp number via OTP first.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const dto = await api.completeStudentProfile({
        full_name: fullName.trim(),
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

  const isPhoneVerified = Boolean(verifiedPhone);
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
          className="w-full max-w-md space-y-5 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_24px_64px_rgba(5,25,45,0.28)] dark:border-slate-700 dark:bg-[#111827] sm:p-7"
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
            . Verify your WhatsApp once to request dashboard access.
          </p>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-lg border border-emerald-200 bg-[#E3F9F1] px-3.5 py-2.5 text-[12.5px] font-medium text-[#053B2C] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
              {info}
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
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
            />
          </div>

          {/* Compulsory Field 2: WhatsApp Number + OTP */}
          <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-700 dark:bg-slate-900/50">
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
                <MessageCircle className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
                WhatsApp Number <span className="text-rose-500">*</span>
              </label>
              {isPhoneVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F9F1] px-2.5 py-0.5 text-[11px] font-bold text-[#053B2C] dark:bg-emerald-500/20 dark:text-[#03EF62]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                type="tel"
                required
                disabled={isPhoneVerified}
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+91 9876543210"
                className="flex-1"
              />
              {!isPhoneVerified && (
                <button
                  type="button"
                  disabled={
                    sendingOtp ||
                    cooldown > 0 ||
                    whatsappNumber.trim().length < 10
                  }
                  onClick={() => void handleSendOtp()}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[6px] bg-[#05192D] px-4 py-2 text-[12.5px] font-bold text-white transition hover:bg-[#0D2B4A] disabled:opacity-50 dark:bg-[#03EF62] dark:text-[#05192D] cursor-pointer"
                >
                  {sendingOtp && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {cooldown > 0
                    ? `${cooldown}s`
                    : otpSent
                      ? "Resend"
                      : "Send OTP"}
                </button>
              )}
            </div>

            {otpSent && !isPhoneVerified && (
              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <Input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="6-digit OTP"
                  className="flex-1 tracking-[0.2em]"
                />
                <button
                  type="button"
                  disabled={verifyingOtp || otpCode.length !== 6}
                  onClick={() => void handleVerifyOtp()}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[6px] bg-[#03EF62] px-4 py-2 text-[12.5px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:opacity-50 cursor-pointer"
                >
                  {verifyingOtp ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  Verify OTP
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!isPhoneVerified || submitting}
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
