import Link from "next/link";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-teal rounded-md group",
        className
      )}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-navy text-primary-teal transition-transform group-hover:scale-105">
        <Zap className="h-[18px] w-[18px] fill-current" aria-hidden="true" />
      </span>
      <span className="font-headline text-[18px] font-bold leading-none text-primary-navy dark:text-white">
        College Outliers
      </span>
    </Link>
  );
}
