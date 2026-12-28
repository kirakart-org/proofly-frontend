import { ShoppingBag } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Button, Container, Media, Section, SectionHeading, type LinkValue } from "../../design/primitives";
import { bakeryImages } from "../../templates/images";
import { defineSection, type SectionBase, type SectionViewProps } from "../define-section";
import { image, link, list, radio, text, textarea } from "../fields";

type Product = { name: string; description: string; price: string; tag: string; image: string };

export type ProductGridVariant = "two-column" | "three-column" | "masonry" | "horizontal" | "cards" | "menu" | "featured";

export type ProductGridProps = SectionBase<ProductGridVariant> & {
  eyebrow: string;
  title: string;
  description: string;
  products: Product[];
  cta: LinkValue;
  columns: "2" | "3" | "4";
};

const columnClass = {
  "2": "@xl:grid-cols-2",
  "3": "@xl:grid-cols-2 @4xl:grid-cols-3",
  "4": "@xl:grid-cols-2 @5xl:grid-cols-4",
};

function ProductCard({ product, large }: { product: Product; large?: boolean }) {
  return (
    <article className={cn("group flex flex-col", large && "@xl:col-span-2 @4xl:row-span-2")}>
      <Media
        src={product.image}
        alt={product.name}
        zoom
        className={cn(large ? "aspect-[4/3] @4xl:aspect-auto @4xl:min-h-[420px] @4xl:flex-1" : "aspect-[4/3]")}
      >
        {product.tag && <span className="pl-tag absolute top-4 left-4">{product.tag}</span>}
      </Media>
      <div className="mt-5 flex items-baseline justify-between gap-4">
        <h3 className={cn("pl-display pl-h3", large && "text-[32px]!")}>{product.name}</h3>
        <span className="pl-accent shrink-0 text-[15px] font-semibold">{product.price}</span>
      </div>
      <p className="pl-muted mt-2 text-[15px] leading-relaxed">{product.description}</p>
    </article>
  );
}

const masonryRatios = ["aspect-[4/5]", "aspect-square", "aspect-[4/3]", "aspect-[3/4]", "aspect-[5/4]"];

function TwoColumnCard({ product, index }: { product: Product; index: number }) {
  return (
    <article className={cn("group", index % 2 === 1 && "@2xl:mt-16")}>
      <Media src={product.image} alt={product.name} zoom className="aspect-[5/4]">
        {product.tag && <span className="pl-tag absolute top-5 left-5">{product.tag}</span>}
      </Media>
      <div className="mt-5 flex items-start gap-4">
        <span className="pl-accent pt-1 text-[13px] font-semibold tabular-nums">{String(index + 1).padStart(2, "0")}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="pl-display text-[clamp(24px,2.6cqi,32px)]">{product.name}</h3>
            {product.price && <span className="pl-accent shrink-0 text-[15px] font-semibold">{product.price}</span>}
          </div>
          <p className="pl-muted mt-2 max-w-md text-[15px] leading-relaxed">{product.description}</p>
        </div>
      </div>
    </article>
  );
}

function HorizontalCard({ product, index }: { product: Product; index: number }) {
  return (
    <article className="pl-card grid overflow-hidden @2xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <Media
        src={product.image}
        alt={product.name}
        zoom
        className={cn("pl-media--flush aspect-[16/10] @2xl:aspect-auto @2xl:min-h-[260px]", index % 2 === 1 && "@2xl:order-2")}
      />
      <div className="flex flex-col justify-center p-6 @2xl:p-10">
        <div className="flex items-center gap-3">
          <span className="pl-muted text-[13px] font-semibold tabular-nums">{String(index + 1).padStart(2, "0")}</span>
          {product.tag && <span className="pl-eyebrow">{product.tag}</span>}
        </div>
        <h3 className="pl-display mt-3 text-[clamp(26px,3cqi,38px)]">{product.name}</h3>
        <p className="pl-muted mt-3 max-w-lg text-[16px] leading-relaxed">{product.description}</p>
        {product.price && <p className="pl-accent mt-6 text-[16px] font-semibold">{product.price}</p>}
      </div>
    </article>
  );
}

function MasonryCard({ product, index }: { product: Product; index: number }) {
  return (
    <article className="pl-card mb-5 break-inside-avoid overflow-hidden">
      <Media src={product.image} alt={product.name} zoom className={cn("pl-media--flush", masonryRatios[index % masonryRatios.length])}>
        {product.tag && <span className="pl-tag absolute top-4 left-4">{product.tag}</span>}
      </Media>
      <div className="p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="pl-display text-[22px]">{product.name}</h3>
          {product.price && <span className="pl-accent shrink-0 text-[14px] font-semibold">{product.price}</span>}
        </div>
        <p className="pl-muted mt-2 text-[14px] leading-relaxed">{product.description}</p>
      </div>
    </article>
  );
}

function ProductGridView(p: SectionViewProps<ProductGridProps>) {
  const products = p.products ?? [];
  return (
    <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
      <Container>
        <SectionHeading
          eyebrow={p.eyebrow}
          title={p.title}
          description={p.description}
          align={p.variant === "menu" ? "center" : "split"}
        />
        {p.variant === "two-column" ? (
          <div className="grid gap-x-10 gap-y-12 @2xl:grid-cols-2">
            {products.map((product, i) => <TwoColumnCard key={i} product={product} index={i} />)}
          </div>
        ) : p.variant === "three-column" ? (
          <div className="grid grid-cols-1 gap-5 @xl:grid-cols-2 @4xl:grid-cols-3 @4xl:gap-6">
            {products.map((product, i) => (
              <article key={i} className="pl-card flex flex-col overflow-hidden">
                <Media src={product.image} alt={product.name} zoom className="pl-media--flush aspect-[4/3]">
                  {product.tag && <span className="pl-tag absolute top-4 left-4">{product.tag}</span>}
                </Media>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="pl-display pl-h3">{product.name}</h3>
                  <p className="pl-muted mt-2 flex-1 text-[15px] leading-relaxed">{product.description}</p>
                  {product.price && (
                    <p className="pl-accent pl-border mt-5 border-t pt-4 text-[15px] font-semibold">{product.price}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : p.variant === "masonry" ? (
          <div className="columns-1 gap-5 @xl:columns-2 @4xl:columns-3">
            {products.map((product, i) => <MasonryCard key={i} product={product} index={i} />)}
          </div>
        ) : p.variant === "horizontal" ? (
          <div className="flex flex-col gap-5">
            {products.map((product, i) => <HorizontalCard key={i} product={product} index={i} />)}
          </div>
        ) : p.variant === "menu" ? (
          <ul className="mx-auto grid max-w-5xl gap-x-14 gap-y-2 @3xl:grid-cols-2">
            {products.map((product, i) => (
              <li key={i} className="pl-border flex items-center gap-5 border-b py-5">
                <Media src={product.image} alt={product.name} className="size-20 shrink-0 @2xl:size-24" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="pl-display text-[22px]">{product.name}</h3>
                    <span className="pl-accent shrink-0 text-[15px] font-semibold">{product.price}</span>
                  </div>
                  <p className="pl-muted mt-1 text-[14px] leading-relaxed">{product.description}</p>
                  {product.tag && (
                    <p className="pl-accent mt-2 text-[11px] font-semibold tracking-[0.14em] uppercase">{product.tag}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div
            className={cn(
              "grid grid-cols-1 gap-x-7 gap-y-11",
              p.variant === "featured" ? columnClass["3"] : columnClass[p.columns] ?? columnClass["3"],
            )}
          >
            {products.map((product, i) => (
              <ProductCard key={i} product={product} large={p.variant === "featured" && i === 0} />
            ))}
          </div>
        )}
        {p.cta?.label && (
          <div className="mt-14 flex justify-center">
            <Button link={p.cta} variant="ghost" arrow />
          </div>
        )}
      </Container>
    </Section>
  );
}

export const productGrid = defineSection<ProductGridProps>({
  label: "Product Grid",
  description: "Products, prices and imagery",
  icon: ShoppingBag,
  variants: [
    {
      value: "two-column",
      label: "2-column",
      description: "Large staggered cards in two columns",
      thumb: [[4, 4, 19, 16, "img"], [4, 22, 12, 2, "text"], [25, 8, 19, 16, "img"], [25, 26, 12, 2, "text"]],
    },
    {
      value: "three-column",
      label: "3-column",
      description: "Even three-column grid of product cards",
      thumb: [[4, 5, 12, 22, "box"], [18, 5, 12, 22, "box"], [32, 5, 12, 22, "box"], [4, 5, 12, 11, "img"], [18, 5, 12, 11, "img"], [32, 5, 12, 11, "img"], [6, 19, 8, 2, "text"], [20, 19, 8, 2, "text"], [34, 19, 8, 2, "text"]],
    },
    {
      value: "masonry",
      label: "Masonry",
      description: "Cards of varied heights in flowing columns",
      thumb: [[4, 3, 12, 14, "img"], [4, 19, 12, 10, "img"], [18, 3, 12, 9, "img"], [18, 14, 12, 15, "img"], [32, 3, 12, 12, "img"], [32, 17, 12, 12, "img"]],
    },
    {
      value: "horizontal",
      label: "Horizontal",
      description: "Wide cards with the image beside the details",
      thumb: [[4, 4, 40, 11, "box"], [4, 4, 16, 11, "img"], [23, 7, 14, 2, "text"], [4, 17, 40, 11, "box"], [28, 17, 16, 11, "img"], [7, 20, 14, 2, "text"]],
    },
    {
      value: "cards",
      label: "Custom grid",
      description: "Grid using the Columns setting in Style",
      thumb: [[4, 6, 9, 10, "img"], [14.3, 6, 9, 10, "img"], [24.6, 6, 9, 10, "img"], [35, 6, 9, 10, "img"], [4, 19, 7, 2, "text"], [14.3, 19, 7, 2, "text"], [24.6, 19, 7, 2, "text"], [35, 19, 7, 2, "text"]],
    },
    {
      value: "menu",
      label: "Menu",
      description: "Compact price list",
      thumb: [[4, 6, 6, 6, "img"], [12, 8, 10, 2, "text"], [26, 6, 6, 6, "img"], [34, 8, 10, 2, "text"], [4, 18, 6, 6, "img"], [12, 20, 10, 2, "text"], [26, 18, 6, 6, "img"], [34, 20, 10, 2, "text"]],
    },
    {
      value: "featured",
      label: "Featured",
      description: "Hero product first",
      thumb: [[4, 4, 26, 24, "img"], [32, 4, 12, 11, "img"], [32, 17, 12, 11, "img"]],
    },
  ],
  defaults: {
    variant: "three-column",
    tone: "muted",
    spacing: "regular",
    anchor: "menu",
    eyebrow: "From the oven",
    title: "This morning's bakes",
    description: "A rotating selection shaped by the season and finished by hand before sunrise.",
    columns: "3",
    products: [
      { name: "Country Sourdough", description: "Crackling crust, open crumb and a gentle tang from our 36-hour starter.", price: "$11", tag: "Signature", image: bakeryImages.sourdough },
      { name: "Butter Croissant", description: "Cultured butter folded through 27 delicate, shatteringly crisp layers.", price: "$5", tag: "Bestseller", image: bakeryImages.croissantDark },
      { name: "Cardamom Swirl", description: "Soft brioche rolled with freshly ground cardamom and brown sugar.", price: "$6", tag: "", image: bakeryImages.cinnamonRolls },
      { name: "Orchard Fruit Tart", description: "Vanilla bean custard in a buttery shell, crowned with seasonal fruit.", price: "$8", tag: "Seasonal", image: bakeryImages.fruitTarts },
      { name: "Dark Chocolate Cake", description: "Three layers of cocoa sponge with a silky 70% chocolate ganache.", price: "$48", tag: "", image: bakeryImages.chocolateCake },
      { name: "Brown Butter Cookie", description: "Crisp edges, a chewy centre and pools of dark chocolate.", price: "$4", tag: "", image: bakeryImages.cookies },
    ],
    cta: { label: "Pre-order for pickup", href: "#contact" },
  },
  content: {
    eyebrow: text("Eyebrow"),
    title: text("Title"),
    description: textarea("Description"),
    products: list<Product>(
      "Products",
      { name: text("Name"), description: textarea("Description"), price: text("Price"), tag: text("Tag"), image: image() },
      { name: "New product", description: "A short description of this product.", price: "$10", tag: "", image: bakeryImages.brioche },
      (i) => i.name,
    ),
    cta: link("Call to action"),
    columns: radio("Columns", [
      { value: "2", label: "2" },
      { value: "3", label: "3" },
      { value: "4", label: "4" },
    ]),
  },
  style: ["columns"],
  View: ProductGridView,
});
