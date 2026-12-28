import type { CSSProperties } from "react";

export type PaletteId = "hearth" | "sage" | "noir" | "coastal" | "blush" | "volt";
export type TypographyId = "editorial" | "classic" | "modern" | "cinematic" | "bold";
export type CornerId = "sharp" | "soft" | "round";
export type DensityId = "compact" | "regular" | "airy";
export type ImageStyleId = "natural" | "warm" | "cinematic" | "vivid" | "mono";
export type LayoutWidthId = "narrow" | "standard" | "wide";
export type ToneId = "base" | "muted" | "inverse" | "accent";
export type SpacingId = "compact" | "regular" | "spacious";

export type Palette = {
  label: string;
  bg: string;
  surface: string;
  muted: string;
  text: string;
  textMuted: string;
  border: string;
  accent: string;
  accentText: string;
  inverse: string;
  inverseText: string;
};

export const palettes: Record<PaletteId, Palette> = {
  hearth: {
    label: "Hearth",
    bg: "#FAF5EC",
    surface: "#FFFCF7",
    muted: "#F1E7D8",
    text: "#2B1D15",
    textMuted: "#6F5D50",
    border: "#E4D6C3",
    accent: "#A4502A",
    accentText: "#FFF8F0",
    inverse: "#241812",
    inverseText: "#F8EFE3",
  },
  sage: {
    label: "Sage",
    bg: "#F5F5EF",
    surface: "#FCFCF8",
    muted: "#E8EADF",
    text: "#1F2A22",
    textMuted: "#5E6A60",
    border: "#D6DACB",
    accent: "#3F6249",
    accentText: "#F7FAF5",
    inverse: "#1A241D",
    inverseText: "#EEF1E8",
  },
  noir: {
    label: "Noir",
    bg: "#121110",
    surface: "#1B1917",
    muted: "#181614",
    text: "#F3EEE6",
    textMuted: "#A9A095",
    border: "#2E2A26",
    accent: "#C9A36A",
    accentText: "#17130E",
    inverse: "#F1EBE1",
    inverseText: "#17140F",
  },
  coastal: {
    label: "Coastal",
    bg: "#F4F6F7",
    surface: "#FFFFFF",
    muted: "#E7EDF0",
    text: "#14232E",
    textMuted: "#566874",
    border: "#D3DDE2",
    accent: "#24586F",
    accentText: "#F5FAFC",
    inverse: "#10202B",
    inverseText: "#EEF4F7",
  },
  blush: {
    label: "Blush",
    bg: "#FBF4F2",
    surface: "#FFFBF9",
    muted: "#F4E6E2",
    text: "#33201F",
    textMuted: "#7A6361",
    border: "#EAD6D1",
    accent: "#9C4A52",
    accentText: "#FFF7F6",
    inverse: "#2C1B1B",
    inverseText: "#F9EEEB",
  },
  volt: {
    label: "Volt",
    bg: "#F4F4F0",
    surface: "#FFFFFF",
    muted: "#E8E8E1",
    text: "#0E0E12",
    textMuted: "#55555F",
    border: "#D4D4CC",
    accent: "#3D2BFF",
    accentText: "#FFFFFF",
    inverse: "#0E0E12",
    inverseText: "#F4F4F0",
  },
};

export const typographies: Record<
  TypographyId,
  { label: string; display: string; body: string; weight: number; tracking: string }
> = {
  editorial: {
    label: "Editorial",
    display: '"Fraunces", "DM Serif Display", Georgia, serif',
    body: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    weight: 400,
    tracking: "-0.025em",
  },
  classic: {
    label: "Classic",
    display: '"Cormorant Garamond", "DM Serif Display", Georgia, serif',
    body: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    weight: 500,
    tracking: "-0.01em",
  },
  modern: {
    label: "Modern",
    display: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    body: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    weight: 600,
    tracking: "-0.04em",
  },
  cinematic: {
    label: "Cinematic",
    display: '"Cormorant Garamond", "DM Serif Display", Georgia, serif',
    body: '"Manrope", "DM Sans", ui-sans-serif, system-ui, sans-serif',
    weight: 300,
    tracking: "0.005em",
  },
  bold: {
    label: "Bold",
    display: '"Bricolage Grotesque", "DM Sans", ui-sans-serif, system-ui, sans-serif',
    body: '"Manrope", "DM Sans", ui-sans-serif, system-ui, sans-serif',
    weight: 800,
    tracking: "-0.045em",
  },
};

export const imageStyles: Record<ImageStyleId, { label: string }> = {
  natural: { label: "Natural" },
  warm: { label: "Warm film" },
  cinematic: { label: "Cinematic" },
  vivid: { label: "Vivid" },
  mono: { label: "Monochrome" },
};

export const layoutWidths: Record<LayoutWidthId, { label: string; width: string; gutter: string }> = {
  narrow: { label: "Narrow", width: "1040px", gutter: "clamp(20px, 5cqi, 48px)" },
  standard: { label: "Standard", width: "1200px", gutter: "clamp(20px, 5cqi, 56px)" },
  wide: { label: "Wide", width: "1440px", gutter: "clamp(16px, 3.5cqi, 48px)" },
};

export const corners: Record<CornerId, { label: string; card: string; button: string }> = {
  sharp: { label: "Sharp", card: "2px", button: "2px" },
  soft: { label: "Soft", card: "14px", button: "10px" },
  round: { label: "Round", card: "26px", button: "999px" },
};

export const densities: Record<DensityId, { label: string; scale: number }> = {
  compact: { label: "Compact", scale: 0.78 },
  regular: { label: "Regular", scale: 1 },
  airy: { label: "Airy", scale: 1.25 },
};

export type SiteTheme = {
  palette: PaletteId;
  accent: string;
  typography: TypographyId;
  corners: CornerId;
  density: DensityId;
  imageStyle: ImageStyleId;
  layoutWidth: LayoutWidthId;
};

export const defaultTheme: SiteTheme = {
  palette: "hearth",
  accent: "",
  typography: "editorial",
  corners: "soft",
  density: "regular",
  imageStyle: "natural",
  layoutWidth: "standard",
};

export const STUDIO_FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500&family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..500&family=Manrope:wght@400;500;600;700&display=swap";

export function pick<T extends string>(options: Record<T, unknown>, value: unknown, fallback: T): T {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(options, value)
    ? (value as T)
    : fallback;
}

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function contrastText(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.6 ? "#1A1613" : "#FFFFFF";
}

export function themeStyle(theme: Partial<SiteTheme>): CSSProperties {
  const p = palettes[pick(palettes, theme.palette, defaultTheme.palette)];
  const t = typographies[pick(typographies, theme.typography, defaultTheme.typography)];
  const c = corners[pick(corners, theme.corners, defaultTheme.corners)];
  const d = densities[pick(densities, theme.density, defaultTheme.density)];
  const w = layoutWidths[pick(layoutWidths, theme.layoutWidth, defaultTheme.layoutWidth)];
  const custom = isHexColor(theme.accent) ? theme.accent : null;
  return {
    "--pl-bg": p.bg,
    "--pl-surface": p.surface,
    "--pl-muted": p.muted,
    "--pl-text": p.text,
    "--pl-text-muted": p.textMuted,
    "--pl-border": p.border,
    "--pl-accent": custom ?? p.accent,
    "--pl-accent-text": custom ? contrastText(custom) : p.accentText,
    "--pl-inverse": p.inverse,
    "--pl-inverse-text": p.inverseText,
    "--pl-display": t.display,
    "--pl-body": t.body,
    "--pl-display-weight": t.weight,
    "--pl-display-tracking": t.tracking,
    "--pl-radius": c.card,
    "--pl-radius-button": c.button,
    "--pl-density": d.scale,
    "--pl-width": w.width,
    "--pl-gutter": w.gutter,
  } as CSSProperties;
}
