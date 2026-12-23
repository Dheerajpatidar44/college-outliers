import Link from "next/link";
import { Sparkles } from "lucide-react";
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
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/30 transition-transform group-hover:scale-105">
        <Sparkles className="h-5 w-5" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-extrabold tracking-tight text-[var(--foreground)]">
          College <span className="text-[var(--primary)]">Outliers</span>
        </span>
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
          Learn · Play · Grow
        </span>
      </span>
    </Link>
  );
}
