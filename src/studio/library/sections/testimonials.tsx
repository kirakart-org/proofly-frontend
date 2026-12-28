import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { Container, Media, Section, SectionHeading } from "../../design/primitives";
import { portraitImages } from "../../templates/images";
import { defineSection, type SectionBase, type SectionViewProps } from "../define-section";
import { image, list, number, text, textarea } from "../fields";

type Testimonial = { quote: string; name: string; role: string; avatar: string; rating: number };

export type TestimonialsVariant = "cards" | "carousel" | "quote" | "spotlight" | "minimal";

export type TestimonialsProps = SectionBase<TestimonialsVariant> & {
  eyebrow: string;
  title: string;
  testimonials: Testimonial[];
};

function Stars({ rating }: { rating: number }) {
  const count = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  if (!count) return null;
  return (
    <div className="pl-accent flex gap-1" aria-label={`${count} out of 5 stars`}>
      {Array.from({ length: count }, (_, i) => <Star key={i} size={15} fill="currentColor" strokeWidth={0} />)}
    </div>
  );
}

function Author({ t, center }: { t: Testimonial; center?: boolean }) {
  return (
    <div className={`flex items-center gap-3 ${center ? "flex-col text-center" : ""}`}>
      {t.avatar && (
        <div className="size-11 shrink-0 overflow-hidden rounded-full">
          <Media src={t.avatar} alt={t.name} className="pl-media--flush size-full" />
        </div>
      )}
      <div>
        <p className="text-[15px] font-semibold">{t.name}</p>
        <p className="pl-muted text-[13px]">{t.role}</p>
      </div>
    </div>
  );
}

function Spotlight({ items }: { items: Testimonial[] }) {
  const [index, setIndex] = useState(0);
  if (!items.length) return null;
  const current = index % items.length;
  const t = items[current];
  const go = (d: number) => setIndex((current + d + items.length) % items.length);
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
      <Stars rating={t.rating} />
      <blockquote className="pl-display mt-7 text-[26px] leading-snug! @2xl:text-[36px]">“{t.quote}”</blockquote>
      <div className="mt-9"><Author t={t} center /></div>
      {items.length > 1 && (
        <div className="mt-9 flex items-center gap-4">
          <button type="button" className="pl-icon-btn" aria-label="Previous testimonial" onClick={() => go(-1)}><ChevronLeft size={18} /></button>
          <span className="pl-muted text-[13px] tabular-nums">{current + 1} / {items.length}</span>
          <button type="button" className="pl-icon-btn" aria-label="Next testimonial" onClick={() => go(1)}><ChevronRight size={18} /></button>
        </div>
      )}
    </div>
  );
}

function Carousel({ items, eyebrow, title }: { items: Testimonial[]; eyebrow: string; title: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [pages, setPages] = useState(items.length);

  const step = () => {
    const el = track.current;
    const first = el?.children[0] as HTMLElement | undefined;
    const second = el?.children[1] as HTMLElement | undefined;
    if (!first) return 0;
    return second ? second.offsetLeft - first.offsetLeft : first.offsetWidth;
  };

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const s = step();
      const max = el.scrollWidth - el.clientWidth;
      const count = s && max > 1 ? Math.min(items.length, Math.ceil((max - 1) / s) + 1) : 1;
      setPages(count);
      setActive((a) => Math.min(a, count - 1));
    };
    measure();
    const Observer = el.ownerDocument.defaultView?.ResizeObserver;
    if (!Observer) return;
    const observer = new Observer(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [items.length]);

  const go = (index: number) => {
    const next = (index + pages) % pages;
    track.current?.scrollTo({ left: next * step(), behavior: "smooth" });
    setActive(next);
  };
  const onScroll = () => {
    const el = track.current;
    const s = step();
    if (!s || !el) return;
    const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
    setActive(atEnd ? pages - 1 : Math.min(pages - 1, Math.round(el.scrollLeft / s)));
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label={title || "Testimonials"}>
      <Container>
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          align="split"
          action={
            pages > 1 && (
              <div className="flex gap-3">
                <button type="button" className="pl-icon-btn" aria-label="Previous testimonial" onClick={() => go(active - 1)}><ChevronLeft size={18} /></button>
                <button type="button" className="pl-icon-btn" aria-label="Next testimonial" onClick={() => go(active + 1)}><ChevronRight size={18} /></button>
              </div>
            )
          }
        />
      </Container>
      <div ref={track} className="pl-filmstrip relative" onScroll={onScroll}>
        {items.map((t, i) => (
          <figure key={i} className="pl-card flex w-[80cqi] flex-col p-8 @2xl:w-[56cqi] @5xl:w-[480px] @5xl:p-10">
            <Stars rating={t.rating} />
            <blockquote className="pl-display mt-6 flex-1 text-[22px] leading-snug! @2xl:text-[26px]">“{t.quote}”</blockquote>
            <figcaption className="mt-8"><Author t={t} /></figcaption>
          </figure>
        ))}
      </div>
      {pages > 1 && (
        <Container className="mt-8 flex gap-2">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show testimonial ${i + 1}`}
              aria-current={i === active}
              onClick={() => go(i)}
              className={`h-1.5 rounded-full border-0 p-0 transition-all ${i === active ? "w-8 bg-(--s-accent)" : "w-3 bg-(--s-border)"}`}
            />
          ))}
        </Container>
      )}
    </div>
  );
}

function QuoteFocus({ items, eyebrow, title }: { items: Testimonial[]; eyebrow: string; title: string }) {
  const [lead, ...rest] = items;
  if (!lead) return <SectionHeading eyebrow={eyebrow} title={title} />;
  return (
    <div>
      <div className="grid gap-8 @4xl:grid-cols-[0.8fr_2fr] @4xl:gap-16">
        <div>
          {eyebrow && <p className="pl-eyebrow">{eyebrow}</p>}
          {title && <h2 className="pl-display pl-h3 mt-4">{title}</h2>}
        </div>
        <figure>
          <Quote className="pl-accent" size={44} strokeWidth={1.25} aria-hidden />
          <blockquote className="pl-display mt-6 text-[clamp(28px,4.2cqi,54px)] leading-[1.15]!">{lead.quote}</blockquote>
          <figcaption className="mt-10 flex flex-wrap items-center gap-6">
            <Author t={lead} />
            <Stars rating={lead.rating} />
          </figcaption>
        </figure>
      </div>
      {rest.length > 0 && (
        <div className="pl-border mt-16 grid gap-10 border-t pt-10 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {rest.map((t, i) => (
            <figure key={i} className="flex flex-col gap-5">
              <blockquote className="pl-muted flex-1 text-[16px] leading-relaxed">“{t.quote}”</blockquote>
              <Author t={t} />
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

function TestimonialsView(p: SectionViewProps<TestimonialsProps>) {
  const items = p.testimonials ?? [];
  if (p.variant === "carousel") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
        <Carousel items={items} eyebrow={p.eyebrow} title={p.title} />
      </Section>
    );
  }
  if (p.variant === "quote") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
        <Container><QuoteFocus items={items} eyebrow={p.eyebrow} title={p.title} /></Container>
      </Section>
    );
  }
  return (
    <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
      <Container>
        <SectionHeading eyebrow={p.eyebrow} title={p.title} align={p.variant === "minimal" ? "left" : "center"} />
        {p.variant === "spotlight" ? (
          <Spotlight items={items} />
        ) : p.variant === "minimal" ? (
          <div className="grid gap-x-16 gap-y-12 @2xl:grid-cols-2">
            {items.map((t, i) => (
              <figure key={i} className="pl-border flex flex-col gap-6 border-t pt-8">
                <blockquote className="pl-display text-[24px] leading-snug!">“{t.quote}”</blockquote>
                <Author t={t} />
              </figure>
            ))}
          </div>
        ) : (
          <div className="grid gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3">
            {items.map((t, i) => (
              <figure key={i} className="pl-card flex flex-col p-8">
                <Stars rating={t.rating} />
                <blockquote className="mt-5 flex-1 text-[16px] leading-relaxed">“{t.quote}”</blockquote>
                <figcaption className="pl-border mt-7 border-t pt-6"><Author t={t} /></figcaption>
              </figure>
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
}

export const testimonials = defineSection<TestimonialsProps>({
  label: "Testimonials",
  description: "Customer reviews and quotes",
  icon: Quote,
  variants: [
    {
      value: "cards",
      label: "Cards",
      description: "Grid of reviews",
      thumb: [[4, 6, 12, 20, "box"], [18, 6, 12, 20, "box"], [32, 6, 12, 20, "box"], [6, 9, 7, 1.5, "accent"], [20, 9, 7, 1.5, "accent"], [34, 9, 7, 1.5, "accent"], [6, 21, 4, 3, "img"], [20, 21, 4, 3, "img"], [34, 21, 4, 3, "img"]],
    },
    {
      value: "carousel",
      label: "Carousel",
      description: "Swipeable row of testimonial slides",
      thumb: [[4, 5, 20, 18, "box"], [26, 5, 20, 18, "box"], [7, 9, 12, 2, "text"], [29, 9, 12, 2, "text"], [4, 26, 6, 1.5, "accent"], [12, 26, 2, 1.5, "box"], [16, 26, 2, 1.5, "box"]],
    },
    {
      value: "quote",
      label: "Quote-focused",
      description: "One large lead quote with supporting reviews below",
      thumb: [[4, 5, 8, 2, "accent"], [16, 5, 28, 3, "text"], [16, 10, 24, 3, "text"], [16, 15, 18, 3, "text"], [4, 24, 40, 1, "box"], [4, 27, 12, 1.5, "box"], [20, 27, 12, 1.5, "box"]],
    },
    {
      value: "spotlight",
      label: "Spotlight",
      description: "One quote at a time",
      thumb: [[8, 8, 32, 3, "text"], [12, 13, 24, 3, "text"], [22, 20, 4, 4, "img"], [18, 27, 3, 2, "box"], [27, 27, 3, 2, "box"]],
    },
    {
      value: "minimal",
      label: "Minimal",
      description: "Open editorial quotes",
      thumb: [[4, 6, 18, 1, "box"], [4, 10, 16, 2.5, "text"], [4, 15, 12, 2.5, "text"], [26, 6, 18, 1, "box"], [26, 10, 16, 2.5, "text"], [26, 15, 12, 2.5, "text"]],
    },
  ],
  defaults: {
    variant: "cards",
    tone: "inverse",
    spacing: "regular",
    anchor: "reviews",
    eyebrow: "Kind words",
    title: "Loved by the neighbourhood",
    testimonials: [
      { quote: "The sourdough has ruined supermarket bread for me forever. It's the first stop on every Saturday morning.", name: "Maya Collins", role: "Regular since 2018", avatar: portraitImages.one, rating: 5 },
      { quote: "They made our wedding cake and guests are still talking about it. Thoughtful, warm and beautifully done.", name: "Daniel Reyes", role: "Celebration order", avatar: portraitImages.two, rating: 5 },
      { quote: "A croissant this good feels like a small holiday. The team remembers your name and your usual order.", name: "Sophie Laurent", role: "Local resident", avatar: portraitImages.three, rating: 5 },
    ],
  },
  content: {
    eyebrow: text("Eyebrow"),
    title: text("Title"),
    testimonials: list<Testimonial>(
      "Testimonials",
      { quote: textarea("Quote"), name: text("Name"), role: text("Role"), avatar: image("Avatar"), rating: number("Rating", 0, 5) },
      { quote: "A wonderful experience from start to finish.", name: "New customer", role: "Customer", avatar: portraitImages.four, rating: 5 },
      (i) => i.name,
    ),
  },
  View: TestimonialsView,
});
