"use client";

import React, { useEffect, useState } from "react";
import { getInitials } from "@/data/activity";
import { cn } from "@/lib/utils";

export function UserAvatar({
  name,
  avatarUrl,
  size = "md",
  className,
}: {
  name: string;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const sizeClass =
    size === "sm"
      ? "h-8 w-8 text-[11px]"
      : size === "lg"
        ? "h-14 w-14 text-[18px]"
        : "h-9 w-9 text-[12px]";

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name || "Student profile"}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={cn(
          "shrink-0 rounded-full object-cover",
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-[#05192D] font-bold text-[#03EF62] dark:bg-[#03EF62] dark:text-[#05192D]",
        sizeClass,
        className
      )}
    >
      {getInitials(name || "User")}
    </span>
  );
}
