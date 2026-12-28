import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Puck, type Dictionary, type UiState } from "@puckeditor/core";
import "@puckeditor/core/no-external.css";
import { createDocument, type StudioDocument } from "../data/document";
import { localStudioStorage, type StudioStorage } from "../data/storage";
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
  return { viewports: { current: { width, height: "auto" }, controlsVisible: false, options: studioViewports } };
}

export type StudioEditorProps = {
  documentId: string;
  createInitialData: () => StudioData;
  storage?: StudioStorage;
  generation?: StudioGenerationConfig;
};

export function StudioEditor({ documentId, createInitialData, storage = localStudioStorage, generation: generationConfig }: StudioEditorProps) {
  const [initial] = useState(() => {
    const stored = storage.load(documentId);
    return { data: stored?.data ?? createInitialData(), savedAt: stored?.updatedAt ?? null };
  });
  const [ui] = useState(initialUi);
  const [savedAt, setSavedAt] = useState<string | null>(initial.savedAt);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const baseline = useRef(JSON.stringify(initial.data));
  const toastTimer = useRef<number | undefined>(undefined);
  const generation = useStudioGeneration(generationConfig, documentId);
  const withGeneration = Boolean(generationConfig);
  const plugins = useMemo(() => createStudioPlugins(withGeneration), [withGeneration]);
  const persistDesign = generation?.persistDesign;
  const generating = Boolean(generation?.progress);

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
    if (!dirty && !generating) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, generating]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const save = useCallback(
    (data: StudioData) => {
      const doc: StudioDocument = createDocument(data, documentId);
      try {
        storage.save(doc);
        persistDesign?.(data);
        baseline.current = JSON.stringify(data);
        setSavedAt(doc.updatedAt);
        setDirty(false);
        notify("Draft saved in this browser");
      } catch {
        notify("Couldn't save the draft in this browser");
      }
    },
    [documentId, notify, storage, persistDesign],
  );

  const onChange = useCallback((data: StudioData) => {
    setDirty(JSON.stringify(data) !== baseline.current);
  }, []);

  const session = useMemo(() => ({ savedAt, dirty, save, notify, generation }), [savedAt, dirty, save, notify, generation]);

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
      </div>
    </StudioSessionContext.Provider>
  );
}
