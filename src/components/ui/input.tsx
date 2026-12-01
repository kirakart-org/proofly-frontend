import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-11 w-full rounded-[var(--radius-input)] border border-[var(--border)] bg-[var(--input-background)] px-3.5 py-2 text-sm text-[var(--foreground)] shadow-none outline-none placeholder:text-[var(--foreground-muted)] focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/[.12] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
