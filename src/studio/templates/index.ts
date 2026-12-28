import { normalizeStudioData } from "../data/document";
import type { StudioData } from "../library/config";
import { blankTemplate, dailyCrumbTemplate } from "./daily-crumb";
import { artisanBakerySite, digitalAgencySite, photographerSite, type SiteConfig } from "./sites";

export type StudioTemplate = {
  id: string;
  name: string;
  description: string;
  create: () => StudioData;
};

function fromConfig(id: string, name: string, description: string, config: SiteConfig): StudioTemplate {
  return {
    id,
    name,
    description,
    create: () =>
      normalizeStudioData({
        root: config.root,
        content: config.content.map((section, i) => ({
          type: section.type,
          props: { ...section.props, id: `${section.type}-${id}-${i}` },
        })),
      }),
  };
}

export const artisanBakeryTemplate = fromConfig(
  "artisan-bakery",
  "Artisan bakery",
  "Hearth & Grain: warm editorial design with an asymmetric hero and a magazine-style collage.",
  artisanBakerySite,
);

export const photographerTemplate = fromConfig(
  "photographer",
  "Photographer",
  "Noa Varga: dark cinematic portfolio with a full-screen hero and masonry gallery.",
  photographerSite,
);

export const digitalAgencyTemplate = fromConfig(
  "digital-agency",
  "Digital agency",
  "Volt Studio: bold modern design with oversized type and vivid imagery.",
  digitalAgencySite,
);

export const studioTemplates: StudioTemplate[] = [
  artisanBakeryTemplate,
  photographerTemplate,
  digitalAgencyTemplate,
  dailyCrumbTemplate,
  blankTemplate,
];

export { blankTemplate, dailyCrumbTemplate };
