export type ThemeMode = "light" | "dark";
export type ThemePreference = ThemeMode | "system";

export const THEME_STORAGE_KEY = "prooflynk-theme";

export function getSystemTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Returns the stored preference ("light" | "dark" | "system"), or null when nothing valid is stored. */
export function readStoredThemePreference(): ThemePreference | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" || value === "system" ? value : null;
  } catch {
    return null;
  }
}

/** Legacy helper: only returns an explicit light/dark override (null for system/missing). */
export function readStoredTheme(): ThemeMode | null {
  const preference = readStoredThemePreference();
  return preference === "light" || preference === "dark" ? preference : null;
}

export function resolveThemePreference(
  preference: ThemePreference | null = readStoredThemePreference(),
): ThemeMode {
  return preference === "light" || preference === "dark" ? preference : getSystemTheme();
}

export function resolveTheme(stored: ThemeMode | null = readStoredTheme()): ThemeMode {
  return stored ?? getSystemTheme();
}

export function applyTheme(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.style.colorScheme = theme;
}

export function persistTheme(theme: ThemePreference) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage failures.
  }
}
