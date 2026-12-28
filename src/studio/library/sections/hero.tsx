import { Sparkles } from "lucide-react";
import { Button, Container, Eyebrow, Media, Section, type LinkValue } from "../../design/primitives";
import { bakeryImages } from "../../templates/images";
import { defineSection, type SectionBase, type SectionViewProps } from "../define-section";
import { image, link, list, text, textarea } from "../fields";

type Highlight = { value: string; label: string };

export type HeroVariant = "split" | "fullscreen" | "centered" | "asymmetric" | "editorial";

export type HeroProps = SectionBase<HeroVariant> & {
  eyebrow: string;
  title: string;
  emphasis: string;
  description: string;
  primaryCta: LinkValue;
  secondaryCta: LinkValue;
  image: string;
  imageAlt: string;
  badge: string;
  highlights: Highlight[];
};

function Title({ title, emphasis }: { title: string; emphasis: string }) {
  return (
    <h1 className="pl-display pl-h1">
      {title}
      {emphasis && (
        <>
          {" "}
          <em className="pl-accent italic">{emphasis}</em>
        </>
      )}
    </h1>
  );
}

function Highlights({ items, center }: { items: Highlight[]; center?: boolean }) {
  if (!items.length) return null;
  return (
    <dl className={`pl-border flex flex-wrap gap-x-10 gap-y-5 border-t pt-7 ${center ? "justify-center text-center" : ""}`}>
      {items.map((item, i) => (
        <div key={i} className="flex flex-col-reverse">
          <dt className="pl-muted text-[13px]">{item.label}</dt>
          <dd className="pl-display text-[28px]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function HeroView(p: SectionViewProps<HeroProps>) {
  const highlights = p.highlights ?? [];
  const actions = (
    <div className="flex flex-wrap gap-3">
      <Button link={p.primaryCta} arrow />
      <Button link={p.secondaryCta} variant="ghost" />
    </div>
  );

  if (p.variant === "fullscreen") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={false} className="overflow-hidden">
        <div className="absolute inset-0">
          <Media src={p.image} alt={p.imageAlt} eager className="pl-media--flush h-full" />
          <div className="pl-scrim pl-scrim--bottom absolute inset-0" />
        </div>
        <Container className="pl-on-image relative flex min-h-[min(100svh,860px)] flex-col justify-end pt-32 pb-14 @2xl:pb-20">
          <div className="grid items-end gap-10 @4xl:grid-cols-[1.4fr_0.6fr]">
            <div>
              <Eyebrow className="mb-5">{p.eyebrow}</Eyebrow>
              <Title title={p.title} emphasis={p.emphasis} />
              <p className="pl-lead mt-6 max-w-lg">{p.description}</p>
              <div className="mt-9">{actions}</div>
            </div>
            {highlights.length > 0 && (
              <dl className="grid grid-cols-3 gap-4 @4xl:grid-cols-1 @4xl:gap-5 @4xl:text-right">
                {highlights.map((item, i) => (
                  <div key={i} className="pl-border flex flex-col-reverse border-t pt-3">
                    <dt className="pl-muted text-[12px] tracking-[0.08em] uppercase">{item.label}</dt>
                    <dd className="pl-display text-[30px]">{item.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </Container>
      </Section>
    );
  }

  if (p.variant === "centered") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing} className="overflow-hidden">
        <div aria-hidden className="pl-glow pointer-events-none absolute inset-0" />
        <Container className="relative flex flex-col items-center text-center">
          {p.eyebrow && (
            <p className="pl-card mb-7 inline-flex items-center gap-2 rounded-full! px-4 py-1.5 text-[13px] font-semibold">
              <span className="size-2 rounded-full bg-(--s-accent)" />
              {p.eyebrow}
            </p>
          )}
          <div className="max-w-5xl [&_h1]:text-[clamp(44px,8cqi,112px)]!">
            <Title title={p.title} emphasis={p.emphasis} />
          </div>
          <p className="pl-lead mt-7 max-w-2xl">{p.description}</p>
          <div className="mt-9 flex justify-center [&_div]:justify-center">{actions}</div>
          {p.image && (
            <Media src={p.image} alt={p.imageAlt} eager className="pl-shadow mt-14 aspect-[16/10] w-full @2xl:aspect-[21/8]">
              {p.badge && <span className="pl-tag absolute bottom-5 left-5">{p.badge}</span>}
            </Media>
          )}
          {highlights.length > 0 && (
            <dl className="mt-10 grid w-full grid-cols-2 gap-6 @2xl:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]">
              {highlights.map((item, i) => (
                <div key={i} className="flex flex-col-reverse">
                  <dt className="pl-muted text-[13px]">{item.label}</dt>
                  <dd className="pl-display text-[36px]">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </Container>
      </Section>
    );
  }

  if (p.variant === "asymmetric") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing} className="overflow-hidden">
        <Container>
          <div className="pl-border mb-8 flex items-center justify-between gap-4 border-b pb-4">
            <Eyebrow>{p.eyebrow}</Eyebrow>
            {p.badge && <span className="pl-muted hidden text-right text-[13px] italic @2xl:block">{p.badge}</span>}
          </div>
          <div className="relative z-10 [&_h1]:max-w-[13ch] [&_h1]:text-[clamp(52px,10cqi,140px)]! [&_h1]:leading-[0.92]!">
            <Title title={p.title} emphasis={p.emphasis} />
          </div>
          <div className="mt-10 grid gap-10 @3xl:mt-8 @3xl:grid-cols-12 @3xl:gap-10">
            <div className="order-2 flex flex-col justify-end @3xl:order-1 @3xl:col-span-5 @3xl:pb-6">
              <p className="pl-lead max-w-md">{p.description}</p>
              <div className="mt-8">{actions}</div>
              <div className="mt-10">
                <Highlights items={highlights} />
              </div>
            </div>
            <Media
              src={p.image}
              alt={p.imageAlt}
              eager
              className="order-1 aspect-[4/3] @3xl:order-2 @3xl:col-span-7 @3xl:aspect-square @3xl:max-h-[640px]"
            />
          </div>
        </Container>
      </Section>
    );
  }

  if (p.variant === "editorial") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
        <Container className="text-center">
          <Eyebrow className="mb-5">{p.eyebrow}</Eyebrow>
          <div className="mx-auto max-w-4xl">
            <Title title={p.title} emphasis={p.emphasis} />
          </div>
          <p className="pl-lead mx-auto mt-6 max-w-xl">{p.description}</p>
          <div className="mt-9 flex justify-center">{actions}</div>
          <Media src={p.image} alt={p.imageAlt} eager className="mt-12 aspect-[4/3] @2xl:mt-16 @2xl:aspect-[21/9]">
            {p.badge && <span className="pl-tag absolute bottom-5 left-5">{p.badge}</span>}
          </Media>
          <div className="mt-10">
            <Highlights items={highlights} center />
          </div>
        </Container>
      </Section>
    );
  }

  return (
    <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
      <Container className="grid items-center gap-12 @4xl:grid-cols-[1.05fr_0.95fr] @4xl:gap-16">
        <div>
          <Eyebrow className="mb-5">{p.eyebrow}</Eyebrow>
          <Title title={p.title} emphasis={p.emphasis} />
          <p className="pl-lead mt-6 max-w-lg">{p.description}</p>
          <div className="mt-9">{actions}</div>
          <div className="mt-12 max-w-lg">
            <Highlights items={highlights} />
          </div>
        </div>
        <div className="relative">
          <Media src={p.image} alt={p.imageAlt} eager className="pl-media--arch aspect-[4/3] @4xl:aspect-[4/5]" />
          {p.badge && (
            <div className="pl-card pl-shadow absolute bottom-6 left-4 max-w-[240px] px-5 py-4 @4xl:-left-8">
              <p className="pl-eyebrow">Today</p>
              <p className="pl-display mt-1 text-[20px] leading-tight">{p.badge}</p>
            </div>
          )}
        </div>
      </Container>
    </Section>
  );
}

export const hero = defineSection<HeroProps>({
  label: "Hero",
  description: "Headline, imagery and actions",
  icon: Sparkles,
  variants: [
    {
      value: "split",
      label: "Split image",
      description: "Copy beside an image",
      thumb: [[4, 8, 16, 3, "text"], [4, 13, 12, 3, "text"], [4, 19, 14, 1.5, "box"], [4, 23, 8, 3, "accent"], [26, 4, 18, 24, "img"]],
    },
    {
      value: "fullscreen",
      label: "Full-screen",
      description: "Full-screen background image with overlaid copy",
      thumb: [[0, 0, 48, 32, "box"], [4, 16, 22, 3, "text"], [4, 21, 16, 3, "text"], [4, 26, 8, 3, "accent"]],
    },
    {
      value: "centered",
      label: "Centered",
      description: "Oversized centered headline with a wide image below",
      thumb: [[8, 5, 32, 3.5, "text"], [13, 10.5, 22, 3.5, "text"], [19, 17, 10, 3, "accent"], [4, 23, 40, 9, "img"]],
    },
    {
      value: "asymmetric",
      label: "Asymmetric",
      description: "Asymmetric editorial layout with an oversized headline and offset image",
      thumb: [[4, 3, 30, 4, "text"], [4, 9, 22, 4, "text"], [22, 15, 22, 14, "img"], [4, 20, 12, 1.5, "box"], [4, 25, 8, 3, "accent"]],
    },
    {
      value: "editorial",
      label: "Editorial",
      description: "Centered headline above a framed image",
      thumb: [[10, 4, 28, 3, "text"], [16, 9, 16, 1.5, "box"], [4, 14, 40, 14, "img"]],
    },
  ],
  legacyVariants: { cinematic: "fullscreen" },
  defaults: {
    variant: "split",
    tone: "base",
    spacing: "regular",
    anchor: "home",
    eyebrow: "Artisan bakery · Est. 2014",
    title: "Baked slowly,",
    emphasis: "shared daily.",
    description:
      "Naturally leavened sourdough, hand-laminated pastries and seasonal bakes made in small batches from stone-milled flour.",
    primaryCta: { label: "Explore the menu", href: "#menu" },
    secondaryCta: { label: "Our story", href: "#story" },
    image: bakeryImages.croissants,
    imageAlt: "Freshly baked golden croissants",
    badge: "Brown butter croissants, warm until noon",
    highlights: [
      { value: "36h", label: "Slow fermentation" },
      { value: "12", label: "Daily bakes" },
      { value: "4.9", label: "Neighbour rating" },
    ],
  },
  content: {
    eyebrow: text("Eyebrow"),
    title: text("Title"),
    emphasis: text("Emphasised title"),
    description: textarea("Description"),
    primaryCta: link("Primary action"),
    secondaryCta: link("Secondary action"),
    image: image(),
    imageAlt: text("Image alt text"),
    badge: text("Image badge"),
    highlights: list<Highlight>(
      "Highlights",
      { value: text("Value"), label: text("Label") },
      { value: "100%", label: "Made in house" },
      (i) => i.label,
      4,
    ),
  },
  View: HeroView,
});
