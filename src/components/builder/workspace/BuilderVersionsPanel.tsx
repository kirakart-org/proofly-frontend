import { useMemo, useState } from "react";
import { ArrowDownUp, Clock3, RotateCcw, Save } from "lucide-react";
import { builderApi } from "../../../lib/builder/builder-api";
import type { BuilderProject } from "../../../lib/builder/types";
import { Button } from "../../ui/button";

function changedLines(before: string, after: string) {
  const oldLines = before.split("\n");
  const newLines = after.split("\n");
  const changes: Array<{ kind: "same" | "add" | "remove"; text: string }> = [];
  const max = Math.max(oldLines.length, newLines.length);
  for (let index = 0; index < max; index++) {
    if (oldLines[index] === newLines[index]) {
      if (oldLines[index] !== undefined) changes.push({ kind: "same", text: oldLines[index] });
    } else {
      if (oldLines[index] !== undefined) changes.push({ kind: "remove", text: oldLines[index] });
      if (newLines[index] !== undefined) changes.push({ kind: "add", text: newLines[index] });
    }
  }
  return changes;
}

export function BuilderVersionsPanel({
  project,
  ownerId,
  onProjectChange,
  notify,
}: {
  project: BuilderProject;
  ownerId: string;
  onProjectChange: () => Promise<void>;
  notify: (message: string, type?: "success" | "error" | "info") => void;
}) {
  const [firstId, setFirstId] = useState(project.versions[1]?.id ?? project.versions[0]?.id ?? "");
  const [secondId, setSecondId] = useState(project.versions[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const first = project.versions.find((version) => version.id === firstId);
  const second = project.versions.find((version) => version.id === secondId);
  const changedFiles = useMemo(() => {
    if (!first || !second) return [];
    const firstMap = new Map(first.snapshot.files.map((file) => [file.path, file.content]));
    const secondMap = new Map(second.snapshot.files.map((file) => [file.path, file.content]));
    return [...new Set([...firstMap.keys(), ...secondMap.keys()])]
      .filter((path) => firstMap.get(path) !== secondMap.get(path))
      .map((path) => ({ path, before: firstMap.get(path) ?? "", after: secondMap.get(path) ?? "" }));
  }, [first, second]);

  const checkpoint = async () => {
    const label = window.prompt("Checkpoint name", "Manual checkpoint");
    if (!label?.trim()) return;
    setBusy(true);
    try { await builderApi.createVersion(ownerId, project.id, label.trim()); await onProjectChange(); notify("Version checkpoint created.", "success"); }
    catch (reason) { notify(reason instanceof Error ? reason.message : "Could not create version.", "error"); }
    finally { setBusy(false); }
  };

  const restore = async (versionId: string) => {
    const version = project.versions.find((item) => item.id === versionId);
    if (!version || !window.confirm(`Restore “${version.label}”? Current generated files and preview will be replaced.`)) return;
    setBusy(true);
    try { await builderApi.restoreVersion(ownerId, project.id, versionId); await onProjectChange(); notify(`Restored ${version.label}.`, "success"); }
    catch (reason) { notify(reason instanceof Error ? reason.message : "Could not restore version.", "error"); }
    finally { setBusy(false); }
  };

  return (
    <section className="builder-history-panel">
      <header className="builder-panel-heading"><div><span className="builder-panel-icon"><Clock3 size={17} /></span><div><h2>Version history</h2><p>Automatic checkpoints are created after builds and saved edits.</p></div></div><Button size="sm" variant="accent" onClick={() => void checkpoint()} disabled={busy}><Save size={14} /> Create checkpoint</Button></header>
      <div className="builder-history-layout">
        <div className="builder-version-list">
          {project.versions.map((version, index) => (
            <article key={version.id} className={index === 0 ? "is-current" : ""}>
              <span className="builder-version-marker">{index === 0 ? "●" : "○"}</span>
              <div><strong>{version.label}</strong><p>{version.description || "Saved project checkpoint."}</p><small>{new Date(version.createdAt).toLocaleString()}</small></div>
              <Button size="sm" variant="outline" disabled={busy || index === 0} onClick={() => void restore(version.id)}><RotateCcw size={12} /> Restore</Button>
            </article>
          ))}
          {!project.versions.length && <div className="builder-empty-state"><h3>No saved versions yet</h3><p>A version will be created after the first build.</p></div>}
        </div>
        <aside className="builder-diff-panel">
          <div className="builder-diff-heading"><h3><ArrowDownUp size={15} /> Compare versions</h3><div><select aria-label="Older version" value={firstId} onChange={(event) => setFirstId(event.target.value)}>{project.versions.map((version) => <option key={version.id} value={version.id}>{version.label}</option>)}</select><span>to</span><select aria-label="Newer version" value={secondId} onChange={(event) => setSecondId(event.target.value)}>{project.versions.map((version) => <option key={version.id} value={version.id}>{version.label}</option>)}</select></div></div>
          {first && second && first.id !== second.id ? (
            <>
              <div className="builder-diff-file-list">{changedFiles.map((file) => <details key={file.path} open><summary><code>{file.path}</code><span>{file.before ? "modified" : "added"}</span></summary><pre>{changedLines(file.before, file.after).map((line, index) => <span className={`diff-${line.kind}`} key={`${index}-${line.kind}`}>{line.kind === "add" ? "+" : line.kind === "remove" ? "-" : " "}{line.text || " "}</span>)}</pre></details>)}{!changedFiles.length && <p>No generated files changed between these versions.</p>}</div>
              <div className="builder-diff-summary"><span className="diff-added">+ {changedFiles.filter((file) => !file.before).length} added</span><span className="diff-removed">− {changedFiles.filter((file) => !file.after).length} removed</span><span>{changedFiles.filter((file) => file.before && file.after).length} changed</span></div>
            </>
          ) : <p className="builder-diff-empty">Select two different versions to view the generated-file diff.</p>}
        </aside>
      </div>
    </section>
  );
}
