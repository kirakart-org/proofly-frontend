import { createSection, normalizeStudioData } from "../data/document";
import { sectionTypes, type StudioData } from "../library/config";
import { defaultRootProps } from "../library/root";

export const dailyCrumbTemplate = {
  id: "daily-crumb",
  name: "The Daily Crumb",
  description: "The original sample bakery built from the default section content.",
  create(): StudioData {
    return normalizeStudioData({
      root: {
        props: {
          ...defaultRootProps,
          title: "The Daily Crumb",
          description: "Artisan sourdough, pastries and seasonal bakes in Brookhaven.",
        },
      },
      content: sectionTypes.map((type) =>
        createSection(type, { id: `${type}-daily-crumb`, ...(type === "ProductGrid" ? { variant: "cards" } : {}) }),
      ),
    });
  },
};

export const blankTemplate = {
  id: "blank",
  name: "Blank page",
  description: "Start from an empty canvas and drag in your own sections.",
  create(): StudioData {
    return normalizeStudioData({ root: { props: { ...defaultRootProps } }, content: [] });
  },
};
