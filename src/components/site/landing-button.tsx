import { Slot, Slottable } from "@radix-ui/react-slot";
import { ArrowRight } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type LandingButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant: "primary" | "secondary";
  asChild?: boolean;
  showArrow?: boolean;
};

const variantClasses = {
  primary:
    "h-11 min-h-11 rounded-full bg-white px-5 text-sm font-semibold text-[#0b0d18] shadow-none hover:bg-[#e9eaf2]",
  secondary:
    "min-h-11 rounded-full border border-white/10 bg-transparent px-3.5 text-[13px] font-medium text-white/80 hover:border-white/30 hover:bg-white/5 hover:text-white aria-pressed:border-white/40 aria-pressed:bg-white/10 aria-pressed:text-white",
};

export function LandingButton({
  asChild = false,
  className,
  children,
  showArrow = false,
  type,
  variant,
  ...props
}: LandingButtonProps) {
  const Component = asChild ? Slot : "button";

  return (
    <Component
      className={cn(
        "landing-button group inline-flex items-center justify-center gap-2 whitespace-nowrap transition-[background-color,transform] duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0d18]",
        variantClasses[variant],
        className,
      )}
      {...(asChild ? props : { ...props, type: type ?? "button" })}
    >
      {asChild ? <Slottable>{children}</Slottable> : children}
      {showArrow && (
        <ArrowRight
          aria-hidden="true"
          className="size-4 shrink-0 transition-transform duration-150 group-hover:translate-x-[3px]"
        />
      )}
    </Component>
  );
}
