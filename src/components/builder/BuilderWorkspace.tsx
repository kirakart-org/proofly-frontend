import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, ArrowUpRight, Check, Code2, Database, Eye, GitBranch, History,
  MoreHorizontal, PackageOpen, RefreshCw, Rocket, Sparkles, WandSparkles,
} from "lucide-react";
import { useProofly } from "../../hooks/use-proofly";
import { builderApi } from "../../lib/builder/builder-api";
import type { AgentRun, BuilderProject, ChatMessage, PreviewElement } from "../../lib/builder/types";
import { Button } from "../ui/button";
import { BuilderChatPanel } from "./workspace/BuilderChatPanel";
import { BuilderPreviewPanel } from "./workspace/BuilderPreviewPanel";
import { BuilderVisualPanel } from "./workspace/BuilderVisualPanel";
import { BuilderCodePanel } from "./workspace/BuilderCodePanel";
import { BuilderDatabasePanel } from "./workspace/BuilderDatabasePanel";
import { BuilderVersionsPanel } from "./workspace/BuilderVersionsPanel";
import { BuilderDeployPanel } from "./workspace/BuilderDeployPanel";
import { BuilderMorePanel } from "./workspace/BuilderMorePanel";
import "../../styles/builder.css";

type WorkspaceTab = "preview" | "visual" | "code" | "database" | "versions" | "deploy" | "more";
const tabs: Array<{ id: WorkspaceTab; label: string; icon: typeof Eye }> = [
  { id: "preview", label: "Preview", icon: Eye },
  { id: "visual", label: "Visual editor", icon: WandSparkles },
  { id: "code", label: "Code", icon: Code2 },
  { id: "database", label: "Database", icon: Database },
  { id: "versions", label: "History", icon: History },
  { id: "deploy", label: "Deploy", icon: Rocket },
  { id: "more", label: "More", icon: PackageOpen },
];
const stages = [
  "Analyzing requirements",
  "Creating the Next.js project structure",
  "Generating the landing page",
  "Building reusable components",
  "Configuring the mock database schema",
  "Starting the development preview",
  "Running final checks",
  "Application ready",
];
const wait = (ms: number, signal: AbortSignal) => new Promise<void>((resolve) => {
  if (signal.aborted) { resolve(); return; }
  const finish = () => {
    signal.removeEventListener("abort", abort);
    resolve();
  };
  const timer = window.setTimeout(finish, ms);
  const abort = () => {
    window.clearTimeout(timer);
    finish();
  };
  signal.addEventListener("abort", abort, { once: true });
});

function getOwnerId(userId: number | null, email: string): string {
  return userId === null ? `email:${email.toLowerCase()}` : `user:${userId}`;
}

function isWorkspaceTab(value: string | null): value is WorkspaceTab {
  return tabs.some((tab) => tab.id === value);
}

export function BuilderWorkspace() {
  const { projectId = "" } = useParams();
  const { userEmail, userId, notify } = useProofly();
  const ownerId = getOwnerId(userId, userEmail);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const standalonePreview = searchParams.get("preview") === "1";
  const tabParam = searchParams.get("tab");
  const [tab, setTab] = useState<WorkspaceTab>(isWorkspaceTab(tabParam) ? tabParam : "preview");
  const [project, setProject] = useState<BuilderProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<ChatMessage | null>(null);
  const [activeRun, setActiveRun] = useState<AgentRun>({ id: "", status: "idle", stage: "", progress: 0 });
  const operationRef = useRef<AbortController | null>(null);
  const activeRunIdRef = useRef("");

  const refreshProject = useCallback(async () => {
    if (!projectId) return;
    try {
      const current = await builderApi.getProject(ownerId, projectId);
      setProject(current);
      setActiveRun(current.agentRun);
      setError("");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Could not load this project.";
      setError(message);
      throw reason;
    }
  }, [ownerId, projectId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    builderApi.getProject(ownerId, projectId)
      .then((current) => {
        if (!active) return;
        setProject(current);
        setActiveRun(current.agentRun);
        setError("");
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load this project.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; operationRef.current?.abort(); };
  }, [ownerId, projectId]);

  const setWorkspaceTab = (next: WorkspaceTab) => {
    setTab(next);
    const updated = new URLSearchParams(searchParams);
    updated.delete("preview");
    if (next === "preview") updated.delete("tab");
    else updated.set("tab", next);
    setSearchParams(updated, { replace: true });
  };

  const simulateAgent = useCallback(async (prompt?: string, attachments: File[] = [], initial = false) => {
    if (!project || working) return;
    operationRef.current?.abort();
    const controller = new AbortController();
    operationRef.current = controller;
    setWorking(true);
    setError("");
    try {
      const run = initial && project.agentRun.status === "running"
        ? project.agentRun
        : await builderApi.launchBuild(ownerId, project.id);
      activeRunIdRef.current = run.id;
      setActiveRun(run);
      if (prompt) setPendingMessage({ id: `pending-${Date.now()}`, role: "user", content: prompt, createdAt: new Date().toISOString(), attachments: attachments.map((file) => ({ name: file.name, type: file.type, dataUrl: "" })) });
      for (let index = 0; index < stages.length; index++) {
        if (controller.signal.aborted) return;
        const nextRun: AgentRun = { ...run, status: "running", stage: stages[index], progress: Math.round(((index + 1) / stages.length) * 100) };
        setActiveRun(nextRun);
        await builderApi.setAgentProgress(ownerId, project.id, nextRun);
        setProject((current) => current ? { ...current, agentRun: nextRun, status: "building", preview: { ...current.preview, status: "building" } } : current);
        await wait(initial ? 570 : 430, controller.signal);
      }
      if (controller.signal.aborted) return;
      const completed = prompt
        ? await builderApi.sendPrompt(ownerId, project.id, prompt, attachments)
        : await builderApi.finishBuild(ownerId, project.id);
      setProject(completed);
      setActiveRun(completed.agentRun);
      setPendingMessage(null);
      notify(prompt ? "Mock agent changes applied." : "Your mock application is ready.", "success");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "The mock agent could not complete this operation.";
      setError(message);
      setPendingMessage(null);
      const failedRun: AgentRun = { ...activeRun, status: "error", stage: "Operation failed", error: message };
      setActiveRun(failedRun);
      setProject((current) => current ? { ...current, status: "error", agentRun: failedRun, preview: { ...current.preview, status: "running" } } : current);
      let notification = message;
      try {
        setProject(await builderApi.updateProject(ownerId, project.id, { status: "error", agentRun: failedRun, preview: { ...project.preview, status: "running" } }));
      } catch (persistReason) {
        const detail = persistReason instanceof Error ? persistReason.message : "Unknown persistence error.";
        notification = `${message} The failed run state could not be saved: ${detail}`;
      }
      notify(notification, "error");
    } finally {
      if (operationRef.current === controller) {
        operationRef.current = null;
        setWorking(false);
      }
    }
  }, [ownerId, project, working, notify]);

  useEffect(() => {
    if (!project || project.status !== "building" || project.agentRun.status !== "running" || !project.agentRun.id) return;
    if (activeRunIdRef.current === project.agentRun.id || working) return;
    activeRunIdRef.current = project.agentRun.id;
    void simulateAgent(undefined, [], true);
  }, [project?.id, project?.agentRun.id, project?.agentRun.status, project?.status, working, simulateAgent]);

  const handleSend = (prompt: string, attachments: File[]) => {
    void simulateAgent(prompt, attachments);
  };

  const stopOperation = async () => {
    operationRef.current?.abort();
    if (!project) return;
    try {
      const stopped = await builderApi.stopAgent(ownerId, project.id);
      setProject(stopped);
      setActiveRun(stopped.agentRun);
      setPendingMessage(null);
      setWorking(false);
      notify("Mock agent operation stopped.", "info");
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Could not stop the operation.", "error");
    }
  };

  const retry = () => {
    if (!project) return;
    const lastUser = [...project.messages].reverse().find((message) => message.role === "user");
    void simulateAgent(lastUser?.content ?? project.initialPrompt);
  };

  const clearConversation = async () => {
    if (!project || working || !window.confirm("Clear this project's mock chat history?")) return;
    try {
      const updated = await builderApi.updateProject(ownerId, project.id, { messages: [], agentRun: { id: "", status: "idle", stage: "", progress: 0 } });
      setProject(updated);
      setActiveRun(updated.agentRun);
      notify("Conversation cleared.", "success");
    } catch (reason) { notify(reason instanceof Error ? reason.message : "Could not clear conversation.", "error"); }
  };

  const patchProject = async (patch: Partial<BuilderProject>) => {
    if (!project) return;
    const updated = await builderApi.updateProject(ownerId, project.id, patch);
    setProject(updated);
  };

  const refreshPreview = async () => {
    try { setProject(await builderApi.refreshPreview(ownerId, projectId)); }
    catch (reason) { notify(reason instanceof Error ? reason.message : "Preview refresh failed.", "error"); }
  };

  const updatePreview = async (patch: Partial<BuilderProject["preview"]>, success?: string) => {
    if (!project) return;
    try {
      await patchProject({ preview: { ...project.preview, ...patch } });
      if (success) notify(success, "success");
    } catch (reason) { notify(reason instanceof Error ? reason.message : "Could not update the preview.", "error"); }
  };

  const onDeleteProject = async () => {
    if (!project || !window.confirm(`Delete "${project.name}" and all its local mock data?`)) return;
    try {
      await builderApi.deleteProject(ownerId, project.id);
      notify("Project deleted.", "success");
      navigate("/app/builder", { replace: true });
    } catch (reason) { notify(reason instanceof Error ? reason.message : "Could not delete project.", "error"); }
  };

  const pendingMessages = pendingMessage ? [...(project?.messages ?? []), pendingMessage] : project?.messages ?? [];

  if (standalonePreview && project) return <div className="builder-standalone-preview"><BuilderPreviewPanel project={project} onRefresh={() => void refreshPreview()} onWake={() => void updatePreview({ status: "running" }, "Mock preview server is awake.")} onRouteChange={(route) => void updatePreview({ route })} standalone /></div>;
  if (loading) return <div className="builder-loading-state"><span className="builder-progress-spinner" /> Loading your project workspace...</div>;
  if (!project) return <div className="builder-project-load-error" role="alert"><p>{error || "Project could not be found."}</p><Link to="/app/builder">Back to Builder</Link></div>;

  return (
    <div className={`builder-workspace${working ? " is-working" : ""}`}>
      <header className="builder-workspace-header">
        <div className="builder-workspace-title">
          <Link to="/app/builder" className="builder-back-link" aria-label="Back to Builder"><ArrowLeft size={17} /></Link>
          <div><h1>{project.name}</h1><span className={`builder-status-pill is-${project.status}`}><i />{project.status}</span></div>
          {project.github.connected && <span className="builder-branch-badge"><GitBranch size={12} /> {project.github.branch}</span>}
        </div>
        <div className="builder-workspace-actions">
          <span className="builder-mock-badge"><span /> MOCK</span>
          <Button size="sm" variant="outline" onClick={() => setWorkspaceTab("preview")}><Eye size={14} /> Preview</Button>
          <Button size="sm" variant="accent" onClick={() => setWorkspaceTab("deploy")}><Rocket size={14} /> Deploy</Button>
          <button type="button" className="builder-icon-button" onClick={() => setWorkspaceTab("more")} aria-label="More project controls"><MoreHorizontal size={17} /></button>
        </div>
      </header>
      <nav className="builder-workspace-tabs" aria-label="Project workspace">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={tab === id ? "is-active" : ""} onClick={() => setWorkspaceTab(id)} aria-current={tab === id ? "page" : undefined}><Icon size={15} />{label}{id === "more" && <span className="builder-tab-indicator" />}</button>)}
      </nav>
      {error && <div className="builder-workspace-error" role="alert">{error}<button type="button" onClick={() => void refreshProject().catch(() => undefined)}>Retry</button></div>}
      <div className={`builder-workspace-body${tab === "preview" ? " is-preview" : ""}`}>
        <BuilderChatPanel messages={pendingMessages} run={activeRun} busy={working} onSend={handleSend} onStop={() => void stopOperation()} onClear={() => void clearConversation()} onRetry={retry} />
        <main className="builder-workspace-content">
          {tab === "preview" && <BuilderPreviewPanel project={project} onRefresh={() => void refreshPreview()} onWake={() => void updatePreview({ status: "running" }, "Mock preview server is awake.")} onRouteChange={(route) => void updatePreview({ route })} />}
          {tab === "visual" && <BuilderVisualPanel project={project} onRefresh={() => void refreshPreview()} onWake={() => void updatePreview({ status: "running" }, "Mock preview server is awake.")} onRouteChange={(route) => void updatePreview({ route })} onUpdate={async (elementId, patch: Partial<PreviewElement>) => {
            try {
              setProject(await builderApi.updateVisualElement(ownerId, project.id, elementId, patch));
              notify("Visual change saved to the mock source file.", "success");
            } catch (reason) {
              notify(reason instanceof Error ? reason.message : "Visual change failed.", "error");
              throw reason;
            }
          }} onUndo={() => void builderApi.undoVisualChange(ownerId, project.id).then(setProject).catch((reason: unknown) => notify(reason instanceof Error ? reason.message : "Undo failed.", "error"))} onRedo={() => void builderApi.redoVisualChange(ownerId, project.id).then(setProject).catch((reason: unknown) => notify(reason instanceof Error ? reason.message : "Redo failed.", "error"))} />}
          {tab === "code" && <BuilderCodePanel project={project} onSave={async (path, content) => { setProject(await builderApi.saveFile(ownerId, project.id, path, content)); notify("Generated mock file saved.", "success"); }} onCreateFile={async (path, content) => setProject(await builderApi.createFile(ownerId, project.id, path, content))} onRenameFile={async (oldPath, newPath) => setProject(await builderApi.renameFile(ownerId, project.id, oldPath, newPath))} onDeleteFile={async (path) => setProject(await builderApi.deleteFile(ownerId, project.id, path))} onRebuild={() => void simulateAgent(undefined, [], true)} />}
          {tab === "database" && <BuilderDatabasePanel project={project} ownerId={ownerId} onProjectChange={refreshProject} notify={notify} />}
          {tab === "versions" && <BuilderVersionsPanel project={project} ownerId={ownerId} onProjectChange={refreshProject} notify={notify} />}
          {tab === "deploy" && <BuilderDeployPanel project={project} ownerId={ownerId} onProjectChange={refreshProject} notify={notify} />}
          {tab === "more" && <BuilderMorePanel project={project} ownerId={ownerId} onProjectChange={refreshProject} onDeleteProject={() => void onDeleteProject()} onProjectCreated={(newId) => navigate(`/app/builder/${encodeURIComponent(newId)}`)} notify={notify} />}
        </main>
      </div>
      <div className="builder-workspace-footer"><span><Check size={12} /> All changes saved to browser-local mock data</span><button type="button" onClick={() => setWorkspaceTab("more")}>Project controls <ArrowUpRight size={12} /></button></div>
    </div>
  );
}
