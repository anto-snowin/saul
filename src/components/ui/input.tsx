import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      ref={ref}
      className={cn(
        "flex h-10 w-full rounded-lg border border-[#64748B]/45 bg-[#0B1426] px-3 py-2 text-sm text-[#F5F7FA] placeholder:text-[#64748B] focus:border-[#B8C2CC] focus:outline-none focus:ring-2 focus:ring-[#B8C2CC]/20 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-[84px] w-full rounded-lg border border-[#64748B]/45 bg-[#0B1426] px-3 py-2 text-sm text-[#F5F7FA] placeholder:text-[#64748B] focus:border-[#B8C2CC] focus:outline-none focus:ring-2 focus:ring-[#B8C2CC]/20 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={cn(
        "flex h-10 w-full rounded-lg border border-[#64748B]/45 bg-[#0B1426] px-3 py-2 text-sm text-[#F5F7FA] focus:border-[#B8C2CC] focus:outline-none focus:ring-2 focus:ring-[#B8C2CC]/20 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});
Select.displayName = "Select";
