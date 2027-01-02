import type { Field } from "@puckeditor/core";
import { STUDIO_DOCUMENT_VERSION } from "../data/document";
import {
  corners,
  defaultTheme,
  densities,
  imageStyles,
  layoutWidths,
  palettes,
  typographies,
  type SiteTheme,
} from "../design/theme";
import { sectionRegistry, sectionTypes, type SectionType, type StudioComponents } from "../library/config";
import { spacingOptions, toneOptions } from "../library/define-section";
import { defaultRootProps, siteRoot, type SiteRootProps } from "../library/root";

/**
 * Versioned contract describing the StudioData the Puck editor accepts.
 * Everything is derived from the component registry; only the list of
 * required properties is declared here.
 */
export const COMPONENT_CONTRACT_VERSION = "1.0.0";

export type ContractPropertyType = "string" | "number" | "boolean" | "enum" | "object" | "array";
export type ContractFormat = "link" | "image" | "color" | "anchor" | "id";

export type ContractProperty = {
  type: ContractPropertyType;
  required: boolean;
  label?: string;
  format?: ContractFormat;
  options?: string[];
  min?: number;
  max?: number;
  maxItems?: number;
  properties?: Record<string, ContractProperty>;
  items?: ContractProperty;
  /** Neutral value used for generated documents. Never sample content. */
  empty: unknown;
};

export type ContractComponent = {
  name: SectionType;
  label: string;
  description: string;
  defaultVariant: string;
  defaultAnchor: string;
  variants: { id: string; label: string; description?: string }[];
  legacyVariants: Record<string, string>;
  properties: Record<string, ContractProperty>;
};

export type ComponentContract = {
  schema: "prooflynk-studio-contract";
  version: string;
  documentVersion: number;
  theme: Record<keyof SiteTheme, { options?: string[]; format?: ContractFormat; default: string }>;
  sectionBase: { tone: string[]; spacing: string[] };
  root: { properties: Record<string, ContractProperty> };
  components: Record<SectionType, ContractComponent>;
};

type AnyRecord = Record<string, any>;

const BASE_REQUIRED = ["id", "variant", "tone", "spacing", "anchor"];

/** Properties that must carry a non-empty value in a generated document. */
const REQUIRED: { [K in SectionType]: (keyof StudioComponents[K] & string)[] } = {
  Navbar: ["brand"],
  Hero: ["title"],
  ProductGrid: ["title", "products"],
  BrandStory: ["title", "body"],
  ImageGallery: ["title", "images"],
  Testimonials: ["title", "testimonials"],
  ContactSection: ["title"],
  Footer: ["brand"],
};

const REQUIRED_ITEMS: Partial<Record<SectionType, Record<string, string[]>>> = {
  Navbar: { links: ["label", "href"] },
  Hero: { highlights: ["value", "label"] },
  ProductGrid: { products: ["name"] },
  BrandStory: { values: ["title"] },
  ImageGallery: { images: ["image"] },
  Testimonials: { testimonials: ["quote", "name"] },
  Footer: { links: ["label", "href"], socials: ["label", "href"] },
};

const ROOT_REQUIRED: (keyof SiteRootProps)[] = [
  "title",
  "palette",
  "typography",
  "corners",
  "density",
  "imageStyle",
  "layoutWidth",
];

function enumOptions(field: Field | undefined): unknown[] | null {
  if (!field) return null;
  if (field.type === "select" || field.type === "radio") return field.options.map((o) => o.value);
  if (field.type === "custom" && Array.isArray(field.metadata?.options)) {
    return field.metadata.options.map((o: { value: unknown }) => o.value);
  }
  return null;
}

function describeProperty(name: string, field: Field | undefined, sample: unknown, required: boolean): ContractProperty {
  const base = { required, ...(field?.label ? { label: field.label } : {}) };
  const options = enumOptions(field);

  if (typeof sample === "boolean") return { type: "boolean", ...base, empty: false };
  if (options) return { type: "enum", ...base, options: options.map(String), empty: String(sample) };

  if (Array.isArray(sample)) {
    const arrayField = field?.type === "array" ? field : undefined;
    const template =
      (typeof arrayField?.defaultItemProps === "function" ? arrayField.defaultItemProps(0) : arrayField?.defaultItemProps) ??
      sample[0] ??
      {};
    const items = describeObject(template as AnyRecord, arrayField?.arrayFields as AnyRecord, []);
    return {
      type: "array",
      ...base,
      ...(arrayField?.max ? { maxItems: arrayField.max } : {}),
      items,
      empty: [],
    };
  }

  if (typeof sample === "object" && sample !== null) {
    const objectFields = field?.type === "object" ? (field.objectFields as AnyRecord) : undefined;
    const object = describeObject(sample as AnyRecord, objectFields, []);
    const keys = Object.keys(sample);
    const isLink = keys.length === 2 && keys.includes("label") && keys.includes("href");
    return { ...object, ...base, ...(isLink ? { format: "link" as const } : {}) };
  }

  if (typeof sample === "number") {
    const numberField = field?.type === "number" ? field : undefined;
    return {
      type: "number",
      ...base,
      ...(numberField?.min !== undefined ? { min: numberField.min } : {}),
      ...(numberField?.max !== undefined ? { max: numberField.max } : {}),
      empty: numberField?.min ?? 0,
    };
  }

  const kind = field?.type === "custom" ? field.metadata?.kind : undefined;
  const format: ContractFormat | undefined =
    kind === "image" ? "image" : kind === "color" ? "color" : name === "anchor" ? "anchor" : undefined;
  return { type: "string", ...base, ...(format ? { format } : {}), empty: "" };
}

function describeObject(sample: AnyRecord, fields: AnyRecord | undefined, required: string[]): ContractProperty {
  const properties: Record<string, ContractProperty> = {};
  const empty: AnyRecord = {};
  for (const key of Object.keys(sample)) {
    properties[key] = describeProperty(key, fields?.[key], sample[key], required.includes(key));
    empty[key] = properties[key].empty;
  }
  return { type: "object", required: true, properties, empty };
}

function describeComponent(type: SectionType): ContractComponent {
  const section = sectionRegistry[type];
  const fields = section.config.fields as AnyRecord;
  const defaults = section.defaults as AnyRecord;
  const required = new Set<string>([...BASE_REQUIRED, ...REQUIRED[type]]);

  const properties: Record<string, ContractProperty> = {
    id: { type: "string", required: true, format: "id", empty: "" },
  };
  for (const key of Object.keys(defaults)) {
    const property = describeProperty(key, fields[key], defaults[key], required.has(key));
    if (key === "anchor") property.empty = defaults.anchor;
    for (const itemKey of REQUIRED_ITEMS[type]?.[key] ?? []) {
      const item = property.items?.properties?.[itemKey];
      if (!item) throw new Error(`Contract: ${type}.${key} has no item property "${itemKey}"`);
      item.required = true;
    }
    properties[key] = property;
  }

  // Generated Studio documents enable the enquiry form by default.
  if (type === "ContactSection") {
    if (properties.showForm) properties.showForm.empty = true;
    if (properties.submitLabel) properties.submitLabel.empty = "Send Enquiry";
  }

  return {
    name: type,
    label: section.label,
    description: section.description,
    defaultVariant: defaults.variant,
    defaultAnchor: defaults.anchor,
    variants: section.variants.map((v) => ({
      id: v.value,
      label: v.label,
      ...(v.description ? { description: v.description } : {}),
    })),
    legacyVariants: { ...(section.legacyVariants ?? {}) } as Record<string, string>,
    properties,
  };
}

export function buildComponentContract(): ComponentContract {
  const rootFields = siteRoot.fields as AnyRecord;
  const rootProperties: Record<string, ContractProperty> = {};
  for (const key of Object.keys(defaultRootProps) as (keyof SiteRootProps)[]) {
    rootProperties[key] = describeProperty(key, rootFields[key], defaultRootProps[key], ROOT_REQUIRED.includes(key));
  }

  return {
    schema: "prooflynk-studio-contract",
    version: COMPONENT_CONTRACT_VERSION,
    documentVersion: STUDIO_DOCUMENT_VERSION,
    theme: {
      palette: { options: Object.keys(palettes), default: defaultTheme.palette },
      accent: { format: "color", default: defaultTheme.accent },
      typography: { options: Object.keys(typographies), default: defaultTheme.typography },
      corners: { options: Object.keys(corners), default: defaultTheme.corners },
      density: { options: Object.keys(densities), default: defaultTheme.density },
      imageStyle: { options: Object.keys(imageStyles), default: defaultTheme.imageStyle },
      layoutWidth: { options: Object.keys(layoutWidths), default: defaultTheme.layoutWidth },
    },
    sectionBase: {
      tone: toneOptions.map((o) => o.value),
      spacing: spacingOptions.map((o) => o.value),
    },
    root: { properties: rootProperties },
    components: Object.fromEntries(sectionTypes.map((t) => [t, describeComponent(t)])) as Record<SectionType, ContractComponent>,
  };
}
