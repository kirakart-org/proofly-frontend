import { useRef, useState } from "react";
import type { Plugin } from "@puckeditor/core";
import { Braces, Download, FileUp, History, Palette, Sparkles } from "lucide-react";
import { describeLibrary, normalizeStudioData } from "../data/document";
import { corners, defaultTheme, densities, imageStyles, layoutWidths, typographies, type SiteTheme } from "../design/theme";
import type { StudioConfig, StudioData } from "../library/config";
import { PaletteSwatches } from "../library/fields";
import { defaultRootProps, optionsOf, type SiteRootProps } from "../library/root";
import { studioTemplates } from "../templates";
import { GeneratePanel } from "./GeneratePanel";
import { StudioLink } from "./StudioLink";
import { useStudioPuck, useStudioSession } from "./use-studio";

function useReplaceData() {
  const dispatch = useStudioPuck((s) => s.dispatch);
  return (data: StudioData) => {
    dispatch({ type: "setUi", ui: { itemSelector: null }, recordHistory: false });
    dispatch({ type: "setData", data: () => data as never, recordHistory: true });
  };
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="studio-panel__field">
      <p className="studio-panel__label">{label}</p>
      <div className="studio-segmented" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function DesignPanel() {
  const dispatch = useStudioPuck((s) => s.dispatch);
  const root = useStudioPuck((s) => s.appState.data.root);
  const props: SiteRootProps = { ...defaultRootProps, ...(root.props ?? {}) };
  const update = (patch: Partial<SiteTheme>) =>
    dispatch({ type: "replaceRoot", root: { ...root, props: { ...props, ...patch } } });

  return (
    <div className="studio-panel">
      <h2 className="studio-panel__title">Design</h2>
      <p className="studio-hint">Theme tokens apply across every section.</p>
      <div className="studio-panel__field">
        <p className="studio-panel__label">Palette</p>
        <PaletteSwatches value={props.palette} onChange={(palette) => update({ palette, accent: "" })} />
      </div>
      <Segmented label="Typography" value={props.typography} options={optionsOf(typographies)} onChange={(typography) => update({ typography })} />
      <Segmented label="Corners" value={props.corners} options={optionsOf(corners)} onChange={(c) => update({ corners: c })} />
      <Segmented label="Density" value={props.density} options={optionsOf(densities)} onChange={(density) => update({ density })} />
      <Segmented label="Layout width" value={props.layoutWidth} options={optionsOf(layoutWidths)} onChange={(layoutWidth) => update({ layoutWidth })} />
      <Segmented label="Image treatment" value={props.imageStyle} options={optionsOf(imageStyles)} onChange={(imageStyle) => update({ imageStyle })} />
      <button type="button" className="studio-btn studio-btn--block" onClick={() => update(defaultTheme)}>Reset theme</button>
    </div>
  );
}

function download(name: string, value: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function ProjectPanel() {
  const data = useStudioPuck((s) => s.appState.data) as StudioData;
  const replace = useReplaceData();
  const { notify } = useStudioSession();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<string | null>(null);

  const importFile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      const source = parsed?.data ?? parsed;
      if (!Array.isArray(source?.content)) throw new Error("missing content");
      replace(normalizeStudioData(source));
      notify("Website imported");
    } catch {
      notify("That file isn't a valid studio website");
    }
  };

  return (
    <div className="studio-panel">
      <h2 className="studio-panel__title">Project</h2>
      <div className="studio-panel__field">
        <p className="studio-panel__label">Templates</p>
        {studioTemplates.map((t) => (
          <div key={t.id} className="studio-template">
            <p className="studio-template__name">{t.name}</p>
            <p className="studio-template__desc">{t.description}</p>
            {pending === t.id ? (
              <div className="studio-row">
                <button type="button" className="studio-btn studio-btn--primary" onClick={() => { replace(t.create()); setPending(null); notify(`Loaded ${t.name}`); }}>
                  Replace page
                </button>
                <button type="button" className="studio-btn" onClick={() => setPending(null)}>Cancel</button>
              </div>
            ) : (
              <button type="button" className="studio-btn" onClick={() => setPending(t.id)}>Use template</button>
            )}
          </div>
        ))}
      </div>
      <div className="studio-panel__field">
        <p className="studio-panel__label">Data</p>
        <button type="button" className="studio-btn studio-btn--block" onClick={() => download("prooflynk-website.json", data)}>
          <Download size={14} /> Export website JSON
        </button>
        <button type="button" className="studio-btn studio-btn--block" onClick={() => fileRef.current?.click()}>
          <FileUp size={14} /> Import website JSON
        </button>
        <button type="button" className="studio-btn studio-btn--block" onClick={() => download("prooflynk-library.json", describeLibrary())}>
          <Braces size={14} /> Export component schema
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importFile(file);
            e.target.value = "";
          }}
        />
      </div>
      <div className="studio-panel__field">
        <p className="studio-panel__label">Legacy builder</p>
        <p className="studio-hint">Open your previous website drafts and publish from the legacy builder.</p>
        <StudioLink to="/app/builder/legacy" className="studio-btn studio-btn--block">
          <History size={14} /> Open legacy builder
        </StudioLink>
      </div>
    </div>
  );
}

export function createStudioPlugins(withGeneration = false): Plugin<StudioConfig>[] {
  const plugins: Plugin<StudioConfig>[] = [
    { name: "design", label: "Design", icon: <Palette />, render: DesignPanel },
    { name: "project", label: "Project", icon: <Braces />, render: ProjectPanel },
  ];
  if (withGeneration) plugins.push({ name: "generate", label: "AI", icon: <Sparkles />, render: GeneratePanel });
  return plugins;
}
