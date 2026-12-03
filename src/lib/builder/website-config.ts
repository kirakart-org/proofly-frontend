import type { Business, Offering, Project, Testimonial } from "../../types";

export type WebsiteSectionId =
  | "hero"
  | "about"
  | "offerings"
  | "portfolio"
  | "testimonials"
  | "contact";

export type WebsiteSection = {
  id: WebsiteSectionId;
  enabled: boolean;
};

export type WebsiteConfig = {
  sections: WebsiteSection[];
  accentColor: string;
  cornerRadius?: number;
  style: "minimal" | "soft-gradient" | "bold";
  font: "sans" | "serif" | "system";
  seoTitle: string;
  seoDescription: string;
  customDomain: string;
};

export type WebsiteVersion = {
  id: string;
  label: string;
  createdAt: string;
  config: WebsiteConfig;
  business: Business;
};

export type WebsiteDraftState = {
  config: WebsiteConfig;
  versions: WebsiteVersion[];
  error: string;
};

const SECTION_ORDER: WebsiteSectionId[] = [
  "hero",
  "about",
  "offerings",
  "portfolio",
  "testimonials",
  "contact",
];

function getBrandColor(theme: string, fallback: string) {
  const rawHex = theme.match(/#[0-9a-f]{3}(?:[0-9a-f]{3})?/i)?.[0];
  if (rawHex) return rawHex;
  const palette: Record<string, string> = {
    violet: "#6c5ce7",
    forest: "#2f765c",
    ocean: "#2876a8",
    rose: "#ba5575",
    amber: "#a76b21",
  };
  const token = theme.toLowerCase().split(/[\s,:|/]+/).find((item) => item in palette);
  return token ? palette[token] : fallback;
}

export function createWebsiteConfig(
  business: Business,
  offerings: Offering[],
  projects: Project[],
  testimonials: Testimonial[],
): WebsiteConfig {
  const category = business.category.toLowerCase();
  const isFood = /restaurant|food|cafe|bakery|catering/.test(category);
  const isCreative = /photo|design|art|creative|fashion/.test(category);

  return {
    sections: SECTION_ORDER.map((id) => ({
      id,
      enabled:
        id === "hero" ||
        id === "about" ||
        id === "contact" ||
        (id === "offerings" && offerings.length > 0) ||
        (id === "portfolio" && projects.length > 0) ||
        (id === "testimonials" && testimonials.length > 0),
    })),
    accentColor: getBrandColor(
      business.theme ?? "",
      isFood ? "#a76b21" : isCreative ? "#2876a8" : "#6c5ce7",
    ),
    cornerRadius: 16,
    style: isCreative ? "minimal" : isFood ? "bold" : "soft-gradient",
    font: isCreative ? "serif" : "sans",
    seoTitle: business.name,
    seoDescription: business.bio.slice(0, 160),
    customDomain: "",
  };
}

function isWebsiteConfig(value: unknown): value is WebsiteConfig {
  if (typeof value !== "object" || value === null) return false;
  const config = value as Record<string, unknown>;
  const validSections =
    Array.isArray(config.sections) &&
    config.sections.every((section: unknown) => {
      if (typeof section !== "object" || section === null) return false;
      const item = section as Record<string, unknown>;
      return (
        SECTION_ORDER.includes(item.id as WebsiteSectionId) &&
        typeof item.enabled === "boolean"
      );
    });

  return (
    validSections &&
    typeof config.accentColor === "string" &&
    /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(config.accentColor) &&
    (config.cornerRadius === undefined ||
      (typeof config.cornerRadius === "number" &&
        Number.isFinite(config.cornerRadius) &&
        config.cornerRadius >= 0 &&
        config.cornerRadius <= 32)) &&
    (config.style === "minimal" ||
      config.style === "soft-gradient" ||
      config.style === "bold") &&
    (config.font === "sans" || config.font === "serif" || config.font === "system") &&
    typeof config.seoTitle === "string" &&
    typeof config.seoDescription === "string" &&
    typeof config.customDomain === "string"
  );
}

function isBusiness(value: unknown): value is Business {
  if (typeof value !== "object" || value === null) return false;
  const business = value as Record<string, unknown>;
  return (
    typeof business.name === "string" &&
    typeof business.slug === "string" &&
    typeof business.tagline === "string" &&
    typeof business.bio === "string" &&
    typeof business.category === "string" &&
    typeof business.location === "string" &&
    typeof business.email === "string" &&
    typeof business.phone === "string" &&
    typeof business.instagram === "string" &&
    typeof business.coverImage === "string" &&
    typeof business.isPublished === "boolean"
  );
}

function isWebsiteVersion(value: unknown): value is WebsiteVersion {
  if (typeof value !== "object" || value === null) return false;
  const version = value as Record<string, unknown>;
  return (
    typeof version.id === "string" &&
    typeof version.label === "string" &&
    typeof version.createdAt === "string" &&
    isWebsiteConfig(version.config) &&
    isBusiness(version.business)
  );
}

function storageKey(ownerId: string) {
  return `prooflynk:website-builder:${encodeURIComponent(ownerId)}`;
}

function normalizeWebsiteConfig(config: WebsiteConfig): WebsiteConfig {
  return { ...config, cornerRadius: config.cornerRadius ?? 16 };
}

export function loadWebsiteDraft(
  ownerId: string,
  fallback: WebsiteConfig,
): WebsiteDraftState {
  try {
    const raw = window.localStorage.getItem(storageKey(ownerId));
    if (!raw) return { config: fallback, versions: [], error: "" };
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) {
      throw new Error("The saved website draft has an invalid format.");
    }
    const saved = value as Record<string, unknown>;
    if (!isWebsiteConfig(saved.config)) {
      throw new Error("The saved website design is incomplete or invalid.");
    }
    if (!Array.isArray(saved.versions) || !saved.versions.every(isWebsiteVersion)) {
      throw new Error("The saved website history is incomplete or invalid.");
    }
    return {
      config: normalizeWebsiteConfig(saved.config),
      versions: saved.versions.map((version) => ({
        ...version,
        config: normalizeWebsiteConfig(version.config),
      })),
      error: "",
    };
  } catch (error) {
    return {
      config: fallback,
      versions: [],
      error: error instanceof Error ? error.message : "Could not read the saved website draft.",
    };
  }
}

export function saveWebsiteDraft(
  ownerId: string,
  config: WebsiteConfig,
  versions: WebsiteVersion[],
) {
  window.localStorage.setItem(
    storageKey(ownerId),
    JSON.stringify({ config, versions: versions.slice(0, 20) }),
  );
}

export function generateWebsiteConfig(
  business: Business,
  offerings: Offering[],
  projects: Project[],
  testimonials: Testimonial[],
): WebsiteConfig {
  return createWebsiteConfig(business, offerings, projects, testimonials);
}
