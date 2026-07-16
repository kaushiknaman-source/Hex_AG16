import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-lg border border-hexagon-border bg-hexagon-navy px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-hexagon-sky",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";
