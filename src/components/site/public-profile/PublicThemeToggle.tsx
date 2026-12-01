import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTheme } from "../../../hooks/use-theme";
import type { ThemePreference } from "../../../lib/theme";

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

export function PublicThemeToggle() {
  const { themePreference, setThemePreference, resolvedTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    const frame = requestAnimationFrame(() => {
      rootRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    });
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      cancelAnimationFrame(frame);
    };
  }, [open]);

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitemradio"]'));
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  const TriggerIcon = resolvedTheme === "dark" ? Moon : Sun;

  return (
    <div className="pp-theme" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="pp-icon-btn"
        aria-label={`Theme: ${themePreference}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <TriggerIcon size={18} aria-hidden="true" />
      </button>
      {open ? (
        <div className="pp-menu" role="menu" aria-label="Theme" onKeyDown={onMenuKeyDown}>
          {OPTIONS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={themePreference === value}
              className="pp-menu-item"
              onClick={() => {
                setThemePreference(value);
                setOpen(false);
                buttonRef.current?.focus();
              }}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
              {themePreference === value ? <Check size={16} aria-hidden="true" className="pp-menu-check" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
