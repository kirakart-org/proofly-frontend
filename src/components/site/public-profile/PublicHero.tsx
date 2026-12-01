import { ArrowRight, MapPin, Star, Tag } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { Business } from "../../../types";
import { BusinessLogo } from "./shared";
import { getInitials, truncate } from "./utils";

export const HERO_BIO_LIMIT = 180;

type Props = {
  business: Business;
  location: string;
  hasProducts: boolean;
  hasProjects: boolean;
  avgRating: number | null;
  testimonialCount: number;
};

function HeroVisual({ name, cover, logoUrl }: { name: string; cover: string; logoUrl: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [cover]);

  if (cover && !failed) {
    return (
      <div className="pp-hero-visual has-cover">
        <img src={cover} alt={`${name} cover`} loading="eager" decoding="async" onError={() => setFailed(true)} />
      </div>
    );
  }
  return (
    <div className="pp-hero-visual is-gradient" role="img" aria-label={`${name} brand visual`}>
      <span className="pp-hero-orb pp-hero-orb-a" aria-hidden="true" />
      <span className="pp-hero-orb pp-hero-orb-b" aria-hidden="true" />
      <div className="pp-hero-mark">
        {logoUrl ? <BusinessLogo name={name} src={logoUrl} size="lg" /> : <span aria-hidden="true">{getInitials(name)}</span>}
      </div>
    </div>
  );
}

export function PublicHero({ business, location, hasProducts, hasProjects, avgRating, testimonialCount }: Props) {
  const eyebrow = [business.category, location].filter(Boolean).join(" · ");
  const headline = business.tagline.trim() || business.name;
  const sub = truncate(business.bio, HERO_BIO_LIMIT);

  const secondary = hasProducts
    ? { href: "#products", label: "View products & services" }
    : hasProjects
      ? { href: "#portfolio", label: "See our work" }
      : null;

  const chips: { key: string; node: ReactNode }[] = [];
  if (location) chips.push({ key: "loc", node: <><MapPin size={14} aria-hidden="true" />{location}</> });
  if (avgRating !== null) {
    chips.push({
      key: "rating",
      node: (
        <>
          <Star size={14} fill="currentColor" aria-hidden="true" />
          {avgRating.toFixed(1)}
          <span className="pp-chip-muted">({testimonialCount} {testimonialCount === 1 ? "review" : "reviews"})</span>
        </>
      ),
    });
  }
  if (business.category) chips.push({ key: "cat", node: <><Tag size={14} aria-hidden="true" />{business.category}</> });

  return (
    <section className="pp-hero" id="pp-top" aria-labelledby="pp-hero-title">
      <div className="pp-hero-wash" aria-hidden="true" />
      <div className="pp-container pp-hero-grid">
        <div className="pp-hero-copy">
          {eyebrow ? <p className="pp-eyebrow">{eyebrow}</p> : null}
          <h1 id="pp-hero-title">{headline}</h1>
          {sub ? <p className="pp-hero-sub">{sub}</p> : null}
          <div className="pp-hero-ctas">
            <a className="pp-btn pp-btn-primary pp-btn-lg" href="#contact">
              Get in touch <ArrowRight size={18} aria-hidden="true" />
            </a>
            {secondary ? (
              <a className="pp-btn pp-btn-ghost pp-btn-lg" href={secondary.href}>
                {secondary.label}
              </a>
            ) : null}
          </div>
          {chips.length > 0 ? (
            <ul className="pp-chips" aria-label="Highlights">
              {chips.map((chip) => (
                <li key={chip.key} className="pp-chip">{chip.node}</li>
              ))}
            </ul>
          ) : null}
        </div>
        <HeroVisual name={business.name} cover={business.coverImage} logoUrl={business.logoUrl ?? ""} />
      </div>
    </section>
  );
}
