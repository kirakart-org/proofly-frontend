import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LandingHeroScene } from "./landing-hero-scene";
import { LandingButton } from "./landing-button";

const DEFAULT_PROMPT =
  "I'm a wedding photographer in Chennai. I want to showcase my photography portfolio, packages, and customer reviews.";

const CHIPS = [
  {
    id: "photographer",
    label: "Photographer",
    prompt: DEFAULT_PROMPT,
    previewTitle: "Wedding photography in Chennai",
    previewText:
      "Recent work, packages and reviews. Send an enquiry to check availability.",
  },
  {
    id: "designer",
    label: "Designer",
    prompt:
      "I'm a freelance designer. I want a website that shows my portfolio, services, and a simple way for clients to get in touch.",
    previewTitle: "Independent design studio",
    previewText:
      "Selected work, services and availability. Send a note to start a project.",
  },
  {
    id: "cafe",
    label: "Café",
    prompt:
      "I run a neighbourhood café. I want a website with our menu, location, opening hours, and a way for customers to contact us.",
    previewTitle: "Neighbourhood café",
    previewText:
      "Menu highlights, hours and location. Send a message or drop by.",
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
            <span>lumora-studios.prooflynk.app</span>
            <span className="stt-hero-ai-example">Example</span>
          </figcaption>
          <div className="stt-hero-ai-preview-body">
            <div className="stt-hero-ai-preview-copy">
              <h2>{active.previewTitle}</h2>
              <p>{active.previewText}</p>
              <LandingButton
                variant="primary"
                asChild
                showArrow
                className="mt-[22px]"
              >
                <span>Get in touch</span>
              </LandingButton>
            </div>
            <div className="stt-hero-ai-preview-visual" aria-hidden="true" />
          </div>
        </div>
      </figure>
    </section>
  );
}
