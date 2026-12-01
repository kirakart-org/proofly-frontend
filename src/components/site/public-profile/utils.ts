import { Globe, Instagram, Linkedin, Youtube, type LucideIcon } from "lucide-react";

export function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "B"
  );
}

export function safeExternalUrl(value: string | null | undefined) {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;
  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const socialIcons: Record<string, LucideIcon> = {
  instagram: Instagram,
  linkedin: Linkedin,
  youtube: Youtube,
  website: Globe,
};

export type SocialItem = { label: string; url: string; Icon: LucideIcon };

export function getSocialItems(links: Record<string, string> | undefined): SocialItem[] {
  return Object.entries(links ?? {}).flatMap(([key, value]) => {
    const url = safeExternalUrl(value);
    if (!value.trim() || !url || isPlaceholderContact(value)) return [];
    const label = key.charAt(0).toUpperCase() + key.slice(1);
    return [{ label, url, Icon: socialIcons[key.toLowerCase()] ?? Globe }];
  });
}

const PLACEHOLDER_PATTERNS = [
  /example\.(com|org|net)/i,
  /lorem|ipsum/i,
  /yourdomain|yourname|youremail|your-?business|placeholder/i,
  /^(you|name|your|test|email|user)@/i,
  /^(n\/a|none|null|undefined|tbd|-+)$/i,
];

/** True for empty values and obvious editor/sample placeholder content. */
export function isPlaceholderContact(value: string | null | undefined): boolean {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return true;
  if (/^\+?[\d\s()-]+$/.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, "");
    const local = digits.length > 10 ? digits.slice(-10) : digits;
    if (digits.length < 6) return true;
    if (/^(\d)\1+$/.test(local)) return true;
    if (local === "9000000000" || local === "1234567890") return true;
  }
  return PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function cleanContact(value: string | null | undefined): string {
  return isPlaceholderContact(value) ? "" : (value ?? "").trim();
}

export function telHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : "";
}

export function whatsappHref(phone: string, text?: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "";
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function truncate(value: string, max: number) {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}
