import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-label font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-teal-container text-on-teal-container",
        purple: "bg-purple-container text-on-purple-container",
        emerald: "bg-success-container text-on-success-container",
        amber: "bg-orange-container text-on-orange-container",
        danger: "bg-[#FFEDEA] text-[#410002]",
        muted: "bg-light-surface-subtle text-light-on-surface dark:bg-[var(--muted)] dark:text-[var(--muted-foreground)]",
        outline: "border border-light-outline-strong text-primary-navy dark:border-[var(--border)] dark:text-[var(--foreground)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
