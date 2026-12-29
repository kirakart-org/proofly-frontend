import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Puck, type Dictionary, type UiState } from "@puckeditor/core";
import "@puckeditor/core/no-external.css";
import { api } from "../../api.js";
import { useProofly } from "../../hooks/use-proofly";
import { getPublicProfileUrl } from "../../lib/public-profile";
import { createDocument, type StudioDocument } from "../data/document";
import { localStudioStorage, markStudioPreview, type StudioStorage } from "../data/storage";
import {
  loadOwnedBusiness,
  publishStudioWebsite,
  readPublishError,
  studioStatusLabel,
  unpublishStudioWebsite,
  type StudioPublishState,
} from "../data/publishing";
import { STUDIO_FONT_HREF } from "../design/theme";
import { studioConfig, type StudioData } from "../library/config";
import { studioOverrides } from "./overrides";
import { createStudioPlugins } from "./plugins";
import { useStudioGeneration, type StudioGenerationConfig } from "./use-generation";
import { StudioSessionContext, studioViewports } from "./use-studio";
import "../design/site.css";
import "./studio-editor.css";

const dictionary: Dictionary = {
  "plugin-blocks": "Sections",
  "plugin-outline": "Layers",
  "outline-header-title": "Layers",
  "plugin-fields": "Inspect",
  "label-page": "Website",
  "header-publish": "Save",
};

const iframe = { enabled: true, waitForStyles: true };
const dnd = { enableDragHandle: true };

function initialUi(): Partial<UiState> {
  const width = window.innerWidth < 640 ? 390 : window.innerWidth < 1024 ? 820 : 1280;
  return { rightSideBarVisible: true, viewports: { current: { width, height: "auto" }, controlsVisible: false, options: studioViewports } };
}

export type StudioEditorProps = {
  documentId: string;
  createInitialData: () => StudioData;
  storage?: StudioStorage;
  generation?: StudioGenerationConfig;
  businessId?: number | null;
  published?: boolean;
  username?: string;
  legacyAvailable?: boolean;
  onCreateNewWebsite?: () => void;
  onReloadLatest?: () => Promise<void>;
};

export function StudioEditor({
  documentId,
  createInitialData,
  storage = localStudioStorage,
  generation: generationConfig,
  businessId = null,
  published = false,
  username = "",
  legacyAvailable = false,
  onCreateNewWebsite,
  onReloadLatest,
}: StudioEditorProps) {
  const { openUpgradeModal, reloadBusiness } = useProofly();
  const [initial] = useState(() => {
    const stored = storage.load(documentId);
    return { data: stored?.data ?? createInitialData(), savedAt: stored?.updatedAt ?? null };
  });
  const [ui] = useState(initialUi);
  const [savedAt, setSavedAt] = useState<string | null>(initial.savedAt);
  const [dirty, setDirty] = useState(false);
  const [isPublished, setIsPublished] = useState(published);
  const [publicUrl, setPublicUrl] = useState(published ? getPublicProfileUrl(username) : "");
  const [publishState, setPublishState] = useState<StudioPublishState>(published ? "published" : initial.savedAt ? "saved" : "unsaved");
  const [toast, setToast] = useState<string | null>(null);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [conflict, setConflict] = useState(false);
  const baseline = useRef(JSON.stringify(initial.data));
  const toastTimer = useRef<number | undefined>(undefined);
  const busy = useRef(false);
  const dirtyRef = useRef(false);
  const generation = useStudioGeneration(generationConfig, documentId);
  const withGeneration = Boolean(generationConfig);
  const plugins = useMemo(() => createStudioPlugins(withGeneration), [withGeneration]);
  const persistDesign = generation?.persistDesign;
  const generating = Boolean(generation?.progress);
  const working = publishState === "saving" || publishState === "publishing" || publishState === "unpublishing";

  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("studio-theme");
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = STUDIO_FONT_HREF;
    document.head.appendChild(link);
    return () => {
      html.classList.remove("studio-theme");
      link.remove();
      window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!businessId) return;
    let active = true;
    loadOwnedBusiness(api, businessId).then((business) => {
      if (!active) return;
      setIsPublished(business.is_published);
      setPublicUrl(business.is_published ? getPublicProfileUrl(business.username) : "");
      setPublishState((current) => current === "saving" || current === "publishing" || current === "unpublishing" || dirtyRef.current ? current : business.is_published ? "published" : "saved");
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, [businessId]);

  useEffect(() => {
    if (!dirty && !generating && !working) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, generating, working]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const persistLocal = useCallback((data: StudioData) => {
    const doc: StudioDocument = createDocument(data, documentId);
    storage.save(doc);
    persistDesign?.(data);
    setSavedAt(doc.updatedAt);
    if (businessId) markStudioPreview(businessId);
    return doc;
  }, [businessId, documentId, persistDesign, storage]);

  const markSaved = useCallback((data: StudioData) => {
    persistLocal(data);
    baseline.current = JSON.stringify(data);
    dirtyRef.current = false;
    setDirty(false);
    setConflict(false);
  }, [persistLocal]);

  const save = useCallback(
    async (data: StudioData) => {
      if (busy.current) return;
      if (conflict) {
        notify("A newer draft is already saved. Reload the latest version before saving.");
        return;
      }
      busy.current = true;
      setPublishState("saving");
      try {
        persistLocal(data);
        if (businessId && generationConfig?.generator) {
          await generationConfig.generator.saveWebsite(businessId, data);
        }
        markSaved(data);
        setPublishState(isPublished ? "published" : "saved");
        notify("Draft saved");
      } catch (error) {
        const failure = readPublishError(error);
        dirtyRef.current = true;
        setDirty(true);
        setPublishState(failure.conflict ? "unsaved" : isPublished ? "published" : "unsaved");
        notify(failure.message);
        if (failure.conflict) setConflict(true);
      } finally {
        busy.current = false;
      }
    },
    [businessId, conflict, generationConfig, isPublished, markSaved, notify, persistLocal],
  );

  const publish = useCallback(
    async (data: StudioData) => {
      if (busy.current) return;
      if (conflict) {
        notify("A newer draft is already saved. Reload the latest version before publishing.");
        return;
      }
      if (!businessId || !generationConfig?.generator) {
        notify("Choose a business before publishing.");
        return;
      }
      busy.current = true;
      setPublishState("publishing");
      try {
        persistLocal(data);
        const result = await publishStudioWebsite({
          generator: generationConfig.generator,
          client: api,
          businessId,
          studioData: data,
        });
        markSaved(data);
        setIsPublished(true);
        setPublicUrl(result.publicUrl);
        setPublishState("published");
        reloadBusiness();
        notify(`Published revision ${result.revision}`);
      } catch (error) {
        const failure = readPublishError(error);
        dirtyRef.current = true;
        setDirty(true);
        setPublishState("publish_failed");
        notify(failure.message);
        if (failure.upgrade) openUpgradeModal();
        if (failure.conflict) setConflict(true);
      } finally {
        busy.current = false;
      }
    },
    [businessId, conflict, generationConfig, markSaved, notify, openUpgradeModal, persistLocal, reloadBusiness],
  );

  const unpublish = useCallback(async () => {
    if (busy.current || !businessId) return;
    busy.current = true;
    setConfirmUnpublish(false);
    setPublishState("unpublishing");
    try {
      await unpublishStudioWebsite({ client: api, businessId });
      setIsPublished(false);
      setPublicUrl("");
      setPublishState("unpublished");
      reloadBusiness();
      notify("Website unpublished. Your draft and published snapshot were kept.");
    } catch (error) {
      setPublishState("publish_failed");
      notify(readPublishError(error).message);
    } finally {
      busy.current = false;
    }
  }, [businessId, notify, reloadBusiness]);

  const reloadLatest = useCallback(async () => {
    if (busy.current) return;
    await onReloadLatest?.();
    setConflict(false);
    dirtyRef.current = false;
    setDirty(false);
  }, [onReloadLatest]);

  const onChange = useCallback((data: StudioData) => {
    const nextDirty = JSON.stringify(data) !== baseline.current;
    dirtyRef.current = nextDirty;
    setDirty(nextDirty);
    if (nextDirty) setPublishState("unsaved");
  }, []);

  const session = useMemo(
    () => ({
      savedAt,
      dirty,
      published: isPublished,
      publishState: dirty && publishState !== "saving" && publishState !== "publishing" && publishState !== "unpublishing" && publishState !== "publish_failed" ? "unsaved" : publishState,
      publicUrl,
      busy: working,
      conflict,
      legacyAvailable,
      save,
      publish,
      unpublish: async () => setConfirmUnpublish(true),
      reloadLatest,
      businessId,
      notify,
      generation,
      onCreateNewWebsite,
    }),
    [savedAt, dirty, isPublished, publishState, publicUrl, working, conflict, legacyAvailable, save, publish, reloadLatest, businessId, notify, generation, onCreateNewWebsite],
  );

  return (
    <StudioSessionContext.Provider value={session}>
      <div className="studio-shell">
        <Puck
          config={studioConfig}
          data={initial.data}
          ui={ui}
          onChange={onChange}
          onPublish={save}
          overrides={studioOverrides}
          plugins={plugins}
          viewports={studioViewports}
          iframe={iframe}
          dnd={dnd}
          dictionary={dictionary}
        />
        {toast && <div className="studio-toast" role="status">{toast}</div>}
        {confirmUnpublish && (
          <div className="studio-dialog" role="dialog" aria-modal="true" aria-labelledby="studio-unpublish-title">
            <div className="studio-dialog__card">
              <h2 id="studio-unpublish-title">Unpublish this website?</h2>
              <p>Visitors will no longer see the public page. Your draft and published snapshot stay saved so you can republish later.</p>
              <div className="studio-dialog__actions">
                <button type="button" className="studio-btn" onClick={() => setConfirmUnpublish(false)}>Cancel</button>
                <button type="button" className="studio-btn studio-btn--primary" onClick={() => void unpublish()}>Unpublish</button>
              </div>
            </div>
          </div>
        )}
        <span className="sr-only">{studioStatusLabel(session.publishState)}</span>
      </div>
    </StudioSessionContext.Provider>
  );
}
