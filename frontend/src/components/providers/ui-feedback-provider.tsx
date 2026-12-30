"use client";

import React, { createContext, useCallback, useContext, useMemo } from "react";
import { MotionConfig } from "motion/react";
import Swal, { type SweetAlertIcon } from "sweetalert2";

/* -------------------------------------------------------------------------- */
/*                               Types & Meta                                 */
/* -------------------------------------------------------------------------- */

export type ToastType = "success" | "error" | "warning" | "info";
export type ConfirmTone = "success" | "danger" | "warning" | "info";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: ConfirmTone;
  inputLabel?: string;
  inputPlaceholder?: string;
  defaultInputValue?: string;
  inputRequired?: boolean;
}

export interface ConfirmResult {
  confirmed: boolean;
  value: string;
}

const TONE_TO_SWAL: Record<
  ConfirmTone,
  { icon: SweetAlertIcon; confirmColor: string; confirmTextColor?: string }
> = {
  success: {
    icon: "question",
    confirmColor: "#03EF62",
    confirmTextColor: "#05192D",
  },
  danger: {
    icon: "warning",
    confirmColor: "#e11d48",
    confirmTextColor: "#ffffff",
  },
  warning: {
    icon: "warning",
    confirmColor: "#f59e0b",
    confirmTextColor: "#05192D",
  },
  info: {
    icon: "info",
    confirmColor: "#05192D",
    confirmTextColor: "#ffffff",
  },
};

function isDarkMode(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

function getSwalColors() {
  const dark = isDarkMode();
  return {
    background: dark ? "#111827" : "#ffffff",
    color: dark ? "#f1f5f9" : "#05192D",
  };
}

/* -------------------------------------------------------------------------- */
/*                         SweetAlert2 Toast Helper                           */
/* -------------------------------------------------------------------------- */

function fireSwalToast(
  icon: ToastType,
  title: string,
  description?: string
) {
  const { background, color } = getSwalColors();
  const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    showCloseButton: true,
    timer: icon === "error" ? 4500 : 3200,
    timerProgressBar: true,
    background,
    color,
    customClass: {
      popup: "co-swal-toast",
      title: "co-swal-toast-title",
      htmlContainer: "co-swal-toast-text",
      timerProgressBar: `co-swal-progress-${icon}`,
    },
    didOpen: (toastEl) => {
      toastEl.addEventListener("mouseenter", Swal.stopTimer);
      toastEl.addEventListener("mouseleave", Swal.resumeTimer);
    },
  });

  void Toast.fire({
    icon,
    title,
    text: description,
  });
}

/* -------------------------------------------------------------------------- */
/*                         Global Context Provider                            */
/* -------------------------------------------------------------------------- */

interface UiFeedbackContextValue {
  toast: {
    success: (title: string, description?: string) => void;
    error: (title: string, description?: string) => void;
    warning: (title: string, description?: string) => void;
    info: (title: string, description?: string) => void;
  };
  confirm: (options: ConfirmOptions) => Promise<ConfirmResult>;
}

const UiFeedbackContext = createContext<UiFeedbackContextValue | null>(null);

export function UiFeedbackProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const toastApi = useMemo(
    () => ({
      success: (title: string, description?: string) =>
        fireSwalToast("success", title, description),
      error: (title: string, description?: string) =>
        fireSwalToast("error", title, description),
      warning: (title: string, description?: string) =>
        fireSwalToast("warning", title, description),
      info: (title: string, description?: string) =>
        fireSwalToast("info", title, description),
    }),
    []
  );

  const confirm = useCallback(
    async (options: ConfirmOptions): Promise<ConfirmResult> => {
      const meta = TONE_TO_SWAL[options.tone ?? "info"];
      const { background, color } = getSwalColors();
      const dark = isDarkMode();

      const result = await Swal.fire({
        icon: meta.icon,
        title: options.title,
        text: options.message,
        showCancelButton: true,
        showCloseButton: true,
        reverseButtons: true,
        focusConfirm: false,
        confirmButtonText: options.confirmText ?? "Confirm",
        cancelButtonText: options.cancelText ?? "Cancel",
        confirmButtonColor: meta.confirmColor,
        cancelButtonColor: dark ? "#334155" : "#e2e8f0",
        background,
        color,
        input: options.inputLabel ? "textarea" : undefined,
        inputLabel: options.inputLabel,
        inputPlaceholder: options.inputPlaceholder,
        inputValue: options.defaultInputValue,
        inputValidator: options.inputRequired
          ? (value: string) =>
              !value.trim() ? "Please enter a short reason." : null
          : undefined,
        customClass: {
          popup: "co-swal-popup",
          title: "co-swal-title",
          htmlContainer: "co-swal-text",
          confirmButton:
            meta.confirmTextColor === "#05192D"
              ? "co-swal-btn co-swal-btn-darktext"
              : "co-swal-btn",
          cancelButton: "co-swal-btn co-swal-cancel",
          input: "co-swal-textarea",
          inputLabel: "co-swal-input-label",
          closeButton: "co-swal-close",
        },
      });

      return {
        confirmed: result.isConfirmed,
        value: typeof result.value === "string" ? result.value.trim() : "",
      };
    },
    []
  );

  const contextValue = useMemo(
    () => ({ toast: toastApi, confirm }),
    [toastApi, confirm]
  );

  return (
    <MotionConfig reducedMotion="user">
      <UiFeedbackContext.Provider value={contextValue}>
        {children}
      </UiFeedbackContext.Provider>
    </MotionConfig>
  );
}

export function useUiFeedback() {
  const ctx = useContext(UiFeedbackContext);
  if (!ctx) {
    throw new Error("useUiFeedback must be used inside UiFeedbackProvider");
  }
  return ctx;
}
