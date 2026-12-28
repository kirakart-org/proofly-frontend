import { BookOpen } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Button, Container, Eyebrow, Media, Section, type LinkValue } from "../../design/primitives";
import { bakeryImages } from "../../templates/images";
import { defineSection, type SectionBase, type SectionViewProps } from "../define-section";
import { image, link, list, text, textarea } from "../fields";

type Value = { title: string; description: string };

export type BrandStoryProps = SectionBase<"split" | "reversed" | "centered"> & {
  eyebrow: string;
  title: string;
  body: string;
  quote: string;
  signature: string;
  image: string;
  secondaryImage: string;
  values: Value[];
  cta: LinkValue;
};

function Paragraphs({ body }: { body: string }) {
  return (
    <div className="space-y-4">
      {(body ?? "").split(/\n\s*\n/).filter(Boolean).map((para, i) => (
        <p key={i} className="pl-lead">{para}</p>
      ))}
    </div>
  );
}

function BrandStoryView(p: SectionViewProps<BrandStoryProps>) {
  const values = p.values ?? [];

  if (p.variant === "centered") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
        <Container>
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow className="mb-4">{p.eyebrow}</Eyebrow>
            <h2 className="pl-display pl-h2">{p.title}</h2>
            <div className="mx-auto mt-6 max-w-2xl"><Paragraphs body={p.body} /></div>
            {p.signature && <p className="pl-display pl-accent mt-6 text-[24px] italic">{p.signature}</p>}
          </div>
          <div className="mt-14 grid gap-5 @2xl:grid-cols-[1.4fr_1fr]">
            <Media src={p.image} alt={p.title} className="aspect-[4/3] @2xl:aspect-auto @2xl:h-[420px]" />
            <Media src={p.secondaryImage} alt="" className="aspect-[4/3] @2xl:aspect-auto @2xl:h-[420px]" />
          </div>
          {values.length > 0 && (
            <div className="mt-14 grid gap-8 text-center @2xl:grid-cols-3">
              {values.map((v, i) => (
                <div key={i}>
                  <h3 className="pl-display pl-h3">{v.title}</h3>
                  <p className="pl-muted mt-2 text-[15px]">{v.description}</p>
                </div>
              ))}
            </div>
          )}
          {p.cta?.label && <div className="mt-12 text-center"><Button link={p.cta} arrow /></div>}
        </Container>
      </Section>
    );
  }

  const reversed = p.variant === "reversed";
  return (
    <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
      <Container className="grid items-center gap-14 @4xl:grid-cols-2 @4xl:gap-20">
        <div className={cn("relative pb-10", reversed ? "@4xl:order-2 @4xl:pl-8" : "@4xl:pr-8")}>
          <Media src={p.image} alt={p.title} className="aspect-[4/3] @4xl:aspect-[4/5]" />
          {p.secondaryImage && (
            <div
              className={cn(
                "absolute right-4 bottom-0 w-[38%] rounded-(--pl-radius) border-[6px] border-(--s-bg) @4xl:w-[44%]",
                reversed ? "@4xl:right-auto @4xl:left-0" : "@4xl:right-0",
              )}
            >
              <Media src={p.secondaryImage} alt="" className="aspect-square" />
            </div>
          )}
        </div>
        <div>
          <Eyebrow className="mb-4">{p.eyebrow}</Eyebrow>
          <h2 className="pl-display pl-h2">{p.title}</h2>
          <div className="mt-6"><Paragraphs body={p.body} /></div>
          {p.quote && (
            <blockquote className="mt-8 border-l-2 border-(--s-accent) pl-6">
              <p className="pl-display text-[24px] italic">{p.quote}</p>
              {p.signature && <footer className="pl-muted mt-3 text-[14px]">{p.signature}</footer>}
            </blockquote>
          )}
          {values.length > 0 && (
            <div className="pl-border mt-10 grid gap-6 border-t pt-8 @xl:grid-cols-3">
              {values.map((v, i) => (
                <div key={i}>
                  <h3 className="text-[15px] font-semibold">{v.title}</h3>
                  <p className="pl-muted mt-1 text-[14px] leading-relaxed">{v.description}</p>
                </div>
              ))}
            </div>
          )}
          {p.cta?.label && <Button link={p.cta} variant="ghost" arrow className="mt-9" />}
        </div>
      </Container>
    </Section>
  );
}

export const brandStory = defineSection<BrandStoryProps>({
  label: "Brand Story",
  description: "Your story, values and photos",
  icon: BookOpen,
  variants: [
    { value: "split", label: "Split", description: "Images on the left", thumb: [[4, 4, 18, 22, "img"], [16, 18, 9, 9, "accent"], [28, 8, 16, 3, "text"], [28, 14, 14, 1.5, "box"], [28, 18, 12, 1.5, "box"]] },
    { value: "reversed", label: "Reversed", description: "Images on the right", thumb: [[26, 4, 18, 22, "img"], [23, 18, 9, 9, "accent"], [4, 8, 16, 3, "text"], [4, 14, 14, 1.5, "box"], [4, 18, 12, 1.5, "box"]] },
    { value: "centered", label: "Centered", description: "Story above photos", thumb: [[12, 4, 24, 3, "text"], [16, 9, 16, 1.5, "box"], [4, 14, 24, 14, "img"], [30, 14, 14, 14, "img"]] },
  ],
  defaults: {
    variant: "split",
    tone: "base",
    spacing: "regular",
    anchor: "story",
    eyebrow: "Our story",
    title: "A neighbourhood bakery with old-world patience",
    body:
      "The Daily Crumb began with one starter, a borrowed deck oven and a belief that good bread cannot be rushed.\n\nToday our small team still mills, mixes and shapes every loaf by hand, working with local farms for flour, butter and fruit.",
    quote: "We bake the way we'd want to be welcomed home.",
    signature: "Clara Bennett, Founder & Head Baker",
    image: bakeryImages.baker,
    secondaryImage: bakeryImages.ryeLoaves,
    values: [
      { title: "Local grain", description: "Stone-milled within 50 miles." },
      { title: "Slow craft", description: "Long, natural fermentation." },
      { title: "Zero waste", description: "Surplus shared each evening." },
    ],
    cta: { label: "Visit the bakery", href: "#contact" },
  },
  content: {
    eyebrow: text("Eyebrow"),
    title: text("Title"),
    body: textarea("Story", "Separate paragraphs with a blank line"),
    quote: textarea("Quote"),
    signature: text("Signature"),
    image: image("Main image"),
    secondaryImage: image("Secondary image"),
    values: list<Value>(
      "Values",
      { title: text("Title"), description: textarea("Description") },
      { title: "New value", description: "What this means to you." },
      (i) => i.title,
      6,
    ),
    cta: link("Call to action"),
  },
  View: BrandStoryView,
});
