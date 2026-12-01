import type { HTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export function Badge({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--primary-soft)] px-2.5 py-1 text-[12px] font-medium text-[var(--primary-hover)]",
        className,
      )}
      {...props}
    />
  );
}
