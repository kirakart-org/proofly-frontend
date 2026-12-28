import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LandingHeroScene } from "./landing-hero-scene";
import { LandingButton } from "./landing-button";

const DEFAULT_PROMPT =
  "Create a warm editorial website for The Daily Crumb, an artisan bakery. Use a cream background, dark brown text, rust accents, elegant serif typography, and a croissant hero image. Include the headline 'Baked slowly, shared daily.', a menu for sourdough and pastries, our bakery story, customer reviews, opening hours, and a contact section.";

const CHIPS = [
  {
    id: "photographer",
    label: "Photography",
    prompt:
      "Create a cinematic photography studio website for Noa Varga. Use a dark noir palette, elegant serif typography, and a dramatic canyon photograph as the fullscreen hero. Include the headline 'Light, held for a moment', portfolio, about, commissions, and contact sections, plus a book a session button.",
    previewTitle: "Light, held",
    previewText:
      "Quiet, cinematic photographs of wild places and the people who move through them.",
    previewImage:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "bakery",
    label: "Bakery",
    prompt: DEFAULT_PROMPT,
    previewTitle: "Bread made",
    previewText:
      "Stone-milled heritage grains, a forty-year starter and a wood-fired oven.",
    previewImage:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "agency",
    label: "Digital agency",
    prompt:
      "Create a bold digital agency website for Volt. Use a clean white grid, oversized black typography, electric blue accents, and rounded call-to-action buttons. Include strategy, design and engineering services, selected work, studio, and reviews.",
    previewTitle: "Digital products",
    previewText:
      "We partner with ambitious teams to design, build and launch brands and products people actually love using.",
    previewImage:
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85",
  },
] as const;

type ChipId = (typeof CHIPS)[number]["id"];

export function LandingAiHero({
  titleId,
  onGenerate,
}: {
  titleId: string;
  onGenerate: (prompt: string) => void;
}) {
  const promptId = useId();
  const previewRef = useRef<HTMLDivElement>(null);
  const [prompt, setPrompt] = useState("");
  const [placeholder, setPlaceholder] = useState("");
  const [chip, setChip] = useState<ChipId>("photographer");
  const active = CHIPS.find((item) => item.id === chip) ?? CHIPS[0];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPlaceholder(CHIPS[0].prompt);
      return;
    }

    let timer = 0;
    let exampleIndex = 0;
    let characterIndex = 0;
    let deleting = false;

    const animatePlaceholder = () => {
      const example = CHIPS[exampleIndex].prompt;
      if (deleting) {
        characterIndex -= 1;
        setPlaceholder(example.slice(0, characterIndex));
        if (characterIndex === 0) {
          deleting = false;
          exampleIndex = (exampleIndex + 1) % CHIPS.length;
          timer = window.setTimeout(animatePlaceholder, 350);
          return;
        }
        timer = window.setTimeout(animatePlaceholder, 14);
        return;
      }

      characterIndex += 1;
      setPlaceholder(example.slice(0, characterIndex));
      if (characterIndex === example.length) {
        deleting = true;
        timer = window.setTimeout(animatePlaceholder, 1600);
        return;
      }
      timer = window.setTimeout(animatePlaceholder, 32);
    };

    timer = window.setTimeout(animatePlaceholder, 500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onMove = (event: globalThis.PointerEvent) => {
      const rect = preview.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      preview.style.setProperty("--stt-tilt-x", `${(-y * 10).toFixed(2)}deg`);
      preview.style.setProperty("--stt-tilt-y", `${(x * 12).toFixed(2)}deg`);
    };
    const onLeave = () => {
      preview.style.setProperty("--stt-tilt-x", "0deg");
      preview.style.setProperty("--stt-tilt-y", "0deg");
    };

    preview.addEventListener("pointermove", onMove);
    preview.addEventListener("pointerleave", onLeave);
    return () => {
      preview.removeEventListener("pointermove", onMove);
      preview.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  function applyChip(next: (typeof CHIPS)[number]) {
    setChip(next.id);
    setPrompt(next.prompt);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = prompt.trim();
    if (!value) return;
    onGenerate(value);
  }

  return (
    <section className="stt-hero stt-hero-ai" aria-labelledby={titleId}>
      <LandingHeroScene />
      <div className="stt-hero-ai-glow" aria-hidden="true" />
      <div className="stt-hero-ai-copy">
        <p className="stt-hero-ai-badge">
          AI website builder for freelancers and small businesses
        </p>
        <h1 id={titleId} className="stt-hero-ai-title">
          <span>Tell AI about your business.</span>
          {" "}<span>Get your website ready to</span>
          {" "}
          <span>publish.</span>
        </h1>
        <p className="stt-hero-ai-text">
          Describe what you do. Edit the draft, publish it and share your link.
        </p>

        <form className="stt-hero-ai-prompt" onSubmit={submit}>
          <label className="stt-hero-ai-label" htmlFor={promptId}>
            Describe your business
          </label>
          <textarea
            id={promptId}
            value={prompt}
            placeholder={placeholder}
            onChange={(event) => setPrompt(event.target.value)}
            rows={3}
            maxLength={1200}
            spellCheck
          />
          <div className="stt-hero-ai-prompt-bar">
            <p>Free to start. Sign up to see your draft.</p>
            <LandingButton
              type="submit"
              variant="primary"
              showArrow
              className="w-full md:w-auto"
            >
              Generate
            </LandingButton>
          </div>
        </form>

        <div className="stt-hero-ai-chips" role="group" aria-label="Example prompts">
          {CHIPS.map((item) => (
            <LandingButton
              key={item.id}
              variant="secondary"
              aria-pressed={item.id === chip}
              onClick={() => applyChip(item)}
            >
              {item.label}
            </LandingButton>
          ))}
        </div>
      </div>

      <figure className="stt-hero-ai-preview">
        <div className="stt-hero-ai-preview-tilt" ref={previewRef}>
          <figcaption className="stt-hero-ai-preview-bar">
            <span className="stt-hero-ai-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              {chip === "photographer"
                ? "noa-varga.prooflynk.app"
                : chip === "bakery"
                  ? "hearth-and-grain.prooflynk.app"
                  : "volt.prooflynk.app"}
            </span>
            <span className="stt-hero-ai-example">Example</span>
          </figcaption>
          {chip === "photographer" && (
            <div
              className="stt-example stt-example-photo"
              style={{ backgroundImage: `url("${active.previewImage}")` }}
            >
              <nav className="stt-example-photo-nav" aria-label="Example navigation">
                <b>Noa Varga</b>
                <div><span>Portfolio</span><span>About</span><span>Commissions</span><span>Contact</span></div>
                <button type="button">Book a session</button>
              </nav>
              <div className="stt-example-photo-copy">
                <p>Landscape &amp; portrait photographer</p>
                <h2>Light, held<br /><em>for a moment</em></h2>
                <span>{active.previewText}</span>
                <div><button type="button" className="stt-example-gold">View portfolio →</button><button type="button" className="stt-example-outline">Commission a shoot</button></div>
              </div>
              <div className="stt-example-photo-stats">
                <div><b>14</b><span>Countries</span></div>
                <div><b>220+</b><span>Commissions</span></div>
                <div><b>9</b><span>Exhibitions</span></div>
              </div>
            </div>
          )}
          {chip === "bakery" && (
            <div className="stt-example stt-example-bakery">
              <nav className="stt-example-bakery-nav" aria-label="Example navigation">
                <div><span>Our craft</span><span>The bread</span></div>
                <b>Hearth &amp; Grain</b>
                <div><span>Journal</span><span>Visit</span><button type="button">Reserve</button></div>
              </nav>
              <div className="stt-example-bakery-rule"><span>Issue no. 12 · Autumn</span><span>Baked by hand since 1986</span></div>
              <div className="stt-example-bakery-main">
                <div className="stt-example-bakery-copy">
                  <h2>Bread made<br /><em>the slow way.</em></h2>
                  <p>{active.previewText}</p>
                </div>
                <div
                  className="stt-example-bakery-image"
                  style={{ backgroundImage: `url("${active.previewImage}")` }}
                  aria-hidden="true"
                />
              </div>
            </div>
          )}
          {chip === "agency" && (
            <div className="stt-example stt-example-agency">
              <div className="stt-example-agency-announce">✦ Two project slots open for Q1 · Book your discovery call</div>
              <nav className="stt-example-agency-nav" aria-label="Example navigation">
                <b>volt.</b>
                <div><span>Services</span><span>Work</span><span>Studio</span><span>Reviews</span></div>
                <button type="button">Start a project</button>
              </nav>
              <div className="stt-example-agency-grid">
                <div className="stt-example-agency-tag">● Strategy · Design · Engineering</div>
                <h2>Digital products<br />that <em>move markets</em></h2>
                <p>{active.previewText}</p>
                <div><button type="button" className="stt-example-agency-primary">Start a project →</button><button type="button" className="stt-example-agency-outline">See our work</button></div>
                <div
                  className="stt-example-agency-gradient"
                  style={{ backgroundImage: `url("${active.previewImage}")` }}
                  aria-hidden="true"
                />
              </div>
            </div>
          )}
        </div>
      </figure>
    </section>
  );
}
