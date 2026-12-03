import { useMemo, useRef, useState } from "react";
import {
  Activity, ArrowDownToLine, ArrowUpRight, BarChart3, CalendarClock, ChevronRight,
  CircleDollarSign, Code2, Copy, Database, Globe2, KeyRound, Logs, PackageOpen, Plus,
  RefreshCw, Settings2, Shield, Smartphone, Trash2, Upload, WandSparkles, X,
} from "lucide-react";
import { builderApi } from "../../../lib/builder/builder-api";
import { mockGitHubRepositories } from "../../../lib/builder/mock-data";
import { createPortableProject } from "../../../lib/builder/project-export";
import { BuilderDatabasePanel } from "./BuilderDatabasePanel";
import type {
  BuilderProject, Domain, EnvironmentVariable, MobileBuild, ProjectApiKey,
  ScheduledJob, Secret,
} from "../../../lib/builder/types";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";

type MoreSection = "database" | "analytics" | "usage" | "api-keys" | "environment" | "cron" | "secrets" | "mobile" | "payments" | "domains" | "logs" | "settings" | "github" | "figma" | "transfer";

const navigation: Array<{ id: MoreSection; label: string; icon: typeof Database }> = [
  { id: "database", label: "Database", icon: Database },
  { id: "analytics", label: "Site analytics", icon: BarChart3 },
  { id: "usage", label: "Usage & limits", icon: Activity },
  { id: "api-keys", label: "Project API keys", icon: KeyRound },
  { id: "environment", label: "Environment variables", icon: Code2 },
  { id: "cron", label: "Scheduled jobs", icon: CalendarClock },
  { id: "secrets", label: "Secrets", icon: Shield },
  { id: "mobile", label: "Mobile apps", icon: Smartphone },
  { id: "payments", label: "Payments", icon: CircleDollarSign },
  { id: "domains", label: "Custom domains", icon: Globe2 },
  { id: "logs", label: "Logs", icon: Logs },
  { id: "settings", label: "Project settings", icon: Settings2 },
  { id: "github", label: "GitHub sync", icon: Code2 },
  { id: "figma", label: "Figma import", icon: WandSparkles },
  { id: "transfer", label: "Export / import", icon: PackageOpen },
];

export function BuilderMorePanel({
  project,
  ownerId,
  onProjectChange,
  onDeleteProject,
  onProjectCreated,
  notify,
}: {
  project: BuilderProject;
  ownerId: string;
  onProjectChange: () => Promise<void>;
  onDeleteProject: () => void;
  onProjectCreated: (projectId: string) => void;
  notify: (message: string, type?: "success" | "error" | "info") => void;
}) {
  const [section, setSection] = useState<MoreSection>("analytics");
  const open = (next: MoreSection) => setSection(next);
  return (
    <section className="builder-more-panel">
      <header className="builder-panel-heading"><div><span className="builder-panel-icon"><PackageOpen size={17} /></span><div><h2>More project controls</h2><p>Manage integrations, operations, and settings for {project.name}.</p></div></div><span className="builder-simulated-label">MOCK DATA</span></header>
      <div className="builder-more-layout">
        <nav className="builder-more-nav" aria-label="Project controls">
          {navigation.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={section === id ? "is-active" : ""} onClick={() => open(id)}><Icon size={15} />{label}<ChevronRight size={13} /></button>)}
        </nav>
        <div className="builder-more-content">
          {section === "database" && <BuilderDatabasePanel project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "analytics" && <AnalyticsSection project={project} />}
          {section === "usage" && <UsageSection project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "api-keys" && <ApiKeysSection project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "environment" && <VariablesSection kind="environment" project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "secrets" && <VariablesSection kind="secrets" project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "cron" && <CronSection project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "mobile" && <MobileSection project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "payments" && <PaymentsSection project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "domains" && <DomainsSection project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "logs" && <LogsSection project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "settings" && <SettingsSection project={project} ownerId={ownerId} onProjectChange={onProjectChange} onDeleteProject={onDeleteProject} notify={notify} />}
          {section === "github" && <GitHubSection project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "figma" && <FigmaSection project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />}
          {section === "transfer" && <TransferSection project={project} ownerId={ownerId} onProjectCreated={onProjectCreated} notify={notify} />}
        </div>
      </div>
    </section>
  );
}

function AnalyticsSection({ project }: { project: BuilderProject }) {
  const [range, setRange] = useState("7");
  const multiplier = range === "30" ? 4 : range === "90" ? 10 : 1;
  const max = Math.max(...project.analytics.dailyViews.map((item) => item.views));
  const durationMinutes = Math.floor(project.analytics.averageSessionSeconds / 60);
  const durationSeconds = project.analytics.averageSessionSeconds % 60;
  const changeLabel = (value: number) => `${value >= 0 ? "↑" : "↓"} ${Math.abs(value).toFixed(1)}% from previous period`;
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Site analytics</h3><p>Mock traffic metrics for your project.</p></div><select value={range} onChange={(event) => setRange(event.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></div>
    <div className="builder-analytics-stats"><article><small>Page views</small><strong>{(project.analytics.pageViews * multiplier).toLocaleString()}</strong><span>{changeLabel(project.analytics.pageViewsChangePercent)}</span></article><article><small>Unique visitors</small><strong>{(project.analytics.visitors * multiplier).toLocaleString()}</strong><span>{changeLabel(project.analytics.visitorsChangePercent)}</span></article><article><small>Avg. session</small><strong>{durationMinutes}m {durationSeconds}s</strong><span>Across all pages</span></article></div>
    <article className="builder-chart-card"><header><strong>Daily views</strong><span>Traffic over time</span></header><div className="builder-bar-chart">{project.analytics.dailyViews.map((point) => <div key={point.day}><span title={`${point.views * multiplier} views`} style={{ height: `${Math.max(7, point.views / max * 100)}%` }} /><small>{range === "7" ? point.day : `${point.day} ${range === "30" ? "wk" : "mo"}`}</small></div>)}</div></article>
    <div className="builder-analytics-split"><article className="builder-simple-list"><h4>Traffic sources</h4>{project.analytics.sources.map((item) => <div key={item.name}><span>{item.name}</span><strong>{item.value}%</strong><i><b style={{ width: `${item.value}%` }} /></i></div>)}</article><article className="builder-simple-list"><h4>Devices</h4>{project.analytics.devices.map((item) => <div key={item.name}><span>{item.name}</span><strong>{item.value}%</strong><i><b style={{ width: `${item.value}%` }} /></i></div>)}</article></div>
  </section>;
}

function UsageSection({ project, ownerId, onProjectChange, notify }: SharedProps) {
  const [limit, setLimit] = useState(project.usage.monthlyLimit);
  const [spendLimit, setSpendLimit] = useState(project.usage.monthlySpendLimit);
  const save = async () => {
    try { await builderApi.updateProject(ownerId, project.id, { usage: { ...project.usage, monthlyLimit: limit, monthlySpendLimit: spendLimit } }); await onProjectChange(); notify("Usage limits saved.", "success"); }
    catch (reason) { notify(message(reason, "Could not save usage limits."), "error"); }
  };
  const items = [
    { label: "AI credits", value: `${project.usage.credits} / ${limit}`, percent: project.usage.credits / limit * 100 },
    { label: "Build minutes", value: `${project.usage.buildMinutes} / ${project.usage.buildMinutesLimit} min`, percent: project.usage.buildMinutes / project.usage.buildMinutesLimit * 100 },
    { label: "Preview usage", value: `${project.usage.previewHours} / ${project.usage.previewHoursLimit} hrs`, percent: project.usage.previewHours / project.usage.previewHoursLimit * 100 },
    { label: "Storage", value: `${project.usage.storageMb} / ${project.usage.storageMbLimit} MB`, percent: project.usage.storageMb / project.usage.storageMbLimit * 100 },
    { label: "Monthly spend", value: `$${project.usage.monthlySpend.toFixed(2)} / $${spendLimit.toFixed(2)}`, percent: project.usage.monthlySpend / Math.max(spendLimit, 0.01) * 100 },
  ];
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Usage & spending limits</h3><p>Monitor simulated usage and control project limits.</p></div><span className="builder-simulated-label">DEMO</span></div>
    <div className="builder-usage-grid">{items.map((item) => <article key={item.label}><small>{item.label}</small><strong>{item.value}</strong><i><b style={{ width: `${Math.min(100, item.percent)}%` }} /></i></article>)}</div>
    <div className="builder-setting-card builder-usage-limit-form"><label>Monthly AI credit limit <strong>{limit}</strong><input type="range" min="20" max="500" step="10" value={limit} onChange={(event) => setLimit(Number(event.target.value))} /></label><label>Monthly spend limit (USD)<Input type="number" min="0" step="1" value={spendLimit} onChange={(event) => setSpendLimit(Number(event.target.value) || 0)} /></label><Button size="sm" variant="accent" onClick={() => void save()}>Save limits</Button></div>
  </section>;
}

type SharedProps = { project: BuilderProject; ownerId: string; onProjectChange: () => Promise<void>; notify: (message: string, type?: "success" | "error" | "info") => void };
function message(reason: unknown, fallback: string) { return reason instanceof Error ? reason.message : fallback; }

function ApiKeysSection({ project, ownerId, onProjectChange, notify }: SharedProps) {
  const [shown, setShown] = useState<string[]>([]);
  const [keyName, setKeyName] = useState("");
  const [busy, setBusy] = useState(false);
  const create = async () => {
    if (!keyName.trim()) { notify("Give the API key a name.", "error"); return; }
    const key: ProjectApiKey = { id: `key-${Date.now()}`, name: keyName.trim(), key: `pk_mock_${crypto.randomUUID().replace(/-/g, "")}`, createdAt: new Date().toISOString() };
    setBusy(true);
    try { await builderApi.updateProject(ownerId, project.id, { apiKeys: [key, ...project.apiKeys] }); await onProjectChange(); setKeyName(""); notify("Mock API key created.", "success"); }
    catch (reason) { notify(message(reason, "Could not create API key."), "error"); }
    finally { setBusy(false); }
  };
  const copy = async (value: string) => { try { await navigator.clipboard.writeText(value); notify("Mock API key copied.", "success"); } catch { notify("Clipboard access was denied.", "error"); } };
  const revoke = async (id: string) => {
    if (!window.confirm("Revoke this mock project key?")) return;
    try { await builderApi.updateProject(ownerId, project.id, { apiKeys: project.apiKeys.filter((item) => item.id !== id) }); await onProjectChange(); notify("Mock key revoked.", "success"); }
    catch (reason) { notify(message(reason, "Could not revoke key."), "error"); }
  };
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Project API keys</h3><p>Demo-only keys. They do not authenticate with a real service.</p></div><span className="builder-simulated-label">MOCK KEYS</span></div>
    <div className="builder-inline-create"><Input value={keyName} onChange={(event) => setKeyName(event.target.value)} placeholder="Key name, e.g. Development" /><Button size="sm" variant="accent" disabled={busy} onClick={() => void create()}><Plus size={14} /> Create key</Button></div>
    <div className="builder-record-list">{project.apiKeys.map((key) => <article key={key.id}><span className="builder-record-icon"><KeyRound size={15} /></span><div><strong>{key.name}</strong><code>{shown.includes(key.id) ? key.key : `${key.key.slice(0, 10)}••••••••••`}</code><small>Created {new Date(key.createdAt).toLocaleDateString()}</small></div><button type="button" className="builder-tool-button" onClick={() => setShown((current) => current.includes(key.id) ? current.filter((value) => value !== key.id) : [...current, key.id])}>{shown.includes(key.id) ? "Mask" : "Reveal"}</button><button type="button" className="builder-icon-button" onClick={() => void copy(key.key)} title="Copy key"><Copy size={14} /></button><button type="button" className="builder-icon-button is-danger" onClick={() => void revoke(key.id)} title="Revoke key"><Trash2 size={14} /></button></article>)}</div>
  </section>;
}

function VariablesSection({ kind, project, ownerId, onProjectChange, notify }: SharedProps & { kind: "environment" | "secrets" }) {
  const isSecret = kind === "secrets";
  const entries = isSecret ? project.secrets : project.environmentVariables;
  const [values, setValues] = useState<Array<Secret | EnvironmentVariable>>(entries);
  const [visible, setVisible] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [environment, setEnvironment] = useState<"development" | "production">("development");
  const syncFromProject = () => setValues(isSecret ? project.secrets : project.environmentVariables);
  const save = async () => {
    const seen = new Set<string>();
    for (const entry of values) {
      if (!/^[A-Z_][A-Z0-9_]*$/.test(entry.key)) { notify("Keys must use uppercase letters, numbers, and underscores.", "error"); return; }
      const scopedKey = `${entry.environment}:${entry.key}`;
      if (seen.has(scopedKey)) { notify(`${entry.key} already exists in ${entry.environment}.`, "error"); return; }
      seen.add(scopedKey);
    }
    setBusy(true);
    try {
      if (isSecret) await builderApi.updateSecrets(ownerId, project.id, values as Secret[]);
      else await builderApi.updateEnvironmentVariables(ownerId, project.id, values as EnvironmentVariable[]);
      await onProjectChange(); notify(isSecret ? "Secrets saved in local demo storage." : "Environment variables saved.", "success");
    } catch (reason) { notify(message(reason, "Could not save values."), "error"); }
    finally { setBusy(false); }
  };
  const add = () => {
    const key = newKey.trim();
    if (!/^[A-Z_][A-Z0-9_]*$/.test(key) || !newValue) { notify("Use an uppercase key such as API_TOKEN and enter a value.", "error"); return; }
    const duplicate = values.some((entry) => entry.key === key && entry.environment === environment);
    if (duplicate) { notify("That key already exists in this environment.", "error"); return; }
    const entry = isSecret
      ? { key, value: newValue, environment, updatedAt: new Date().toISOString() }
      : { key, value: newValue, environment, secret: false };
    setValues((current) => [entry, ...current]);
    setNewKey(""); setNewValue("");
  };
  const updateValue = (index: number, patch: { key?: string; value?: string; environment?: "development" | "production" }) =>
    setValues((current) => current.map((entry, itemIndex) => itemIndex === index
      ? { ...entry, ...patch, ...(isSecret ? { updatedAt: new Date().toISOString() } : {}) }
      : entry));
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>{isSecret ? "Project secrets" : "Environment variables"}</h3><p>{isSecret ? "Mock secrets are masked in the interface and stored only in this browser." : "Values are scoped independently for development and production."}</p></div><span className="builder-simulated-label">LOCAL ONLY</span></div>
    <div className="builder-inline-create builder-variable-create"><Input value={newKey} onChange={(event) => setNewKey(event.target.value.toUpperCase())} placeholder="VARIABLE_NAME" /><Input value={newValue} onChange={(event) => setNewValue(event.target.value)} placeholder="Value" type="password" /><select value={environment} onChange={(event) => setEnvironment(event.target.value as typeof environment)}><option value="development">Development</option><option value="production">Production</option></select><Button size="sm" variant="outline" onClick={add}><Plus size={14} /> Add</Button></div>
    <div className="builder-variable-list">{values.map((entry, index) => <div key={`${entry.key}-${entry.environment}-${index}`}><input className="builder-variable-key" value={entry.key} onChange={(event) => updateValue(index, { key: event.target.value })} /><input className="builder-variable-value" value={visible.includes(`${entry.key}-${entry.environment}`) ? entry.value : "••••••••••••"} readOnly={!visible.includes(`${entry.key}-${entry.environment}`)} onChange={(event) => updateValue(index, { value: event.target.value })} aria-label={`${entry.key} value`} /><select className="builder-environment-tag" aria-label={`${entry.key} environment`} value={entry.environment} onChange={(event) => updateValue(index, { environment: event.target.value as "development" | "production" })}><option value="development">development</option><option value="production">production</option></select><button type="button" className="builder-tool-button" onClick={() => setVisible((current) => current.includes(`${entry.key}-${entry.environment}`) ? current.filter((value) => value !== `${entry.key}-${entry.environment}`) : [...current, `${entry.key}-${entry.environment}`])}>{visible.includes(`${entry.key}-${entry.environment}`) ? "Mask" : "Reveal"}</button><button type="button" className="builder-icon-button is-danger" aria-label={`Delete ${entry.key}`} onClick={() => setValues((current) => current.filter((_, itemIndex) => itemIndex !== index))}><X size={14} /></button></div>)}</div>
    <div className="builder-more-actions"><Button size="sm" variant="accent" disabled={busy} onClick={() => void save()}>Save changes</Button><Button size="sm" variant="ghost" onClick={syncFromProject}>Discard edits</Button></div>
  </section>;
}

function CronSection({ project, ownerId, onProjectChange, notify }: SharedProps) {
  const [jobs, setJobs] = useState<ScheduledJob[]>(project.scheduledJobs);
  const [name, setName] = useState("");
  const [schedule, setSchedule] = useState("0 2 * * *");
  const save = async (next: ScheduledJob[]) => {
    try { await builderApi.updateProject(ownerId, project.id, { scheduledJobs: next }); await onProjectChange(); setJobs(next); notify("Scheduled jobs updated.", "success"); }
    catch (reason) { notify(message(reason, "Could not update jobs."), "error"); }
  };
  const add = () => {
    if (!name.trim() || !/^[\d*/,-]+\s+[\d*/,-]+\s+[\d*/,-]+\s+[\d*/,-]+\s+[\d*/,-]+$/.test(schedule)) { notify("Enter a job name and a valid five-field cron expression.", "error"); return; }
    const next = [{ id: `job-${Date.now()}`, name: name.trim(), schedule, enabled: true, nextRunAt: new Date(Date.now() + 86_400_000).toISOString(), lastRunStatus: "never" as const, executionHistory: [] }, ...jobs];
    setName(""); void save(next);
  };
  const runNow = (job: ScheduledJob) => {
    const executedAt = new Date().toISOString();
    void save(jobs.map((item) => item.id === job.id ? {
      ...item,
      lastRunStatus: "success",
      executionHistory: [{ id: `run-${Date.now()}`, status: "success" as const, executedAt }, ...item.executionHistory],
    } : item));
  };
  const edit = (job: ScheduledJob) => {
    const nextName = window.prompt("Job name", job.name)?.trim();
    if (!nextName) return;
    const nextSchedule = window.prompt("Five-field cron schedule", job.schedule)?.trim();
    if (!nextSchedule) return;
    if (!/^[\d*/,-]+\s+[\d*/,-]+\s+[\d*/,-]+\s+[\d*/,-]+\s+[\d*/,-]+$/.test(nextSchedule)) {
      notify("Enter a valid five-field cron expression.", "error");
      return;
    }
    void save(jobs.map((item) => item.id === job.id ? { ...item, name: nextName, schedule: nextSchedule } : item));
  };
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Scheduled jobs</h3><p>Create and manage simulated cron jobs.</p></div></div>
    <div className="builder-inline-create"><Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Job name" /><Input value={schedule} onChange={(event) => setSchedule(event.target.value)} aria-label="Cron schedule" placeholder="0 2 * * *" /><Button size="sm" variant="accent" onClick={add}><Plus size={14} /> Add job</Button></div>
    <div className="builder-record-list">{jobs.map((job) => <article key={job.id}><span className="builder-record-icon"><CalendarClock size={15} /></span><div><strong>{job.name}</strong><code>{job.schedule}</code><small>Next run {new Date(job.nextRunAt).toLocaleString()} · Last run: {job.lastRunStatus}</small><details><summary>Execution history ({job.executionHistory.length})</summary>{job.executionHistory.map((run) => <small key={run.id}>{new Date(run.executedAt).toLocaleString()} · {run.status}</small>)}</details></div><Button size="sm" variant="outline" disabled={!job.enabled} onClick={() => runNow(job)}>Run now</Button><button type="button" className="builder-tool-button" onClick={() => edit(job)}>Edit</button><button type="button" className={`builder-toggle${job.enabled ? " is-on" : ""}`} onClick={() => void save(jobs.map((item) => item.id === job.id ? { ...item, enabled: !item.enabled } : item))} aria-label={job.enabled ? "Pause job" : "Resume job"}><i /></button><button type="button" className="builder-icon-button is-danger" onClick={() => { if (window.confirm(`Delete ${job.name}?`)) void save(jobs.filter((item) => item.id !== job.id)); }}><Trash2 size={14} /></button></article>)}</div>
  </section>;
}

function MobileSection({ project, ownerId, onProjectChange, notify }: SharedProps) {
  const [platform, setPlatform] = useState<"Android" | "iOS">("Android");
  const [busy, setBusy] = useState(false);
  const createBuild = async () => {
    setBusy(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 1100));
      const build: MobileBuild = { id: `mobile-${Date.now()}`, platform, version: `1.0.${project.mobileBuilds.length + 1}`, status: "ready", createdAt: new Date().toISOString() };
      await builderApi.updateProject(ownerId, project.id, { mobileBuilds: [build, ...project.mobileBuilds] });
      await onProjectChange(); notify(`${platform} mock build completed.`, "success");
    } catch (reason) { notify(message(reason, "Could not create mobile build."), "error"); }
    finally { setBusy(false); }
  };
  const upload = async (build: MobileBuild) => {
    try { await builderApi.updateProject(ownerId, project.id, { mobileBuilds: project.mobileBuilds.map((item) => item.id === build.id ? { ...item, status: "uploaded" } : item) }); await onProjectChange(); notify(`Mock ${build.platform} store upload complete.`, "success"); }
    catch (reason) { notify(message(reason, "Could not update build status."), "error"); }
  };
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Mobile applications</h3><p>Simulate Android and iOS build and store-upload workflows.</p></div><span className="builder-simulated-label">NO STORE CONNECTION</span></div>
    <div className="builder-mobile-build-card"><div className="builder-platform-toggle"><button type="button" className={platform === "Android" ? "is-active" : ""} onClick={() => setPlatform("Android")}><Smartphone size={15} /> Android</button><button type="button" className={platform === "iOS" ? "is-active" : ""} onClick={() => setPlatform("iOS")}><Smartphone size={15} /> iOS</button></div><div><h4>Build your {platform} app</h4><p>Creates a mock build record. This does not compile a native application.</p><Button size="sm" variant="accent" disabled={busy} onClick={() => void createBuild()}>{busy ? <><RefreshCw size={14} className="builder-spin" /> Building...</> : <><Plus size={14} /> Start mock build</>}</Button></div></div>
    <div className="builder-record-list">{project.mobileBuilds.map((build) => <article key={build.id}><span className="builder-record-icon"><Smartphone size={15} /></span><div><strong>{build.platform} · v{build.version}</strong><small>{new Date(build.createdAt).toLocaleString()}</small></div><span className={`builder-deployment-status is-${build.status}`}>{build.status}</span>{build.status === "ready" && <Button size="sm" variant="outline" onClick={() => void upload(build)}><Upload size={13} /> Simulate store upload</Button>}</article>)}</div>
  </section>;
}

function PaymentsSection({ project, ownerId, onProjectChange, notify }: SharedProps) {
  const total = project.payments.filter((item) => item.status === "succeeded").reduce((sum, item) => sum + item.amount, 0);
  const refund = async (id: string) => {
    if (!window.confirm("Record a mock refund for this transaction? No real payment will be refunded.")) return;
    try { await builderApi.updateProject(ownerId, project.id, { payments: project.payments.map((item) => item.id === id ? { ...item, status: "refunded" } : item) }); await onProjectChange(); notify("Mock refund recorded.", "success"); }
    catch (reason) { notify(message(reason, "Could not record refund."), "error"); }
  };
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Payments</h3><p>Simulated payment records. No Stripe integration or real charges.</p></div><span className="builder-simulated-label">MOCK PAYMENTS</span></div>
    <div className="builder-analytics-stats"><article><small>Gross revenue</small><strong>${total.toLocaleString()}</strong><span>Mock successful payments</span></article><article><small>Transactions</small><strong>{project.payments.length}</strong><span>All payment states</span></article><article><small>Payment provider</small><strong>Demo</strong><span>Not connected</span></article></div>
    <div className="builder-record-list">{project.payments.map((payment) => <article key={payment.id}><span className="builder-record-icon"><CircleDollarSign size={15} /></span><div><strong>{payment.customer}</strong><small>{payment.id} · {new Date(payment.createdAt).toLocaleString()}</small></div><strong>${payment.amount.toFixed(2)}</strong><span className={`builder-deployment-status is-${payment.status}`}>{payment.status}</span>{payment.status === "succeeded" && <Button size="sm" variant="outline" onClick={() => void refund(payment.id)}>Refund</Button>}</article>)}</div>
    <details className="builder-payment-settings"><summary>Payment settings</summary><p>Demo mode is active. Payment methods, webhooks, and checkout sessions are not connected.</p></details>
  </section>;
}

function DomainsSection({ project, ownerId, onProjectChange, notify }: SharedProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Array<{ hostname: string; available: boolean; pricePerYear: number }>>([]);
  const [prefix, setPrefix] = useState("www");
  const [customPrefix, setCustomPrefix] = useState("");
  const [busy, setBusy] = useState(false);
  const search = async () => {
    setBusy(true);
    try { setResults(await builderApi.searchDomains(ownerId, query)); }
    catch (reason) { notify(message(reason, "Could not search mock domains."), "error"); }
    finally { setBusy(false); }
  };
  const connect = async (hostname: string) => {
    const isCustom = !results.some((result) => result.hostname === hostname);
    const domain: Domain = { id: `domain-${Date.now()}`, hostname, prefix: prefix === "custom" ? customPrefix : prefix, status: "pending", sslStatus: "pending", autoRenew: true, records: [{ type: "A", name: "@", value: "192.0.2.10" }, { type: "TXT", name: "_prooflynk", value: "prooflynk-verification=demo" }] };
    if (isCustom && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(hostname)) { notify("Enter a valid domain name.", "error"); return; }
    if (prefix === "custom" && !/^[a-z0-9-]+$/i.test(customPrefix)) { notify("Enter a valid prefix.", "error"); return; }
    try { await builderApi.connectDomain(ownerId, project.id, { ...domain, status: isCustom ? "pending" : "connected", sslStatus: isCustom ? "pending" : "active" }); await onProjectChange(); notify("Mock domain added. DNS changes were not made.", "success"); }
    catch (reason) { notify(message(reason, "Could not add domain."), "error"); }
  };
  const toggleRenew = async (domain: Domain) => {
    try { await builderApi.connectDomain(ownerId, project.id, { ...domain, autoRenew: !domain.autoRenew }); await onProjectChange(); }
    catch (reason) { notify(message(reason, "Could not update renewal setting."), "error"); }
  };
  const saveDomain = async (domain: Domain, success: string) => {
    try { await builderApi.connectDomain(ownerId, project.id, domain); await onProjectChange(); notify(success, "success"); }
    catch (reason) { notify(message(reason, "Could not update domain settings."), "error"); }
  };
  const changePrefix = (domain: Domain, value: string) => {
    const prefix = value === "custom" ? window.prompt("Enter the subdomain prefix (leave blank for the bare domain).", domain.prefix) : value;
    if (prefix === null) return;
    if (prefix !== "apex" && prefix !== "" && !/^[a-z0-9-]+$/i.test(prefix)) { notify("Enter a valid subdomain prefix.", "error"); return; }
    void saveDomain({ ...domain, prefix }, "Domain address updated.");
  };
  const editRecord = (domain: Domain, index: number) => {
    const record = domain.records[index];
    if (!record) return;
    const value = window.prompt(`${record.type} record value`, record.value);
    if (value === null || !value.trim()) return;
    const records = domain.records.map((item, itemIndex) => itemIndex === index ? { ...item, value: value.trim() } : item);
    void saveDomain({ ...domain, records }, "DNS record updated in mock data.");
  };
  const deleteRecord = (domain: Domain, index: number) => {
    const record = domain.records[index];
    if (!record || !window.confirm(`Delete the ${record.type} record for ${record.name}?`)) return;
    void saveDomain({ ...domain, records: domain.records.filter((_, itemIndex) => itemIndex !== index) }, "DNS record deleted from mock data.");
  };
  const deleteDomain = async (domain: Domain) => {
    if (!window.confirm(`Remove ${domain.hostname} from this mock project?`)) return;
    try {
      await builderApi.updateProject(ownerId, project.id, { domains: project.domains.filter((item) => item.id !== domain.id) });
      await onProjectChange();
      notify("Domain removed from mock project.", "success");
    } catch (reason) { notify(message(reason, "Could not remove domain."), "error"); }
  };
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Custom domains</h3><p>Search mock availability or connect a domain. No purchase or DNS changes are made.</p></div><span className="builder-simulated-label">SIMULATED DNS</span></div>
    <div className="builder-domain-search"><Input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void search(); }} placeholder="Search a domain, e.g. mycreativebrand.com" /><Button size="sm" variant="accent" disabled={busy} onClick={() => void search()}>{busy ? "Searching..." : "Search domains"}</Button></div>
    <div className="builder-domain-options"><label>Site prefix<select value={prefix} onChange={(event) => setPrefix(event.target.value)}><option value="www">www.</option><option value="app">app.</option><option value="apex">Bare domain</option><option value="custom">Custom prefix</option></select></label>{prefix === "custom" && <Input value={customPrefix} onChange={(event) => setCustomPrefix(event.target.value)} placeholder="store" />}</div>
    {results.map((result) => <article className="builder-domain-result" key={result.hostname}><div><strong>{result.hostname}</strong><small>{result.available ? `$${result.pricePerYear.toFixed(2)} / year · available in mock catalog` : "Unavailable in mock catalog"}</small></div><Button size="sm" variant="outline" disabled={!result.available} onClick={() => void connect(result.hostname)}>{result.available ? "Simulate buy" : "Unavailable"}</Button></article>)}
    <div className="builder-connect-domain"><h4>Connect a domain you own</h4><p>Add a domain to see simulated DNS instructions.</p><div><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="yourdomain.com" /><Button size="sm" variant="outline" onClick={() => void connect(query.trim())}>Connect domain</Button></div></div>
    <div className="builder-domain-list">{project.domains.map((domain) => <article key={domain.id}>
      <header><div><Globe2 size={15} /><strong>{domain.hostname}</strong><span className={`builder-status-pill is-${domain.status}`}><i />{domain.status}</span></div><label className="builder-toggle-label">Auto renew<button type="button" className={`builder-toggle${domain.autoRenew ? " is-on" : ""}`} onClick={() => void toggleRenew(domain)}><i /></button></label><button type="button" className="builder-icon-button is-danger" aria-label={`Remove ${domain.hostname}`} onClick={() => void deleteDomain(domain)}><Trash2 size={14} /></button></header>
      <p>Site address: <code>{domain.prefix === "apex" || domain.prefix === "" ? domain.hostname : `${domain.prefix}.${domain.hostname}`}</code> · SSL {domain.sslStatus}</p>
      <label className="builder-domain-prefix-control">Site address prefix<select value={["www", "app", "apex"].includes(domain.prefix) ? domain.prefix : "custom"} onChange={(event) => changePrefix(domain, event.target.value)}><option value="www">www.</option><option value="app">app.</option><option value="apex">Bare domain</option><option value="custom">Custom prefix…</option></select></label>
      <details><summary>DNS records ({domain.records.length})</summary><div className="builder-dns-table">{domain.records.map((record, index) => <span key={`${record.type}-${record.name}-${index}`}><b>{record.type}</b><code>{record.name}</code><code>{record.value}</code><button type="button" className="builder-tool-button" onClick={() => editRecord(domain, index)}>Edit</button><button type="button" className="builder-icon-button is-danger" aria-label={`Delete ${record.type} record ${record.name}`} onClick={() => deleteRecord(domain, index)}><Trash2 size={13} /></button></span>)}</div><button type="button" className="builder-tool-button" onClick={() => { const type = window.prompt("Record type (A, AAAA, CNAME, TXT)", "TXT"); const value = window.prompt("Record value"); if (!type || !value || !["A", "AAAA", "CNAME", "TXT"].includes(type.toUpperCase())) { if (type && value) notify("Use A, AAAA, CNAME, or TXT.", "error"); return; } void saveDomain({ ...domain, records: [...domain.records, { type: type.toUpperCase() as "A" | "AAAA" | "CNAME" | "TXT", name: "@", value: value.trim() }] }, "DNS record added to mock data."); }}>+ Add DNS record</button></details>
    </article>)}</div>
  </section>;
}

function LogsSection({ project, ownerId, onProjectChange, notify }: SharedProps) {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const logs = useMemo(() => project.logs.filter((log) => (source === "all" || log.source === source) && log.message.toLowerCase().includes(query.toLowerCase())), [project.logs, query, source]);
  const copy = async () => { try { await navigator.clipboard.writeText(logs.map((log) => `${log.createdAt} [${log.level}] [${log.source}] ${log.message}`).join("\n")); notify("Filtered mock logs copied.", "success"); } catch { notify("Clipboard access was denied.", "error"); } };
  const clear = async () => {
    if (!window.confirm("Clear all project mock logs?")) return;
    try { await builderApi.clearLogs(ownerId, project.id); await onProjectChange(); notify("Mock logs cleared.", "success"); }
    catch (reason) { notify(message(reason, "Could not clear logs."), "error"); }
  };
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Project logs</h3><p>Agent, preview, build, and production log events.</p></div><span className="builder-simulated-label">MOCK LOGS</span></div>
    <div className="builder-log-toolbar"><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search logs..." /><select value={source} onChange={(event) => setSource(event.target.value)}><option value="all">All sources</option><option value="agent">Agent</option><option value="preview">Preview</option><option value="production">Production</option><option value="build">Build</option><option value="error">Errors</option></select><Button size="sm" variant="outline" onClick={() => void copy()}><Copy size={13} /> Copy</Button><Button size="sm" variant="ghost" onClick={() => void clear()}><Trash2 size={13} /> Clear</Button></div>
    <div className="builder-logs-console">{logs.map((log) => <div key={log.id} className={`is-${log.level}`}><time>{new Date(log.createdAt).toLocaleTimeString()}</time><span>{log.source.toUpperCase()}</span><p>{log.message}</p></div>)}{!logs.length && <p>No log entries match your filter.</p>}</div>
  </section>;
}

function SettingsSection({ project, ownerId, onProjectChange, onDeleteProject, notify }: SharedProps & { onDeleteProject: () => void }) {
  const [name, setName] = useState(project.settings.name);
  const [description, setDescription] = useState(project.settings.description);
  const [instructions, setInstructions] = useState(project.settings.agentInstructions);
  const [mcpName, setMcpName] = useState("");
  const [mcpUrl, setMcpUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!name.trim()) { notify("Project name is required.", "error"); return; }
    setSaving(true);
    try { await builderApi.updateProject(ownerId, project.id, { name: name.trim(), description, settings: { ...project.settings, name: name.trim(), description, agentInstructions: instructions } }); await onProjectChange(); notify("Project settings saved.", "success"); }
    catch (reason) { notify(message(reason, "Could not save settings."), "error"); }
    finally { setSaving(false); }
  };
  const togglePause = async () => {
    const paused = !project.settings.paused;
    try { await builderApi.updateProject(ownerId, project.id, { status: paused ? "paused" : "ready", settings: { ...project.settings, paused }, preview: { ...project.preview, status: paused ? "sleeping" : "running" } }); await onProjectChange(); notify(paused ? "Project paused in mock mode." : "Project resumed.", "success"); }
    catch (reason) { notify(message(reason, "Could not change project status."), "error"); }
  };
  const addMcp = async () => {
    if (!mcpName.trim() || !/^https?:\/\//.test(mcpUrl)) { notify("Enter an MCP name and a valid http(s) URL.", "error"); return; }
    try { await builderApi.updateProject(ownerId, project.id, { settings: { ...project.settings, mcpServers: [...project.settings.mcpServers, { name: mcpName.trim(), url: mcpUrl.trim(), enabled: true }] } }); await onProjectChange(); setMcpName(""); setMcpUrl(""); notify("Mock MCP server added.", "success"); }
    catch (reason) { notify(message(reason, "Could not add MCP server."), "error"); }
  };
  const toggleMcp = async (serverName: string) => {
    try {
      await builderApi.updateProject(ownerId, project.id, {
        settings: {
          ...project.settings,
          mcpServers: project.settings.mcpServers.map((item) => item.name === serverName ? { ...item, enabled: !item.enabled } : item),
        },
      });
      await onProjectChange();
    } catch (reason) { notify(message(reason, "Could not update MCP server."), "error"); }
  };
  const removeMcp = async (serverName: string) => {
    if (!window.confirm(`Remove MCP server "${serverName}"?`)) return;
    try {
      await builderApi.updateProject(ownerId, project.id, {
        settings: { ...project.settings, mcpServers: project.settings.mcpServers.filter((item) => item.name !== serverName) },
      });
      await onProjectChange();
      notify("Mock MCP server removed.", "success");
    } catch (reason) { notify(message(reason, "Could not remove MCP server."), "error"); }
  };
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Project settings</h3><p>Control mock project metadata, agent instructions, and status.</p></div><span className="builder-simulated-label">NEXT.JS · NODE.JS</span></div>
    <div className="builder-setting-card builder-project-settings-form"><label>Project name<Input value={name} onChange={(event) => setName(event.target.value)} /></label><label>Description<Textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} /></label><label>Framework<Input value="Next.js" readOnly /></label><label>Runtime<Input value="Node.js" readOnly /></label><label>Agent instructions<Textarea rows={5} value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="Instructions used by the mock agent..." /></label><div className="builder-more-actions"><Button size="sm" variant="accent" disabled={saving} onClick={() => void save()}>{saving ? "Saving..." : "Save settings"}</Button><Button size="sm" variant="outline" onClick={() => void togglePause()}>{project.settings.paused ? "Resume project" : "Pause project"}</Button></div></div>
    <div className="builder-setting-card"><div className="builder-more-title"><div><h4>MCP servers</h4><p>Mock server configuration only. No connections are made.</p></div></div><div className="builder-inline-create"><Input value={mcpName} onChange={(event) => setMcpName(event.target.value)} placeholder="Server name" /><Input value={mcpUrl} onChange={(event) => setMcpUrl(event.target.value)} placeholder="https://server.example" /><Button size="sm" variant="outline" onClick={() => void addMcp()}><Plus size={13} /> Add</Button></div>{project.settings.mcpServers.map((server) => <article className="builder-mcp-row" key={server.name}><strong>{server.name}</strong><code>{server.url}</code><button type="button" className={`builder-toggle${server.enabled ? " is-on" : ""}`} onClick={() => void toggleMcp(server.name)} aria-label={`${server.enabled ? "Disable" : "Enable"} ${server.name}`}><i /></button><button type="button" className="builder-icon-button is-danger" aria-label={`Remove ${server.name}`} onClick={() => void removeMcp(server.name)}><Trash2 size={13} /></button></article>)}</div>
    <div className="builder-danger-zone"><div><strong>Delete project</strong><p>Removes this project and all its browser-local mock data.</p></div><Button size="sm" variant="destructive" onClick={onDeleteProject}><Trash2 size={13} /> Delete project</Button></div>
  </section>;
}

function GitHubSection({ project, ownerId, onProjectChange, notify }: SharedProps) {
  const [repository, setRepository] = useState(mockGitHubRepositories[0].name);
  const [branch, setBranch] = useState("main");
  const [commit, setCommit] = useState("");
  const [busy, setBusy] = useState(false);
  const connect = async () => {
    setBusy(true);
    try { await builderApi.connectGitHub(ownerId, project.id, repository, branch); await onProjectChange(); notify("Mock GitHub repository connected.", "success"); }
    catch (reason) { notify(message(reason, "Could not connect repository."), "error"); }
    finally { setBusy(false); }
  };
  const sync = async (direction: "push" | "pull") => {
    if (direction === "push" && !commit.trim()) { notify("Enter a commit message before pushing.", "error"); return; }
    setBusy(true);
    try { await builderApi.syncGitHub(ownerId, project.id, direction, commit.trim()); await onProjectChange(); setCommit(""); notify(`Mock GitHub ${direction} complete.`, "success"); }
    catch (reason) { notify(message(reason, "Could not sync repository."), "error"); }
    finally { setBusy(false); }
  };
  const disconnect = async () => {
    if (!window.confirm("Disconnect this mock repository?")) return;
    try { await builderApi.updateProject(ownerId, project.id, { github: { connected: false, repository: "", branch: "main", history: project.github.history } }); await onProjectChange(); notify("Repository disconnected.", "success"); }
    catch (reason) { notify(message(reason, "Could not disconnect repository."), "error"); }
  };
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>GitHub sync</h3><p>Simulated repository linking and bidirectional sync. No GitHub API calls.</p></div><span className="builder-simulated-label">MOCK INTEGRATION</span></div>
    {project.github.connected ? <><div className="builder-github-connected"><span className="builder-record-icon"><Code2 size={17} /></span><div><strong>{project.github.repository}</strong><small>Branch: {project.github.branch} · Last sync {project.github.lastSync ? new Date(project.github.lastSync).toLocaleString() : "not synced"}</small></div><Button size="sm" variant="ghost" onClick={() => void disconnect()}>Disconnect</Button></div><div className="builder-inline-create"><Input value={commit} onChange={(event) => setCommit(event.target.value)} placeholder="Commit message" /><Button size="sm" variant="outline" disabled={busy} onClick={() => void sync("pull")}>Pull changes</Button><Button size="sm" variant="accent" disabled={busy} onClick={() => void sync("push")}>Push changes</Button></div><div className="builder-record-list">{project.github.history.map((item) => <article key={item.id}><span className="builder-record-icon"><RefreshCw size={14} /></span><div><strong>{item.action}</strong><small>{item.message} · {new Date(item.createdAt).toLocaleString()}</small></div></article>)}</div></>
      : <div className="builder-setting-card"><p>Choose a mock repository to connect to this project.</p><label>Repository<select value={repository} onChange={(event) => setRepository(event.target.value)}>{mockGitHubRepositories.map((repo) => <option key={repo.name} value={repo.name}>{repo.name}</option>)}</select></label><label>Branch<select value={branch} onChange={(event) => setBranch(event.target.value)}>{["main", "develop", "staging"].map((item) => <option key={item}>{item}</option>)}</select></label><Button size="sm" variant="accent" disabled={busy} onClick={() => void connect()}><Code2 size={14} /> Connect mock repository</Button></div>}
  </section>;
}

function FigmaSection({ project, ownerId, onProjectChange, notify }: SharedProps) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const importDesign = async () => {
    setBusy(true);
    try { await builderApi.importFigma(ownerId, project.id, url); await onProjectChange(); setUrl(""); notify("Figma link imported in local demo mode.", "success"); }
    catch (reason) { notify(message(reason, "Could not import Figma link."), "error"); }
    finally { setBusy(false); }
  };
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Figma design import</h3><p>Paste a design link to create a local mock import record. No Figma API is contacted.</p></div><span className="builder-simulated-label">MOCK IMPORT</span></div><div className="builder-setting-card"><label>Figma design URL<Input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://www.figma.com/design/..." /></label><div className="builder-figma-mock-preview"><div><span>Design preview</span><strong>{project.name}</strong><small>Example mock frame · Desktop · 1440 × 900</small></div><div className="builder-figma-swatch" /></div><Button size="sm" variant="accent" disabled={busy || !url.trim()} onClick={() => void importDesign()}><WandSparkles size={14} /> Import design</Button></div><div className="builder-record-list">{project.figmaImports.map((item) => <article key={item.url}><span className="builder-record-icon"><WandSparkles size={14} /></span><div><strong>{item.title}</strong><small>{item.url} · {new Date(item.importedAt).toLocaleString()}</small></div><span className="builder-deployment-status is-ready">{item.status}</span></article>)}</div></section>;
}

function TransferSection({ project, ownerId, onProjectCreated, notify }: { project: BuilderProject; ownerId: string; onProjectCreated: (id: string) => void; notify: SharedProps["notify"] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const exportProject = () => {
    const blob = new Blob([JSON.stringify(createPortableProject(project), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${project.id}.prooflynk.json`; anchor.click(); URL.revokeObjectURL(url);
    notify("Project export downloaded.", "success");
  };
  const importProject = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError("");
    try { const imported = await builderApi.importProject(ownerId, JSON.parse(await file.text()) as unknown); notify("Project imported into your local workspace.", "success"); onProjectCreated(imported.id); }
    catch (reason) { const text = message(reason, "Could not import project."); setError(text); notify(text, "error"); }
    finally { setBusy(false); }
  };
  const duplicate = async () => {
    setBusy(true);
    try { const copy = await builderApi.duplicateProject(ownerId, project.id); notify("Project duplicated.", "success"); onProjectCreated(copy.id); }
    catch (reason) { notify(message(reason, "Could not duplicate project."), "error"); }
    finally { setBusy(false); }
  };
  return <section className="builder-more-section"><div className="builder-more-title"><div><h3>Export, import & duplicate</h3><p>Portable project JSON includes generated files, preview data, database schema, and version history.</p></div></div>  <div className="builder-transfer-grid"><article><ArrowDownToLine size={18} /><h4>Export project</h4><p>Download a portable JSON snapshot of this mock project.</p><Button size="sm" variant="outline" onClick={exportProject}>Download JSON</Button></article><article><ArrowUpRight size={18} /><h4>Import project</h4><p>Validate and import a project JSON file as a separate project.</p><input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={(event) => { void importProject(event.target.files?.[0]); event.currentTarget.value = ""; }} /><Button size="sm" variant="outline" disabled={busy} onClick={() => inputRef.current?.click()}><Upload size={13} /> Choose JSON file</Button></article><article><Copy size={18} /><h4>Duplicate project</h4><p>Create an isolated copy with its own local mock data.</p><Button size="sm" variant="accent" disabled={busy} onClick={() => void duplicate()}><Copy size={13} /> Duplicate</Button></article></div>{error && <p className="builder-inline-error" role="alert">{error}</p>}</section>;
}
