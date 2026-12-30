"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import { useApp } from "@/components/providers/app-provider";
import type { StudentCourseDetailDto } from "@/types/course";
import { CourseViewer } from "@/components/courses/course-viewer";

function CourseLoader() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const { user, authLoading } = useApp();
  const slug = params.courseId;

  const isAuth = user.isAuthenticated;
  const isProfileDone = user.profileCompleted;
  const approvalStatus = user.approvalStatus;
  const canLoadCourse =
    !authLoading && isAuth && isProfileDone && approvalStatus === "approved";

  const [course, setCourse] = useState<StudentCourseDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Auth guard depends strictly on primitive auth flags (NEVER on points/completedIds!)
  useEffect(() => {
    if (authLoading) return;
    if (!isAuth) {
      router.replace("/login");
    } else if (!isProfileDone || approvalStatus !== "approved") {
      router.replace("/dashboard");
    }
  }, [authLoading, isAuth, isProfileDone, approvalStatus, router]);

  // Fetch course ONCE per slug — updating points/streak NEVER refetches or resets the viewer!
  useEffect(() => {
    if (!canLoadCourse || !slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getStudentCourse(slug)
      .then((data) => {
        if (active) setCourse(data);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "Course not found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, canLoadCourse]);

  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F5F7FA] text-[14px] font-semibold text-[#64748B] dark:bg-[#0B0F19]">
        Loading course...
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-[#F5F7FA] p-6 text-center dark:bg-[#0B0F19]">
        <h1 className="font-headline text-[22px] font-bold text-[#05192D] dark:text-white">
          Course unavailable
        </h1>
        <p className="max-w-md text-[13.5px] text-[#64748B] dark:text-slate-400">
          {error || "This course may still be in draft mode or does not exist."}
        </p>
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Courses
        </Link>
      </div>
    );
  }

  return <CourseViewer course={course} />;
}

export default function CourseDetailPage() {
  return (
    <Suspense fallback={<div className="h-screen bg-[#F5F7FA]" />}>
      <CourseLoader />
    </Suspense>
  );
}
