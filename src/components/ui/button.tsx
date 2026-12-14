import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8C2CC]/70 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#F5F7FA] text-[#0B1426] hover:bg-[#B8C2CC] shadow-[0_8px_24px_-8px_rgba(184,194,204,0.45)]",
        lime: "bg-[#B8C2CC] text-[#0B1426] hover:bg-[#F5F7FA] shadow-[0_8px_24px_-8px_rgba(184,194,204,0.35)]",
        secondary:
          "bg-[#17243A] text-[#F5F7FA] border border-[#64748B]/40 hover:bg-[#1f304d] hover:border-[#B8C2CC]/50",
        outline:
          "border border-[#64748B]/50 bg-transparent text-[#F5F7FA] hover:border-[#B8C2CC] hover:bg-[#17243A]/70",
        ghost: "text-[#B8C2CC] hover:bg-[#17243A]/80 hover:text-[#F5F7FA]",
        destructive:
          "bg-rose-700/90 text-[#F5F7FA] hover:bg-rose-600 border border-rose-500/40",
        warning:
          "bg-amber-500/15 text-amber-200 border border-amber-500/40 hover:bg-amber-500/25",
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
