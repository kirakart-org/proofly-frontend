import { Briefcase, MapPin, Package, Star, Tag } from "lucide-react";
import { SectionHeader, Reveal } from "./shared";
import { HERO_BIO_LIMIT } from "./PublicHero";
import type { Business } from "../../../types";
import type { ReactNode } from "react";

export type AboutFact = { key: string; icon: ReactNode; label: string; value: string };

export function getAboutFacts({
  business,
  location,
  offeringCount,
  projectCount,
  avgRating,
  testimonialCount,
}: {
  business: Business;
  location: string;
  offeringCount: number;
  projectCount: number;
  avgRating: number | null;
  testimonialCount: number;
}): AboutFact[] {
  const facts: AboutFact[] = [];
  if (business.category) facts.push({ key: "cat", icon: <Tag size={18} aria-hidden="true" />, label: "Specialty", value: business.category });
  if (location) facts.push({ key: "loc", icon: <MapPin size={18} aria-hidden="true" />, label: "Based in", value: location });
  if (offeringCount > 0) facts.push({ key: "off", icon: <Package size={18} aria-hidden="true" />, label: "Offerings", value: `${offeringCount} ${offeringCount === 1 ? "item" : "items"}` });
  if (projectCount > 0) facts.push({ key: "prj", icon: <Briefcase size={18} aria-hidden="true" />, label: "Portfolio", value: `${projectCount} ${projectCount === 1 ? "project" : "projects"}` });
  if (avgRating !== null) facts.push({ key: "rate", icon: <Star size={18} aria-hidden="true" />, label: "Rated", value: `${avgRating.toFixed(1)} / 5 from ${testimonialCount}` });
  return facts;
}

export function AboutSection({ business, facts }: { business: Business; facts: AboutFact[] }) {
  // Hero shows a trimmed bio; show the full bio here only when it adds something.
  const showBio = business.bio.trim().length > HERO_BIO_LIMIT;
  return (
    <section className="pp-section pp-section-alt" id="about" aria-labelledby="pp-about-title">
      <div className="pp-container">
        <Reveal>
          <SectionHeader id="pp-about-title" eyebrow="About" title={`About ${business.name}`} />
        </Reveal>
        <div className={`pp-about-grid${showBio ? "" : " no-bio"}`}>
          {showBio ? (
            <Reveal className="pp-about-bio">
              {business.bio.split(/\n{2,}/).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </Reveal>
          ) : null}
          {facts.length > 0 ? (
            <Reveal as="ul" className="pp-facts" delay={80}>
              {facts.map((fact) => (
                <li key={fact.key} className="pp-fact">
                  <span className="pp-fact-icon">{fact.icon}</span>
                  <span>
                    <span className="pp-fact-label">{fact.label}</span>
                    <span className="pp-fact-value">{fact.value}</span>
                  </span>
                </li>
              ))}
            </Reveal>
          ) : null}
        </div>
      </div>
    </section>
  );
}
