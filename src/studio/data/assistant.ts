import { palettes, type PaletteId } from "../design/theme";
import { createSection } from "./document";
import type { StudioData } from "../library/config";

export type AssistantResult =
  | { kind: "updated"; data: StudioData; message: string }
  | { kind: "regenerate"; prompt: string }
  | { kind: "noop"; message: string };

const paletteHints: { id: PaletteId; words: string[] }[] = [
  { id: "hearth", words: ["warm", "hearth", "bakery", "cosy", "cozy"] },
  { id: "sage", words: ["sage", "calm", "natural", "green"] },
  { id: "noir", words: ["noir", "dark", "black", "night"] },
  { id: "coastal", words: ["coastal", "blue", "ocean", "fresh"] },
  { id: "blush", words: ["blush", "soft", "pink", "romantic"] },
  { id: "volt", words: ["volt", "bold", "bright", "energetic"] },
];

function clone(data: StudioData): StudioData {
  return structuredClone(data);
}

function updateRoot(data: StudioData, patch: Partial<NonNullable<StudioData["root"]["props"]>>) {
  const next = clone(data);
  next.root.props = { ...next.root.props!, ...patch };
  return next;
}

/** Apply an in-editor AI request with local document edits when the change is structural. */
export function applyStudioAssistant(data: StudioData, request: string, selectedType?: string | null): AssistantResult {
  const text = request.trim().toLowerCase();
  if (text.length < 3) return { kind: "noop", message: "Describe the change you want." };

  if (/testimonial|review/.test(text) && /add|include|show/.test(text)) {
    if (data.content.some((section) => section.type === "Testimonials")) {
      return { kind: "noop", message: "This website already has a testimonials section." };
    }
    const next = clone(data);
    const section = createSection("Testimonials") as StudioData["content"][number];
    const footer = next.content.findIndex((item) => item.type === "Footer" || item.type === "ContactSection");
    next.content.splice(footer === -1 ? next.content.length : footer, 0, section);
    return { kind: "updated", data: next, message: "Testimonials section added." };
  }

  const palette = paletteHints.find((hint) => hint.words.some((word) => text.includes(word)) || text.includes(hint.id));
  if (palette && /palette|colour|color|style|theme/.test(text)) {
    return { kind: "updated", data: updateRoot(data, { palette: palette.id, accent: "" }), message: `${palettes[palette.id].label} palette applied.` };
  }

  const hero = data.content.find((section) => section.type === "Hero");
  if (hero && (/hero/.test(text) || selectedType === "Hero")) {
    const variant = /full/.test(text) ? "fullscreen" : /center/.test(text) ? "centered" : /split/.test(text) ? "split" : /editorial|asymmetric/.test(text) ? "editorial" : null;
    if (variant) {
      const next = clone(data);
      const target = next.content.find((section) => section.type === "Hero");
      if (target) (target.props as { variant: string }).variant = variant;
      return { kind: "updated", data: next, message: `Hero layout changed to ${variant}.` };
    }
  }

  if (/minimal/.test(text)) {
    return { kind: "updated", data: updateRoot(data, { palette: "sage", density: "compact", layoutWidth: "narrow" }), message: "Minimal layout applied." };
  }

  if (/premium/.test(text)) {
    return { kind: "updated", data: updateRoot(data, { palette: "noir" }), message: "A darker premium palette was applied. Review the page and save when it looks right." };
  }

  if (/rewrite|improve|restyle|regenerate|new design|change the website|copy/.test(text)) {
    return { kind: "regenerate", prompt: request.trim() };
  }

  return { kind: "noop", message: "Try a palette, hero layout, testimonials, or ask to rewrite the website." };
}
