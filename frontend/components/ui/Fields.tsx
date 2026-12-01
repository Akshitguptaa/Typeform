import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export const fieldClass =
  "w-full rounded-md border border-border-strong bg-surface px-3 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25 disabled:opacity-50";

// ComponentProps (React 19) includes `ref`, so these wrappers can be focused by parents.
export function TextField({ className, ...rest }: ComponentProps<"input">) {
  return <input className={cn(fieldClass, "h-10", className)} {...rest} />;
}

export function TextAreaField({ className, ...rest }: ComponentProps<"textarea">) {
  return <textarea className={cn(fieldClass, "min-h-20 resize-y py-2", className)} {...rest} />;
}

export function SelectField({ className, children, ...rest }: ComponentProps<"select">) {
  return (
    <select className={cn(fieldClass, "h-10 pr-8", className)} {...rest}>
      {children}
    </select>
  );
}
