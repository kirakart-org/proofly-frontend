import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createGenerationKey,
  toGenerationError,
  type DesignSpecification,
  type GenerationError,
  type GenerationProgress,
  type GenerationRequest,
  type GenerationResult,
  type StudioBusiness,
  type StudioGenerator,
  type StudioOptions,
  type StudioPreferences,
} from "../data/generation";
import type { StudioData } from "../library/config";

export type StudioGenerationConfig = {
  generator: StudioGenerator;
  userId: number | null;
  authenticated: boolean;
  defaultBusinessId?: number | null;
};

export type GeneratedDesign = {
  id: string;
  businessId: number;
  businessName: string;
  title: string;
  sectionIds: string[];
  spec: DesignSpecification;
  warnings: string[];
};

type LoadState = "idle" | "loading" | "ready" | "error";

const designKey = (documentId: string) => `prooflynk-studio-design:${documentId}`;

function loadDesign(documentId: string): GeneratedDesign | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(designKey(documentId)) ?? "null");
    return parsed?.spec?.direction && Array.isArray(parsed.sectionIds) && Array.isArray(parsed.spec.layout?.sections) ? parsed : null;
  } catch {
    return null;
  }
}

/** Finds the generated design the current page came from, if any. */
export function findDesign(designs: GeneratedDesign[], data: StudioData): GeneratedDesign | null {
  const ids = new Set(data.content.map((s) => String(s.props.id)));
  const candidates = designs.filter((d) => d.sectionIds.some((id) => ids.has(id)));
  if (candidates.length <= 1) return candidates[0] ?? null;
  const root = data.root.props;
  const score = (d: GeneratedDesign) => {
    const dir = d.spec.direction;
    const layout = d.spec.layout.sections.filter((l) =>
      data.content.some((s) => s.props.id === `${l.component}-${l.kind}` && (s.props as { variant?: string }).variant === l.variant),
    ).length;
    return (
      (root?.title === d.title ? 4 : 0) +
      (root?.palette === dir.palette ? 2 : 0) +
      (root?.typography === dir.typography ? 1 : 0) +
      (root?.accent === dir.accent ? 1 : 0) +
      layout
    );
  };
  return candidates.reduce((best, d) => (score(d) > score(best) ? d : best));
}

export function useStudioGeneration(config: StudioGenerationConfig | undefined, documentId: string) {
  const generator = config?.generator;
  const userId = config?.userId ?? null;
  const authenticated = Boolean(config?.authenticated);
  const defaultBusinessId = config?.defaultBusinessId ?? null;

  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [businesses, setBusinesses] = useState<StudioBusiness[]>([]);
  const [options, setOptions] = useState<StudioOptions | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [businessId, setBusinessId] = useState<number | null>(defaultBusinessId);
  const [prompt, setPrompt] = useState("");
  const [preferences, setPreferences] = useState<StudioPreferences>({});
  const [progress, setProgress] = useState<GenerationProgress | null>(null);
  const [error, setError] = useState<GenerationError | null>(null);
  const [designs, setDesigns] = useState<GeneratedDesign[]>(() => {
    const stored = authenticated ? loadDesign(documentId) : null;
    return stored ? [stored] : [];
  });
  const [pending, setPending] = useState<GenerationResult | null>(null);
  const [editing, setEditing] = useState(() => designs.length === 0);

  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const running = useRef<AbortController | null>(null);
  const loader = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      running.current?.abort();
      loader.current?.abort();
    },
    [],
  );

  const load = useCallback(() => {
    if (!generator || !authenticated) return;
    loader.current?.abort();
    const controller = new AbortController();
    loader.current = controller;
    setLoadState("loading");
    Promise.all([generator.loadBusinesses(userId, controller.signal), generator.loadOptions(controller.signal)])
      .then(([list, opts]) => {
        if (controller.signal.aborted) return;
        setBusinesses(list);
        setOptions(opts);
        setLoadState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadState("error");
      });
    generator
      .loadCredits()
      .then((value) => {
        if (!controller.signal.aborted) setCredits(value);
      })
      .catch(() => {});
  }, [generator, authenticated, userId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (defaultBusinessId) setBusinessId(defaultBusinessId);
  }, [defaultBusinessId]);

  const selectedBusinessId = useMemo(() => {
    const owned = (id: number | null | undefined) => id != null && businesses.some((b) => b.id === id);
    return [businessId, designs[0]?.businessId, defaultBusinessId].find(owned) ?? businesses[0]?.id ?? null;
  }, [businessId, businesses, defaultBusinessId, designs]);

  const generate = useCallback(async () => {
    if (!generator || !authenticated || running.current) return;
    const business = businesses.find((b) => b.id === selectedBusinessId);
    if (!business) return;

    const request: GenerationRequest = { businessId: business.id, prompt, preferences };
    const fingerprint = JSON.stringify(request);
    const key = attempt.current?.fingerprint === fingerprint ? attempt.current.key : createGenerationKey();
    attempt.current = { fingerprint, key };

    const controller = new AbortController();
    running.current = controller;
    setError(null);
    let failed = false;
    try {
      const result = await generator.generate(
        { ...request, idempotencyKey: key },
        { signal: controller.signal, onProgress: (p) => !controller.signal.aborted && setProgress(p) },
      );
      if (controller.signal.aborted) return;
      attempt.current = null;
      if (result.creditsRemaining !== null) setCredits(result.creditsRemaining);
      const next: GeneratedDesign = {
        id: result.generationId,
        businessId: business.id,
        businessName: business.name,
        title: result.studioData.root.props?.title ?? "",
        sectionIds: result.studioData.content.map((s) => String(s.props.id)),
        spec: result.designSpecification,
        warnings: result.warnings,
      };
      setDesigns((list) => [next, ...list.filter((d) => d.id !== next.id)].slice(0, 10));
      setEditing(false);
      setPending(result);
    } catch (caught) {
      if (controller.signal.aborted) return;
      const failure = toGenerationError(caught);
      if (!failure.reuseKey) attempt.current = null;
      if (failure.creditsRemaining !== null) setCredits(failure.creditsRemaining);
      setError(failure);
      failed = true;
      setProgress((current) => current ? { ...current, status: "failed", current: null } : current);
    } finally {
      running.current = null;
      if (!controller.signal.aborted && !failed) setProgress(null);
    }
  }, [generator, authenticated, selectedBusinessId, businesses, prompt, preferences]);

  const persistDesign = useCallback(
    (data: StudioData) => {
      if (!authenticated) return;
      const current = findDesign(designs, data);
      try {
        if (current) localStorage.setItem(designKey(documentId), JSON.stringify(current));
        else localStorage.removeItem(designKey(documentId));
      } catch {
        // The design summary is optional after a reload.
      }
    },
    [authenticated, designs, documentId],
  );

  const consumePending = useCallback(() => setPending(null), []);
  const clearError = useCallback(() => setError(null), []);

  return useMemo(
    () =>
      generator
        ? {
            authenticated,
            loadState,
            load,
            businesses,
            options,
            credits,
            businessId: selectedBusinessId,
            setBusinessId,
            prompt,
            setPrompt,
            preferences,
            setPreferences,
            progress,
            error,
            clearError,
            designs,
            persistDesign,
            editing,
            setEditing,
            generate,
            pending,
            consumePending,
          }
        : null,
    [generator, authenticated, loadState, load, businesses, options, credits, selectedBusinessId, prompt, preferences, progress, error, clearError, designs, persistDesign, editing, generate, pending, consumePending],
  );
}

export type StudioGeneration = NonNullable<ReturnType<typeof useStudioGeneration>>;
