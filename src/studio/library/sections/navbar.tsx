import { useState } from "react";
import { Megaphone, Menu, PanelTop, X } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Button, Container, Section, safeHref, type LinkValue } from "../../design/primitives";
import { defineSection, type SectionBase, type SectionViewProps } from "../define-section";
import { link, linkList, text, toggle } from "../fields";

export type NavbarVariant = "minimal" | "centered" | "transparent" | "announcement" | "classic" | "floating";

export type NavbarProps = SectionBase<NavbarVariant> & {
  brand: string;
  announcement: string;
  links: LinkValue[];
  cta: LinkValue;
  sticky: boolean;
};

function Brand({ brand }: { brand: string }) {
  return (
    <a href="#top" className="pl-display text-[24px] leading-none whitespace-nowrap @2xl:text-[27px]">
      {brand}
    </a>
  );
}

function NavLinks({ links, className }: { links: LinkValue[]; className?: string }) {
  return (
    <ul className={cn("flex items-center gap-5 @5xl:gap-8", className)}>
      {links.map((item, i) => (
        <li key={i}>
          <a className="pl-link" href={safeHref(item.href)}>{item.label}</a>
        </li>
      ))}
    </ul>
  );
}

function NavbarView({ brand, announcement, links = [], cta, sticky, variant, tone, anchor }: SectionViewProps<NavbarProps>) {
  const [open, setOpen] = useState(false);
  const half = Math.ceil(links.length / 2);
  const minimal = variant === "minimal";

  const menuButton = (
    <button
      type="button"
      className={cn("pl-icon-btn", minimal ? "w-auto! gap-2 px-4 text-[13px] font-semibold" : "@3xl:hidden!")}
      aria-label={open ? "Close menu" : "Open menu"}
      aria-expanded={open}
      onClick={() => setOpen((o) => !o)}
    >
      {open ? <X size={18} /> : <Menu size={18} />}
      {minimal && <span>Menu</span>}
    </button>
  );

  const mobileMenu = open && (
    <div className={cn("pl-border border-t py-4", !minimal && "@3xl:hidden")} onClick={() => setOpen(false)}>
      <NavLinks links={links} className="flex-col items-start gap-4 @5xl:gap-4" />
      <Button link={cta} size="sm" className="mt-5 w-full" />
    </div>
  );

  if (minimal) {
    return (
      <Section as="header" anchor={anchor} tone={tone} spacing={false} className="pl-nav pl-nav--minimal" data-sticky={sticky ? "true" : "false"}>
        <Container>
          <nav aria-label="Main">
            <div className="flex h-20 items-center justify-between gap-6">
              <Brand brand={brand} />
              <div className="flex items-center gap-3">
                <span className="hidden @xl:block"><Button link={cta} size="sm" variant="ghost" /></span>
                {menuButton}
              </div>
            </div>
            {open && (
              <div className="pl-border border-t py-8" onClick={() => setOpen(false)}>
                <ul className="grid gap-3 @3xl:grid-cols-2">
                  {links.map((item, i) => (
                    <li key={i}>
                      <a href={safeHref(item.href)} className="pl-display text-[clamp(28px,4cqi,44px)]">{item.label}</a>
                    </li>
                  ))}
                </ul>
                <Button link={cta} size="sm" className="mt-6 @xl:hidden!" />
              </div>
            )}
          </nav>
        </Container>
      </Section>
    );
  }

  if (variant === "transparent") {
    return (
      <Section as="header" anchor={anchor} tone={tone} spacing={false} className="pl-nav pl-nav--transparent" data-sticky={sticky ? "true" : "false"}>
        <div className="pl-on-image pl-nav__overlay">
          <Container>
            <nav aria-label="Main">
              <div className="flex h-20 items-center justify-between gap-6">
                <Brand brand={brand} />
                <NavLinks links={links} className="hidden @3xl:flex" />
                <div className="hidden @3xl:block"><Button link={cta} size="sm" variant="ghost" /></div>
                {menuButton}
              </div>
              {open && (
                <div className="absolute inset-x-0 top-full bg-[#121110] pb-2 @3xl:hidden">
                  <Container>{mobileMenu}</Container>
                </div>
              )}
            </nav>
          </Container>
        </div>
      </Section>
    );
  }

  if (variant === "announcement") {
    return (
      <Section as="header" anchor={anchor} tone={tone} spacing={false} className="pl-nav" data-sticky={sticky ? "true" : "false"}>
        <div className="bg-(--pl-accent) text-(--pl-accent-text)">
          <Container className="flex min-h-10 items-center justify-center gap-2.5 py-2 text-center text-[13px] font-semibold">
            <Megaphone size={14} className="shrink-0" aria-hidden />
            {announcement || "Add an announcement in the Content tab"}
          </Container>
        </div>
        <Container>
          <nav aria-label="Main">
            <div className="flex h-18 items-center gap-10">
              <Brand brand={brand} />
              <NavLinks links={links} className="hidden @3xl:flex" />
              <div className="ml-auto hidden @3xl:block"><Button link={cta} size="sm" /></div>
              <div className="ml-auto @3xl:hidden">{menuButton}</div>
            </div>
            {mobileMenu}
          </nav>
        </Container>
      </Section>
    );
  }

  return (
    <Section
      as="header"
      anchor={anchor}
      tone={tone}
      spacing={false}
      className={cn("pl-nav", variant === "floating" && "pl-nav--floating")}
      data-sticky={sticky ? "true" : "false"}
    >
      {announcement && variant !== "centered" && (
        <div className="bg-(--s-text) px-4 py-2 text-center text-[12px] font-medium tracking-[0.08em] text-(--s-bg)">
          {announcement}
        </div>
      )}

      {variant === "floating" ? (
        <Container className="py-4">
          <nav className="pl-card pl-shadow px-5" aria-label="Main">
            <div className="flex h-16 items-center justify-between gap-6">
              <Brand brand={brand} />
              <NavLinks links={links} className="hidden @3xl:flex" />
              <div className="hidden @3xl:block"><Button link={cta} size="sm" /></div>
              {menuButton}
            </div>
            {mobileMenu}
          </nav>
        </Container>
      ) : (
        <Container>
          <nav aria-label="Main">
            {variant === "centered" ? (
              <div className="flex h-20 items-center justify-between gap-6 @3xl:grid @3xl:grid-cols-[1fr_auto_1fr]">
                <NavLinks links={links.slice(0, half)} className="hidden @3xl:flex" />
                <Brand brand={brand} />
                <div className="hidden items-center justify-end gap-5 @3xl:flex @5xl:gap-8">
                  <NavLinks links={links.slice(half)} />
                  <span className="hidden @5xl:block"><Button link={cta} size="sm" /></span>
                </div>
                {menuButton}
              </div>
            ) : (
              <div className="flex h-20 items-center justify-between gap-6">
                <Brand brand={brand} />
                <NavLinks links={links} className="hidden @3xl:flex" />
                <div className="hidden @3xl:block"><Button link={cta} size="sm" /></div>
                {menuButton}
              </div>
            )}
            {mobileMenu}
          </nav>
        </Container>
      )}
    </Section>
  );
}

export const navbar = defineSection<NavbarProps>({
  label: "Navbar",
  description: "Brand, links and a call to action",
  icon: PanelTop,
  hideSpacing: true,
  variants: [
    {
      value: "minimal",
      label: "Minimal",
      description: "Logo and a menu button that reveals large links",
      thumb: [[4, 8, 12, 3, "text"], [36, 7, 8, 5, "box"], [4, 17, 16, 2.5, "text"], [4, 22, 12, 2.5, "text"]],
    },
    {
      value: "centered",
      label: "Centered",
      description: "Logo in the middle with links on both sides",
      thumb: [[4, 13, 40, 1, "box"], [4, 8, 10, 1.5, "text"], [18, 6.5, 12, 4, "text"], [34, 8, 10, 1.5, "text"]],
    },
    {
      value: "transparent",
      label: "Transparent",
      description: "Overlays the section below; best above a full-screen hero",
      thumb: [[0, 0, 48, 32, "box"], [4, 4, 10, 2.5, "text"], [28, 4.5, 16, 1.5, "text"]],
    },
    {
      value: "announcement",
      label: "Announcement bar",
      description: "Accent announcement strip above the navigation",
      thumb: [[0, 3, 48, 5, "accent"], [4, 12, 10, 3, "text"], [17, 13, 14, 1.5, "box"], [36, 11.5, 8, 4, "text"]],
    },
    {
      value: "classic",
      label: "Classic",
      description: "Logo left, links right",
      thumb: [[4, 8, 10, 3, "text"], [20, 9, 12, 1.5, "box"], [36, 7.5, 8, 4, "accent"], [4, 15, 40, 1, "box"]],
    },
    {
      value: "floating",
      label: "Floating",
      description: "Detached card bar",
      thumb: [[4, 6, 40, 9, "box"], [7, 9, 8, 3, "text"], [34, 8.5, 7, 4, "accent"]],
    },
  ],
  defaults: {
    variant: "classic",
    tone: "base",
    spacing: "regular",
    anchor: "top",
    brand: "The Daily Crumb",
    announcement: "Fresh from the oven daily at 7am · Pre-order weekend loaves",
    links: [
      { label: "Menu", href: "#menu" },
      { label: "Our Story", href: "#story" },
      { label: "Gallery", href: "#gallery" },
      { label: "Visit", href: "#contact" },
    ],
    cta: { label: "Order ahead", href: "#contact" },
    sticky: true,
  },
  content: {
    brand: text("Brand name"),
    announcement: text("Announcement bar", "Leave empty to hide"),
    links: linkList("Links"),
    cta: link("Call to action"),
    sticky: toggle("Sticky on scroll"),
  },
  style: ["sticky"],
  View: NavbarView,
});
