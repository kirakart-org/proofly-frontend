import { useState, type ReactNode } from "react";
import { ArrowRight, ImageOff } from "lucide-react";
import { cn } from "../../lib/utils";
import type { SpacingId, ToneId } from "./theme";

export type LinkValue = { label: string; href: string };

export function safeHref(href: string | undefined) {
  const value = (href ?? "").trim();
  if (!value) return "#";
  if (value.startsWith("#") || value.startsWith("/") || value.startsWith("?")) return value;
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return "#";
  return `https://${value}`;
}

export function safeImage(src: string | undefined) {
  const value = (src ?? "").trim();
  if (/^(https?:|data:image\/|blob:|\/)/i.test(value)) return value;
  return "";
}

type SectionProps = {
  anchor?: string;
  tone?: ToneId;
  spacing?: SpacingId | false;
  as?: "section" | "header" | "footer";
  className?: string;
  children: ReactNode;
} & Record<`data-${string}`, string | undefined>;

export function Section({ anchor, tone = "base", spacing = "regular", as = "section", className, children, ...rest }: SectionProps) {
  const Tag = as;
  return (
    <Tag
      id={anchor?.trim().replace(/^#/, "") || undefined}
      className={cn("pl-section", className)}
      data-tone={tone}
      data-spacing={spacing || undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("pl-container", className)}>{children}</div>;
}

export function Eyebrow({ children, className }: { children?: ReactNode; className?: string }) {
  if (!children) return null;
  return <p className={cn("pl-eyebrow", className)}>{children}</p>;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  action,
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  align?: "left" | "center" | "split";
  action?: ReactNode;
}) {
  if (align === "split") {
    return (
      <div className="mb-10 flex flex-col gap-5 @2xl:mb-14 @2xl:flex-row @2xl:items-end @2xl:justify-between">
        <div className="max-w-xl">
          <Eyebrow className="mb-4">{eyebrow}</Eyebrow>
          <h2 className="pl-display pl-h2">{title}</h2>
        </div>
        {(description || action) && (
          <div className="flex max-w-sm flex-col items-start gap-5">
            {description && <p className="pl-lead">{description}</p>}
            {action}
          </div>
        )}
      </div>
    );
  }
  return (
    <div className={cn("mb-10 max-w-2xl @2xl:mb-14", align === "center" && "mx-auto text-center")}>
      <Eyebrow className="mb-4">{eyebrow}</Eyebrow>
      <h2 className="pl-display pl-h2">{title}</h2>
      {description && <p className="pl-lead mt-5">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Button({
  link,
  variant = "solid",
  size = "md",
  arrow = false,
  className,
}: {
  link?: LinkValue;
  variant?: "solid" | "ghost";
  size?: "sm" | "md";
  arrow?: boolean;
  className?: string;
}) {
  if (!link?.label) return null;
  return (
    <a
      href={safeHref(link.href)}
      className={cn("pl-btn", variant === "ghost" && "pl-btn--ghost", size === "sm" && "pl-btn--sm", className)}
    >
      {link.label}
      {arrow && <ArrowRight size={16} aria-hidden />}
    </a>
  );
}

export function Media({
  src,
  alt,
  className,
  zoom = false,
  eager = false,
  children,
}: {
  src?: string;
  alt?: string;
  className?: string;
  zoom?: boolean;
  eager?: boolean;
  children?: ReactNode;
}) {
  const url = safeImage(src);
  const [failed, setFailed] = useState<string | null>(null);
  const show = url && failed !== url;
  return (
    <div className={cn("pl-media", zoom && "pl-media--zoom", className)}>
      {show ? (
        <img
          src={url}
          alt={alt ?? ""}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onError={() => setFailed(url)}
          className="absolute inset-0"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center opacity-40">
          <ImageOff size={28} aria-hidden />
        </div>
      )}
      {children}
    </div>
  );
}
