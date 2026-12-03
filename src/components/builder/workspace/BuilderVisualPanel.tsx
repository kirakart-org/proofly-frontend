import { useEffect, useMemo, useState } from "react";
import { MousePointer2, Redo2, Undo2 } from "lucide-react";
import type { BuilderProject, PreviewElement } from "../../../lib/builder/types";
import { BuilderPreviewPanel } from "./BuilderPreviewPanel";
import { Button } from "../../ui/button";

const editableStyleFields = [
  ["fontSize", "Font size", "text"],
  ["fontWeight", "Font weight", "text"],
  ["color", "Text color", "color"],
  ["backgroundColor", "Background", "color"],
  ["padding", "Padding", "text"],
  ["margin", "Margin", "text"],
  ["width", "Width", "text"],
  ["height", "Height", "text"],
  ["borderRadius", "Corner radius", "text"],
  ["textAlign", "Alignment", "select"],
] as const;

export function BuilderVisualPanel({
  project,
  onRefresh,
  onWake,
  onRouteChange,
  onUpdate,
  onUndo,
  onRedo,
}: {
  project: BuilderProject;
  onRefresh: () => void;
  onWake: () => void;
  onRouteChange: (route: string) => void;
  onUpdate: (elementId: string, patch: Partial<PreviewElement>) => Promise<void>;
  onUndo: () => void;
  onRedo: () => void;
}) {
  const [selectedId, setSelectedId] = useState(project.preview.elements[0]?.id ?? "");
  const [draft, setDraft] = useState<Partial<PreviewElement> | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  useEffect(() => { setDraft(null); setSaveError(""); }, [project.preview]);
  const sourceElement = useMemo(() => project.preview.elements.find((element) => element.id === selectedId), [project.preview.elements, selectedId]);
  const selected = sourceElement
    ? { ...sourceElement, ...draft, styles: { ...sourceElement.styles, ...(draft?.styles ?? {}) } }
    : undefined;
  const previewProject = draft && sourceElement
    ? { ...project, preview: { ...project.preview, elements: project.preview.elements.map((element) => element.id === selectedId ? selected! : element) } }
    : project;
  const updateElement = (patch: Partial<PreviewElement>) => {
    setDraft((current) => ({ ...current, ...patch, styles: patch.styles ? { ...(current?.styles ?? {}), ...patch.styles } : current?.styles }));
    setSaveError("");
  };
  const updateStyle = (key: string, value: string) => {
    if (!selected) return;
    updateElement({ styles: { ...selected.styles, [key]: value } });
  };
  const applyChanges = async () => {
    if (!selected || !draft) return;
    setSaving(true);
    setSaveError("");
    try { await onUpdate(selected.id, draft); setDraft(null); }
    catch (reason) { setSaveError(reason instanceof Error ? reason.message : "Could not save this visual change."); }
    finally { setSaving(false); }
  };
  const discardDraft = () => {
    if (draft && !window.confirm("Discard unsaved visual changes?")) return false;
    setDraft(null);
    return true;
  };
  return (
    <div className="builder-visual-editor">
      <div className="builder-visual-toolbar">
        <span><MousePointer2 size={14} /> Select an element in the preview to edit it.</span>
        <div>
          <Button size="sm" variant="outline" onClick={onUndo} disabled={!project.visualUndoStack.length}><Undo2 size={14} /> Undo</Button>
          <Button size="sm" variant="outline" onClick={onRedo} disabled={!project.visualRedoStack.length}><Redo2 size={14} /> Redo</Button>
        </div>
      </div>
      <div className="builder-visual-body">
        <BuilderPreviewPanel project={previewProject} onRefresh={() => { if (discardDraft()) onRefresh(); }} onWake={() => { if (discardDraft()) onWake(); }} onRouteChange={(route) => { if (discardDraft()) onRouteChange(route); }} selectable selectedId={selectedId} onSelect={(element) => {
          if (!discardDraft()) return;
          setSelectedId(element.id);
        }} />
        <aside className="builder-inspector">
          {selected ? (
            <>
              <div className="builder-inspector-heading"><h3>Element properties</h3><span>{selected.tag}</span></div>
              <p className="builder-inspector-element">{selected.name}</p>
              <label>Text content<textarea value={selected.text} onChange={(event) => updateElement({ text: event.target.value })} rows={3} /></label>
              {selected.tag === "img" && <label>Image URL<input type="url" value={selected.imageUrl ?? ""} onChange={(event) => updateElement({ imageUrl: event.target.value })} placeholder="https://example.com/image.jpg" />{selected.imageUrl && <img className="builder-inspector-image" src={selected.imageUrl} alt="Selected project image" />}</label>}
              {editableStyleFields.map(([key, label, type]) => (
                <label key={key}>{label}
                  {type === "select" ? (
                    <select value={selected.styles[key] ?? "left"} onChange={(event) => updateStyle(key, event.target.value)}>
                      <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                    </select>
                  ) : <input type={type} value={selected.styles[key] ?? (type === "color" ? "#000000" : "")} onChange={(event) => updateStyle(key, event.target.value)} />}
                </label>
              ))}
              {draft && <div className="builder-visual-save"><Button size="sm" variant="accent" disabled={saving} onClick={() => void applyChanges()}>{saving ? "Saving..." : "Save changes"}</Button><Button size="sm" variant="outline" disabled={saving} onClick={() => { if (discardDraft()) setSaveError(""); }}>Discard</Button></div>}
              {saveError && <p className="builder-visual-error" role="alert">{saveError}</p>}
              <div className="builder-source-map"><small>Mock source mapping</small><code>{selected.filePath}:{selected.lineNumber}</code><span>Changes update the preview and this generated file.</span></div>
            </>
          ) : <p className="builder-inspector-empty">Select an element in the preview to inspect its properties.</p>}
        </aside>
      </div>
    </div>
  );
}
