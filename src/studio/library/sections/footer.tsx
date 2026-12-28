import { useState } from "react";
import { PanelBottom } from "lucide-react";
import { Container, Section, safeHref, type LinkValue } from "../../design/primitives";
import { defineSection, type SectionBase, type SectionViewProps } from "../define-section";
import { linkList, text, textarea, toggle } from "../fields";

export type FooterProps = SectionBase<"columns" | "centered" | "wordmark"> & {
  brand: string;
  tagline: string;
  linksTitle: string;
  links: LinkValue[];
  socials: LinkValue[];
  copyright: string;
  showNewsletter: boolean;
};

function Newsletter({ isEditing }: { isEditing: boolean }) {
  const [done, setDone] = useState(false);
  if (done) return <p className="pl-muted text-[14px]">You're on the list. See you in your inbox.</p>;
  return (
    <form
      className="flex w-full max-w-sm flex-col gap-2 @md:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        if (!isEditing) setDone(true);
      }}
    >
      <input className="pl-input min-w-0 flex-1" type="email" required placeholder="Your email" aria-label="Newsletter email" />
      <button type="submit" className="pl-btn">Subscribe</button>
    </form>
  );
}

function LinkColumn({ title, links }: { title: string; links: LinkValue[] }) {
  if (!links.length) return null;
  return (
    <div>
      <p className="mb-4 text-[12px] font-semibold tracking-[0.16em] uppercase">{title}</p>
      <ul className="space-y-2.5">
        {links.map((l, i) => <li key={i}><a className="pl-link" href={safeHref(l.href)}>{l.label}</a></li>)}
      </ul>
    </div>
  );
}

function FooterView(p: SectionViewProps<FooterProps>) {
  const links = p.links ?? [];
  const socials = p.socials ?? [];
  const newsletter = p.showNewsletter && <Newsletter isEditing={p.isEditing} />;

  if (p.variant === "centered") {
    return (
      <Section as="footer" anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
        <Container className="flex flex-col items-center text-center">
          <p className="pl-display text-[36px]">{p.brand}</p>
          <p className="pl-muted mt-3 max-w-md text-[15px]">{p.tagline}</p>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-7 gap-y-3">
            {[...links, ...socials].map((l, i) => <li key={i}><a className="pl-link" href={safeHref(l.href)}>{l.label}</a></li>)}
          </ul>
          {newsletter && <div className="mt-8 flex w-full justify-center">{newsletter}</div>}
          <p className="pl-muted pl-border mt-12 w-full border-t pt-6 text-[13px]">{p.copyright}</p>
        </Container>
      </Section>
    );
  }

  return (
    <Section as="footer" anchor={p.anchor} tone={p.tone} spacing={p.spacing} className="overflow-hidden">
      <Container>
        <div className="grid gap-10 @2xl:grid-cols-2 @5xl:grid-cols-[1.6fr_0.8fr_0.8fr]">
          <div className="@2xl:col-span-2 @5xl:col-span-1">
            {p.variant === "columns" && <p className="pl-display mb-3 text-[30px]">{p.brand}</p>}
            <p className="pl-muted max-w-sm text-[15px]">{p.tagline}</p>
            {newsletter && <div className="mt-6">{newsletter}</div>}
          </div>
          <LinkColumn title={p.linksTitle} links={links} />
          <LinkColumn title="Follow" links={socials} />
        </div>
        {p.variant === "wordmark" && (
          <p
            aria-hidden
            className="pl-display mt-14 text-center leading-none! break-words opacity-90"
            style={{ fontSize: `min(11cqi, ${Math.max(5, 165 / Math.max(1, (p.brand ?? "").length))}cqi)` }}
          >
            {p.brand}
          </p>
        )}
        <p className="pl-muted pl-border mt-12 border-t pt-6 text-[13px]">{p.copyright}</p>
      </Container>
    </Section>
  );
}

export const footer = defineSection<FooterProps>({
  label: "Footer",
  description: "Links, socials and newsletter",
  icon: PanelBottom,
  variants: [
    { value: "columns", label: "Columns", description: "Structured link columns", thumb: [[4, 6, 14, 3, "text"], [4, 12, 16, 3, "accent"], [26, 6, 7, 1.5, "box"], [26, 10, 7, 1.5, "box"], [37, 6, 7, 1.5, "box"], [37, 10, 7, 1.5, "box"], [4, 24, 40, 1, "box"]] },
    { value: "centered", label: "Centered", description: "Simple and symmetrical", thumb: [[16, 6, 16, 3, "text"], [10, 13, 28, 1.5, "box"], [16, 18, 16, 3, "accent"], [4, 26, 40, 1, "box"]] },
    { value: "wordmark", label: "Wordmark", description: "Oversized brand name", thumb: [[4, 5, 14, 3, "accent"], [30, 5, 14, 1.5, "box"], [4, 14, 40, 9, "text"], [4, 26, 40, 1, "box"]] },
  ],
  defaults: {
    variant: "wordmark",
    tone: "inverse",
    spacing: "compact",
    anchor: "footer",
    brand: "The Daily Crumb",
    tagline: "Join our list for weekend specials and first access to seasonal bakes.",
    linksTitle: "Explore",
    links: [
      { label: "Menu", href: "#menu" },
      { label: "Our Story", href: "#story" },
      { label: "Gallery", href: "#gallery" },
      { label: "Visit", href: "#contact" },
    ],
    socials: [
      { label: "Instagram", href: "https://instagram.com" },
      { label: "Facebook", href: "https://facebook.com" },
      { label: "Pinterest", href: "https://pinterest.com" },
    ],
    copyright: "© 2026 The Daily Crumb. Baked with care in Brookhaven.",
    showNewsletter: true,
  },
  content: {
    brand: text("Brand name"),
    tagline: textarea("Tagline"),
    linksTitle: text("Links title"),
    links: linkList("Links"),
    socials: linkList("Social links"),
    copyright: text("Copyright"),
    showNewsletter: toggle("Show newsletter"),
  },
  style: ["showNewsletter"],
  View: FooterView,
});
