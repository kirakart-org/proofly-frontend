import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  applyTheme,
  getSystemTheme,
  persistTheme,
  readStoredThemePreference,
  resolveThemePreference,
  type ThemeMode,
  type ThemePreference,
} from "../lib/theme";

type ThemeContextValue = {
  /** Resolved theme currently applied to the document. */
  theme: ThemeMode;
  resolvedTheme: ThemeMode;
  themePreference: ThemePreference;
  setThemePreference: (preference: ThemePreference) => void;
  /** Sets an explicit light/dark preference (kept for existing callers). */
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  isDark: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themePreference, setPreferenceState] = useState<ThemePreference>(
    () => readStoredThemePreference() ?? "system",
  );
  const [resolvedTheme, setResolvedTheme] = useState<ThemeMode>(() =>
    resolveThemePreference(readStoredThemePreference()),
  );

  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    if (themePreference !== "system") {
      setResolvedTheme(themePreference);
      return;
    }
    setResolvedTheme(getSystemTheme());
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setResolvedTheme(getSystemTheme());
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [themePreference]);

  const setThemePreference = useCallback((next: ThemePreference) => {
    persistTheme(next);
    setPreferenceState(next);
    const resolved = next === "system" ? getSystemTheme() : next;
    setResolvedTheme(resolved);
    applyTheme(resolved);
  }, []);

  const setTheme = useCallback(
    (next: ThemeMode) => setThemePreference(next),
    [setThemePreference],
  );

  const toggleTheme = useCallback(() => {
    setThemePreference(resolvedTheme === "dark" ? "light" : "dark");
  }, [setThemePreference, resolvedTheme]);

  const value = useMemo(
    () => ({
      theme: resolvedTheme,
      resolvedTheme,
      themePreference,
      setThemePreference,
      setTheme,
      toggleTheme,
      isDark: resolvedTheme === "dark",
    }),
    [resolvedTheme, themePreference, setThemePreference, setTheme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider.");
  }
  return context;
}
