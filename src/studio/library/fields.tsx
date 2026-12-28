import { useState } from "react";
import {
  FieldLabel,
  type ArrayField,
  type CustomField,
  type CustomFieldRender,
  type NumberField,
  type ObjectField,
  type RadioField,
  type SelectField,
  type TextField,
  type TextareaField,
} from "@puckeditor/core";
import { ImageIcon, LayoutTemplate, Palette as PaletteIcon } from "lucide-react";
import { safeImage, type LinkValue } from "../design/primitives";
import { isHexColor, palettes, type PaletteId } from "../design/theme";
import { imageLibrary } from "../templates/images";

export type Option<T extends string = string> = { value: T; label: string; description?: string };

/** Wireframe block in a 48x32 thumbnail: [x, y, width, height, kind]. */
export type ThumbBlock = [number, number, number, number, "img" | "text" | "box" | "accent"];
export type VariantOption<T extends string = string> = Option<T> & { thumb?: ThumbBlock[] };

export const text = (label: string, placeholder?: string): TextField => ({ type: "text", label, placeholder });
export const textarea = (label: string, placeholder?: string): TextareaField => ({ type: "textarea", label, placeholder });
export const number = (label: string, min?: number, max?: number): NumberField => ({ type: "number", label, min, max });

export const select = (label: string, options: Option[]): SelectField => ({
  type: "select",
  label,
  options: options.map(({ label: l, value }) => ({ label: l, value })),
});

export const radio = (label: string, options: Option[]): RadioField => ({
  type: "radio",
  label,
  options: options.map(({ label: l, value }) => ({ label: l, value })),
});

export const toggle = (label: string): RadioField => ({
  type: "radio",
  label,
  options: [
    { label: "On", value: true },
    { label: "Off", value: false },
  ],
});

export const link = (label: string): ObjectField<LinkValue> => ({
  type: "object",
  label,
  collapsible: true,
  defaultExpanded: false,
  objectFields: { label: text("Label"), href: text("Link", "#section or https://") },
});

export function list<T extends Record<string, any>>(
  label: string,
  arrayFields: ArrayField<T[]>["arrayFields"],
  defaultItemProps: T,
  summary: (item: T) => string | undefined,
  max?: number,
): ArrayField<T[]> {
  return {
    type: "array",
    label,
    arrayFields,
    defaultItemProps,
    getItemSummary: (item, index) => summary(item) || `Item ${(index ?? 0) + 1}`,
    max,
  };
}

export const linkList = (label: string) =>
  list<LinkValue>(label, { label: text("Label"), href: text("Link") }, { label: "New link", href: "#" }, (i) => i.label);

/* Custom field renderers are shared functions; per-field data lives in metadata. */

function VariantThumb({ blocks }: { blocks: ThumbBlock[] }) {
  return (
    <svg className="studio-variant__thumb" viewBox="0 0 48 32" aria-hidden>
      {blocks.map(([x, y, w, h, kind], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx={kind === "text" ? 0.8 : 1.2} data-kind={kind} />
      ))}
    </svg>
  );
}

const renderVariant: CustomFieldRender<string> = ({ field, value, onChange, readOnly }) => {
  const options = (field.metadata?.options ?? []) as VariantOption[];
  const current = options.find((o) => o.value === value);
  return (
    <FieldLabel label={field.label ?? "Layout variant"} icon={<LayoutTemplate size={16} />} el="div" readOnly={readOnly}>
      <div className="studio-variants" role="radiogroup" aria-label={field.label ?? "Layout variant"}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            aria-label={option.label}
            title={option.description}
            disabled={readOnly}
            className="studio-variant"
            onClick={() => onChange(option.value)}
          >
            {option.thumb && <VariantThumb blocks={option.thumb} />}
            <span className="studio-variant__label">{option.label}</span>
          </button>
        ))}
      </div>
      {current?.description && <p className="studio-variant__desc">{current.description}</p>}
    </FieldLabel>
  );
};

export const variantField = (options: VariantOption[], label = "Layout variant"): CustomField<string> => ({
  type: "custom",
  key: "variant",
  label,
  metadata: { kind: "variant", options },
  render: renderVariant,
});

function ImageInput({ id, value, onChange, readOnly }: { id: string; value: string; onChange: (v: string) => void; readOnly?: boolean }) {
  const [open, setOpen] = useState(false);
  const preview = safeImage(value);
  return (
    <div className="studio-image-field">
      <div className="studio-image-field__row">
        <div className="studio-image-field__thumb">
          {preview ? <img src={preview} alt="" /> : <ImageIcon size={18} />}
        </div>
        <div className="studio-image-field__controls">
          <input
            id={id}
            className="studio-input"
            type="text"
            value={value ?? ""}
            placeholder="Paste an image URL"
            readOnly={readOnly}
            onChange={(e) => onChange(e.target.value)}
          />
          <button type="button" className="studio-text-btn" disabled={readOnly} onClick={() => setOpen((o) => !o)}>
            {open ? "Hide library" : "Choose from library"}
          </button>
        </div>
      </div>
      {open && (
        <div className="studio-image-library">
          {imageLibrary.map((item) => (
            <button
              key={item.url}
              type="button"
              title={item.name}
              aria-label={`Use ${item.name}`}
              aria-pressed={item.url === value}
              onClick={() => {
                onChange(item.url);
                setOpen(false);
              }}
            >
              <img src={item.url.replace(/w=\d+/, "w=160")} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const renderImage: CustomFieldRender<string> = ({ field, id, value, onChange, readOnly }) => (
  <FieldLabel label={field.label ?? "Image"} icon={<ImageIcon size={16} />} el="div" readOnly={readOnly}>
    <ImageInput id={id} value={value} onChange={onChange} readOnly={readOnly} />
  </FieldLabel>
);

export const image = (label = "Image"): CustomField<string> => ({
  type: "custom",
  key: "image",
  label,
  metadata: { kind: "image" },
  render: renderImage,
});

export function PaletteSwatches({ value, onChange }: { value: PaletteId; onChange: (v: PaletteId) => void }) {
  return (
    <div className="studio-swatches" role="radiogroup" aria-label="Palette">
      {(Object.keys(palettes) as PaletteId[]).map((id) => {
        const p = palettes[id];
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={value === id}
            className="studio-swatch"
            onClick={() => onChange(id)}
          >
            <span className="studio-swatch__chip" style={{ background: p.bg, borderColor: p.border }}>
              <span style={{ background: p.accent }} />
              <span style={{ background: p.text }} />
            </span>
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

const renderPalette: CustomFieldRender<PaletteId> = ({ field, value, onChange, readOnly }) => (
  <FieldLabel label={field.label ?? "Palette"} icon={<PaletteIcon size={16} />} el="div" readOnly={readOnly}>
    <PaletteSwatches value={value} onChange={onChange} />
  </FieldLabel>
);

export const paletteField = (label = "Palette"): CustomField<PaletteId> => ({
  type: "custom",
  key: "palette",
  label,
  metadata: { kind: "palette", options: Object.keys(palettes).map((value) => ({ value, label: palettes[value as PaletteId].label })) },
  render: renderPalette,
});

const renderColor: CustomFieldRender<string> = ({ field, value, onChange, readOnly }) => (
  <FieldLabel label={field.label ?? "Color"} el="div" readOnly={readOnly}>
    <div className="studio-color-field">
      <input
        type="color"
        aria-label={field.label ?? "Color"}
        value={isHexColor(value) ? value : "#a4502a"}
        disabled={readOnly}
        onChange={(e) => onChange(e.target.value)}
      />
      <span>{isHexColor(value) ? value.toUpperCase() : "From palette"}</span>
      {isHexColor(value) && (
        <button type="button" className="studio-text-btn" onClick={() => onChange("")}>
          Reset
        </button>
      )}
    </div>
  </FieldLabel>
);

export const colorField = (label: string): CustomField<string> => ({
  type: "custom",
  key: "color",
  label,
  metadata: { kind: "color" },
  render: renderColor,
});
