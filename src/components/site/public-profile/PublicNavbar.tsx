import { Menu, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { PublicThemeToggle } from "./PublicThemeToggle";
import { BusinessLogo } from "./shared";
import type { NavItem } from "./types";

type Props = {
  name: string;
  logoUrl: string;
  items: NavItem[];
};

export function PublicNavbar({ name, logoUrl, items }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string>("");
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Sticky blur state + scroll-spy.
  useEffect(() => {
    const ids = items.map((item) => item.id);
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);
      let current = "";
      for (const id of ids) {
        const node = document.getElementById(id);
        if (node && node.getBoundingClientRect().top <= 140) current = id;
      }
      // Bottom of page: highlight the last section.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && ids.length) {
        current = ids[ids.length - 1];
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) toggleRef.current?.focus();
  }, []);

  // Mobile menu: lock scroll, focus first link, close on desktop resize.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    headerRef.current?.querySelector<HTMLElement>(".pp-mobile-menu a")?.focus();
    const onResize = () => {
      if (window.innerWidth >= 860) setOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key !== "Tab") return;
    const focusables = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(".pp-mobile-menu a[href], .pp-nav-actions button, .pp-nav-actions a[href]"),
    ).filter((node) => node.offsetParent !== null || node === document.activeElement);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const activeElement = document.activeElement;
    if (event.shiftKey && activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <header ref={headerRef} className={`pp-nav${scrolled ? " is-scrolled" : ""}${open ? " is-open" : ""}`} onKeyDown={onKeyDown}>
      <div className="pp-container pp-nav-inner">
        <a className="pp-brand" href="#pp-top" aria-label={`${name} — back to top`}>
          <BusinessLogo name={name} src={logoUrl} size="sm" />
          <span className="pp-brand-name">{name}</span>
        </a>
        <nav className="pp-nav-links" aria-label="Page sections">
          {items.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={active === item.id ? "is-active" : undefined}
              aria-current={active === item.id ? "true" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="pp-nav-actions">
          <PublicThemeToggle />
          <button
            ref={toggleRef}
            type="button"
            className="pp-icon-btn pp-nav-toggle"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="pp-mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <div id="pp-mobile-menu" className="pp-mobile-menu" hidden={!open}>
        <nav aria-label="Mobile sections">
          {items.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={active === item.id ? "is-active" : undefined}
              onClick={() => close()}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
