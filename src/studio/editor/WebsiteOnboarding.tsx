import { useEffect, useId, useMemo, useState } from "react";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { BrandLogo } from "../../components/site/brand-logo";
import {
  PROMPT_MAX_LENGTH,
  THEME_PREFERENCE_FIELDS,
  promptIssue,
  type StudioBusiness,
  type StudioOptions,
  type StudioPreferences,
  type ThemePreferenceField,
} from "../data/generation";
import { defaultWebsitePrompt, examplePrompts } from "../data/website-journey";
import { corners, densities, imageStyles, layoutWidths, palettes, typographies } from "../design/theme";
import { GenerationWorkspace } from "./GenerationWorkspace";
import { StudioLink } from "./StudioLink";
import type { StudioGeneration } from "./use-generation";
import "./website-creation.css";

const themeFields: Record<ThemePreferenceField, { label: string; tokens: Record<string, { label: string }> }> = {
  palette: { label: "Palette", tokens: palettes },
  typography: { label: "Typography", tokens: typographies },
  corners: { label: "Corners", tokens: corners },
  density: { label: "Density", tokens: densities },
  layout_width: { label: "Layout width", tokens: layoutWidths },
  image_treatment: { label: "Image treatment", tokens: imageStyles },
};

type BusinessContext = {
  products: number;
  services: number;
  portfolio: number;
  testimonials: number;
};

export function WebsiteOnboarding({
  generation,
  business,
  context,
  canCancel,
  onCancel,
}: {
  generation: StudioGeneration;
  business: StudioBusiness | null;
  context: BusinessContext | null;
  canCancel: boolean;
  onCancel: () => void;
}) {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const prompt = generation.prompt;
  const examples = useMemo(() => examplePrompts(business?.category ?? ""), [business?.category]);
  const issue = promptIssue(prompt);
  const cost = generation.options?.creditCost ?? 10;
  const short = generation.credits !== null && generation.credits < cost;

  useEffect(() => {
    if (!business || generation.prompt.trim()) return;
    generation.setPrompt(defaultWebsitePrompt(business.name, business.category));
  }, [business, generation]);

  const submit = () => {
    setTouched(true);
    if (!issue) void generation.generate();
  };

  return (
    <div className="website-create">
      <header className="website-create__bar">
        <StudioLink to="/app" className="website-create__back" aria-label="Back to dashboard">
          <ArrowLeft size={16} />
        </StudioLink>
        <BrandLogo height={22} variant="on-light" />
        <span className="website-create__badge">Studio</span>
        {canCancel && (
          <button type="button" className="website-create__cancel" onClick={onCancel}>
            Back to editor
          </button>
        )}
      </header>

      <main className="website-create__main">
        <div className="website-create__hero">
          <p className="website-create__mark" aria-hidden>✳</p>
          <h1>What are we building today?</h1>
          {business ? (
            <p className="website-create__context">
              {business.name}
              {business.category ? ` · ${business.category}` : ""}
              {context ? ` · ${context.products + context.services} offerings · ${context.portfolio} projects · ${context.testimonials} reviews` : ""}
            </p>
          ) : (
            <p className="website-create__context">Add a business profile before creating a website.</p>
          )}
        </div>

        {generation.loadState === "loading" || generation.loadState === "idle" ? (
          <p className="website-create__status" role="status"><Loader2 size={16} className="studio-spin" /> Loading your business…</p>
        ) : generation.loadState === "error" ? (
          <div className="website-create__alert" role="alert">
            <p>Couldn't load your businesses.</p>
            <button type="button" onClick={generation.load}>Retry</button>
          </div>
        ) : generation.businesses.length === 0 ? (
          <StudioLink to="/app/business" className="website-create__primary">Add a business</StudioLink>
        ) : generation.progress ? (
          <GenerationWorkspace generation={generation} progress={generation.progress} />
        ) : (
          <form
            className="website-create__composer"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            {generation.businesses.length > 1 && (
              <label className="website-create__business">
                <span>Business</span>
                <select
                  value={generation.businessId ?? ""}
                  onChange={(event) => generation.setBusinessId(Number(event.target.value))}
                >
                  {generation.businesses.map((item) => (
                    <option key={item.id} value={item.id}>{item.category ? `${item.name} · ${item.category}` : item.name}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="sr-only" htmlFor={`${id}-prompt`}>Describe the website</label>
            <textarea
              id={`${id}-prompt`}
              value={prompt}
              maxLength={PROMPT_MAX_LENGTH}
              rows={4}
              placeholder="Describe the website, audience, goal and style. Your business details are already included."
              aria-invalid={touched && Boolean(issue)}
              onChange={(event) => {
                generation.setPrompt(event.target.value);
                if (generation.error) generation.clearError();
              }}
            />
            <div className="website-create__composer-bar">
              <span>{prompt.length}/{PROMPT_MAX_LENGTH}</span>
              <button type="submit" className="website-create__primary" disabled={short}>
                <Sparkles size={15} /> Generate website
              </button>
            </div>
            {touched && issue && <p className="website-create__error">{issue}</p>}
            {generation.error && (
              <div className="website-create__alert" role="alert">
                <p>{generation.error.message}</p>
                <button type="button" onClick={() => void generation.generate()}>Retry</button>
              </div>
            )}
          </form>
        )}

        {!generation.progress && generation.loadState === "ready" && business && (
          <>
            <div className="website-create__chips">
              {examples.map((example) => (
                <button key={example} type="button" onClick={() => generation.setPrompt(example)}>{example}</button>
              ))}
            </div>
            <Preferences options={generation.options} value={generation.preferences} onChange={generation.setPreferences} />
            <p className="website-create__credits">
              Uses {cost} AI credits{generation.credits !== null ? ` · ${generation.credits} available` : ""}. Nothing is published.
            </p>
          </>
        )}
      </main>
    </div>
  );
}

function Preferences({
  options,
  value,
  onChange,
}: {
  options: StudioOptions | null;
  value: StudioPreferences;
  onChange: (value: StudioPreferences) => void;
}) {
  if (!options) return null;
  return (
    <details className="website-create__prefs">
      <summary>Design preferences <span>Optional</span></summary>
      <div className="website-create__prefs-grid">
        <label>
          Direction
          <select value={value.archetype ?? ""} onChange={(event) => onChange({ ...value, archetype: event.target.value })}>
            <option value="">Let AI choose</option>
            {options.directions.map((direction) => <option key={direction.id} value={direction.id}>{direction.label}</option>)}
          </select>
        </label>
        <label>
          Mood
          <input value={value.style ?? ""} maxLength={120} placeholder="e.g. calm and minimal" onChange={(event) => onChange({ ...value, style: event.target.value })} />
        </label>
        {THEME_PREFERENCE_FIELDS.map((field) => (
          <label key={field}>
            {themeFields[field].label}
            <select
              value={value.theme?.[field] ?? ""}
              onChange={(event) => onChange({ ...value, theme: { ...value.theme, [field]: event.target.value } })}
            >
              <option value="">Auto</option>
              {options.theme[field].map((token) => <option key={token} value={token}>{themeFields[field].tokens[token]?.label ?? token}</option>)}
            </select>
          </label>
        ))}
      </div>
    </details>
  );
}
