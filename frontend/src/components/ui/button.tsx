import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-[14px] font-label font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-teal focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-primary-teal text-on-primary-teal hover:opacity-95",
        navy:
          "bg-primary-navy text-on-primary-navy hover:opacity-95",
        purple:
          "bg-purple-deep text-on-purple-deep hover:opacity-95",
        secondary:
          "bg-light-surface-subtle text-primary-navy hover:bg-light-outline",
        outline:
          "border border-light-outline-strong bg-light-surface-card text-primary-navy hover:bg-light-surface-subtle dark:bg-[var(--card)] dark:text-[var(--foreground)] dark:border-[var(--border-strong)]",
        ghost:
          "text-light-on-surface-variant hover:bg-light-surface-subtle hover:text-primary-navy dark:text-[var(--muted-foreground)]",
        emerald:
          "bg-primary-teal text-on-primary-teal hover:opacity-95",
        danger:
          "bg-[#DE3730] text-white hover:opacity-95",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3.5 text-[13px]",
        lg: "h-12 px-6 text-[14px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = "Button";
