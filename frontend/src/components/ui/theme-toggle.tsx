/*
 * From Uiverse.io by JkHuger - https://uiverse.io/JkHuger/old-falcon-20
 * MIT License, Copyright (c) JkHuger (JkHuger)
 */
"use client";

import React, { useId } from "react";
import { useApp } from "@/components/providers/app-provider";
import { cn } from "@/lib/utils";

const RAY_INDICES = [0, 1, 2, 3, 4, 5, 6, 7];

export function ThemeToggle({ className }: { className?: string }) {
  const id = useId();
  const { user, toggleDarkMode } = useApp();

  return (
    <label
      htmlFor={id}
      className={cn("co-theme-toggle", className)}
      title={user.darkMode ? "Switch to light mode" : "Switch to dark mode"}
    >
      <span className="co-theme-toggle__wrap">
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={user.darkMode}
          onChange={toggleDarkMode}
          aria-label="Toggle dark mode"
          className="co-theme-toggle__input"
        />
        <span className="co-theme-toggle__icon" aria-hidden="true">
          <span className="co-theme-toggle__part" />
          {RAY_INDICES.map((idx) => (
            <span key={idx} className="co-theme-toggle__part" />
          ))}
        </span>
      </span>
    </label>
  );
}
