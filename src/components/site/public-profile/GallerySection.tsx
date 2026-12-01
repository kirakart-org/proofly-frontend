import { ArrowUpRight, ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Project } from "../../../types";
import { Reveal, SafeImage, SectionHeader } from "./shared";
import { safeExternalUrl } from "./utils";

function Lightbox({
  projects,
  index,
  onClose,
  onNavigate,
}: {
  projects: Project[];
  index: number;
  onClose: () => void;
  onNavigate: (next: number) => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const project = projects[index];
  const count = projects.length;
  const link = safeExternalUrl(project.projectUrl);

  const go = useCallback(
    (delta: number) => onNavigate((index + delta + count) % count),
    [count, index, onNavigate],
  );

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowLeft" && count > 1) {
      event.preventDefault();
      go(-1);
    } else if (event.key === "ArrowRight" && count > 1) {
      event.preventDefault();
      go(1);
    } else if (event.key === "Tab") {
      const focusables = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>("button, a[href]") ?? [],
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <div
      ref={dialogRef}
      className="pp-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} — image ${index + 1} of ${count}`}
      onKeyDown={onKeyDown}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button ref={closeRef} type="button" className="pp-lightbox-btn pp-lightbox-close" aria-label="Close gallery" onClick={onClose}>
        <X size={22} aria-hidden="true" />
      </button>
      {count > 1 ? (
        <button type="button" className="pp-lightbox-btn pp-lightbox-prev" aria-label="Previous image" onClick={() => go(-1)}>
          <ChevronLeft size={26} aria-hidden="true" />
        </button>
      ) : null}
      <figure className="pp-lightbox-figure">
        <SafeImage src={project.image} alt={project.title} className="pp-lightbox-img" loading="eager" />
        <figcaption>
          <strong>{project.title}</strong>
          {project.caption ? <span>{project.caption}</span> : null}
          {link ? (
            <a href={link} target="_blank" rel="noopener noreferrer">
              View project <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          ) : null}
        </figcaption>
      </figure>
      {count > 1 ? (
        <button type="button" className="pp-lightbox-btn pp-lightbox-next" aria-label="Next image" onClick={() => go(1)}>
          <ChevronRight size={26} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export function GalleryGrid({ projects }: { projects: Project[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setOpenIndex(null);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  return (
    <>
      <div className="pp-gallery">
        {projects.map((project, index) => (
          <Reveal key={project.id} delay={Math.min(index, 5) * 60} className="pp-grid-item">
            <button
              type="button"
              className="pp-tile"
              aria-label={`Open ${project.title}`}
              onClick={(event) => {
                triggerRef.current = event.currentTarget;
                setOpenIndex(index);
              }}
            >
              <SafeImage src={project.image} alt="" className="pp-tile-img" />
              <span className="pp-tile-overlay">
                <span className="pp-tile-title">{project.title}</span>
                {project.category ? <span className="pp-tile-cat">{project.category}</span> : null}
                <ZoomIn size={18} aria-hidden="true" className="pp-tile-zoom" />
              </span>
            </button>
          </Reveal>
        ))}
      </div>
      {openIndex !== null ? (
        <Lightbox projects={projects} index={openIndex} onClose={close} onNavigate={setOpenIndex} />
      ) : null}
    </>
  );
}

export function GallerySection({ businessName, projects }: { businessName: string; projects: Project[] }) {
  return (
    <section className="pp-section pp-section-alt" id="portfolio" aria-labelledby="pp-portfolio-title">
      <div className="pp-container">
        <Reveal>
          <SectionHeader
            id="pp-portfolio-title"
            eyebrow="Portfolio"
            title="Selected work"
            description={`A look at recent work from ${businessName}.`}
          />
        </Reveal>
        <GalleryGrid projects={projects} />
      </div>
    </section>
  );
}
