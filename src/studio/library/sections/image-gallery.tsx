import { Images } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Container, Media, Section, SectionHeading } from "../../design/primitives";
import { bakeryImages } from "../../templates/images";
import { defineSection, type SectionBase, type SectionViewProps } from "../define-section";
import { image, list, text, textarea, toggle } from "../fields";

type GalleryItem = { image: string; caption: string };

export type GalleryVariant = "masonry" | "grid" | "collage" | "mosaic" | "filmstrip";

export type ImageGalleryProps = SectionBase<GalleryVariant> & {
  eyebrow: string;
  title: string;
  description: string;
  images: GalleryItem[];
  showCaptions: boolean;
};

const mosaic = [
  "col-span-2 row-span-2",
  "",
  "",
  "@4xl:col-span-2",
  "@4xl:col-span-2",
  "col-span-2",
];

function Tile({ item, caption, className }: { item: GalleryItem; caption: boolean; className?: string }) {
  return (
    <figure className={cn("relative", className)}>
      <Media src={item.image} alt={item.caption} zoom className="h-full w-full">
        {caption && item.caption && (
          <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-5 pt-12 pb-4 text-[14px] font-medium text-white">
            {item.caption}
          </figcaption>
        )}
      </Media>
    </figure>
  );
}

const masonryRatios = ["aspect-[3/4]", "aspect-[4/3]", "aspect-square", "aspect-[2/3]", "aspect-[5/4]", "aspect-[4/5]"];

const collageSlots: [string, string][] = [
  ["col-span-8 @3xl:col-span-6 @3xl:col-start-1", "aspect-[4/5]"],
  ["col-span-4 mt-16 @3xl:col-span-4 @3xl:col-start-8 @3xl:mt-32", "aspect-[3/4]"],
  ["col-span-5 @3xl:col-span-3 @3xl:col-start-2", "aspect-square"],
  ["col-span-7 mt-10 @3xl:col-span-7 @3xl:col-start-6 @3xl:mt-16", "aspect-[16/10]"],
  ["col-span-12 @3xl:col-span-5 @3xl:col-start-1", "aspect-[4/3]"],
  ["col-span-8 col-start-5 @3xl:col-span-4 @3xl:col-start-7 @3xl:-mt-10", "aspect-[4/5]"],
];

function CaptionedTile({ item, caption, ratio, index }: { item: GalleryItem; caption: boolean; ratio: string; index?: number }) {
  return (
    <figure>
      <Media src={item.image} alt={item.caption} zoom className={ratio} />
      {caption && item.caption && (
        <figcaption className="pl-muted mt-2.5 flex gap-2 text-[13px]">
          {index !== undefined && <span className="pl-accent font-semibold tabular-nums">{String(index + 1).padStart(2, "0")}</span>}
          {item.caption}
        </figcaption>
      )}
    </figure>
  );
}

function ImageGalleryView(p: SectionViewProps<ImageGalleryProps>) {
  const images = p.images ?? [];
  const heading = <SectionHeading eyebrow={p.eyebrow} title={p.title} description={p.description} align="split" />;

  if (p.variant === "masonry") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
        <Container>
          {heading}
          <div className="columns-2 gap-3 @4xl:columns-3 @4xl:gap-5">
            {images.map((item, i) => (
              <div key={i} className="mb-3 break-inside-avoid @4xl:mb-5">
                <CaptionedTile item={item} caption={p.showCaptions} ratio={masonryRatios[i % masonryRatios.length]} />
              </div>
            ))}
          </div>
        </Container>
      </Section>
    );
  }

  if (p.variant === "collage") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
        <Container>
          <SectionHeading eyebrow={p.eyebrow} title={p.title} description={p.description} />
          <div className="grid grid-cols-12 items-start gap-x-4 gap-y-10 @3xl:gap-x-8 @3xl:gap-y-20">
            {images.map((item, i) => {
              const [slot, ratio] = collageSlots[i % collageSlots.length];
              return (
                <div key={i} className={slot}>
                  <CaptionedTile item={item} caption={p.showCaptions} ratio={ratio} index={i} />
                </div>
              );
            })}
          </div>
        </Container>
      </Section>
    );
  }

  if (p.variant === "filmstrip") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
        <Container>{heading}</Container>
        <div className="pl-filmstrip">
          {images.map((item, i) => (
            <Tile key={i} item={item} caption={p.showCaptions} className="aspect-[3/4] w-[72cqi] @2xl:w-[40cqi] @5xl:w-[340px]" />
          ))}
        </div>
      </Section>
    );
  }

  return (
    <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
      <Container>
        {heading}
        {p.variant === "grid" ? (
          <div className="grid grid-cols-1 gap-4 @md:grid-cols-2 @4xl:grid-cols-3 @4xl:gap-5">
            {images.map((item, i) => (
              <Tile key={i} item={item} caption={p.showCaptions} className="aspect-square" />
            ))}
          </div>
        ) : (
          <div className="grid auto-rows-[150px] grid-flow-dense grid-cols-2 gap-3 @2xl:auto-rows-[220px] @2xl:gap-4 @4xl:grid-cols-4">
            {images.map((item, i) => (
              <Tile key={i} item={item} caption={p.showCaptions} className={mosaic[i % mosaic.length]} />
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
}

export const imageGallery = defineSection<ImageGalleryProps>({
  label: "Image Gallery",
  description: "A curated set of photographs",
  icon: Images,
  variants: [
    {
      value: "masonry",
      label: "Masonry",
      description: "Flowing columns of varied image heights",
      thumb: [[4, 3, 12, 15, "img"], [4, 20, 12, 9, "img"], [18, 3, 12, 10, "img"], [18, 15, 12, 14, "img"], [32, 3, 12, 13, "img"], [32, 18, 12, 11, "img"]],
    },
    {
      value: "grid",
      label: "Uniform grid",
      description: "Even grid of square images",
      thumb: [[4, 4, 12, 11, "img"], [18, 4, 12, 11, "img"], [32, 4, 12, 11, "img"], [4, 17, 12, 11, "img"], [18, 17, 12, 11, "img"], [32, 17, 12, 11, "img"]],
    },
    {
      value: "collage",
      label: "Editorial collage",
      description: "Offset, magazine-style arrangement with generous space",
      thumb: [[4, 3, 18, 14, "img"], [28, 8, 14, 10, "img"], [8, 20, 10, 9, "img"], [22, 21, 22, 8, "img"]],
    },
    {
      value: "mosaic",
      label: "Mosaic",
      description: "Mixed tile sizes in a tight grid",
      thumb: [[4, 4, 20, 24, "img"], [26, 4, 8, 11, "img"], [36, 4, 8, 11, "img"], [26, 17, 18, 11, "img"]],
    },
    {
      value: "filmstrip",
      label: "Filmstrip",
      description: "Horizontal scrolling strip",
      thumb: [[4, 7, 13, 18, "img"], [19, 7, 13, 18, "img"], [34, 7, 14, 18, "img"]],
    },
  ],
  defaults: {
    variant: "mosaic",
    tone: "muted",
    spacing: "regular",
    anchor: "gallery",
    eyebrow: "Inside the bakery",
    title: "Mornings at The Daily Crumb",
    description: "Warm counters, floured hands and the quiet ritual of the first bake.",
    showCaptions: true,
    images: [
      { image: bakeryImages.counter, caption: "The morning counter" },
      { image: bakeryImages.slicedLoaf, caption: "Seeded rye" },
      { image: bakeryImages.meringuePie, caption: "Lemon meringue" },
      { image: bakeryImages.shop, caption: "Our corner shop" },
      { image: bakeryImages.berryCake, caption: "Celebration cakes" },
      { image: bakeryImages.basket, caption: "The bread basket" },
    ],
  },
  content: {
    eyebrow: text("Eyebrow"),
    title: text("Title"),
    description: textarea("Description"),
    images: list<GalleryItem>(
      "Images",
      { image: image(), caption: text("Caption") },
      { image: bakeryImages.tray, caption: "Fresh pastries" },
      (i) => i.caption,
    ),
    showCaptions: toggle("Show captions"),
  },
  style: ["showCaptions"],
  View: ImageGalleryView,
});
