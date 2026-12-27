import { Quote } from "lucide-react";
import { useEffect, useState } from "react";
import type { Testimonial } from "../../../types";
import { Reveal, SectionHeader, Stars } from "./shared";
import { getInitials } from "./utils";

function Avatar({ name, src }: { name: string; src: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return src && !failed ? (
    <img className="pp-avatar" src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
  ) : (
    <span className="pp-avatar pp-avatar-fallback" aria-hidden="true">{getInitials(name)}</span>
  );
}

export function TestimonialCard({ item }: { item: Testimonial }) {
  return (
    <figure className="pp-card pp-testimonial">
      <Quote size={22} className="pp-quote-mark" aria-hidden="true" />
      <Stars rating={item.rating} />
      <blockquote>{item.review}</blockquote>
      <figcaption>
        <Avatar name={item.name} src={item.photoUrl ?? ""} />
        <span>
          <strong>{item.name}</strong>
          {item.role ? <span className="pp-muted">{item.role}</span> : null}
        </span>
      </figcaption>
    </figure>
  );
}

export function TestimonialsSection({ items }: { items: Testimonial[] }) {
  return (
    <section className="pp-section pp-testimonials" id="testimonials" aria-labelledby="pp-testimonials-title">
      <div className="pp-container">
        <Reveal>
          <SectionHeader id="pp-testimonials-title" eyebrow="Testimonials" title="What customers say" />
        </Reveal>
        <div className="pp-testimonial-grid">
          {items.map((item, index) => (
            <Reveal key={item.id} delay={Math.min(index, 5) * 60} className="pp-grid-item">
              <TestimonialCard item={item} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
