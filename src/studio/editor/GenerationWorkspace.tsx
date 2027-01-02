import { Check, Loader2, RotateCcw } from "lucide-react";
import { GENERATION_STEPS, type GenerationProgress } from "../data/generation";
import type { StudioGeneration } from "./use-generation";

function detailLines(detail: Record<string, unknown>) {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(detail)) {
    if (typeof value === "string" && value.trim()) lines.push(value);
    else if (typeof value === "number") lines.push(`${key.replace(/_/g, " ")}: ${value}`);
    else if (typeof value === "boolean") lines.push(value ? key.replace(/_/g, " ") : "");
    else if (Array.isArray(value) && value.length) lines.push(value.filter((item) => typeof item === "string").join(", "));
    else if (value && typeof value === "object") {
      const nested = Object.values(value as Record<string, unknown>).filter((item) => typeof item === "string");
      if (nested.length) lines.push(nested.join(" · "));
    }
  }
  return lines.filter(Boolean);
}

export function GenerationWorkspace({
  generation,
  progress,
}: {
  generation: StudioGeneration;
  progress: GenerationProgress;
}) {
  const failed = progress.status === "failed" || Boolean(generation.error);
  const current = progress.current;
  const doneCount = GENERATION_STEPS.filter((step) => progress.completed.includes(step.id)).length;
  const heading = failed
    ? "Generation stopped"
    : current?.label ?? (progress.status === "completed" ? "Your website is ready" : "Starting website generation");
  const status = progress.connection === "recovering"
    ? "Reconnecting to generation progress. Completed stages stay as reported by the server"
    : failed
      ? generation.error?.message ?? "Website generation failed"
      : progress.status === "connecting"
        ? "Waiting for the first generation event"
        : !current && progress.status !== "completed"
          ? "Finishing the editable website"
          : null;

  return (
    <section className="generation-workspace" aria-live="polite" data-failed={failed ? "true" : undefined}>
      <div className="generation-workspace__head">
        <p className="generation-workspace__eyebrow">Website generation</p>
        <p className="generation-workspace__count">{doneCount} of {GENERATION_STEPS.length} stages</p>
      </div>
      <h2>{heading}</h2>
      {status && <p className="generation-workspace__status">{status}</p>}
      {progress.direction && <p className="generation-workspace__direction">Design direction: {progress.direction}</p>}
      <p className="generation-workspace__draft">
        <span className="website-create__draft-mark" aria-hidden />
        This run saves a draft. Nothing is published
      </p>
      <ol className="generation-workspace__timeline">
        {GENERATION_STEPS.map((step, index) => {
          const done = progress.completed.includes(step.id);
          const active = !done && current?.id === step.id && !failed;
          const detail = progress.details[step.id];
          const lines = detail ? detailLines(detail.detail) : [];
          return (
            <li key={step.id} data-state={done ? "done" : active ? "active" : "pending"}>
              <span className="generation-workspace__marker" aria-hidden>
                {done ? <Check size={16} strokeWidth={1.5} /> : active ? <Loader2 size={16} strokeWidth={1.5} className="website-create__spin" /> : index + 1}
              </span>
              <div>
                <strong>{done ? step.done : step.label}</strong>
                {done && (detail?.message || lines.length > 0) && (
                  <details>
                    <summary>Details</summary>
                    {detail?.message && <p>{detail.message}</p>}
                    {lines.map((line) => <p key={line}>{line}</p>)}
                  </details>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {failed && (
        <button type="button" className="website-create__primary" onClick={() => void generation.generate()}>
          <RotateCcw size={16} strokeWidth={1.5} /> Retry generation
        </button>
      )}
    </section>
  );
}
