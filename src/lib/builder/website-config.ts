import type { Business, Offering, Project, Testimonial } from "../../types";
import { isCurrencyCode } from "../currency";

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
  editorContent: WebsiteEditorContent | null;
  error: string;
};

export type WebsiteEditorContent = {
  business: Business;
  offerings: Offering[];
  projects: Project[];
  testimonials: Testimonial[];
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
    typeof business.isPublished === "boolean" &&
    (business.id === undefined || (typeof business.id === "number" && Number.isSafeInteger(business.id))) &&
    (business.logoUrl === undefined || typeof business.logoUrl === "string") &&
    (business.theme === undefined || typeof business.theme === "string") &&
    (business.socialLinks === undefined ||
      (typeof business.socialLinks === "object" &&
        business.socialLinks !== null &&
        !Array.isArray(business.socialLinks) &&
        Object.values(business.socialLinks).every((link) => typeof link === "string")))
  );
}

function isOffering(value: unknown): value is Offering {
  if (typeof value !== "object" || value === null) return false;
  const offering = value as Record<string, unknown>;
  return (
    typeof offering.id === "string" &&
    (offering.type === "Product" || offering.type === "Service") &&
    typeof offering.title === "string" &&
    typeof offering.description === "string" &&
    typeof offering.price === "string" &&
    typeof offering.image === "string" &&
    (offering.category === undefined || typeof offering.category === "string") &&
    (offering.currency === undefined || isCurrencyCode(offering.currency)) &&
    (offering.contactUrl === undefined || typeof offering.contactUrl === "string") &&
    (offering.isVisible === undefined || typeof offering.isVisible === "boolean") &&
    (offering.source === undefined || offering.source === "service")
  );
}

function isProject(value: unknown): value is Project {
  if (typeof value !== "object" || value === null) return false;
  const project = value as Record<string, unknown>;
  return (
    typeof project.id === "string" &&
    typeof project.title === "string" &&
    typeof project.category === "string" &&
    typeof project.caption === "string" &&
    typeof project.image === "string" &&
    (project.projectUrl === undefined || typeof project.projectUrl === "string") &&
    (project.isVisible === undefined || typeof project.isVisible === "boolean")
  );
}

function isTestimonial(value: unknown): value is Testimonial {
  if (typeof value !== "object" || value === null) return false;
  const testimonial = value as Record<string, unknown>;
  return (
    typeof testimonial.id === "string" &&
    typeof testimonial.name === "string" &&
    typeof testimonial.role === "string" &&
    typeof testimonial.rating === "number" &&
    Number.isFinite(testimonial.rating) &&
    typeof testimonial.review === "string" &&
    typeof testimonial.date === "string" &&
    (testimonial.photoUrl === undefined || typeof testimonial.photoUrl === "string") &&
    (testimonial.isVisible === undefined || typeof testimonial.isVisible === "boolean")
  );
}

function isWebsiteEditorContent(value: unknown): value is WebsiteEditorContent {
  if (typeof value !== "object" || value === null) return false;
  const content = value as Record<string, unknown>;
  return (
    isBusiness(content.business) &&
    Array.isArray(content.offerings) &&
    content.offerings.every(isOffering) &&
    Array.isArray(content.projects) &&
    content.projects.every(isProject) &&
    Array.isArray(content.testimonials) &&
    content.testimonials.every(isTestimonial)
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
    if (!raw) return { config: fallback, versions: [], editorContent: null, error: "" };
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
    if (saved.editorContent !== undefined && !isWebsiteEditorContent(saved.editorContent)) {
      throw new Error("The saved website content is incomplete or invalid.");
    }
    return {
      config: normalizeWebsiteConfig(saved.config),
      versions: saved.versions.map((version) => ({
        ...version,
        config: normalizeWebsiteConfig(version.config),
      })),
      editorContent: isWebsiteEditorContent(saved.editorContent) ? saved.editorContent : null,
      error: "",
    };
  } catch (error) {
    return {
      config: fallback,
      versions: [],
      editorContent: null,
      error: error instanceof Error ? error.message : "Could not read the saved website draft.",
    };
  }
}

export function saveWebsiteDraft(
  ownerId: string,
  config: WebsiteConfig,
  versions: WebsiteVersion[],
  editorContent?: WebsiteEditorContent,
) {
  window.localStorage.setItem(
    storageKey(ownerId),
    JSON.stringify({
      config,
      versions: versions.slice(0, 20),
      ...(editorContent ? { editorContent } : {}),
    }),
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
