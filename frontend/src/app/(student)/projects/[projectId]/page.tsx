"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import { useApp } from "@/components/providers/app-provider";
import type { StudentProjectDetailDto } from "@/types/project";
import { ProjectViewer } from "@/components/projects/project-viewer";
import { CourseViewerSkeleton } from "@/components/ui/skeletons";

function ProjectLoader() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const { user, authLoading } = useApp();
  const projectId = params.projectId;

  const isAuth = user.isAuthenticated;
  const isProfileDone = user.profileCompleted;
  const approvalStatus = user.approvalStatus;
  const canLoad =
    !authLoading && isAuth && isProfileDone && approvalStatus === "approved";

  const [project, setProject] = useState<StudentProjectDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuth) {
      router.replace("/login");
    } else if (!isProfileDone || approvalStatus !== "approved") {
      router.replace("/dashboard");
    }
  }, [authLoading, isAuth, isProfileDone, approvalStatus, router]);

  useEffect(() => {
    if (!canLoad || !projectId) return;
    let active = true;
    setLoading(true);
    setError(null);
    api
      .studentGetProject(projectId)
      .then((data) => {
        if (active) setProject(data);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "Project not found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, canLoad]);

  if (authLoading || loading) {
    return <CourseViewerSkeleton />;
  }

  if (error || !project) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-[#F5F7FA] p-6 text-center dark:bg-[#0B0F19]">
        <h1 className="font-headline text-[22px] font-bold text-[#05192D] dark:text-white">
          Project unavailable
        </h1>
        <p className="max-w-md text-[13.5px] text-[#64748B] dark:text-slate-400">
          {error || "This project may still be in draft mode or does not exist."}
        </p>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#03EF62] px-4 py-2 text-[13px] font-bold text-[#05192D]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
      </div>
    );
  }

  return <ProjectViewer initialProject={project} />;
}

export default function FullScreenProjectPage() {
  return (
    <Suspense fallback={<div className="h-screen bg-[#F5F7FA]" />}>
      <ProjectLoader />
    </Suspense>
  );
}
