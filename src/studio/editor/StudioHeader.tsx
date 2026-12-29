import { useEffect, useRef } from "react";
import { ArrowLeft, Check, Eye, History, Loader2, Monitor, PanelLeft, PanelRight, Pencil, Redo2, Save, Smartphone, Sparkles, Tablet, Undo2 } from "lucide-react";
import { studioStatusLabel } from "../data/publishing";
import { BrandLogo } from "../../components/site/brand-logo";
import type { StudioData } from "../library/config";
import { directionLabel } from "./GeneratePanel";
import { StudioLink } from "./StudioLink";
import { findDesign } from "./use-generation";
import { studioViewports, useStudioPuck, useStudioSession } from "./use-studio";

const viewportIcons = { desktop: Monitor, tablet: Tablet, mobile: Smartphone };

export function StudioHeader() {
  const session = useStudioSession();
  const dispatch = useStudioPuck((s) => s.dispatch);
  const data = useStudioPuck((s) => s.appState.data) as StudioData;
  const ui = useStudioPuck((s) => s.appState.ui);
  const history = useStudioPuck((s) => s.history);
  const previewing = ui.previewMode === "interactive";
  const title = data.root.props?.title || "Untitled website";
  const { generation, notify } = session;
  const pending = generation?.pending ?? null;
  const consumePending = generation?.consumePending;
  const applied = useRef<string | null>(null);
  const design = generation ? findDesign(generation.designs, data) : null;
  const status = studioStatusLabel(session.publishState);
  const working = session.busy;

  useEffect(() => {
    if (!pending || applied.current === pending.generationId) return;
    applied.current = pending.generationId;
    const wide = window.matchMedia("(min-width: 638px)").matches;
    dispatch({
      type: "setUi",
      ui: { itemSelector: null, previewMode: "edit", leftSideBarVisible: wide, rightSideBarVisible: true },
      recordHistory: false,
    });
    dispatch({ type: "setData", data: () => pending.studioData as never, recordHistory: true });
    consumePending?.();
    void session.save(pending.studioData as StudioData);
    notify("Website generated");
  }, [pending, consumePending, dispatch, notify, session]);

  const failure = generation?.error ?? null;
  const generatorOpen = ui.plugin.current === "generate" && ui.leftSideBarVisible;
  const announced = useRef<typeof failure>(null);
  useEffect(() => {
    if (!failure || announced.current === failure) return;
    announced.current = failure;
    if (!generatorOpen) notify("Website generation failed. Open the AI assistant to retry.");
  }, [failure, generatorOpen, notify]);

  const setViewport = (width: number) =>
    dispatch({
      type: "setUi",
      ui: (prev) => ({ viewports: { ...prev.viewports, current: { width, height: "auto" } } }),
      recordHistory: false,
    });

  const togglePreview = () => {
    const wide = window.matchMedia("(min-width: 638px)").matches;
    dispatch({
      type: "setUi",
      ui: previewing
        ? { previewMode: "edit", leftSideBarVisible: wide, rightSideBarVisible: wide }
        : { previewMode: "interactive", leftSideBarVisible: false, rightSideBarVisible: false, itemSelector: null },
      recordHistory: false,
    });
  };

  return (
    <header className="studio-header" data-preview={previewing || undefined}>
      <div className="studio-header__group">
        <StudioLink to="/app" className="studio-icon-btn" title="Back to dashboard" aria-label="Back to dashboard">
          <ArrowLeft size={17} />
        </StudioLink>
        <BrandLogo height={22} variant="on-light" className="studio-header__logo" />
        <span className="studio-badge">Studio</span>
        <span className="studio-divider" />
        <button
          type="button"
          className="studio-title"
          title="Edit website settings"
          onClick={() => dispatch({ type: "setUi", ui: { itemSelector: null, rightSideBarVisible: true, previewMode: "edit" } })}
        >
          <span className="studio-title__name">{title}</span>
          <span className="studio-title__status">
            {design ? `${directionLabel(design.spec.direction.archetype, generation?.options ?? null)} · ${status}` : status}
          </span>
        </button>
        <StudioLink to="/app/builder/legacy" className="studio-legacy-link" title="Open legacy builder" aria-label="Open legacy builder">
          <History size={15} />
          <span>Legacy builder</span>
        </StudioLink>
      </div>

      <div className="studio-viewports" role="group" aria-label="Preview size">
        {studioViewports.map((vp) => {
          const Icon = viewportIcons[vp.id];
          const active = ui.viewports.current.width === vp.width;
          return (
            <button
              key={vp.id}
              type="button"
              aria-pressed={active}
              title={`${vp.label} (${vp.width}px)`}
              aria-label={`${vp.label} preview`}
              onClick={() => setViewport(vp.width)}
            >
              <Icon size={15} />
              <span>{vp.label}</span>
            </button>
          );
        })}
      </div>

      <div className="studio-header__group studio-header__group--end">
        {session.onCreateNewWebsite && (
          <button
            type="button"
            className="studio-btn studio-btn--ai"
            title="Create a new website"
            aria-label="Create a new website"
            onClick={session.onCreateNewWebsite}
          >
            <Sparkles size={14} />
            <span className="studio-btn__long">Create new website</span>
            <span className="studio-btn__short">New website</span>
          </button>
        )}
        {!previewing && (
          <>
            <button type="button" className="studio-icon-btn" title="Undo" aria-label="Undo" disabled={!history.hasPast} onClick={() => history.back()}>
              <Undo2 size={16} />
            </button>
            <button type="button" className="studio-icon-btn" title="Redo" aria-label="Redo" disabled={!history.hasFuture} onClick={() => history.forward()}>
              <Redo2 size={16} />
            </button>
            <span className="studio-divider studio-hide-sm" />
            <button
              type="button"
              className="studio-icon-btn studio-hide-sm"
              title="Toggle left panel"
              aria-label="Toggle left panel"
              aria-pressed={ui.leftSideBarVisible}
              onClick={() => dispatch({ type: "setUi", ui: { leftSideBarVisible: !ui.leftSideBarVisible } })}
            >
              <PanelLeft size={16} />
            </button>
            <button
              type="button"
              className="studio-icon-btn studio-hide-sm"
              title="Toggle inspector"
              aria-label="Toggle inspector"
              aria-pressed={ui.rightSideBarVisible}
              onClick={() => dispatch({ type: "setUi", ui: { rightSideBarVisible: !ui.rightSideBarVisible } })}
            >
              <PanelRight size={16} />
            </button>
          </>
        )}
        <button type="button" className="studio-btn" onClick={togglePreview} aria-pressed={previewing} aria-label={previewing ? "Edit" : "Preview"}>
          {previewing ? <Pencil size={14} /> : <Eye size={14} />}
          <span>{previewing ? "Edit" : "Preview"}</span>
        </button>
        {session.publicUrl ? (
          <a className="studio-live-url" href={session.publicUrl} target="_blank" rel="noreferrer" title="Open live website">
            {session.publicUrl.replace("https://", "")}
          </a>
        ) : null}
        {session.conflict ? (
          <button type="button" className="studio-btn" aria-label="Reload latest draft" disabled={working} onClick={() => void session.reloadLatest()}>
            <span>Reload latest</span>
          </button>
        ) : null}
        <button type="button" className="studio-btn" aria-label="Save" disabled={working || session.conflict} onClick={() => void session.save(data)}>
          {session.publishState === "saving" ? <Loader2 size={14} className="studio-spin" /> : session.dirty || !session.savedAt ? <Save size={14} /> : <Check size={14} />}
          <span>{session.publishState === "saving" ? "Saving" : session.dirty || !session.savedAt ? "Save" : "Saved"}</span>
        </button>
        {session.published ? (
          <button type="button" className="studio-btn" aria-label="Unpublish" disabled={working} onClick={() => void session.unpublish()}>
            <span>{session.publishState === "unpublishing" ? "Unpublishing" : "Unpublish"}</span>
          </button>
        ) : null}
        <button type="button" className="studio-btn studio-btn--primary" aria-label="Publish" disabled={working || session.conflict} onClick={() => void session.publish(data)}>
          {session.publishState === "publishing" ? <Loader2 size={14} className="studio-spin" /> : null}
          <span>{session.publishState === "publishing" ? "Publishing" : session.publishState === "publish_failed" ? "Retry publish" : "Publish"}</span>
        </button>
      </div>
    </header>
  );
}
