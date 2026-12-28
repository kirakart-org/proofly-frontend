import type { Field } from "@puckeditor/core";
import { createId } from "../../lib/utils";
import { getSection, sectionRegistry, sectionTypes, type SectionType, type StudioData } from "../library/config";
import { defaultRootProps, siteRoot, type SiteRootProps } from "../library/root";

export const STUDIO_DOCUMENT_VERSION = 1;

export type StudioDocument = {
  version: typeof STUDIO_DOCUMENT_VERSION;
  id: string;
  updatedAt: string;
  data: StudioData;
};

/** Loose shape accepted from templates, imports or an AI generator. */
export type StudioDataInput = {
  root?: { props?: Partial<SiteRootProps> };
  content?: { type: string; props?: Record<string, unknown> }[];
};

type AnyRecord = Record<string, any>;

const isRecord = (v: unknown): v is AnyRecord => typeof v === "object" && v !== null && !Array.isArray(v);

function allowedValues(field: Field | undefined): unknown[] | null {
  if (!field) return null;
  if (field.type === "select" || field.type === "radio") return field.options.map((o) => o.value);
  if (field.type === "custom" && Array.isArray(field.metadata?.options)) {
    return field.metadata.options.map((o: { value: unknown }) => o.value);
  }
  return null;
}

function normalizeValue(field: Field | undefined, fallback: unknown, value: unknown): unknown {
  if (value === undefined || value === null) return structuredClone(fallback);
  const allowed = allowedValues(field);
  if (allowed) return allowed.includes(value) ? value : structuredClone(fallback);

  if (Array.isArray(fallback)) {
    if (!Array.isArray(value)) return structuredClone(fallback);
    const arrayField = field?.type === "array" ? field : undefined;
    const template =
      (typeof arrayField?.defaultItemProps === "function" ? arrayField.defaultItemProps(0) : arrayField?.defaultItemProps) ??
      fallback[0] ??
      {};
    const items = value.filter(isRecord).map((item) => normalizeObject(template, arrayField?.arrayFields as AnyRecord, item));
    return arrayField?.max ? items.slice(0, arrayField.max) : items;
  }
  if (isRecord(fallback)) {
    if (!isRecord(value)) return structuredClone(fallback);
    const objectFields = field?.type === "object" ? (field.objectFields as AnyRecord) : undefined;
    return normalizeObject(fallback, objectFields, value);
  }
  if (typeof fallback === "number") {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }
  if (typeof fallback === "string") {
    return typeof value === "string" ? value : typeof value === "number" ? String(value) : fallback;
  }
  return typeof value === typeof fallback ? value : fallback;
}

function normalizeObject(defaults: AnyRecord, fields: AnyRecord | undefined, input: AnyRecord): AnyRecord {
  const out: AnyRecord = {};
  for (const key of Object.keys(defaults)) out[key] = normalizeValue(fields?.[key], defaults[key], input[key]);
  return out;
}

export function createSection<T extends SectionType>(type: T, props: AnyRecord = {}) {
  const section = sectionRegistry[type];
  const legacy = section.legacyVariants as Record<string, string> | undefined;
  const input =
    legacy && typeof props.variant === "string" && Object.prototype.hasOwnProperty.call(legacy, props.variant)
      ? { ...props, variant: legacy[props.variant] }
      : props;
  const normalized = normalizeObject(section.defaults, section.config.fields as AnyRecord, input);
  return { type, props: { ...normalized, id: typeof props.id === "string" && props.id ? props.id : createId(type) } };
}

/** Fills defaults, drops unknown sections and fields, and guarantees unique ids. */
export function normalizeStudioData(input: unknown): StudioData {
  const source = isRecord(input) ? input : {};
  const rootInput = isRecord(source.root) ? (isRecord(source.root.props) ? source.root.props : source.root) : {};
  const seen = new Set<string>();
  const content = (Array.isArray(source.content) ? source.content : [])
    .filter((item): item is AnyRecord => isRecord(item) && typeof item.type === "string" && Boolean(getSection(item.type)))
    .map((item) => {
      const props = isRecord(item.props) ? { ...item.props } : {};
      if (typeof props.id === "string" && seen.has(props.id)) delete props.id;
      const section = createSection(item.type as SectionType, props);
      seen.add(section.props.id);
      return section;
    });
  return {
    root: { props: normalizeObject(defaultRootProps, siteRoot.fields as AnyRecord, rootInput) },
    content,
    zones: {},
  } as unknown as StudioData;
}

export function createDocument(data: StudioDataInput | StudioData, id = "experimental"): StudioDocument {
  return { version: STUDIO_DOCUMENT_VERSION, id, updatedAt: new Date().toISOString(), data: normalizeStudioData(data) };
}

export type FieldSchema = {
  name: string;
  type: string;
  label?: string;
  options?: unknown[];
  max?: number;
  fields?: FieldSchema[];
};

function describeFields(fields: AnyRecord | undefined): FieldSchema[] {
  return Object.entries(fields ?? {}).map(([name, field]: [string, Field]) => {
    const schema: FieldSchema = { name, type: field.type, label: field.label };
    if (field.type === "custom") schema.type = field.metadata?.kind ?? "custom";
    const options = allowedValues(field);
    if (options) schema.options = options;
    if (field.type === "array") {
      schema.fields = describeFields(field.arrayFields as AnyRecord);
      if (field.max) schema.max = field.max;
    }
    if (field.type === "object") schema.fields = describeFields(field.objectFields as AnyRecord);
    return schema;
  });
}

/** Serializable description of the component library, intended for AI generation. */
export function describeLibrary() {
  return {
    version: STUDIO_DOCUMENT_VERSION,
    root: { fields: describeFields(siteRoot.fields as AnyRecord), defaults: defaultRootProps },
    sections: sectionTypes.map((type) => {
      const s = sectionRegistry[type];
      return {
        type,
        label: s.label,
        description: s.description,
        variants: s.variants.map(({ value, label, description }) => ({ value, label, description })),
        fields: describeFields(s.config.fields as AnyRecord),
        defaults: s.defaults,
      };
    }),
  };
}
