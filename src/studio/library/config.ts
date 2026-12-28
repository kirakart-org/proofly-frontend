import type { Config, Data } from "@puckeditor/core";
import { siteRoot, type SiteRootProps } from "./root";
import { brandStory, type BrandStoryProps } from "./sections/brand-story";
import { contactSection, type ContactSectionProps } from "./sections/contact-section";
import { footer, type FooterProps } from "./sections/footer";
import { hero, type HeroProps } from "./sections/hero";
import { imageGallery, type ImageGalleryProps } from "./sections/image-gallery";
import { navbar, type NavbarProps } from "./sections/navbar";
import { productGrid, type ProductGridProps } from "./sections/product-grid";
import { testimonials, type TestimonialsProps } from "./sections/testimonials";
import type { RegisteredSection, SectionBase } from "./define-section";

export type StudioComponents = {
  Navbar: NavbarProps;
  Hero: HeroProps;
  ProductGrid: ProductGridProps;
  BrandStory: BrandStoryProps;
  ImageGallery: ImageGalleryProps;
  Testimonials: TestimonialsProps;
  ContactSection: ContactSectionProps;
  Footer: FooterProps;
};

export type SectionType = keyof StudioComponents;
export type StudioData = Data<StudioComponents, SiteRootProps>;
export type StudioConfig = Config<StudioComponents, SiteRootProps, "structure" | "content" | "conversion">;

export const sectionRegistry: { [K in SectionType]: RegisteredSection<StudioComponents[K]> } = {
  Navbar: navbar,
  Hero: hero,
  ProductGrid: productGrid,
  BrandStory: brandStory,
  ImageGallery: imageGallery,
  Testimonials: testimonials,
  ContactSection: contactSection,
  Footer: footer,
};

export const sectionTypes = Object.keys(sectionRegistry) as SectionType[];

export function getSection(type: string): RegisteredSection<SectionBase<string>> | undefined {
  return Object.prototype.hasOwnProperty.call(sectionRegistry, type)
    ? (sectionRegistry[type as SectionType] as unknown as RegisteredSection<SectionBase<string>>)
    : undefined;
}

export const studioConfig: StudioConfig = {
  categories: {
    structure: { title: "Structure", components: ["Navbar", "Hero", "Footer"], defaultExpanded: true },
    content: { title: "Content", components: ["ProductGrid", "BrandStory", "ImageGallery"], defaultExpanded: true },
    conversion: { title: "Trust & contact", components: ["Testimonials", "ContactSection"], defaultExpanded: true },
  },
  root: siteRoot,
  components: Object.fromEntries(
    sectionTypes.map((type) => [type, sectionRegistry[type].config]),
  ) as StudioConfig["components"],
};
