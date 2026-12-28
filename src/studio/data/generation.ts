import { ApiError, api } from "../../api.js";
import {
  createGenerationIdempotencyKey,
  fetchAICreditWallet,
  readAIWebsiteGenerationError,
  readAIWebsiteGenerationEvents,
} from "../../lib/ai-website-builder-api";
import { readBusinessList } from "../../lib/business-profile";
import { getSection, type StudioData } from "../library/config";
import { normalizeStudioData } from "./document";

export const PROMPT_MIN_LENGTH = 3;
export const PROMPT_MAX_LENGTH = 600;

export const THEME_PREFERENCE_FIELDS = ["palette", "typography", "corners", "density", "layout_width", "image_treatment"] as const;
export type ThemePreferenceField = (typeof THEME_PREFERENCE_FIELDS)[number];

export type StudioPreferences = {
  style?: string;
  archetype?: string;
  theme?: Partial<Record<ThemePreferenceField | "accent", string>>;
  variants?: Record<string, string>;
  section_order?: string[];
};

export type GenerationRequest = {
  businessId: number;
  prompt: string;
  preferences?: StudioPreferences;
  idempotencyKey?: string;
};

export type DesignDirection = {
  archetype: string;
  palette: string;
  accent: string;
  typography: string;
  corners: string;
  density: string;
  layout_width: string;
  image_treatment: string;
  rationale: string;
};

export type SectionLayout = {
  kind: string;
  component: string;
  variant: string;
  tone: string;
  spacing: string;
  columns: string | null;
  rationale: string;
};

export type DesignSpecification = {
  contract_version: string;
  source: "ai" | "rules";
  direction: DesignDirection;
  layout: { sections: SectionLayout[]; rationale: string };
  repairs: { path: string; rejected: string; replacement: string; reason: string }[];
};

export type GenerationResult = {
  generationId: string;
  businessId: number;
  studioData: StudioData;
  designSpecification: DesignSpecification;
  warnings: string[];
  creditsDeducted: number;
  creditsRemaining: number | null;
};

export type GenerationStep = { id: string; label: string; done: string };

export const GENERATION_STEPS: GenerationStep[] = [
  { id: "business_analysis", label: "Understanding your business", done: "Analysed your business" },
  { id: "website_planner", label: "Planning the website", done: "Planned the website structure" },
  { id: "content_generation", label: "Writing your content", done: "Wrote and verified the content" },
  { id: "design_director", label: "Choosing a design direction", done: "Chose a design direction" },
  { id: "layout_composer", label: "Composing the layout", done: "Composed the layout" },
  { id: "studio_conversion", label: "Building the website", done: "Built the website" },
  { id: "studio_validation", label: "Checking the result", done: "Checked the result" },
];

export type GenerationProgress = {
  completed: string[];
  current: GenerationStep | null;
};

export type StudioBusiness = { id: number; name: string; category: string };

export type StudioOptions = {
  creditCost: number;
  directions: { id: string; label: string; description: string }[];
  theme: Record<ThemePreferenceField, string[]>;
};

export class GenerationError extends Error {
  readonly code: string;
  readonly creditsRefunded: boolean;
  /** True when the outcome is unknown and a retry must reuse the same idempotency key. */
  readonly reuseKey: boolean;
  readonly creditsRemaining: number | null;

  constructor(message: string, code: string, options: { creditsRefunded?: boolean; reuseKey?: boolean; creditsRemaining?: number | null } = {}) {
    super(message);
    this.name = "GenerationError";
    this.code = code;
    this.creditsRefunded = options.creditsRefunded ?? false;
    this.reuseKey = options.reuseKey ?? false;
    this.creditsRemaining = options.creditsRemaining ?? null;
  }
}

type AnyRecord = Record<string, unknown>;
const isRecord = (v: unknown): v is AnyRecord => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const count = (v: unknown) => (typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : null);

function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, i) => sameJson(item, b[i]));
  }
  if (!isRecord(a) || !isRecord(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => Object.prototype.hasOwnProperty.call(b, k) && sameJson(a[k], b[k]));
}

const invalidResult = () =>
  new GenerationError("The generated website couldn't be opened in the Studio. Please try again.", "INVALID_RESULT");

/** Accepts server-validated StudioData as-is, or rejects it if it doesn't match the registered components. */
export function acceptStudioData(value: unknown): StudioData {
  if (!isRecord(value) || !isRecord(value.root) || !isRecord(value.root.props) || !Array.isArray(value.content) || !value.content.length) {
    throw invalidResult();
  }
  for (const section of value.content) {
    if (!isRecord(section) || typeof section.type !== "string" || !getSection(section.type) || !isRecord(section.props)) {
      throw invalidResult();
    }
  }
  if (!sameJson(normalizeStudioData(value), value)) throw invalidResult();
  return value as unknown as StudioData;
}

function readSpecification(value: unknown): DesignSpecification {
  if (!isRecord(value) || !isRecord(value.direction) || !isRecord(value.layout) || !Array.isArray(value.layout.sections)) {
    throw invalidResult();
  }
  const d = value.direction;
  if (!str(d.archetype) || THEME_PREFERENCE_FIELDS.some((f) => !str(d[f]))) throw invalidResult();
  const sections = value.layout.sections.map((s): SectionLayout => {
    if (!isRecord(s) || !getSection(str(s.component))) throw invalidResult();
    return {
      kind: str(s.kind),
      component: str(s.component),
      variant: str(s.variant),
      tone: str(s.tone),
      spacing: str(s.spacing),
      columns: str(s.columns) || null,
      rationale: str(s.rationale),
    };
  });
  return {
    contract_version: str(value.contract_version),
    source: value.source === "ai" ? "ai" : "rules",
    direction: {
      archetype: str(d.archetype),
      palette: str(d.palette),
      accent: str(d.accent),
      typography: str(d.typography),
      corners: str(d.corners),
      density: str(d.density),
      layout_width: str(d.layout_width),
      image_treatment: str(d.image_treatment),
      rationale: str(d.rationale),
    },
    layout: { sections, rationale: str(value.layout.rationale) },
    repairs: Array.isArray(value.repairs)
      ? value.repairs.filter(isRecord).map((r) => ({ path: str(r.path), rejected: str(r.rejected), replacement: str(r.replacement), reason: str(r.reason) }))
      : [],
  };
}

export function cleanPrompt(prompt: string) {
  return prompt.split(/\s+/).filter(Boolean).join(" ");
}

export function promptIssue(prompt: string): string | null {
  const cleaned = cleanPrompt(prompt);
  if (cleaned.length < PROMPT_MIN_LENGTH) return "Describe the website you want.";
  if (cleaned.length > PROMPT_MAX_LENGTH) return `Keep the description under ${PROMPT_MAX_LENGTH} characters.`;
  if (!/\p{L}/u.test(cleaned)) return "Describe the website you want in words.";
  return null;
}

function cleanPreferences(prefs: StudioPreferences = {}): StudioPreferences {
  const out: StudioPreferences = {};
  const style = cleanPrompt(prefs.style ?? "");
  if (style) out.style = style;
  if (prefs.archetype) out.archetype = prefs.archetype;
  const theme = Object.fromEntries(Object.entries(prefs.theme ?? {}).filter(([, v]) => v));
  if (Object.keys(theme).length) out.theme = theme;
  const variants = Object.fromEntries(Object.entries(prefs.variants ?? {}).filter(([, v]) => v));
  if (Object.keys(variants).length) out.variants = variants;
  if (prefs.section_order?.length) out.section_order = prefs.section_order;
  return out;
}

export function toGenerationError(error: unknown): GenerationError {
  if (error instanceof GenerationError) return error;
  if (!(error instanceof ApiError)) {
    return new GenerationError("Couldn't reach Prooflynk. Check your connection and retry.", "NETWORK_ERROR", { reuseKey: true });
  }
  const { message, code, creditsRefunded } = readAIWebsiteGenerationError(error);
  const details = isRecord(error.details) ? error.details : null;
  const wallet = details && isRecord(details.wallet) ? count(details.wallet.total_available_credits) : null;

  if (error.status === 401) return new GenerationError("Your session expired. Sign in again to generate a website.", "UNAUTHENTICATED");
  if (code === "INSUFFICIENT_CREDITS") {
    return new GenerationError(message, code, { creditsRemaining: count(details?.available_credits) });
  }
  if (code === "GENERATION_IN_PROGRESS") {
    return new GenerationError("This website is still being generated. Retry in a moment to open it.", code, { reuseKey: true });
  }
  if (code) return new GenerationError(message, code, { creditsRefunded, creditsRemaining: wallet });
  if (error.status === 422 && Array.isArray(error.details)) {
    const first = error.details.find(isRecord);
    const text = str(first?.msg).replace(/^Value error, /, "");
    return new GenerationError(text || "Check your description and preferences.", "INVALID_REQUEST");
  }
  if (error.status === 409) {
    return new GenerationError("This generation request was already received. Retry in a moment.", "GENERATION_IN_PROGRESS", { reuseKey: true });
  }
  if (error.status >= 500 || error.status === 408 || error.status === 429) {
    return new GenerationError("Prooflynk couldn't finish the request. Please retry.", "SERVER_ERROR", { reuseKey: true });
  }
  return new GenerationError(message || "Website generation failed.", "REQUEST_FAILED");
}

function progressFrom(completed: Set<string>): GenerationProgress {
  const done = GENERATION_STEPS.filter((s) => completed.has(s.id)).map((s) => s.id);
  return { completed: done, current: GENERATION_STEPS.find((s) => !completed.has(s.id)) ?? null };
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(done, ms);
    function done() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    }
    signal?.addEventListener("abort", done, { once: true });
  });

/** Generates Studio websites through the Prooflynk design engine API. */
export class StudioGenerator {
  private readonly pollInterval: number;

  constructor(options: { pollInterval?: number } = {}) {
    this.pollInterval = options.pollInterval ?? 1500;
  }

  async loadBusinesses(userId: number | null, signal?: AbortSignal): Promise<StudioBusiness[]> {
    const response = await api.get("/businesses/list", { signal });
    const raw = isRecord(response) && Array.isArray(response.businesses) ? response.businesses : Array.isArray(response) ? response : [];
    const foreign = new Set(
      raw.filter(isRecord).filter((b) => userId !== null && typeof b.user_id === "number" && b.user_id !== userId).map((b) => b.id),
    );
    return readBusinessList(response)
      .filter((b) => !foreign.has(b.id))
      .map((b) => ({ id: b.id, name: b.name, category: b.category ?? "" }));
  }

  async loadOptions(signal?: AbortSignal): Promise<StudioOptions> {
    const value = await api.get("/ai/studio/options", { signal });
    if (!isRecord(value) || !Array.isArray(value.directions) || !isRecord(value.theme)) {
      throw new Error("The Studio options response was incomplete.");
    }
    const theme = value.theme;
    return {
      creditCost: count(value.credit_cost) ?? 10,
      directions: value.directions
        .filter(isRecord)
        .map((d) => ({ id: str(d.id), label: str(d.label), description: str(d.description) }))
        .filter((d) => d.id && d.label),
      theme: Object.fromEntries(
        THEME_PREFERENCE_FIELDS.map((f) => [f, Array.isArray(theme[f]) ? (theme[f] as unknown[]).filter((v): v is string => typeof v === "string") : []]),
      ) as Record<ThemePreferenceField, string[]>,
    };
  }

  async loadCredits(): Promise<number> {
    try {
      return (await fetchAICreditWallet()).total_available_credits;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return 0;
      throw error;
    }
  }

  async generate(
    request: GenerationRequest,
    options: { signal?: AbortSignal; onProgress?: (progress: GenerationProgress) => void } = {},
  ): Promise<GenerationResult> {
    const { signal, onProgress } = options;
    const issue = promptIssue(request.prompt);
    if (issue) throw new GenerationError(issue, "INVALID_PROMPT");
    if (!Number.isSafeInteger(request.businessId) || request.businessId < 1) {
      throw new GenerationError("Choose a business first.", "INVALID_BUSINESS");
    }

    const key = request.idempotencyKey ?? createGenerationIdempotencyKey();
    const completed = new Set<string>();
    onProgress?.(progressFrom(completed));

    const polling = new AbortController();
    const stopPolling = () => polling.abort();
    signal?.addEventListener("abort", stopPolling, { once: true });
    if (onProgress) void this.watch(key, completed, onProgress, polling.signal);

    let value: unknown;
    try {
      value = await api.post(
        "/ai/studio/generate",
        { business_id: request.businessId, prompt: cleanPrompt(request.prompt), preferences: cleanPreferences(request.preferences) },
        { headers: { "Idempotency-Key": key }, signal },
      );
    } catch (error) {
      if (signal?.aborted) throw error;
      throw toGenerationError(error);
    } finally {
      stopPolling();
      signal?.removeEventListener("abort", stopPolling);
    }

    if (!isRecord(value) || value.success !== true || value.status !== "completed" || value.business_id !== request.businessId || value.generation_id !== key) {
      throw invalidResult();
    }
    const result: GenerationResult = {
      generationId: key,
      businessId: request.businessId,
      studioData: acceptStudioData(value.studio_data),
      designSpecification: readSpecification(value.design_specification),
      warnings: Array.isArray(value.warnings) ? value.warnings.filter(isRecord).map((w) => str(w.message)).filter(Boolean) : [],
      creditsDeducted: count(value.credits_deducted) ?? 0,
      creditsRemaining: isRecord(value.wallet) ? count(value.wallet.total_available_credits) : null,
    };
    onProgress?.({ completed: GENERATION_STEPS.map((s) => s.id), current: null });
    return result;
  }

  private async watch(key: string, completed: Set<string>, onProgress: (p: GenerationProgress) => void, signal: AbortSignal) {
    let after = 0;
    while (!signal.aborted) {
      await wait(this.pollInterval, signal);
      if (signal.aborted) return;
      try {
        const value = await api.get(`/ai/studio/generations/${encodeURIComponent(key)}?after_event_id=${after}`, { signal });
        if (signal.aborted || !isRecord(value)) return;
        let changed = false;
        for (const event of readAIWebsiteGenerationEvents(value.events)) {
          after = Math.max(after, event.id);
          const step = str(event.payload?.step);
          if (event.event_type === "step_completed" && GENERATION_STEPS.some((s) => s.id === step) && !completed.has(step)) {
            completed.add(step);
            changed = true;
          }
        }
        if (changed) onProgress(progressFrom(completed));
      } catch {
        // Progress is best effort; the generation request reports the outcome.
      }
    }
  }
}

export { createGenerationIdempotencyKey as createGenerationKey };
