import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useProofly } from "../hooks/use-proofly";
import { createDocument } from "./data/document";
import { StudioGenerator } from "./data/generation";
import { hasGeneratedDesignRecord, hasStudioDraft, loadStudioDocumentForBusiness, localStudioStorage, markStudioPreview, studioDraftUpdatedAt } from "./data/storage";
import { hasLegacyWebsiteDraft } from "./data/website-editor";
import {
  legacyStudioDocumentId,
  resolveWebsiteJourney,
  studioDocumentId,
  type WebsiteCreationState,
} from "./data/website-journey";
import { StudioEditor } from "./editor/StudioEditor";
import { useStudioGeneration, type StudioGenerationConfig } from "./editor/use-generation";
import { WebsiteOnboarding } from "./editor/WebsiteOnboarding";
import { blankTemplate } from "./templates/daily-crumb";

const generator = new StudioGenerator();

type BusinessContext = { products: number; services: number; portfolio: number; testimonials: number };

function ownerKey(userId: number | null, email: string | null) {
  if (userId !== null) return `user-${userId}`;
  if (email) return `email-${email}`;
  return null;
}

function countRecords(value: unknown) {
  if (Array.isArray(value)) return value.length;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["items", "products", "services", "projects", "testimonials", "data"]) {
      if (Array.isArray(record[key])) return record[key].length;
    }
  }
  return 0;
}

function migrateStudioDraft(documentId: string, legacyId: string) {
  if (localStudioStorage.load(documentId)) return;
  const legacy = localStudioStorage.load(legacyId);
  if (legacy) localStudioStorage.save({ ...legacy, id: documentId });
}

export default function ExperimentalStudioPage() {
  const { isAuthenticated, isAuthLoading, userId, userEmail, data, businessStatus } = useProofly();
  const [params] = useSearchParams();
  const requestedBusinessId = Number(params.get("business"));
  const profileBusinessId = Number.isSafeInteger(requestedBusinessId) && requestedBusinessId > 0
    ? requestedBusinessId
    : typeof data.business.id === "number" ? data.business.id : null;
  const [businessId, setBusinessId] = useState<number | null>(profileBusinessId);
  const owner = isAuthenticated ? ownerKey(userId, userEmail) : null;
  const documentId = owner && businessId ? studioDocumentId(owner, businessId) : owner ? legacyStudioDocumentId(owner) : "experimental";
  const legacyId = owner ? legacyStudioDocumentId(owner) : "experimental";

  const [ready, setReady] = useState(false);
  const [serverWebsite, setServerWebsite] = useState(false);
  const [forceOnboarding, setForceOnboarding] = useState(false);
  const [journeyState, setJourneyState] = useState<WebsiteCreationState>("no_website");
  const [context, setContext] = useState<BusinessContext | null>(null);
  const [editorEpoch, setEditorEpoch] = useState(0);

  const generationConfig = useMemo<StudioGenerationConfig>(
    () => ({ generator, userId, authenticated: isAuthenticated, defaultBusinessId: businessId }),
    [userId, isAuthenticated, businessId],
  );
  const generation = useStudioGeneration(isAuthenticated ? generationConfig : undefined, documentId);

  useEffect(() => {
    setBusinessId(profileBusinessId);
  }, [profileBusinessId]);

  useEffect(() => {
    if (generation?.businessId) setBusinessId(generation.businessId);
  }, [generation?.businessId]);

  useEffect(() => {
    const previous = document.title;
    document.title = "Studio · Prooflynk";
    return () => {
      document.title = previous;
    };
  }, []);

  useEffect(() => {
    setForceOnboarding(false);
    setReady(false);
    setServerWebsite(false);
    if (!isAuthenticated || businessStatus === "loading") return;
    if (!businessId) {
      setReady(true);
      return;
    }

    let cancelled = false;
    migrateStudioDraft(documentId, legacyId);
    const discovered = loadStudioDocumentForBusiness(businessId, documentId, legacyId);
    if (discovered && !hasStudioDraft(documentId)) {
      localStudioStorage.save({ ...discovered, id: documentId });
    }

    const controller = new AbortController();
    generator
      .loadLatestWebsite(businessId, controller.signal)
      .then((latest) => {
        if (cancelled) return;
        const localUpdated = studioDraftUpdatedAt(documentId);
        const serverNewer = Boolean(latest?.updatedAt && localUpdated && latest.updatedAt > localUpdated);
        if (latest && (!hasStudioDraft(documentId) || serverNewer)) {
          localStudioStorage.save(createDocument(latest.studioData, documentId));
          markStudioPreview(businessId);
        }
        setServerWebsite(Boolean(latest));
      })
      .catch(() => {
        if (!cancelled) setServerWebsite(false);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });

    Promise.all([
      api.get(`/products?business_id=${businessId}`).catch(() => []),
      api.get(`/services/business/${businessId}`).catch(() => []),
      api.get(`/portfolio?business_id=${businessId}`).catch(() => []),
      api.get(`/testimonials?business_id=${businessId}`).catch(() => []),
    ]).then(([products, services, portfolio, testimonials]) => {
      if (cancelled) return;
      setContext({
        products: countRecords(products),
        services: countRecords(services),
        portfolio: countRecords(portfolio),
        testimonials: countRecords(testimonials),
      });
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isAuthenticated, businessStatus, businessId, documentId, legacyId]);

  useEffect(() => {
    if (!generation?.pending) return;
    localStudioStorage.save(createDocument(generation.pending.studioData, documentId));
    generation.persistDesign(generation.pending.studioData);
    if (businessId) {
      markStudioPreview(businessId);
      void generator.saveWebsite(businessId, generation.pending.studioData).catch(() => {});
    }
    generation.consumePending();
    setForceOnboarding(false);
    setServerWebsite(true);
    setJourneyState("generated");
    setEditorEpoch((value) => value + 1);
  }, [generation, documentId, businessId]);

  const evidence = {
    hasStudioDraft: hasStudioDraft(documentId),
    hasGeneratedDesign: hasGeneratedDesignRecord(documentId),
    hasServerStudioWebsite: serverWebsite,
    hasLegacyDraft: hasLegacyWebsiteDraft(userId, userEmail),
    isPublished: Boolean(data.business.isPublished),
    forceOnboarding,
  };
  const journey = resolveWebsiteJourney(evidence);

  useEffect(() => {
    if (!ready) return;
    if (generation?.progress) setJourneyState("generating");
    else if (forceOnboarding || !journey.openEditor) setJourneyState(journey.state === "no_website" ? "onboarding" : journey.state);
    else setJourneyState(data.business.isPublished ? "published" : journey.state === "generated" ? "editing" : journey.state);
  }, [ready, generation?.progress, forceOnboarding, journey.openEditor, journey.state, data.business.isPublished]);

  if (isAuthLoading || businessStatus === "loading" || !ready) {
    return <div className="auth-restore-state" role="status" data-journey={journeyState}>Loading studio...</div>;
  }

  const showEditor = journey.openEditor && hasStudioDraft(documentId) && !generation?.progress;

  if (!showEditor) {
    if (!generation) return <div className="auth-restore-state" role="status">Loading studio...</div>;
    return (
      <WebsiteOnboarding
        generation={generation}
        business={generation.businesses.find((item) => item.id === (generation.businessId ?? businessId)) ?? null}
        context={context}
        canCancel={forceOnboarding && hasStudioDraft(documentId)}
        onCancel={() => setForceOnboarding(false)}
      />
    );
  }

  return (
    <StudioEditor
      key={`${documentId}:${editorEpoch}`}
      documentId={documentId}
      createInitialData={blankTemplate.create}
      generation={generationConfig}
      businessId={businessId}
      published={Boolean(data.business.isPublished) && data.business.id === businessId}
      username={data.business.id === businessId ? data.business.slug : ""}
      legacyAvailable={evidence.hasLegacyDraft || evidence.isPublished}
      onCreateNewWebsite={() => setForceOnboarding(true)}
      onReloadLatest={async () => {
        if (!businessId) return;
        const latest = await generator.loadLatestWebsite(businessId);
        if (latest) {
          localStudioStorage.save(createDocument(latest.studioData, documentId));
          markStudioPreview(businessId);
        }
        setEditorEpoch((value) => value + 1);
      }}
    />
  );
}

export type { WebsiteCreationState };
