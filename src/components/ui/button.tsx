import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[8px] text-sm font-semibold tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]",
        secondary:
          "bg-white text-[var(--navy)] border border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]",
        outline:
          "border border-[var(--navy)]/20 bg-transparent text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
        ghost:
          "text-[var(--text-secondary)] hover:text-[var(--navy)] hover:bg-black/[0.04]",
        danger:
          "bg-red-50 text-[var(--danger)] border border-red-200 hover:bg-red-100",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 rounded-[7px] px-3.5 text-[13px]",
        lg: "h-12 rounded-[9px] px-7 text-[15px]",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props}
    />
  ),
);
Button.displayName = "Button";
