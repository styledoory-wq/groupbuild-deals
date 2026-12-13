import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Unified app buttons — matches the Categories design language.
 * 16px radius, soft shadow, 180ms transitions, premium press feedback.
 */
const buttonVariants = cva(
  [
    "gb-button inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "rounded-[16px] text-[14px] font-bold tracking-tight",
    "min-h-touch ring-offset-background",
    "transition-[transform,box-shadow,filter,background-color,color] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/40 focus-visible:ring-offset-1",
    "disabled:pointer-events-none disabled:opacity-50",
    "active:scale-[0.97]",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        // Primary — brand emerald, the single CTA color across the app
        default:
          "gb-premium-cta text-white hover:brightness-105",
        // Premium — brand gradient for hero / marketing actions
        premium:
          "gb-premium-cta text-white hover:brightness-105",
        // Secondary — soft white surface, matches cards
        secondary:
          "gb-premium-surface text-foreground hover:brightness-[1.02]",
        outline:
          "gb-button--outline bg-card text-foreground ring-1 ring-inset ring-border shadow-none hover:bg-background hover:ring-secondary/30",
        ghost:
          "gb-button--ghost bg-transparent text-foreground hover:bg-muted",
        destructive:
          "bg-[#DC2626] text-white shadow-[0_8px_20px_-10px_rgba(220,38,38,0.45)] hover:bg-[#B91C1C]",
        link:
          "text-secondary underline-offset-4 hover:underline min-h-0 shadow-none",
        navy:
          "gb-premium-cta text-white hover:brightness-105",
        gold:
          "gb-button--gold hover:brightness-105",
        glass:
          "bg-white/10 backdrop-blur-md border border-white/15 text-white hover:bg-white/15",

      },

      size: {
        default: "h-12 px-5",
        sm: "h-10 px-3.5 text-[13px]",
        lg: "h-13 px-7 text-[15px]",
        icon: "h-11 w-11 min-w-[44px] rounded-full",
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
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
