"use client";

import React, { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "continue_with";
              shape?: "rectangular" | "pill";
              width?: number;
            }
          ) => void;
        };
      };
    };
  }
}

let initializedClientId: string | null = null;
let activeCredentialHandler: ((credential: string) => void) | null = null;
let activeErrorHandler: ((msg: string) => void) | null = null;

export function GoogleSignInButton({
  onCredential,
  onError,
  disabled,
}: {
  onCredential: (credential: string) => void;
  onError: (msg: string) => void;
  disabled?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
    activeCredentialHandler = (cred) => onCredentialRef.current(cred);
    activeErrorHandler = (msg) => onErrorRef.current(msg);
  }, [onCredential, onError]);

  useEffect(() => {
    if (!clientId) {
      return;
    }

    const renderGoogleButton = () => {
      if (!window.google?.accounts?.id || !containerRef.current) return;

      // Initialize Google Identity Services strictly once per client ID
      if (initializedClientId !== clientId) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response.credential) {
              activeCredentialHandler?.(response.credential);
            } else {
              activeErrorHandler?.(
                "Google did not return a sign-in token. Please try again."
              );
            }
          },
          auto_select: false,
        });
        initializedClientId = clientId;
      }

      containerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: Math.min(360, containerRef.current.offsetWidth || 360),
      });
      setReady(true);
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return;
    }

    const scriptId = "google-identity-services";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", renderGoogleButton);
    return () => {
      script?.removeEventListener("load", renderGoogleButton);
    };
  }, [clientId]);

  if (!clientId) {
    return (
      <div className="rounded-lg border border-amber-200 bg-[#FFF3E4] px-4 py-3 text-[12.5px] font-medium text-[#9A3412] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        Set <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> in{" "}
        <code>frontend/.env.local</code> and restart <code>npm run dev</code> to
        enable Google Login.
      </div>
    );
  }

  return (
    <div
      className={`group relative w-full max-w-[360px] ${
        disabled ? "pointer-events-none opacity-60" : ""
      }`}
    >
      {/* Visual clean white button with crisp larger black text */}
      <div
        aria-hidden="true"
        className="flex h-12 w-full items-center justify-center gap-3 rounded-[6px] border border-[#CBD5E1] bg-white px-5 text-[15.5px] font-semibold text-[#05192D] shadow-sm transition group-hover:border-[#94A3B8] group-hover:bg-[#F8FAFC]"
      >
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>Continue with Google</span>
      </div>

      {/* Real Google Sign-In iframe transparently overlaid for native click handling */}
      <div
        ref={containerRef}
        className="absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.01]"
      />
      {!ready && (
        <p className="mt-2 text-center text-[12px] text-[#64748B]">
          Loading Google Sign-In...
        </p>
      )}
    </div>
  );
}
