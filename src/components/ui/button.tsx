import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-[0_0_20px_-6px_rgba(16,185,129,0.7)]",
        lime: "bg-lime-400 text-slate-950 hover:bg-lime-300 shadow-[0_0_20px_-6px_rgba(163,230,53,0.65)]",
        secondary:
          "bg-slate-800/90 text-slate-100 border border-slate-700 hover:bg-slate-700/80",
        outline:
          "border border-slate-700 bg-transparent text-slate-200 hover:border-emerald-500/60 hover:bg-emerald-500/10 hover:text-emerald-300",
        ghost: "text-slate-300 hover:bg-slate-800/80 hover:text-slate-100",
        destructive:
          "bg-rose-600/90 text-white hover:bg-rose-500 border border-rose-500/50",
        warning:
          "bg-amber-500/15 text-amber-300 border border-amber-500/40 hover:bg-amber-500/25",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-base",
        icon: "h-9 w-9",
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
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = "Button";
