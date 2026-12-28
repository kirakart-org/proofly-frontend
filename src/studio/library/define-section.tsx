import type { ReactNode } from "react";
import { createUsePuck, type ComponentConfig, type Fields } from "@puckeditor/core";
import type { LucideIcon } from "lucide-react";
import type { SpacingId, ToneId } from "../design/theme";
import { select, text, variantField, type Option, type VariantOption } from "./fields";

export type SectionBase<V extends string> = {
  variant: V;
  tone: ToneId;
  spacing: SpacingId;
  anchor: string;
};

export type SectionViewProps<P> = P & { isEditing: boolean };

export type SectionDefinition<P extends SectionBase<string>> = {
  label: string;
  description: string;
  icon: LucideIcon;
  variants: VariantOption<P["variant"]>[];
  /** Maps retired variant ids from older documents onto current ones. */
  legacyVariants?: Record<string, P["variant"]>;
  defaults: P;
  content: Omit<Fields<P>, keyof SectionBase<string>>;
  /** Keys from `content` that belong in the Style tab. */
  style?: (keyof P & string)[];
  hideSpacing?: boolean;
  View: (props: SectionViewProps<P>) => ReactNode;
};

export type RegisteredSection<P extends SectionBase<string>> = SectionDefinition<P> & {
  config: ComponentConfig<{ props: P }>;
};

export const toneOptions: Option<ToneId>[] = [
  { value: "base", label: "Base" },
  { value: "muted", label: "Muted" },
  { value: "inverse", label: "Inverse" },
  { value: "accent", label: "Accent" },
];

export const spacingOptions: Option<SpacingId>[] = [
  { value: "compact", label: "Compact" },
  { value: "regular", label: "Regular" },
  { value: "spacious", label: "Spacious" },
];

const usePuck = createUsePuck();
const fieldTabs = [
  { value: "content", label: "Content" },
  { value: "style", label: "Style" },
] as const;

function SectionFields({ layout, content, style }: { layout: ReactNode; content: ReactNode[]; style: ReactNode[] }) {
  const dispatch = usePuck((s) => s.dispatch);
  const tab = usePuck((s) => s.appState.ui.fieldTab) === "style" ? "style" : "content";
  return (
    <>
      {layout}
      <div className="studio-field-tabs" role="tablist" aria-label="Section settings">
        {fieldTabs.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => dispatch({ type: "setUi", ui: { fieldTab: t.value }, recordHistory: false })}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{tab === "style" ? style : content}</div>
    </>
  );
}

export function defineSection<P extends SectionBase<string>>(def: SectionDefinition<P>): RegisteredSection<P> {
  const content = def.content as Record<string, unknown>;
  const extraStyle = Object.fromEntries((def.style ?? []).map((key) => [key, content[key]]));
  const styleFields: Record<string, unknown> = {
    tone: select("Color tone", toneOptions),
    spacing: { ...select("Spacing", spacingOptions), visible: !def.hideSpacing },
    ...extraStyle,
    anchor: text("Anchor ID", "e.g. menu"),
  };
  const styleKeys = new Set(Object.keys(styleFields));
  const contentFields = Object.fromEntries(Object.entries(content).filter(([key]) => !styleKeys.has(key)));
  const fields = { variant: variantField(def.variants), ...contentFields, ...styleFields } as Fields<P>;
  const { View, defaults } = def;
  const validVariants = new Set<string>(def.variants.map((v) => v.value));
  const resolveVariant = (value: unknown): string => {
    if (typeof value === "string" && validVariants.has(value)) return value;
    if (typeof value === "string" && def.legacyVariants && Object.prototype.hasOwnProperty.call(def.legacyVariants, value)) {
      return def.legacyVariants[value];
    }
    return defaults.variant;
  };

  const config = {
    label: def.label,
    metadata: { description: def.description, variants: def.variants },
    defaultProps: defaults,
    fields,
    renderFields: ({ fields: rendered }: { fields: Partial<Record<string, ReactNode>> }) => {
      const entries = Object.entries(rendered).filter(([k]) => k !== "variant");
      return (
        <SectionFields
          layout={rendered.variant}
          content={entries.filter(([k]) => !styleKeys.has(k)).map(([, node]) => node)}
          style={entries.filter(([k]) => styleKeys.has(k)).map(([, node]) => node)}
        />
      );
    },
    render: ({ puck, editMode: _editMode, id: _id, ...props }: Record<string, any>) => (
      <View {...(defaults as P)} {...props} variant={resolveVariant(props.variant)} isEditing={Boolean(puck?.isEditing)} />
    ),
  } as unknown as ComponentConfig<{ props: P }>;

  return { ...def, config };
}
