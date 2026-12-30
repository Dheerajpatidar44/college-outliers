"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Zap } from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";
import { useApp } from "@/components/providers/app-provider";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { user, authLoading, applyStudentDto } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const routeStudent = useCallback(() => {
    router.replace("/dashboard");
  }, [router]);

  useEffect(() => {
    if (!authLoading && user.isAuthenticated) {
      routeStudent();
    }
  }, [authLoading, user, routeStudent]);

  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setSubmitting(true);
      setError(null);
      try {
        const dto = await api.studentGoogleLogin(credential);
        applyStudentDto(dto);
        routeStudent();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Google sign-in failed. Please try again."
        );
      } finally {
        setSubmitting(false);
      }
    },
    [applyStudentDto, routeStudent]
  );

  const handleGoogleError = useCallback((msg: string) => {
    setError(msg);
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#05192D] px-4 py-12">
      {/* Geometric Background Accents (DataCamp-style) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {/* Top-left angled violet & cyan beams */}
        <div className="absolute -left-24 -top-24 h-72 w-80 -rotate-[22deg] bg-[#7933FF]/90" />
        <div className="absolute -left-16 top-20 h-14 w-[420px] -rotate-[22deg] bg-[#5ED1FF]" />
        <div className="absolute left-36 -top-12 h-32 w-24 rotate-[18deg] bg-[#0077FF]/80" />

        {/* Right cyan diagonal beam */}
        <div className="absolute -right-28 top-1/4 h-28 w-[420px] -rotate-[24deg] bg-[#00A8F3]" />
        <div className="absolute -right-20 top-[calc(25%+88px)] h-12 w-[360px] -rotate-[24deg] bg-[#45E3FF]/90" />

        {/* Bottom-left overlapping circles */}
        <div className="absolute -bottom-24 left-12 h-48 w-48 rounded-full bg-[#7933FF]/90" />
        <div className="absolute -bottom-28 -left-10 h-52 w-52 rounded-full bg-[#00C2FF]/90" />
      </div>

      {/* Centered Brand + White Popup Card */}
      <div className="relative z-10 flex w-full max-w-[440px] flex-col items-center">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03EF62] rounded-lg"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#03EF62]/15 text-[#03EF62] ring-1 ring-[#03EF62]/40">
            <Zap className="h-5 w-5 fill-current" />
          </span>
          <span className="font-headline text-[24px] font-bold tracking-[-0.02em] text-white">
            College Outliers
          </span>
        </Link>

        <div className="w-full rounded-[6px] bg-white px-7 py-9 text-center shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:px-10 sm:py-11">
          <h1 className="font-headline text-[26px] font-bold tracking-[-0.02em] text-[#05192D]">
            Welcome Back!
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5B6B7F]">
            Sign in with your Google account to continue learning.
          </p>

          {error && (
            <div className="mt-5 rounded-[6px] border border-rose-200 bg-rose-50 px-4 py-2.5 text-left text-[13px] font-medium text-rose-800">
              {error}
            </div>
          )}

          <div className="mt-8 flex flex-col items-center">
            <GoogleSignInButton
              onCredential={handleGoogleCredential}
              onError={handleGoogleError}
              disabled={submitting}
            />
            {submitting && (
              <p className="mt-3 text-[12.5px] font-semibold text-[#059669]">
                Verifying your Google account...
              </p>
            )}
          </div>

          <p className="mt-8 text-[12px] leading-relaxed text-[#64748B]">
            By signing in, you accept our Terms of Use and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
