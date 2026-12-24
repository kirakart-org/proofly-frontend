import type { Business, Offering, Project, Testimonial } from "../../types";
import { isCurrencyCode } from "../currency";
import type { WebsiteConfig, WebsiteSection, WebsiteSectionId } from "./website-config";

export type EditorWebsiteSnapshot = {
  business: Business;
  config: WebsiteConfig;
  offerings: Offering[];
  projects: Project[];
  testimonials: Testimonial[];
};

export type AIWebsiteMapSuccess = {
  ok: true;
  draft: EditorWebsiteSnapshot;
  warnings: string[];
};

export type AIWebsiteMapFailure = {
  ok: false;
  errors: string[];
  warnings: string[];
};

export type AIWebsiteMapResult = AIWebsiteMapSuccess | AIWebsiteMapFailure;

export type AIWebsiteEditor = {
  current: EditorWebsiteSnapshot;
  apply: (draft: EditorWebsiteSnapshot) => void;
  onError: (errors: string[]) => void;
  onWarnings?: (warnings: string[]) => void;
};

type AISectionDraft = {
  business: Business;
  offerings: Offering[];
  projects: Project[];
  testimonials: Testimonial[];
  warnings: string[];
  heroDescription: string;
  aboutDescription: string;
  offeringsProvided: boolean;
  portfolioProvided: boolean;
  testimonialsProvided: boolean;
};

export type AISectionMapper = {
  editorId: WebsiteSectionId;
  apply: (section: Record<string, unknown>, draft: AISectionDraft) => void;
};

const EDITOR_SECTION_ORDER: WebsiteSectionId[] = [
  "hero",
  "about",
  "offerings",
  "portfolio",
  "testimonials",
  "contact",
];

const NAMED_COLORS: Record<string, string> = {
  violet: "#6c5ce7",
  forest: "#2f765c",
  ocean: "#2876a8",
  rose: "#ba5575",
  amber: "#a76b21",
};

const FONT_STYLES: Record<string, WebsiteConfig["font"]> = {
  modern: "sans",
  sans: "sans",
  "sans-serif": "sans",
  clean: "sans",
  classic: "serif",
  serif: "serif",
  elegant: "serif",
  system: "system",
};

const VISUAL_STYLES: Record<string, WebsiteConfig["style"]> = {
  minimal: "minimal",
  simple: "minimal",
  bold: "bold",
  "soft-gradient": "soft-gradient",
  soft: "soft-gradient",
  gradient: "soft-gradient",
};

const HERO_ACTIONS = new Set([
  "scroll_to_services",
  "scroll_to_about",
  "scroll_to_testimonials",
  "scroll_to_contact",
]);

const HEX_COLOR = /^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const EMAIL_VALUE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function stableItemId(kind: "service" | "product" | "portfolio" | "testimonial", index: number, label: string) {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `ai-${kind}-${index + 1}${slug ? `-${slug}` : ""}`;
}

function normalizePrimaryColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const token = value.trim().toLowerCase();
  if (!token) return null;
  if (NAMED_COLORS[token]) return NAMED_COLORS[token];
  if (!HEX_COLOR.test(token)) return null;
  const hex = token.startsWith("#") ? token.slice(1) : token;
  const expanded = hex.length === 3 ? hex.split("").map((character) => character + character).join("") : hex;
  return `#${expanded}`;
}

function readPrice(value: unknown): { price: string; invalid: boolean } {
  if (value === undefined || value === null || value === "") return { price: "", invalid: false };
  if (typeof value === "number" && Number.isFinite(value)) return { price: String(value), invalid: false };
  if (typeof value === "string") return { price: value.trim(), invalid: false };
  return { price: "", invalid: true };
}

function readRating(value: unknown): { rating: number; invalid: boolean } {
  if (value === undefined || value === null || value === "") return { rating: 5, invalid: false };
  const rating = typeof value === "number" ? value : typeof value === "string" ? Number(value.trim()) : Number.NaN;
  if (!Number.isFinite(rating)) return { rating: 5, invalid: true };
  const rounded = Math.round(rating);
  if (rounded < 1 || rounded > 5) return { rating: Math.min(5, Math.max(1, rounded)), invalid: true };
  return { rating: rounded, invalid: false };
}

function readImage(value: unknown): string {
  const image = readString(value);
  return /^https?:\/\//i.test(image) ? image : "";
}

function applyHero(section: Record<string, unknown>, draft: AISectionDraft) {
  const heading = readString(section.headline) || readString(section.heading);
  if (heading) draft.business.tagline = heading;
  const description = readString(section.description);
  if (description) draft.heroDescription = description;

  if (section.eyebrow !== undefined && !draft.business.category) {
    draft.business.category = readString(section.eyebrow);
  }
  if (isRecord(section.content)) {
    const logo = readImage(section.content.logo_url);
    const cover = readImage(section.content.cover_url);
    if (logo) draft.business.logoUrl = logo;
    if (cover) draft.business.coverImage = cover;
  }

  const cta = section.primary_cta ?? section.cta;
  if (cta === undefined || cta === null) return;
  if (!isRecord(cta)) {
    draft.warnings.push("Hero call to action was ignored because it is not an object.");
    return;
  }
  if (cta.label !== undefined && !readString(cta.label)) {
    draft.warnings.push("Hero call to action is missing a label.");
  }
  const action = readString(cta.action);
  if (cta.action !== undefined && !action) {
    draft.warnings.push("Hero call to action is missing an action.");
  } else if (action && action !== "scroll" && !HERO_ACTIONS.has(action)) {
    draft.warnings.push(`Hero call to action "${action}" is not supported. The existing hero buttons were kept.`);
  }
}

function applyAbout(section: Record<string, unknown>, draft: AISectionDraft) {
  const description = readString(section.description);
  if (description) draft.aboutDescription = description;
}

function applyOfferings(section: Record<string, unknown>, draft: AISectionDraft, type: Offering["type"]) {
  if (!draft.offeringsProvided) draft.offerings = [];
  draft.offeringsProvided = true;
  if (section.items === undefined) {
    return;
  }
  if (!Array.isArray(section.items)) {
    draft.warnings.push("Offering items must be an array. No items were added.");
    return;
  }

  section.items.forEach((item, index) => {
    const label = `${type === "Service" ? "Services" : "Products"} item ${index + 1}`;
    if (!isRecord(item)) {
      draft.warnings.push(`Skipped ${label} because it is not an object.`);
      return;
    }
    const title = readString(item.title) || readString(item.name) || readString(item.heading);
    if (!title) {
      draft.warnings.push(`Skipped ${label} because it has no title.`);
      return;
    }
    const price = readPrice(item.price);
    if (price.invalid) draft.warnings.push(`${label} has an invalid price. The price was left blank.`);
    const imageValue = item.image ?? item.image_url;
    const image = readImage(imageValue);
    if (readString(imageValue) && !image) {
      draft.warnings.push(`${label} has an image that is not an http(s) URL. The image was left blank.`);
    }
    const currency = isCurrencyCode(item.currency) ? item.currency : undefined;
    if (item.currency !== undefined && item.currency !== null && item.currency !== "" && !currency) {
      draft.warnings.push(`${label} has an unsupported currency. The default currency will be used.`);
    }
    const id = typeof item.id === "number" && Number.isSafeInteger(item.id) && item.id > 0
      ? String(item.id)
      : typeof item.id === "string" && item.id.trim()
        ? item.id.trim()
        : stableItemId(type === "Product" ? "product" : "service", index, title);
    draft.offerings.push({
      id,
      type,
      title,
      description: readString(item.description) || readString(item.summary) || readString(item.text),
      price: price.price,
      image,
      category: readString(item.category) || undefined,
      ...(currency ? { currency } : {}),
      isVisible: true,
      ...(type === "Service" ? { source: "service" as const } : {}),
    });
  });
}

function applyProducts(section: Record<string, unknown>, draft: AISectionDraft) {
  applyOfferings(section, draft, "Product");
}

function applyServices(section: Record<string, unknown>, draft: AISectionDraft) {
  applyOfferings(section, draft, "Service");
}

function applyPortfolio(section: Record<string, unknown>, draft: AISectionDraft) {
  if (!draft.portfolioProvided) draft.projects = [];
  draft.portfolioProvided = true;
  if (section.items === undefined) return;
  if (!Array.isArray(section.items)) {
    draft.warnings.push("Portfolio items must be an array. No items were added.");
    return;
  }
  section.items.forEach((item, index) => {
    if (!isRecord(item)) {
      draft.warnings.push(`Skipped Portfolio item ${index + 1} because it is not an object.`);
      return;
    }
    const title = readString(item.title) || readString(item.name);
    if (!title) {
      draft.warnings.push(`Skipped Portfolio item ${index + 1} because it has no title.`);
      return;
    }
    const id = typeof item.id === "number" && Number.isSafeInteger(item.id) && item.id > 0
      ? String(item.id)
      : typeof item.id === "string" && item.id.trim()
        ? item.id.trim()
        : stableItemId("portfolio", index, title);
    draft.projects.push({
      id,
      title,
      category: readString(item.category),
      caption: readString(item.description) || readString(item.caption),
      image: readImage(item.image ?? item.image_url),
      ...(readString(item.project_url) ? { projectUrl: readString(item.project_url) } : {}),
      isVisible: true,
    });
  });
}

function applyTestimonials(section: Record<string, unknown>, draft: AISectionDraft) {
  draft.testimonialsProvided = true;
  if (section.items === undefined) {
    draft.warnings.push("Testimonials section is missing items. No testimonials were added.");
    draft.testimonials = [];
    return;
  }
  if (!Array.isArray(section.items)) {
    draft.warnings.push("Testimonials items must be an array. No testimonials were added.");
    draft.testimonials = [];
    return;
  }

  const testimonials: Testimonial[] = [];
  section.items.forEach((item, index) => {
    const label = `Testimonial ${index + 1}`;
    if (!isRecord(item)) {
      draft.warnings.push(`Skipped ${label} because it is not an object.`);
      return;
    }
    const name = readString(item.name) || readString(item.author) || readString(item.customer_name) || "Customer";
    if (!readString(item.name) && !readString(item.author) && !readString(item.customer_name)) {
      draft.warnings.push(`${label} is missing a name. Used "Customer".`);
    }
    const review = readString(item.review) || readString(item.quote) || readString(item.text) || readString(item.feedback) || readString(item.description);
    const rating = readRating(item.rating);
    if (rating.invalid) draft.warnings.push(`${label} has an invalid rating. Used ${rating.rating}.`);
    const photoValue = item.photoUrl ?? item.photo_url ?? item.photo ?? item.image;
    const photoUrl = readImage(photoValue);
    if (readString(photoValue) && !photoUrl) {
      draft.warnings.push(`${label} has a photo that is not an http(s) URL. The photo was left blank.`);
    }
    testimonials.push({
      id: stableItemId("testimonial", index, name),
      name,
      role: readString(item.role) || readString(item.title),
      rating: rating.rating,
      review,
      date: "",
      photoUrl,
      isVisible: true,
    });
  });
  draft.testimonials = testimonials;
}

function assignContact(kind: string, value: string, draft: AISectionDraft, label: string) {
  const normalized = kind.toLowerCase();
  if (!value) {
    draft.warnings.push(`${label} is missing a value.`);
    return;
  }
  if (normalized.includes("email") || normalized === "mail") {
    draft.business.email = value;
    return;
  }
  if (normalized.includes("phone") || normalized.includes("tel") || normalized.includes("mobile") || normalized.includes("whatsapp")) {
    draft.business.phone = value;
    return;
  }
  if (normalized.includes("address") || normalized.includes("location") || normalized.includes("city")) {
    draft.business.location = value;
    return;
  }
  if (EMAIL_VALUE.test(value)) {
    draft.business.email = value;
    return;
  }
  draft.warnings.push(`${label} uses unsupported contact type "${kind || "unknown"}".`);
}

function applyDirectContact(record: Record<string, unknown>, draft: AISectionDraft) {
  const email = readString(record.email);
  const phone = readString(record.phone);
  const address = readString(record.address) || readString(record.location);
  if (email) draft.business.email = email;
  if (phone) draft.business.phone = phone;
  if (address) draft.business.location = address;
  return Boolean(email || phone || address);
}

function applyContactItem(item: Record<string, unknown>, draft: AISectionDraft, label: string) {
  if (applyDirectContact(item, draft)) return;
  const kind = readString(item.type) || readString(item.label) || readString(item.kind);
  const value = readString(item.value) || readString(item.text);
  if (!kind && !value) return;
  assignContact(kind, value, draft, label);
}

function applyContact(section: Record<string, unknown>, draft: AISectionDraft) {
  applyDirectContact(section, draft);
  const items = section.contact_items ?? section.items;
  if (items === undefined || items === null) return;
  if (!Array.isArray(items)) {
    draft.warnings.push("Contact items must be an array.");
    return;
  }
  items.forEach((item, index) => {
    const label = `Contact item ${index + 1}`;
    if (typeof item === "string") {
      assignContact("", item.trim(), draft, label);
      return;
    }
    if (!isRecord(item)) {
      draft.warnings.push(`Skipped ${label} because it is not an object.`);
      return;
    }
    applyContactItem(item, draft, label);
  });
}

export const aiSectionRegistry: Record<string, AISectionMapper> = {
  hero: { editorId: "hero", apply: applyHero },
  about: { editorId: "about", apply: applyAbout },
  about_us: { editorId: "about", apply: applyAbout },
  services: { editorId: "offerings", apply: applyServices },
  service: { editorId: "offerings", apply: applyServices },
  products: { editorId: "offerings", apply: applyProducts },
  product: { editorId: "offerings", apply: applyProducts },
  product_catalog: { editorId: "offerings", apply: applyProducts },
  portfolio: { editorId: "portfolio", apply: applyPortfolio },
  testimonials: { editorId: "testimonials", apply: applyTestimonials },
  testimonial: { editorId: "testimonials", apply: applyTestimonials },
  contact: { editorId: "contact", apply: applyContact },
};

export function registerAISectionMapper(aiType: string, mapper: AISectionMapper) {
  const key = aiType.trim().toLowerCase();
  if (!key) throw new Error("A section type is required.");
  if (!EDITOR_SECTION_ORDER.includes(mapper.editorId)) {
    throw new Error(`"${mapper.editorId}" is not an editor section.`);
  }
  aiSectionRegistry[key] = mapper;
}

function parseInput(input: unknown): { value: unknown } | { error: string } {
  if (typeof input !== "string") return { value: input };
  const source = input.trim();
  if (!source) return { error: "Invalid JSON. The website data could not be parsed." };
  try {
    return { value: JSON.parse(source) };
  } catch {
    return { error: "Invalid JSON. The website data could not be parsed." };
  }
}

function mapTheme(theme: unknown, config: WebsiteConfig, warnings: string[]) {
  let accentColor = config.accentColor;
  let style = config.style;
  let font = config.font;
  if (theme === undefined) return { accentColor, style, font };
  if (!isRecord(theme)) {
    warnings.push("Theme was ignored because it is not an object. The current theme was kept.");
    return { accentColor, style, font };
  }

  if (theme.primary_color !== undefined) {
    const color = normalizePrimaryColor(theme.primary_color);
    if (color) accentColor = color;
    else warnings.push("Primary color is invalid. The current accent color was kept.");
  }
  if (theme.font_style !== undefined) {
    const fontStyle = FONT_STYLES[readString(theme.font_style).toLowerCase()];
    if (fontStyle) font = fontStyle;
    else warnings.push("Font style is invalid. The current typeface was kept.");
  }
  if (theme.visual_style !== undefined) {
    const visualStyle = VISUAL_STYLES[readString(theme.visual_style).toLowerCase()];
    if (visualStyle) style = visualStyle;
    else warnings.push("Visual style is invalid. The current visual style was kept.");
  }
  return { accentColor, style, font };
}

function combineDescriptions(heroDescription: string, aboutDescription: string, fallback: string) {
  if (heroDescription && aboutDescription && heroDescription !== aboutDescription) {
    return `${heroDescription}\n\n${aboutDescription}`;
  }
  return aboutDescription || heroDescription || fallback;
}

function failure(errors: string[]): AIWebsiteMapFailure {
  return { ok: false, errors, warnings: [] };
}

export function mapAIWebsiteToEditor(
  aiWebsiteJson: unknown,
  current: EditorWebsiteSnapshot,
): AIWebsiteMapResult {
  const parsed = parseInput(aiWebsiteJson);
  if ("error" in parsed) return failure([parsed.error]);
  if (!isRecord(parsed.value)) {
    return failure(["The AI response must be a JSON object with a website property."]);
  }
  let website: Record<string, unknown>;
  if ("website" in parsed.value) {
    if (!isRecord(parsed.value.website)) return failure(["Missing website object."]);
    website = parsed.value.website;
  } else if (Array.isArray(parsed.value.sections)) {
    website = parsed.value;
  } else {
    return failure(["Missing website object."]);
  }

  const websiteType = website.type ?? website.website_type;
  const errors: string[] = [];
  if (websiteType !== undefined && websiteType !== "single_page") {
    const received = typeof websiteType === "string" ? `"${websiteType}"` : "an unsupported value";
    errors.push(`Only single-page websites can be loaded. Received type ${received}.`);
  }
  if (!("sections" in website)) errors.push("Missing sections.");
  else if (!Array.isArray(website.sections)) errors.push("Website sections must be an array.");
  if (errors.length > 0) return failure(errors);

  const warnings: string[] = [];
  if (websiteType === undefined) {
    warnings.push("Website type was missing. Loaded it as a single-page website.");
  }

  const business: Business = {
    ...current.business,
    socialLinks: { ...(current.business.socialLinks ?? {}) },
    isPublished: false,
  };
  if (website.business_name !== undefined && typeof website.business_name !== "string") {
    warnings.push("Business name must be text. The current name was kept.");
  } else {
    const businessName = readString(website.business_name);
    if (businessName) business.name = businessName;
    else if (website.business_name !== undefined) warnings.push("Business name is empty. The current name was kept.");
  }
  if (website.tagline !== undefined && typeof website.tagline !== "string") {
    warnings.push("Tagline must be text. The current tagline was kept.");
  } else if (readString(website.tagline)) {
    business.tagline = readString(website.tagline);
  }

  const theme = mapTheme(website.theme, current.config, warnings);
  const draft: AISectionDraft = {
    business,
    offerings: current.offerings.slice(),
    projects: current.projects.slice(),
    testimonials: current.testimonials.slice(),
    warnings,
    heroDescription: "",
    aboutDescription: "",
    offeringsProvided: false,
    portfolioProvided: false,
    testimonialsProvided: false,
  };

  const sections: WebsiteSection[] = [];
  const seen = new Set<WebsiteSectionId>();
  const aiSections = website.sections as unknown[];
  if (aiSections.length === 0) warnings.push("Website has no sections.");

  aiSections.forEach((section, index) => {
    const position = `Section ${index + 1}`;
    if (!isRecord(section)) {
      warnings.push(`Skipped ${position} because it is not an object.`);
      return;
    }
    const type = readString(section.type).toLowerCase();
    if (!type) {
      warnings.push(`Skipped ${position} because it has no type.`);
      return;
    }
    const mapper = aiSectionRegistry[type];
    if (!mapper) {
      warnings.push(`Skipped unsupported section type "${type}".`);
      return;
    }
    if (seen.has(mapper.editorId)) {
      if (mapper.editorId === "offerings") {
        mapper.apply(section, draft);
        const existing = sections.find((item) => item.id === mapper.editorId);
        if (existing && section.visible !== false) existing.enabled = true;
        return;
      }
      warnings.push(`Duplicate ${type} section was ignored.`);
      return;
    }
    seen.add(mapper.editorId);
    mapper.apply(section, draft);
    sections.push({ id: mapper.editorId, enabled: section.visible !== false });
  });

  for (const id of EDITOR_SECTION_ORDER) {
    if (!seen.has(id)) sections.push({ id, enabled: false });
  }

  if (!draft.offeringsProvided) draft.offerings = current.offerings.slice();
  if (!draft.portfolioProvided) draft.projects = current.projects.slice();
  if (!draft.testimonialsProvided) draft.testimonials = current.testimonials.slice();
  draft.business.bio = combineDescriptions(draft.heroDescription, draft.aboutDescription, current.business.bio);
  if (readString(website.tagline)) draft.business.tagline = readString(website.tagline);
  draft.business.theme = `${theme.accentColor} ${theme.style}`;
  if (website.seo_title !== undefined && typeof website.seo_title !== "string") {
    warnings.push("SEO title must be text. Used the business name instead.");
  }
  if (website.seo_description !== undefined && typeof website.seo_description !== "string") {
    warnings.push("SEO description must be text. Used the generated business description instead.");
  }

  return {
    ok: true,
    warnings: draft.warnings,
    draft: {
      business: draft.business,
      offerings: draft.offerings,
      projects: draft.projects,
      testimonials: draft.testimonials,
      config: {
        ...current.config,
        sections,
        accentColor: theme.accentColor,
        style: theme.style,
        font: theme.font,
        seoTitle: readString(website.seo_title) || draft.business.name || current.config.seoTitle,
        seoDescription: readString(website.seo_description) || draft.business.bio.slice(0, 160) || current.config.seoDescription,
      },
    },
  };
}

export function loadAIWebsiteIntoEditor(aiWebsiteJson: unknown, editor: AIWebsiteEditor): boolean {
  const result = mapAIWebsiteToEditor(aiWebsiteJson, editor.current);
  if (!result.ok) {
    editor.onError(result.errors);
    return false;
  }
  editor.apply(result.draft);
  if (result.warnings.length > 0) editor.onWarnings?.(result.warnings);
  return true;
}
