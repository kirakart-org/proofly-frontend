import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  ChevronDown,
  Clock3,
  Code2,
  Copy,
  FileImage,
  Github,
  Grid2X2,
  LayoutList,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  Trash2,
  WandSparkles,
} from "lucide-react";
import { useProofly } from "../../hooks/use-proofly";
import { BrandLogo } from "../site/brand-logo";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { builderApi, builderApiMode } from "../../lib/builder/builder-api";
import { createPortableProject } from "../../lib/builder/project-export";
import type { BuilderProject } from "../../lib/builder/types";
import "../../styles/builder.css";

type ImportKind = "figma" | "github";

function ownerKey(userId: number | null, email: string): string {
  return userId === null ? `email:${email.toLowerCase()}` : `user:${userId}`;
}

function dateLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently updated";
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

function PreviewTile({ project }: { project: BuilderProject }) {
  const title = project.preview.elements.find((element) => element.id === "hero-title");
  const subtitle = project.preview.elements.find((element) => element.id === "hero-subtitle");
  const cta = project.preview.elements.find((element) => element.id === "hero-cta");
  const nav = project.preview.elements.find((element) => element.id === "site-nav");
  return (
    <div className="builder-project-preview" aria-hidden="true">
      <div className="builder-project-preview-nav" style={{ backgroundColor: nav?.styles.backgroundColor }}>
        <span>{project.name}</span><span>Menu</span>
      </div>
      <div className="builder-project-preview-hero">
        <h3 style={{ color: title?.styles.color, fontSize: "clamp(15px, 2vw, 23px)" }}>{title?.text ?? project.name}</h3>
        <p>{subtitle?.text ?? project.description}</p>
        <span style={{ backgroundColor: cta?.styles.backgroundColor }}>{cta?.text ?? "Get started"}</span>
      </div>
    </div>
  );
}

function ProjectCard({
  project,
  onDuplicate,
  onDelete,
  onExport,
}: {
  project: BuilderProject;
  onDuplicate: () => void;
  onDelete: () => void;
  onExport: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <article className="builder-project-card">
      <Link to={`/app/builder/${encodeURIComponent(project.id)}`} className="builder-project-preview-link" aria-label={`Open ${project.name}`}>
        <PreviewTile project={project} />
      </Link>
      <div className="builder-project-card-body">
        <div className="builder-project-card-title-row">
          <Link to={`/app/builder/${encodeURIComponent(project.id)}`} className="builder-project-title">{project.name}</Link>
          <div className="builder-card-menu-wrap">
            <button type="button" className="builder-icon-button" aria-label={`Actions for ${project.name}`} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
              <MoreHorizontal size={17} />
            </button>
            {menuOpen && (
              <>
                <button className="builder-menu-dismiss" type="button" aria-label="Close project actions" onClick={() => setMenuOpen(false)} />
                <div className="builder-card-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onDuplicate(); }}><Copy size={14} /> Duplicate project</button>
                  <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onExport(); }}><ArrowDownToLine size={14} /> Export JSON</button>
                  <button type="button" role="menuitem" className="is-danger" onClick={() => { setMenuOpen(false); onDelete(); }}><Trash2 size={14} /> Delete project</button>
                </div>
              </>
            )}
          </div>
        </div>
        <p className="builder-project-description">{project.description || "No description yet."}</p>
        <div className="builder-project-meta">
          <span className={`builder-status-pill is-${project.status}`}><i />{project.status === "ready" ? "Ready" : project.status}</span>
          <span><Clock3 size={13} /> {dateLabel(project.updatedAt)}</span>
        </div>
        <div className="builder-project-actions">
          <Link to={`/app/builder/${encodeURIComponent(project.id)}?tab=preview`} className="builder-small-link">Preview</Link>
          <Link to={`/app/builder/${encodeURIComponent(project.id)}`} className="builder-open-link">Open workspace <Code2 size={14} /></Link>
        </div>
      </div>
    </article>
  );
}

export function BuilderDashboard() {
  const { userEmail, userId, notify } = useProofly();
  const ownerId = ownerKey(userId, userEmail);
  const navigate = useNavigate();
  const [projects, setProjects] = useState<BuilderProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [activeImport, setActiveImport] = useState<ImportKind | null>(null);
  const [importValue, setImportValue] = useState("");
  const [importPrompt, setImportPrompt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BuilderProject | null>(null);
  const [fileError, setFileError] = useState("");
  const attachmentsRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    setError("");
    setLoading(true);
    try {
      setProjects(await builderApi.listProjects(ownerId));
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Could not load builder projects.";
      setError(message);
      notify(message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, [ownerId]);

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? projects.filter((project) => `${project.name} ${project.description}`.toLowerCase().includes(query))
      : projects;
  }, [projects, search]);

  const createFromPrompt = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!prompt.trim()) {
      notify("Describe your app before starting a build.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const project = await builderApi.createProject(ownerId, prompt, attachments);
      if (activeImport === "figma") await builderApi.importFigma(ownerId, project.id, importValue);
      if (activeImport === "github") await builderApi.connectGitHub(ownerId, project.id, importValue, "main");
      navigate(`/app/builder/${encodeURIComponent(project.id)}`);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Could not create the project.";
      setError(message);
      notify(message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const submitImport = async () => {
    if (!importValue.trim()) {
      notify(activeImport === "figma" ? "Enter a Figma design link." : "Enter a repository in owner/name format.", "error");
      return;
    }
    if (activeImport === "figma" && !/^https:\/\/(www\.)?figma\.com\/(design|file)\//i.test(importValue.trim())) {
      notify("Enter a valid Figma design or file URL.", "error");
      return;
    }
    if (activeImport === "github" && !/^[\w.-]+\/[\w.-]+$/.test(importValue.trim())) {
      notify("Enter the repository as owner/name.", "error");
      return;
    }
    if (!importPrompt.trim()) {
      setImportPrompt(activeImport === "figma" ? "Create an app based on this Figma design." : "Create an app connected to this repository.");
    }
    setPrompt(importPrompt.trim() || (activeImport === "figma" ? "Create an app based on this Figma design." : "Create an app connected to this repository."));
    setSubmitting(true);
    try {
      const project = await builderApi.createProject(
        ownerId,
        importPrompt.trim() || (activeImport === "figma" ? "Create an app based on this Figma design." : "Create an app connected to this repository."),
      );
      if (activeImport === "figma") await builderApi.importFigma(ownerId, project.id, importValue);
      else await builderApi.connectGitHub(ownerId, project.id, importValue, "main");
      navigate(`/app/builder/${encodeURIComponent(project.id)}`);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "The import could not be completed.";
      setError(message);
      notify(message, "error");
    } finally {
      setSubmitting(false);
      setActiveImport(null);
      setImportValue("");
      setImportPrompt("");
    }
  };

  const duplicate = async (projectId: string) => {
    try {
      const project = await builderApi.duplicateProject(ownerId, projectId);
      setProjects((current) => [project, ...current]);
      notify("Project duplicated.", "success");
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Could not duplicate project.", "error");
    }
  };

  const deleteProject = async () => {
    if (!deleteTarget) return;
    try {
      await builderApi.deleteProject(ownerId, deleteTarget.id);
      setProjects((current) => current.filter((project) => project.id !== deleteTarget.id));
      notify(`${deleteTarget.name} was deleted.`, "success");
      setDeleteTarget(null);
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Could not delete project.", "error");
    }
  };

  const exportProject = (project: BuilderProject) => {
    const blob = new Blob([JSON.stringify(createPortableProject(project), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.prooflynk.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    notify("Project export downloaded.", "success");
  };

  const importFile = async (file?: File) => {
    if (!file) return;
    setFileError("");
    try {
      const project = await builderApi.importProject(ownerId, JSON.parse(await file.text()) as unknown);
      setProjects((current) => [project, ...current]);
      notify("Project imported.", "success");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Could not import that project file.";
      setFileError(message);
      notify(message, "error");
    }
  };

  const resetDemo = async () => {
    if (!window.confirm("Restore the three sample projects? This replaces your current local demo data.")) return;
    try {
      setProjects(await builderApi.resetDemoData(ownerId));
      notify("Demo projects restored.", "success");
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Could not reset demo projects.", "error");
    }
  };

  return (
    <div className="builder-dashboard">
      <div className="builder-dashboard-header">
        <span className="builder-eyebrow"><BrandLogo height={18} /> APP BUILDER</span>
        <div className="builder-demo-badge"><span /> {builderApiMode === "mock" ? "Interactive demo mode" : "Connected to builder API"}</div>
      </div>

      <section className="builder-create-section" aria-labelledby="builder-create-title">
        <h1 id="builder-create-title">What would you like to build?</h1>
        <p>Describe your idea in plain English. Your AI app builder turns your idea into a working application.</p>
        <form className="builder-prompt-composer" onSubmit={(event) => void createFromPrompt(event)}>
          <Textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Describe your app... e.g. A project management tool with kanban boards" aria-label="Describe the app you want to build" rows={4} maxLength={3000} />
          {attachments.length > 0 && (
            <div className="builder-attachment-list">
              {attachments.map((file, index) => <span key={`${file.name}-${index}`}><FileImage size={13} />{file.name}<button type="button" aria-label={`Remove ${file.name}`} onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}>×</button></span>)}
            </div>
          )}
          <div className="builder-composer-footer">
            <div className="builder-composer-tools">
              <input ref={attachmentsRef} type="file" multiple hidden onChange={(event) => setAttachments((current) => [...current, ...Array.from(event.target.files ?? [])])} />
              <button type="button" className="builder-tool-button" onClick={() => attachmentsRef.current?.click()}><FileImage size={15} /> Attach</button>
              <button type="button" className="builder-tool-button" onClick={() => { setActiveImport("figma"); setImportValue(""); setImportPrompt(""); }}><WandSparkles size={15} /> Figma</button>
              <button type="button" className="builder-tool-button" onClick={() => { setActiveImport("github"); setImportValue(""); setImportPrompt(""); }}><Github size={15} /> GitHub</button>
            </div>
            <Button type="submit" variant="accent" disabled={submitting || !prompt.trim()}>
              <Sparkles size={15} /> {submitting ? "Starting..." : "Build App"}
            </Button>
          </div>
        </form>
        <div className="builder-prototype-note"><Check size={14} /> Local prototype: builds, preview, and project changes are simulated and saved in this browser.</div>
      </section>

      <section className="builder-projects-section" aria-labelledby="builder-projects-title">
        <div className="builder-projects-heading">
          <div>
            <h2 id="builder-projects-title">Projects <span>{projects.length}</span></h2>
            <p>Your recent app ideas, all in one place.</p>
          </div>
          <div className="builder-project-controls">
            <label className="builder-project-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or description..." aria-label="Search projects" /></label>
            <button type="button" className={`builder-icon-button ${view === "grid" ? "is-selected" : ""}`} onClick={() => setView("grid")} aria-label="Grid view" aria-pressed={view === "grid"}><Grid2X2 size={16} /></button>
            <button type="button" className={`builder-icon-button ${view === "list" ? "is-selected" : ""}`} onClick={() => setView("list")} aria-label="List view" aria-pressed={view === "list"}><LayoutList size={16} /></button>
            <label className="builder-import-json">
              <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={(event) => { void importFile(event.target.files?.[0]); event.target.value = ""; }} />
              <button type="button" className="builder-tool-button" onClick={() => importRef.current?.click()}><ArrowUpFromLine size={15} /> Import</button>
            </label>
            <Button variant="outline" size="sm" onClick={resetDemo}><Plus size={14} /> Reset demo</Button>
          </div>
        </div>
        {fileError && <p className="builder-inline-error" role="alert">{fileError}</p>}
        {error && <div className="builder-error-banner" role="alert">{error}<button type="button" onClick={() => void refresh()}>Retry</button></div>}
        {loading ? (
          <div className={`builder-project-grid is-${view}`} aria-label="Loading projects">
            {[0, 1, 2].map((item) => <div className="builder-project-skeleton" key={item}><span /><i /><i /></div>)}
          </div>
        ) : filteredProjects.length ? (
          <div className={`builder-project-grid is-${view}`}>
            {filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} onDuplicate={() => void duplicate(project.id)} onDelete={() => setDeleteTarget(project)} onExport={() => exportProject(project)} />
            ))}
          </div>
        ) : (
          <div className="builder-empty-state">
            <span><Code2 size={22} /></span>
            <h3>{search ? "No projects match that search" : "No projects yet"}</h3>
            <p>{search ? "Try another name or description." : "Describe an app above to create your first project."}</p>
            {search && <Button variant="outline" size="sm" onClick={() => setSearch("")}>Clear search</Button>}
          </div>
        )}
        {projects.length > 0 && (
          <div className="builder-prompt-history">
            <span><Clock3 size={14} /> Recent prompts</span>
            {projects.slice(0, 3).map((project) => <button key={project.id} type="button" onClick={() => setPrompt(project.initialPrompt)} title="Reuse this prompt">{project.initialPrompt}</button>)}
            <ChevronDown size={14} className="builder-history-caret" />
          </div>
        )}
      </section>

      <Dialog open={activeImport !== null} onOpenChange={(open) => { if (!open && !submitting) setActiveImport(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{activeImport === "figma" ? "Start from a Figma design" : "Import from GitHub"}</DialogTitle>
            <DialogDescription>Mock integration only. No Figma or GitHub credentials are requested and no external API is contacted.</DialogDescription>
          </DialogHeader>
          <div className="builder-form-stack">
            <label>{activeImport === "figma" ? "Figma design URL" : "Repository (owner/name)"}
              <Input value={importValue} onChange={(event) => setImportValue(event.target.value)} placeholder={activeImport === "figma" ? "https://www.figma.com/design/..." : "your-team/your-project"} />
            </label>
            <label>What should the app do?
              <Textarea rows={3} value={importPrompt} onChange={(event) => setImportPrompt(event.target.value)} placeholder="Describe the app you want to create..." />
            </label>
            <Button type="button" variant="accent" disabled={submitting} onClick={() => void submitImport()}><Sparkles size={15} /> Create mock project</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete this project?</DialogTitle><DialogDescription>This removes “{deleteTarget?.name}” and its local mock data from this browser. This cannot be undone.</DialogDescription></DialogHeader>
          <div className="builder-dialog-actions">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => void deleteProject()}><Trash2 size={15} /> Delete project</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
