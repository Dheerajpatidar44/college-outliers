"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Zap } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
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
    <div className="relative flex h-dvh flex-col items-center justify-center overflow-hidden bg-[#05192D] px-4 py-6 sm:py-10">
      {/* Geometric Background Accents (DataCamp-style) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {/* Top-left angled violet & cyan beams (tucked cleanly into corner on mobile so logo stays on pure navy) */}
        <div className="absolute -left-32 -top-36 h-48 w-64 -rotate-[22deg] bg-[#7933FF]/90 sm:-left-24 sm:-top-24 sm:h-72 sm:w-80" />
        <div className="absolute -left-24 top-2 h-9 w-[280px] -rotate-[22deg] bg-[#5ED1FF] sm:-left-16 sm:top-20 sm:h-14 sm:w-[420px]" />
        <div className="absolute left-24 -top-16 h-24 w-20 rotate-[18deg] bg-[#0077FF]/80 sm:left-36 sm:-top-12 sm:h-32 sm:w-24" />

        {/* Right cyan diagonal beam (lower on mobile, away from logo) */}
        <div className="absolute -right-36 top-[68%] h-20 w-[300px] -rotate-[24deg] bg-[#00A8F3] sm:-right-28 sm:top-1/4 sm:h-28 sm:w-[420px]" />
        <div className="absolute -right-28 top-[calc(68%+64px)] h-9 w-[240px] -rotate-[24deg] bg-[#45E3FF]/90 sm:-right-20 sm:top-[calc(25%+88px)] sm:h-12 sm:w-[360px]" />

        {/* Bottom-left overlapping circles */}
        <div className="absolute -bottom-24 left-8 h-40 w-40 rounded-full bg-[#7933FF]/90 sm:left-12 sm:h-48 sm:w-48" />
        <div className="absolute -bottom-28 -left-10 h-44 w-44 rounded-full bg-[#00C2FF]/90 sm:h-52 sm:w-52" />
      </div>

      {/* Centered Brand + White Popup Card */}
      <div className="relative z-10 flex w-full max-w-[440px] flex-col items-center">
        <div className="mb-6 sm:mb-7">
          <BrandLogo
            href="/"
            variant="full"
            onDark
            imgClassName="h-12 max-w-[260px] sm:h-14 sm:max-w-[290px]"
          />
        </div>

        <div className="w-full rounded-[6px] bg-white px-6 py-8 text-center shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:px-10 sm:py-11">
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
