import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, FilePlus2, FolderPlus, Save, Search, Trash2, WandSparkles } from "lucide-react";
import type { BuilderProject, ProjectFile } from "../../../lib/builder/types";
import { Button } from "../../ui/button";

const Editor = lazy(() => import("@monaco-editor/react"));

function languageFor(file: ProjectFile): string {
  if (file.language === "typescript") return "typescript";
  return file.language;
}

function formatContent(file: ProjectFile, content: string): string {
  if (file.language === "json") {
    try { return `${JSON.stringify(JSON.parse(content), null, 2)}\n`; } catch { throw new Error("Cannot format invalid JSON."); }
  }
  return `${content.split("\n").map((line) => line.replace(/\s+$/, "")).join("\n").trim()}\n`;
}

export function BuilderCodePanel({
  project,
  onSave,
  onCreateFile,
  onRenameFile,
  onDeleteFile,
  onRebuild,
}: {
  project: BuilderProject;
  onSave: (path: string, content: string) => Promise<void>;
  onCreateFile: (path: string, content?: string) => Promise<void>;
  onRenameFile: (oldPath: string, newPath: string) => Promise<void>;
  onDeleteFile: (path: string) => Promise<void>;
  onRebuild: () => void;
}) {
  const [selectedPath, setSelectedPath] = useState(project.files[0]?.path ?? "");
  const [openPaths, setOpenPaths] = useState<string[]>(project.files[0] ? [project.files[0].path] : []);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dark, setDark] = useState(false);
  const selectedFile = project.files.find((file) => file.path === selectedPath);
  const currentContent = selectedFile ? drafts[selectedFile.path] ?? selectedFile.content : "";
  const dirty = Boolean(selectedFile && drafts[selectedFile.path] !== undefined && drafts[selectedFile.path] !== selectedFile.content);
  const files = useMemo(() => project.files.filter((file) => file.path.toLowerCase().includes(search.toLowerCase())), [project.files, search]);

  useEffect(() => {
    const updateTheme = () => setDark(document.documentElement.dataset.theme === "dark");
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!project.files.some((file) => file.path === selectedPath)) setSelectedPath(project.files[0]?.path ?? "");
    setOpenPaths((current) => current.filter((path) => project.files.some((file) => file.path === path)));
  }, [project.files, selectedPath]);

  const openFile = (file: ProjectFile) => {
    setSelectedPath(file.path);
    setOpenPaths((current) => current.includes(file.path) ? current : [...current, file.path]);
  };

  const save = async () => {
    if (!selectedFile || !dirty) return;
    setSaving(true);
    setError("");
    try {
      await onSave(selectedFile.path, currentContent);
      setDrafts((current) => { const next = { ...current }; delete next[selectedFile.path]; return next; });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this file.");
    } finally { setSaving(false); }
  };

  const createFile = async () => {
    const path = window.prompt("Project-relative file path", "components/NewComponent.tsx");
    if (!path) return;
    try { await onCreateFile(path); const created = project.files.find((file) => file.path === path); if (created) openFile(created); setSelectedPath(path); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not create file."); }
  };

  const createFolder = async () => {
    const folder = window.prompt("Folder name", "components/new-folder");
    if (!folder) return;
    try { await onCreateFile(`${folder.replace(/\/+$/, "")}/.gitkeep`); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not create folder."); }
  };

  const rename = async () => {
    if (!selectedFile) return;
    const next = window.prompt("Rename file", selectedFile.path);
    if (!next || next === selectedFile.path) return;
    try { await onRenameFile(selectedFile.path, next); setSelectedPath(next); setOpenPaths((current) => current.map((path) => path === selectedFile.path ? next : path)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not rename file."); }
  };

  const remove = async () => {
    if (!selectedFile || !window.confirm(`Delete ${selectedFile.path} from the mock project?`)) return;
    try { await onDeleteFile(selectedFile.path); setDrafts((current) => { const next = { ...current }; delete next[selectedFile.path]; return next; }); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete file."); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(currentContent); }
    catch { setError("Clipboard access was denied by the browser."); }
  };

  const download = () => {
    if (!selectedFile) return;
    const url = URL.createObjectURL(new Blob([currentContent], { type: "text/plain" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = selectedFile.path.split("/").pop() ?? "project-file";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="builder-code-panel">
      <aside className="builder-file-explorer">
        <div className="builder-file-explorer-heading"><strong>Explorer</strong><div><button type="button" onClick={() => void createFile()} title="New file"><FilePlus2 size={14} /></button><button type="button" onClick={() => void createFolder()} title="New folder"><FolderPlus size={14} /></button></div></div>
        <label className="builder-file-search"><Search size={13} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a file..." /></label>
        <div className="builder-file-list">
          {files.map((file) => <button key={file.path} type="button" className={selectedPath === file.path ? "is-active" : ""} onClick={() => openFile(file)}><span className="builder-file-type">{file.path.endsWith(".tsx") ? "TS" : file.path.endsWith(".css") ? "#" : file.path.endsWith(".json") ? "{}" : "MD"}</span><span>{file.path}</span>{drafts[file.path] !== undefined && drafts[file.path] !== file.content && <i title="Unsaved changes" />}</button>)}
          {!files.length && <span className="builder-muted-text">No matching files</span>}
        </div>
      </aside>
      <div className="builder-editor-main">
        <div className="builder-editor-tabs">
          {openPaths.map((path) => <button type="button" key={path} className={path === selectedPath ? "is-active" : ""} onClick={() => setSelectedPath(path)}>{path.split("/").pop()}{drafts[path] !== undefined && drafts[path] !== project.files.find((file) => file.path === path)?.content && <i />}</button>)}
          <span className="builder-editor-breadcrumb">{selectedPath}</span>
        </div>
        <div className="builder-editor-toolbar">
          <span>{dirty ? <><i className="builder-dirty-dot" /> Unsaved changes</> : <><Check size={12} /> Saved</>}</span>
          <div>
            <Button size="sm" variant="ghost" onClick={rename} disabled={!selectedFile}>Rename</Button>
            <Button size="sm" variant="ghost" onClick={remove} disabled={!selectedFile}><Trash2 size={13} /></Button>
            <Button size="sm" variant="ghost" onClick={copy} disabled={!selectedFile}><Copy size={13} /></Button>
            <Button size="sm" variant="ghost" onClick={download} disabled={!selectedFile}><Download size={13} /></Button>
            <Button size="sm" variant="outline" onClick={() => { try { if (selectedFile) setDrafts((current) => ({ ...current, [selectedFile.path]: formatContent(selectedFile, currentContent) })); setError(""); } catch (reason) { setError(reason instanceof Error ? reason.message : "Cannot format file."); } }} disabled={!selectedFile}><WandSparkles size={13} /> Format</Button>
            <Button size="sm" variant="outline" onClick={onRebuild}><RefreshIcon /> Rebuild</Button>
            <Button size="sm" variant="accent" onClick={() => void save()} disabled={!dirty || saving}><Save size={13} /> {saving ? "Saving..." : "Save"}</Button>
          </div>
        </div>
        {error && <div className="builder-inline-error" role="alert">{error}</div>}
        {selectedFile ? (
          <Suspense fallback={<div className="builder-empty-editor">Loading Monaco editor...</div>}><Editor height="min(62vh, 660px)" language={languageFor(selectedFile)} theme={dark ? "vs-dark" : "vs"} value={currentContent} onChange={(value) => setDrafts((current) => ({ ...current, [selectedFile.path]: value ?? "" }))} options={{ minimap: { enabled: false }, fontSize: 13, lineNumbers: "on", scrollBeyondLastLine: false, wordWrap: "on", automaticLayout: true, tabSize: 2, padding: { top: 14 } }} /></Suspense>
        ) : <div className="builder-empty-editor">Choose a generated project file to begin editing.</div>}
        <footer className="builder-editor-statusbar"><span>{selectedFile?.language ?? "Plain Text"}</span><span>UTF-8</span><span>Spaces: 2</span><span>{currentContent.split("\n").length} lines</span></footer>
      </div>
    </section>
  );
}

function RefreshIcon() {
  return <span aria-hidden="true">↻</span>;
}
