import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, Check, Circle, Loader2, RotateCcw, Sparkles } from "lucide-react";
import {
  GENERATION_STEPS,
  PROMPT_MAX_LENGTH,
  THEME_PREFERENCE_FIELDS,
  promptIssue,
  type StudioOptions,
  type StudioPreferences,
  type ThemePreferenceField,
} from "../data/generation";
import { corners, densities, imageStyles, layoutWidths, palettes, typographies, type PaletteId } from "../design/theme";
import { getSection, sectionRegistry, type StudioData } from "../library/config";
import { StudioLink } from "./StudioLink";
import { findDesign, type GeneratedDesign, type StudioGeneration } from "./use-generation";
import { useStudioPuck, useStudioSession } from "./use-studio";

const themeFields: Record<ThemePreferenceField, { label: string; tokens: Record<string, { label: string }> }> = {
  palette: { label: "Palette", tokens: palettes },
  typography: { label: "Typography", tokens: typographies },
  corners: { label: "Corners", tokens: corners },
  density: { label: "Density", tokens: densities },
  layout_width: { label: "Layout width", tokens: layoutWidths },
  image_treatment: { label: "Image treatment", tokens: imageStyles },
};

const tokenLabel = (field: ThemePreferenceField, value: string) => themeFields[field].tokens[value]?.label ?? value;

export function directionLabel(archetype: string, options: StudioOptions | null) {
  const known = options?.directions.find((d) => d.id === archetype)?.label;
  if (known) return known;
  const words = archetype.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function DesignSummary({ design, options }: { design: GeneratedDesign; options: StudioOptions | null }) {
  const { direction, layout, source } = design.spec;
  const palette = palettes[direction.palette as PaletteId];
  const accent = /^#[0-9a-f]{6}$/i.test(direction.accent) ? direction.accent : palette?.accent;
  return (
    <section className="studio-direction" aria-label="Design direction">
      <div className="studio-direction__head">
        {palette && (
          <span className="studio-swatch__chip" style={{ background: palette.bg, borderColor: palette.border }} aria-hidden>
            <span style={{ background: palette.text }} />
            <span style={{ background: accent }} />
          </span>
        )}
        <div>
          <p className="studio-panel__label">Design direction</p>
          <p className="studio-direction__name">{directionLabel(direction.archetype, options)}</p>
        </div>
      </div>
      <p className="studio-direction__meta">
        {design.businessName} · {source === "ai" ? "Chosen by AI" : "Matched to your business"}
      </p>
      <p className="studio-hint">{direction.rationale}</p>
      <dl className="studio-direction__tokens">
        {THEME_PREFERENCE_FIELDS.map((field) => (
          <div key={field}>
            <dt>{themeFields[field].label}</dt>
            <dd>{tokenLabel(field, direction[field])}</dd>
          </div>
        ))}
      </dl>
      <details className="studio-details">
        <summary>Layout · {layout.sections.length} sections</summary>
        <p className="studio-hint">{layout.rationale}</p>
        <ol className="studio-direction__layout">
          {layout.sections.map((s) => {
            const section = getSection(s.component);
            const variant = section?.variants.find((v) => v.value === s.variant)?.label ?? s.variant;
            return (
              <li key={s.kind} title={s.rationale || undefined}>
                <span>{section?.label ?? s.component}</span>
                <span>{variant}</span>
              </li>
            );
          })}
        </ol>
      </details>
      {design.warnings.length > 0 && (
        <details className="studio-details">
          <summary>{design.warnings.length} {design.warnings.length === 1 ? "note" : "notes"}</summary>
          <ul className="studio-direction__notes">
            {design.warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </details>
      )}
    </section>
  );
}

function Progress({ generation }: { generation: StudioGeneration }) {
  const progress = generation.progress!;
  const total = GENERATION_STEPS.length;
  const done = progress.completed.length;
  return (
    <div className="studio-progress" role="status" aria-live="polite">
      <p className="studio-progress__title">{progress.current ? `${progress.current.label}…` : "Finishing up…"}</p>
      <div className="studio-progress__bar" role="progressbar" aria-label="Generation progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${Math.max(6, (done / total) * 100)}%` }} />
      </div>
      <ol>
        {GENERATION_STEPS.map((step) => {
          const state = progress.completed.includes(step.id) ? "done" : progress.current?.id === step.id ? "active" : "todo";
          return (
            <li key={step.id} data-state={state}>
              {state === "done" ? <Check size={14} /> : state === "active" ? <Loader2 size={14} className="studio-spin" /> : <Circle size={14} />}
              {state === "done" ? step.done : step.label}
            </li>
          );
        })}
      </ol>
      <p className="studio-hint">This can take up to a minute. Keep this tab open.</p>
    </div>
  );
}

function ErrorNotice({ generation }: { generation: StudioGeneration }) {
  const error = generation.error!;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
  }, [error]);
  const invalid = error.code === "INVALID_PROMPT" || error.code === "INVALID_REQUEST" || error.code === "INVALID_BUSINESS";
  return (
    <div className="studio-alert" role="alert" ref={ref}>
      <AlertCircle size={16} />
      <div>
        <p>{error.message}</p>
        {error.creditsRefunded && !/refund/i.test(error.message) && <p>Your credits were refunded.</p>}
        <div className="studio-row">
          {error.code === "INSUFFICIENT_CREDITS" ? (
            <>
              <StudioLink to="/app/billing" className="studio-btn">Get credits</StudioLink>
              <button type="button" className="studio-btn" onClick={() => { generation.clearError(); generation.load(); }}>Refresh balance</button>
            </>
          ) : error.code === "UNAUTHENTICATED" ? (
            <StudioLink to="/login" className="studio-btn">Sign in</StudioLink>
          ) : invalid ? (
            <button type="button" className="studio-btn" onClick={generation.clearError}>Edit request</button>
          ) : (
            <button type="button" className="studio-btn" onClick={() => void generation.generate()}>
              <RotateCcw size={13} /> Retry
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Preferences({ options, value, onChange }: { options: StudioOptions; value: StudioPreferences; onChange: (v: StudioPreferences) => void }) {
  const id = useId();
  const direction = options.directions.find((d) => d.id === value.archetype);
  const count =
    (value.archetype ? 1 : 0) +
    (value.style?.trim() ? 1 : 0) +
    Object.values(value.theme ?? {}).filter(Boolean).length +
    Object.values(value.variants ?? {}).filter(Boolean).length;
  const [open] = useState(count > 0);
  const setTheme = (field: ThemePreferenceField | "accent", token: string) => onChange({ ...value, theme: { ...value.theme, [field]: token } });

  return (
    <details className="studio-details studio-details--boxed" open={open || undefined}>
      <summary>Design preferences{count ? ` (${count})` : " (optional)"}</summary>
      <div className="studio-prefs">
        <label className="studio-panel__field" htmlFor={`${id}-direction`}>
          <span className="studio-panel__label">Direction</span>
          <select id={`${id}-direction`} className="studio-input" value={value.archetype ?? ""} onChange={(e) => onChange({ ...value, archetype: e.target.value })}>
            <option value="">Let AI choose</option>
            {options.directions.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
          </select>
          {direction && <span className="studio-hint">{direction.description}</span>}
        </label>
        <label className="studio-panel__field" htmlFor={`${id}-style`}>
          <span className="studio-panel__label">Mood</span>
          <input id={`${id}-style`} className="studio-input" maxLength={120} placeholder="e.g. calm and minimal" value={value.style ?? ""} onChange={(e) => onChange({ ...value, style: e.target.value })} />
        </label>
        <div className="studio-prefs__grid">
          {THEME_PREFERENCE_FIELDS.map((field) => (
            <label key={field} className="studio-panel__field" htmlFor={`${id}-${field}`}>
              <span className="studio-panel__label">{themeFields[field].label}</span>
              <select id={`${id}-${field}`} className="studio-input" value={value.theme?.[field] ?? ""} onChange={(e) => setTheme(field, e.target.value)}>
                <option value="">Auto</option>
                {options.theme[field].map((token) => <option key={token} value={token}>{tokenLabel(field, token)}</option>)}
              </select>
            </label>
          ))}
        </div>
        <label className="studio-panel__field" htmlFor={`${id}-hero`}>
          <span className="studio-panel__label">Hero layout</span>
          <select id={`${id}-hero`} className="studio-input" value={value.variants?.Hero ?? ""} onChange={(e) => onChange({ ...value, variants: { ...value.variants, Hero: e.target.value } })}>
            <option value="">Auto</option>
            {sectionRegistry.Hero.variants.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
          </select>
        </label>
        <div className="studio-panel__field">
          <label className="studio-panel__label" htmlFor={`${id}-accent`}>Accent colour</label>
          <div className="studio-color-field">
            <input id={`${id}-accent`} type="color" value={value.theme?.accent || "#4838c8"} onChange={(e) => setTheme("accent", e.target.value)} />
            <span>{value.theme?.accent || "Auto"}</span>
            {value.theme?.accent && <button type="button" className="studio-text-btn" onClick={() => setTheme("accent", "")}>Reset</button>}
          </div>
        </div>
        {count > 0 && <button type="button" className="studio-text-btn" onClick={() => onChange({})}>Clear preferences</button>}
      </div>
    </details>
  );
}

export function GeneratePanel() {
  const { generation } = useStudioSession();
  const data = useStudioPuck((s) => s.appState.data) as StudioData;
  const id = useId();
  const [touched, setTouched] = useState(false);
  if (!generation) return <></>;

  const { authenticated, loadState, businesses, options, credits, progress, error } = generation;
  const design = findDesign(generation.designs, data);

  if (!authenticated) {
    return (
      <div className="studio-panel">
        <h2 className="studio-panel__title">Create Website with AI</h2>
        <p className="studio-hint">Sign in to generate a website from your business profile.</p>
        <StudioLink to="/login" className="studio-btn studio-btn--primary studio-btn--block">Sign in</StudioLink>
      </div>
    );
  }

  if (progress) {
    return (
      <div className="studio-panel">
        <h2 className="studio-panel__title">Creating your website</h2>
        <Progress generation={generation} />
      </div>
    );
  }

  if (design && !generation.editing) {
    return (
      <div className="studio-panel">
        <h2 className="studio-panel__title">Your AI website</h2>
        <DesignSummary design={design} options={options} />
        <p className="studio-hint">Edit any section directly. Nothing is published from the Studio.</p>
        <button type="button" className="studio-btn studio-btn--block" onClick={() => generation.setEditing(true)}>
          <Sparkles size={14} /> Generate another
        </button>
      </div>
    );
  }

  const issue = promptIssue(generation.prompt);
  const cost = options?.creditCost ?? 10;
  const short = credits !== null && credits < cost;

  return (
    <div className="studio-panel">
      <h2 className="studio-panel__title">Create Website with AI</h2>
      <p className="studio-hint">Describe the look you want. We'll build the site from your business details.</p>

      {(loadState === "idle" || loadState === "loading") && (
        <p className="studio-hint studio-inline" role="status"><Loader2 size={14} className="studio-spin" /> Loading your businesses…</p>
      )}
      {loadState === "error" && (
        <div className="studio-alert" role="alert">
          <AlertCircle size={16} />
          <div>
            <p>Couldn't load your businesses.</p>
            <button type="button" className="studio-btn" onClick={generation.load}><RotateCcw size={13} /> Retry</button>
          </div>
        </div>
      )}
      {loadState === "ready" && businesses.length === 0 && (
        <>
          <p className="studio-hint">Add a business profile before generating a website.</p>
          <StudioLink to="/app/business" className="studio-btn studio-btn--primary studio-btn--block">Add a business</StudioLink>
        </>
      )}
      {loadState === "ready" && options && businesses.length > 0 && (
        <form
          className="studio-form"
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (!issue) void generation.generate();
          }}
        >
          {error && <ErrorNotice generation={generation} />}
          <label className="studio-panel__field" htmlFor={`${id}-business`}>
            <span className="studio-panel__label">Business</span>
            <select
              id={`${id}-business`}
              className="studio-input"
              value={generation.businessId ?? ""}
              onChange={(e) => { generation.setBusinessId(Number(e.target.value)); generation.clearError(); }}
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>{b.category ? `${b.name} · ${b.category}` : b.name}</option>
              ))}
            </select>
          </label>
          <div className="studio-panel__field">
            <label className="studio-panel__label" htmlFor={`${id}-prompt`}>What should it feel like?</label>
            <textarea
              id={`${id}-prompt`}
              className="studio-input"
              rows={5}
              maxLength={PROMPT_MAX_LENGTH}
              placeholder="A warm, welcoming site that highlights our bestsellers and makes it easy to get in touch."
              value={generation.prompt}
              aria-invalid={touched && Boolean(issue)}
              aria-describedby={`${id}-prompt-help`}
              onChange={(e) => { generation.setPrompt(e.target.value); if (error) generation.clearError(); }}
              onBlur={() => generation.prompt && setTouched(true)}
            />
            <span id={`${id}-prompt-help`} className={touched && issue ? "studio-field-error" : "studio-counter"}>
              {touched && issue ? issue : `${generation.prompt.length}/${PROMPT_MAX_LENGTH}`}
            </span>
          </div>
          <Preferences options={options} value={generation.preferences} onChange={(v) => { generation.setPreferences(v); if (error) generation.clearError(); }} />
          <button type="submit" className="studio-btn studio-btn--primary studio-btn--block">
            <Sparkles size={14} /> Generate website
          </button>
          <p className={short ? "studio-field-error" : "studio-hint"}>
            Uses {cost} AI credits{credits !== null ? ` · ${credits} available` : ""}
          </p>
          <p className="studio-hint">The result replaces this page. You can undo it, and nothing is published.</p>
        </form>
      )}
      {design && (
        <button type="button" className="studio-text-btn" onClick={() => { generation.clearError(); generation.setEditing(false); }}>
          Back to current design
        </button>
      )}
    </div>
  );
}
