import type { CSSProperties } from "react";
import type { ThemePreset } from "./types";

const ACCENT_MAP: Record<string, string> = {
  violet: "#6C5CE7",
  forest: "#2f765c",
  ocean: "#2876a8",
  rose: "#ba5575",
  amber: "#a76b21",
};

const DEFAULT_ACCENT = ACCENT_MAP.violet;
const PRESETS: ThemePreset[] = ["minimal", "soft-gradient", "bold"];
const HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

type Rgb = [number, number, number];

function parseHex(hex: string): Rgb {
  let value = hex.replace("#", "");
  if (value.length === 3) value = value.split("").map((c) => c + c).join("");
  const n = parseInt(value, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, "0")).join("")}`;
}

function luminance([r, g, b]: Rgb): number {
  const [lr, lg, lb] = [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function mix(a: Rgb, b: Rgb, amount: number): Rgb {
  return [a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount, a[2] + (b[2] - a[2]) * amount];
}

/** Black or white, whichever reads best on the accent (always >= 4.5:1). */
function pickContrast(accent: Rgb): string {
  return contrastRatio(accent, [255, 255, 255]) >= contrastRatio(accent, [0, 0, 0]) ? "#ffffff" : "#000000";
}

/** Shift accent toward `target` until it hits 4.5:1 against `surface` (for text/links). */
function ensureReadable(accent: Rgb, surface: Rgb, target: Rgb): Rgb {
  let color = accent;
  for (let step = 0; step <= 20 && contrastRatio(color, surface) < 4.5; step += 1) {
    color = mix(accent, target, step * 0.05);
  }
  return color;
}

export type ResolvedAccent = {
  hex: string;
  preset: ThemePreset;
  style: CSSProperties & Record<`--${string}`, string>;
};

/**
 * business.theme may be a named palette ("violet"), a raw hex ("#0ea5e9"),
 * and optionally a preset ("bold", "minimal", "soft-gradient") in any order,
 * e.g. "forest bold" or "#0ea5e9:minimal".
 */
export function resolveAccent(theme: string | undefined | null): ResolvedAccent {
  const tokens = (theme ?? "").trim().toLowerCase().split(/[\s,:|/]+/).filter(Boolean);
  let hex = DEFAULT_ACCENT;
  let preset: ThemePreset = "soft-gradient";

  for (const token of tokens) {
    if (ACCENT_MAP[token]) hex = ACCENT_MAP[token];
    else if (HEX_RE.test(token)) hex = token;
    else if ((PRESETS as string[]).includes(token)) preset = token as ThemePreset;
  }

  const rgb = parseHex(hex);
  const hover = toHex(mix(rgb, [0, 0, 0], 0.16));
  const inkLight = toHex(ensureReadable(rgb, [255, 255, 255], [0, 0, 0]));
  const inkDark = toHex(ensureReadable(rgb, [20, 20, 26], [255, 255, 255]));

  return {
    hex: toHex(rgb),
    preset,
    style: {
      "--accent": toHex(rgb),
      "--accent-hover": hover,
      "--accent-soft": `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.12)`,
      "--accent-wash": `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.18)`,
      "--accent-contrast": pickContrast(rgb),
      "--accent-ink-light": inkLight,
      "--accent-ink-dark": inkDark,
    },
  };
}
