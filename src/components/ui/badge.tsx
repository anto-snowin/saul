import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        emerald: "border-[#B8C2CC]/40 bg-[#B8C2CC]/15 text-[#F5F7FA]",
        lime: "border-[#F5F7FA]/35 bg-[#F5F7FA]/12 text-[#F5F7FA]",
        sky: "border-[#64748B]/55 bg-[#17243A] text-[#B8C2CC]",
        amber: "border-amber-400/35 bg-amber-500/12 text-amber-200",
        rose: "border-rose-400/40 bg-rose-500/12 text-rose-200",
        slate: "border-[#64748B]/40 bg-[#0B1426]/80 text-[#B8C2CC]",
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
