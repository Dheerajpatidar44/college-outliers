import Link from "next/link";
import { cn } from "@/lib/utils";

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
  const plateClass = onDark
    ? "rounded-xl bg-white px-3 py-1.5 shadow-sm"
    : "dark:rounded-lg dark:bg-white dark:px-2 dark:py-1";

  return (
    <Link
      href={href}
      aria-label="College Outliers"
      className={cn(
        "inline-flex max-w-full shrink-0 items-center rounded-md transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-teal",
        plateClass,
        className
      )}
    >
      {variant === "short" ? (
        <img
          src="/shortlogo.png"
          alt="College Outliers"
          className={cn("h-9 w-9 shrink-0 object-contain", imgClassName)}
        />
      ) : variant === "responsive" ? (
        <>
          <img
            src="/shortlogo.png"
            alt="College Outliers"
            className={cn(
              "h-9 w-9 shrink-0 object-contain sm:hidden",
              imgClassName
            )}
          />
          <img
            src="/logo.png"
            alt="College Outliers"
            className={cn(
              "hidden h-10 w-auto max-w-full object-contain sm:block",
              imgClassName
            )}
          />
        </>
      ) : (
        <img
          src="/logo.png"
          alt="College Outliers"
          className={cn(
            "h-10 w-auto max-w-full object-contain",
            imgClassName
          )}
        />
      )}
    </Link>
  );
}
