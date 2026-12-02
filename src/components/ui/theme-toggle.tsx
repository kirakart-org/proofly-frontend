import { Check, Moon, Sun } from "lucide-react";
import { useTheme } from "../../hooks/use-theme";
import { cn } from "../../lib/utils";
import "./theme-toggle.css";

type ThemeToggleProps = {
  className?: string;
  showLabel?: boolean;
  variant?: "default" | "preview";
};

type ThemeMode = "light" | "dark";

const themeOptions = [
  {
    value: "light",
    label: "Light mode",
    description: "Bright, clean and timeless.",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark mode",
    description: "Calm, focused and refined.",
    icon: Moon,
  },
] as const;

function ThemePreview({ mode }: { mode: ThemeMode }) {
  return (
    <div className={`theme-preview theme-preview-${mode}`} aria-hidden="true">
      <div className="theme-preview-header">
        <div className="theme-preview-brand">
          <div className="theme-preview-logo">
            <span />
            <span />
            <span />
          </div>
          <span>prooflynk</span>
        </div>

        <div className="theme-preview-header-actions">
          <span />
          <span />
          <span />
        </div>
      </div>

      <div className="theme-preview-layout">
        <div className="theme-preview-sidebar">
          <div className="theme-preview-sidebar-label" />

          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className={cn("theme-preview-nav", index === 0 && "is-active")}
            >
              <span />
              <span />
            </div>
          ))}
        </div>

        <div className="theme-preview-main">
          <div className="theme-preview-title">Your dashboard</div>

          <div className="theme-preview-subtitle" />

          <div className="theme-preview-metrics">
            {Array.from({ length: 3 }, (_, index) => (
              <div className="theme-preview-metric" key={index}>
                <span />
                <strong />
                <small />
              </div>
            ))}
          </div>

          <div className="theme-preview-content">
            <span />
            <div className="theme-preview-progress">
              <div />
            </div>
            <small />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ThemeToggle({
  className,
  showLabel = false,
  variant = "default",
}: ThemeToggleProps) {
  const { isDark, theme, setTheme, toggleTheme } = useTheme();

  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  if (variant === "preview") {
    return (
      <div
        className={cn("theme-preview-grid", className)}
        role="group"
        aria-label="Appearance"
      >
        {themeOptions.map((option) => {
          const Icon = option.icon;
          const isSelected = theme === option.value;

          return (
            <button
              key={option.value}
              type="button"
              className={cn("theme-preview-card", isSelected && "is-selected")}
              aria-pressed={isSelected}
              onClick={() => setTheme(option.value)}
            >
              <ThemePreview mode={option.value} />

              <div className="theme-preview-card-footer">
                <div className="theme-preview-card-title">
                  <Icon size={18} aria-hidden="true" />

                  <span>{option.label}</span>

                  <span className="theme-selection-indicator">
                    {isSelected && (
                      <Check size={12} strokeWidth={3} aria-hidden="true" />
                    )}
                  </span>
                </div>

                <span className="theme-preview-description">
                  {option.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  if (showLabel) {
    return (
      <div
        className={cn("theme-toggle-segmented", className)}
        role="group"
        aria-label="Appearance"
      >
        <button
          type="button"
          className="theme-toggle-option"
          aria-pressed={theme === "light"}
          onClick={() => setTheme("light")}
        >
          <Sun size={16} aria-hidden="true" />
          Light
        </button>

        <button
          type="button"
          className="theme-toggle-option"
          aria-pressed={theme === "dark"}
          onClick={() => setTheme("dark")}
        >
          <Moon size={16} aria-hidden="true" />
          Dark
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={cn("theme-toggle", className)}
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      {isDark ? (
        <Sun size={16} strokeWidth={1.8} />
      ) : (
        <Moon size={16} strokeWidth={1.8} />
      )}
    </button>
  );
}
