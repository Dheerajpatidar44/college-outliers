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
  return (
    <Link
      href={href}
      aria-label="College Outliers"
      className={cn(
        "inline-flex max-w-full shrink-0 items-center rounded-md transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-teal",
        className
      )}
    >
      {variant === "short" ? (
        onDark ? (
          <img
            src="/shortlogo-dark.png"
            alt="College Outliers"
            className={cn("h-9 w-9 shrink-0 object-contain", imgClassName)}
          />
        ) : (
          <>
            <img
              src="/shortlogo.png"
              alt="College Outliers"
              className={cn(
                "h-9 w-9 shrink-0 object-contain dark:hidden",
                imgClassName
              )}
            />
            <img
              src="/shortlogo-dark.png"
              alt="College Outliers"
              className={cn(
                "hidden h-9 w-9 shrink-0 object-contain dark:block",
                imgClassName
              )}
            />
          </>
        )
      ) : variant === "responsive" ? (
        onDark ? (
          <>
            <img
              src="/shortlogo-dark.png"
              alt="College Outliers"
              className={cn(
                "h-9 w-9 shrink-0 object-contain sm:hidden",
                imgClassName
              )}
            />
            <img
              src="/logo-dark.png"
              alt="College Outliers"
              className={cn(
                "hidden h-10 w-auto max-w-full object-contain sm:block",
                imgClassName
              )}
            />
          </>
        ) : (
          <>
            <img
              src="/shortlogo.png"
              alt="College Outliers"
              className={cn(
                "h-9 w-9 shrink-0 object-contain dark:hidden sm:hidden",
                imgClassName
              )}
            />
            <img
              src="/shortlogo-dark.png"
              alt="College Outliers"
              className={cn(
                "hidden h-9 w-9 shrink-0 object-contain dark:block sm:dark:hidden",
                imgClassName
              )}
            />
            <img
              src="/logo.png"
              alt="College Outliers"
              className={cn(
                "hidden h-10 w-auto max-w-full object-contain sm:block sm:dark:hidden",
                imgClassName
              )}
            />
            <img
              src="/logo-dark.png"
              alt="College Outliers"
              className={cn(
                "hidden h-10 w-auto max-w-full object-contain sm:dark:block",
                imgClassName
              )}
            />
          </>
        )
      ) : onDark ? (
        <img
          src="/logo-dark.png"
          alt="College Outliers"
          className={cn(
            "h-10 w-auto max-w-full object-contain",
            imgClassName
          )}
        />
      ) : (
        <>
          <img
            src="/logo.png"
            alt="College Outliers"
            className={cn(
              "h-10 w-auto max-w-full object-contain dark:hidden",
              imgClassName
            )}
          />
          <img
            src="/logo-dark.png"
            alt="College Outliers"
            className={cn(
              "hidden h-10 w-auto max-w-full object-contain dark:block",
              imgClassName
            )}
          />
        </>
      )}
    </Link>
  );
}
