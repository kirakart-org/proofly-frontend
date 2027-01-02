import { useEffect, useId, useMemo, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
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
import { corners, densities, imageStyles, layoutWidths, palettes, typographies, type PaletteId } from "../design/theme";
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

type Choice = { id: string; label: string; swatch?: string };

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
  const offerings = context ? context.products + context.services : null;
  const generating = Boolean(generation.progress);

  useEffect(() => {
    if (!business || generation.prompt.trim()) return;
    generation.setPrompt(defaultWebsitePrompt(business.name, business.category));
  }, [business, generation]);

  const submit = () => {
    setTouched(true);
    if (!issue) void generation.generate();
  };

  return (
    <div className="website-create" data-mode={generating ? "generating" : "compose"}>
      <header className="website-create__bar">
        <StudioLink to="/app" className="website-create__back" aria-label="Back to dashboard">
          <ArrowLeft size={16} strokeWidth={1.5} />
        </StudioLink>
        <BrandLogo height={24} variant="auto" />
        <span className="website-create__studio">Studio</span>
        <div className="website-create__bar-end">
          {generation.credits !== null && (
            <span className="website-create__wallet">{generation.credits} credits</span>
          )}
          <span className="website-create__draft">
            <span className="website-create__draft-mark" aria-hidden />
            Draft
          </span>
          {canCancel && (
            <button type="button" className="website-create__cancel" onClick={onCancel}>
              Back to editor
            </button>
          )}
        </div>
      </header>

      <main className="website-create__main">
        <div className="website-create__desk">
          <div className="website-create__hero">
            <h1>
              {business ? (
                <>
                  Website draft for
                  <span>{business.name}</span>
                </>
              ) : (
                "Create a website"
              )}
            </h1>
            {business ? (
              <p className="website-create__lead">
                {business.category ? `${business.category}. ` : ""}
                The first draft uses the offerings, projects and reviews already on this profile
              </p>
            ) : (
              <p className="website-create__lead">Add a business profile before creating a website</p>
            )}
            {business && context && (
              <dl className="website-create__facts">
                <div>
                  <dt>Offerings</dt>
                  <dd>{offerings}</dd>
                </div>
                <div>
                  <dt>Projects</dt>
                  <dd>{context.portfolio}</dd>
                </div>
                <div>
                  <dt>Reviews</dt>
                  <dd>{context.testimonials}</dd>
                </div>
              </dl>
            )}
          </div>

          <div className="website-create__stage">
            {generation.loadState === "loading" || generation.loadState === "idle" ? (
              <p className="website-create__status" role="status">
                <Loader2 size={16} strokeWidth={1.5} className="website-create__spin" /> Loading your business
              </p>
            ) : generation.loadState === "error" ? (
              <div className="website-create__alert" role="alert">
                <p>Could not load your businesses</p>
                <button type="button" className="website-create__retry" onClick={generation.load}>Retry</button>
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
                <label className="website-create__prompt-label" htmlFor={`${id}-prompt`}>Describe the website</label>
                <textarea
                  id={`${id}-prompt`}
                  value={prompt}
                  maxLength={PROMPT_MAX_LENGTH}
                  rows={4}
                  placeholder="Audience, goal and style. Business details are already included"
                  aria-invalid={touched && Boolean(issue)}
                  onChange={(event) => {
                    generation.setPrompt(event.target.value);
                    if (generation.error) generation.clearError();
                  }}
                />
                <div className="website-create__composer-bar">
                  <span className="website-create__count">{prompt.length} / {PROMPT_MAX_LENGTH}</span>
                  <button type="submit" className="website-create__primary" disabled={short}>
                    Generate website
                  </button>
                </div>
                {touched && issue && <p className="website-create__error">{issue}</p>}
                {short && (
                  <p className="website-create__error">
                    Need {cost} credits to generate. {generation.credits} available
                  </p>
                )}
                {generation.error && (
                  <div className="website-create__alert" role="alert">
                    <p>{generation.error.message}</p>
                    <button type="button" className="website-create__retry" onClick={() => void generation.generate()}>Retry</button>
                  </div>
                )}
              </form>
            )}

            {!generating && generation.loadState === "ready" && business && (
              <>
                <section className="website-create__starts" aria-labelledby={`${id}-starts`}>
                  <h2 id={`${id}-starts`}>Starting points</h2>
                  <div className="website-create__starts-list">
                    {examples.map((example, index) => (
                      <button
                        key={example}
                        type="button"
                        aria-pressed={prompt === example}
                        onClick={() => generation.setPrompt(example)}
                      >
                        <span className="website-create__start-index">{String(index + 1).padStart(2, "0")}</span>
                        <span>{example}</span>
                      </button>
                    ))}
                  </div>
                </section>
                <Preferences options={generation.options} value={generation.preferences} onChange={generation.setPreferences} />
              </>
            )}
          </div>

          {!generating && generation.loadState === "ready" && business && (
            <div className="website-create__ledger">
              <p>
                <span>Cost</span>
                <strong>{cost} credits</strong>
              </p>
              <p>
                <span>Available</span>
                <strong>{generation.credits !== null ? `${generation.credits} credits` : "Checking"}</strong>
              </p>
              <p>
                <span>After generate</span>
                <strong>Saved as a draft</strong>
              </p>
              <p>
                <span>Public site</span>
                <strong>Publish from Studio</strong>
              </p>
            </div>
          )}
        </div>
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
      <summary>
        Design preferences
        <span>Optional</span>
      </summary>
      <div className="website-create__prefs-body">
        <ChoiceGroup
          label="Direction"
          value={value.archetype ?? ""}
          options={[
            { id: "", label: "Let AI choose" },
            ...options.directions.map((direction) => ({ id: direction.id, label: direction.label })),
          ]}
          onChange={(archetype) => onChange({ ...value, archetype })}
        />
        <label className="website-create__mood">
          Mood
          <input
            value={value.style ?? ""}
            maxLength={120}
            placeholder="Calm and minimal"
            onChange={(event) => onChange({ ...value, style: event.target.value })}
          />
        </label>
        {THEME_PREFERENCE_FIELDS.map((field) => (
          <ChoiceGroup
            key={field}
            label={themeFields[field].label}
            value={value.theme?.[field] ?? ""}
            options={[
              { id: "", label: "Auto" },
              ...options.theme[field].map((token) => ({
                id: token,
                label: themeFields[field].tokens[token]?.label ?? token,
                swatch: field === "palette" ? palettes[token as PaletteId]?.accent : undefined,
              })),
            ]}
            onChange={(token) => onChange({ ...value, theme: { ...value.theme, [field]: token } })}
          />
        ))}
      </div>
    </details>
  );
}

function ChoiceGroup({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Choice[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="website-create__choice">
      <legend>{label}</legend>
      <div className="website-create__choices">
        {options.map((option) => (
          <button
            key={option.id || "auto"}
            type="button"
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
          >
            {option.swatch && <span className="website-create__swatch" style={{ background: option.swatch }} aria-hidden />}
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
