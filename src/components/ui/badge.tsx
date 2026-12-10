import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        emerald: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
        lime: "border-lime-400/30 bg-lime-400/10 text-lime-300",
        sky: "border-sky-500/30 bg-sky-500/10 text-sky-300",
        amber: "border-amber-500/30 bg-amber-500/10 text-amber-300",
        rose: "border-rose-500/30 bg-rose-500/10 text-rose-300",
        slate: "border-slate-700 bg-slate-800/70 text-slate-300",
      },
    },
    defaultVariants: {
      variant: "slate",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
