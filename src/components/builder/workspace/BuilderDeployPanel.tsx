import { useRef, useState } from "react";
import { Check, Clock3, Globe2, Rocket, RotateCcw, Server, Terminal } from "lucide-react";
import { builderApi } from "../../../lib/builder/builder-api";
import type { BuilderEnvironment, BuilderProject } from "../../../lib/builder/types";
import { Button } from "../../ui/button";

const stages = ["Preparing build", "Installing dependencies", "Compiling application", "Running checks", "Creating production bundle", "Publishing application", "Deployment completed"];
const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export function BuilderDeployPanel({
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
  const [environment, setEnvironment] = useState<BuilderEnvironment>("production");
  const [provider, setProvider] = useState<"Vercel" | "Docker" | "Generic Node.js">("Vercel");
  const [stage, setStage] = useState("");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [logsOpen, setLogsOpen] = useState<string | null>(null);
  const cancelRef = useRef(false);

  const deploy = async () => {
    if (!window.confirm(`Start a simulated ${environment} deployment using ${provider}? No external hosting provider will be contacted.`)) return;
    cancelRef.current = false;
    setBusy(true);
    try {
      for (let index = 0; index < stages.length - 1; index++) {
        if (cancelRef.current) return;
        setStage(stages[index]);
        setProgress(Math.round(((index + 1) / stages.length) * 100));
        await sleep(650);
      }
      if (cancelRef.current) return;
      setStage(stages[stages.length - 1]);
      setProgress(100);
      await builderApi.deployProject(ownerId, project.id, environment, provider);
      await onProjectChange();
      notify("Mock deployment completed. No hosting provider was contacted.", "success");
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Deployment simulation failed.", "error");
    } finally { setBusy(false); }
  };

  const cancel = () => {
    cancelRef.current = true;
    setBusy(false);
    setStage("Deployment simulation cancelled");
    notify("Deployment simulation cancelled.", "info");
  };

  const rollback = async (deploymentId: string) => {
    if (!window.confirm("Mark this mock deployment as rolled back?")) return;
    try { await builderApi.rollbackDeployment(ownerId, project.id, deploymentId); await onProjectChange(); notify("Mock rollback recorded.", "success"); }
    catch (reason) { notify(reason instanceof Error ? reason.message : "Could not roll back deployment.", "error"); }
  };

  const latestProduction = project.deployments.find((deployment) => deployment.environment === "production" && deployment.status === "deployed");
  return (
    <section className="builder-deploy-panel">
      <header className="builder-panel-heading"><div><span className="builder-panel-icon"><Rocket size={17} /></span><div><h2>Hosting & deploy</h2><p>Simulate builds and deployments without contacting a hosting provider.</p></div></div><span className="builder-simulated-label">SIMULATED</span></header>
      <div className="builder-deploy-overview">
        <article><span><Server size={16} /> Development</span><strong className={project.preview.status === "running" ? "is-online" : ""}>{project.preview.status === "running" ? "Running" : "Sleeping"}</strong><small>preview.local/{project.id}</small></article>
        <article><span><Globe2 size={16} /> Production</span><strong className={latestProduction ? "is-online" : ""}>{latestProduction ? "Deployed" : "Not deployed"}</strong><small>{latestProduction?.url ?? "No live URL yet"}</small></article>
      </div>
      <div className="builder-deploy-form">
        <label>Environment<select value={environment} onChange={(event) => setEnvironment(event.target.value as BuilderEnvironment)}><option value="production">Production</option><option value="development">Development preview</option></select></label>
        <label>Mock target<select value={provider} onChange={(event) => setProvider(event.target.value as typeof provider)}><option>Vercel</option><option>Docker</option><option>Generic Node.js</option></select></label>
        <div>{busy ? <Button variant="outline" onClick={cancel}>Cancel simulation</Button> : <Button variant="accent" onClick={() => void deploy()}><Rocket size={15} /> Deploy project</Button>}</div>
      </div>
      {(busy || stage) && <div className="builder-deploy-progress"><div><span className={busy ? "builder-progress-spinner" : "builder-deploy-check"}>{busy ? "" : "✓"}</span><strong>{stage}</strong><span>{progress}%</span></div><div className="builder-progress-track"><span style={{ width: `${progress}%` }} /></div></div>}
      <div className="builder-deploy-log"><h3><Terminal size={15} /> Build stages</h3><ol>{stages.map((item, index) => <li key={item} className={progress >= Math.round(((index + 1) / stages.length) * 100) ? "is-done" : ""}><span>{progress >= Math.round(((index + 1) / stages.length) * 100) ? <Check size={12} /> : index + 1}</span>{item}</li>)}</ol></div>
      <div className="builder-deployment-history"><h3><Clock3 size={15} /> Deployment history</h3>{project.deployments.map((deployment) => <article key={deployment.id}><div><strong>{deployment.environment} · {deployment.provider}</strong><small>{new Date(deployment.createdAt).toLocaleString()}</small><code>{deployment.url}</code></div><span className={`builder-deployment-status is-${deployment.status}`}>{deployment.status}</span><button type="button" className="builder-tool-button" onClick={() => setLogsOpen(logsOpen === deployment.id ? null : deployment.id)}><Terminal size={13} /> Logs</button>{deployment.status === "deployed" && <button type="button" className="builder-tool-button" onClick={() => void rollback(deployment.id)}><RotateCcw size={13} /> Rollback</button>}{logsOpen === deployment.id && <pre className="builder-deploy-logs">{deployment.logs.join("\n")}</pre>}</article>)}{!project.deployments.length && <p>No deployments yet.</p>}</div>
    </section>
  );
}
