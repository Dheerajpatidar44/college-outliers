import { useId } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

function LogoMark({
  onDark = false,
  className,
}: {
  onDark?: boolean;
  className?: string;
}) {
  const gradId = useId().replace(/:/g, "");

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={cn("h-9 w-9 shrink-0", className)}
    >
      <defs>
        <linearGradient
          id={`cap-light-${gradId}`}
          x1="4"
          y1="15"
          x2="44"
          y2="15"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#006D4C" />
          <stop offset="100%" stopColor="#00A86B" />
        </linearGradient>
        <linearGradient
          id={`cap-dark-${gradId}`}
          x1="4"
          y1="15"
          x2="44"
          y2="15"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#03EF62" />
        </linearGradient>
        <linearGradient
          id={`bar-light-${gradId}`}
          x1="16"
          y1="37"
          x2="32"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#00A86B" />
          <stop offset="100%" stopColor="#006D4C" />
        </linearGradient>
        <linearGradient
          id={`bar-dark-${gradId}`}
          x1="16"
          y1="37"
          x2="32"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#03EF62" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>

      {/* Open shield / cup base */}
      <path
        d="M10.5 22V33.2L24 41.2L37.5 33.2V22"
        stroke={onDark ? "#E2E8F0" : "#05192D"}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={onDark ? undefined : "dark:stroke-slate-200"}
      />

      {/* Rising bar chart inside */}
      <g className={onDark ? "hidden" : "dark:hidden"}>
        <rect x="15.8" y="30.2" width="4" height="6.2" rx="1.4" fill={`url(#bar-light-${gradId})`} />
        <rect x="22" y="27.2" width="4" height="10.2" rx="1.4" fill={`url(#bar-light-${gradId})`} />
        <rect x="28.2" y="23.8" width="4" height="12.6" rx="1.4" fill={`url(#bar-light-${gradId})`} />
        <path
          d="M4.5 15.2L24 5.5L43.5 15.2L24 23.6L4.5 15.2Z"
          stroke={`url(#cap-light-${gradId})`}
          strokeWidth="2.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="42.8" cy="15.6" r="2" fill="#00A86B" />
      </g>
      <g className={onDark ? undefined : "hidden dark:inline"}>
        <rect x="15.8" y="30.2" width="4" height="6.2" rx="1.4" fill={`url(#bar-dark-${gradId})`} />
        <rect x="22" y="27.2" width="4" height="10.2" rx="1.4" fill={`url(#bar-dark-${gradId})`} />
        <rect x="28.2" y="23.8" width="4" height="12.6" rx="1.4" fill={`url(#bar-dark-${gradId})`} />
        <path
          d="M4.5 15.2L24 5.5L43.5 15.2L24 23.6L4.5 15.2Z"
          stroke={`url(#cap-dark-${gradId})`}
          strokeWidth="2.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="42.8" cy="15.6" r="2" fill="#03EF62" />
      </g>
    </svg>
  );
}

export function BrandLogo({
  href = "/",
  variant = "full",
  onDark = false,
  className,
  imgClassName,
}: {
  href?: string;
  variant?: "full" | "short" | "responsive";
  onDark?: boolean;
  className?: string;
  imgClassName?: string;
}) {
  const isCompact = Boolean(imgClassName?.includes("h-8"));
  const iconSize = isCompact ? "h-8 w-8 sm:h-9 sm:w-9" : "h-9 w-9 sm:h-11 sm:w-11";

  return (
    <Link
      href={href}
      aria-label="College Outliers"
      className={cn(
        "inline-flex max-w-full shrink-0 items-center gap-2 rounded-md transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-teal sm:gap-2.5",
        className
      )}
    >
      <LogoMark onDark={onDark} className={iconSize} />

      {variant !== "short" && (
        <span
          className={cn(
            "flex flex-col font-headline text-[15.5px] font-extrabold leading-[0.92] tracking-[0.03em] uppercase select-none whitespace-nowrap sm:text-[19px]",
            variant === "responsive" ? "hidden sm:flex" : "flex"
          )}
        >
          <span
            className={
              onDark ? "text-white" : "text-[#05192D] dark:text-white"
            }
          >
            COLLEGE
          </span>
          <span
            className={
              onDark
                ? "text-[#03EF62]"
                : "text-[#00905D] dark:text-[#03EF62]"
            }
          >
            OUTLIERS
          </span>
        </span>
      )}
    </Link>
  );
}
