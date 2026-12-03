import { createDemoProject, createInitialProjects, makeVersionSnapshot } from "./mock-data";
import type { BuilderApi } from "./builder-api";
import type {
  AgentRun,
  BuilderEnvironment,
  BuilderProject,
  DatabaseRow,
  DatabaseTable,
  Domain,
  DomainSearchResult,
  EnvironmentVariable,
  LogEntry,
  PreviewElement,
  ProjectSnapshot,
  SQLResult,
  Secret,
  Version,
} from "./types";

const STORAGE_PREFIX = "prooflynk:builder:v1:";
const latency = (ms = 110) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const id = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const timestamp = () => new Date().toISOString();
const clone = <T,>(value: T): T => structuredClone(value);
const ownerKey = (ownerId: string) => `${STORAGE_PREFIX}${encodeURIComponent(ownerId)}`;

function isProjectArray(value: unknown): value is BuilderProject[] {
  return Array.isArray(value) && value.every((item) =>
    typeof item === "object" && item !== null &&
    typeof (item as BuilderProject).id === "string" &&
    typeof (item as BuilderProject).ownerId === "string" &&
    Array.isArray((item as BuilderProject).files),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isFileArray(value: unknown): value is BuilderProject["files"] {
  return Array.isArray(value) && value.every((file) =>
    isRecord(file) && isString(file.path) && isString(file.content) && isString(file.language) && isString(file.updatedAt),
  );
}

function isPreview(value: unknown): value is BuilderProject["preview"] {
  if (!isRecord(value) || !isString(value.route) || !isStringArray(value.routes) || !isString(value.refreshedAt)) return false;
  if (!["running", "sleeping", "building"].includes(String(value.status))) return false;
  if (!Array.isArray(value.elements) || !Array.isArray(value.features) || !Array.isArray(value.dashboardStats) || !isStringArray(value.calendarDays) || !isStringArray(value.footerLinks)) return false;
  return value.elements.every((element) => isRecord(element) && isString(element.id) && isString(element.name) && isString(element.tag) && isString(element.filePath) && isString(element.text) && isRecord(element.styles));
}

function isSnapshot(value: unknown): value is ProjectSnapshot {
  return isRecord(value) && isFileArray(value.files) && isPreview(value.preview);
}

function isDatabaseTables(value: unknown): value is BuilderProject["database"]["development"] {
  return Array.isArray(value) && value.every((table) =>
    isRecord(table) && isString(table.name) && Array.isArray(table.columns) && Array.isArray(table.rows) &&
    table.columns.every((column) => isRecord(column) && isString(column.name) && isString(column.type)) &&
    table.rows.every((row) => isRecord(row) && isString(row.id)),
  );
}

function isBuilderProjectExport(value: unknown): value is BuilderProject {
  if (!isRecord(value) || !isString(value.id) || !isString(value.name) || !isString(value.description) || !isString(value.initialPrompt)) return false;
  if (!isFileArray(value.files) || !isPreview(value.preview)) return false;
  if (!Array.isArray(value.visualUndoStack) || !value.visualUndoStack.every(isSnapshot) || !Array.isArray(value.visualRedoStack) || !value.visualRedoStack.every(isSnapshot)) return false;
  if (!Array.isArray(value.messages) || !isRecord(value.agentRun) || !isString(value.agentRun.id) || !isString(value.agentRun.status)) return false;
  if (!isRecord(value.database) || !isDatabaseTables(value.database.development) || !isDatabaseTables(value.database.production)) return false;
  if (!Array.isArray(value.database.migrations) || !Array.isArray(value.database.backups) || !isRecord(value.database.settings)) return false;
  if (!isRecord(value.database.settings) || typeof value.database.settings.connectionPooling !== "boolean" || typeof value.database.settings.maxConnections !== "number") return false;
  if (!Array.isArray(value.versions) || !value.versions.every((version) => isRecord(version) && isSnapshot(version.snapshot))) return false;
  if (!Array.isArray(value.deployments) || !value.deployments.every((deployment) => isRecord(deployment) && isString(deployment.url) && isStringArray(deployment.logs))) return false;
  if (!Array.isArray(value.logs) || !Array.isArray(value.environmentVariables) || !Array.isArray(value.secrets) || !Array.isArray(value.domains)) return false;
  if (!isRecord(value.github) || typeof value.github.connected !== "boolean" || !Array.isArray(value.github.history)) return false;
  if (!Array.isArray(value.figmaImports) || !Array.isArray(value.scheduledJobs) || !Array.isArray(value.payments) || !Array.isArray(value.mobileBuilds) || !Array.isArray(value.apiKeys)) return false;
  if (!isRecord(value.usage) || !isRecord(value.settings) || !Array.isArray(value.settings.mcpServers) || !isRecord(value.analytics)) return false;
  if (!Array.isArray(value.analytics.sources) || !Array.isArray(value.analytics.devices) || !Array.isArray(value.analytics.dailyViews)) return false;
  return true;
}

function readProjects(ownerId: string): BuilderProject[] {
  const key = ownerKey(ownerId);
  const raw = window.localStorage.getItem(key);
  if (raw === null) {
    const initial = createInitialProjects(ownerId);
    window.localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Builder demo data could not be read. Use Reset Demo Data to recreate it.");
  }
  if (!isProjectArray(parsed)) {
    throw new Error("Builder demo data has an invalid format. Use Reset Demo Data to recreate it.");
  }
  const owned = parsed.filter((project) => project.ownerId === ownerId).map(normalizeStoredProject);
  if (JSON.stringify(owned) !== raw) writeProjects(ownerId, owned);
  return owned;
}

function writeProjects(ownerId: string, projects: BuilderProject[]): void {
  window.localStorage.setItem(ownerKey(ownerId), JSON.stringify(projects));
}

function normalizeStoredProject(project: BuilderProject): BuilderProject {
  const fallback = createDemoProject(project.ownerId, project.id, project.name, project.description, project.name, project.description, "#5148bd", 0);
  const normalizePreview = (preview: BuilderProject["preview"] | undefined) => {
    const current = preview ?? fallback.preview;
    return {
      ...fallback.preview,
      ...current,
      elements: current.elements ?? fallback.preview.elements,
      features: current.features ?? fallback.preview.features,
      dashboardStats: current.dashboardStats ?? fallback.preview.dashboardStats,
      calendarDays: current.calendarDays ?? fallback.preview.calendarDays,
      calendarHeading: current.calendarHeading ?? fallback.preview.calendarHeading,
      calendarDescription: current.calendarDescription ?? fallback.preview.calendarDescription,
      dashboardEyebrow: current.dashboardEyebrow ?? fallback.preview.dashboardEyebrow,
      dashboardGreeting: current.dashboardGreeting ?? fallback.preview.dashboardGreeting,
      dashboardDescription: current.dashboardDescription ?? fallback.preview.dashboardDescription,
      footerLinks: current.footerLinks ?? fallback.preview.footerLinks,
    };
  };
  const normalizeSnapshot = (snapshot: ProjectSnapshot | undefined) => {
    const current = snapshot ?? { files: fallback.files, preview: fallback.preview };
    return {
      ...current,
      files: current.files ?? fallback.files,
      preview: normalizePreview(current.preview),
    };
  };
  const database = project.database ?? fallback.database;
  return {
    ...fallback,
    ...project,
    preview: normalizePreview(project.preview),
    visualUndoStack: (project.visualUndoStack ?? []).map(normalizeSnapshot),
    visualRedoStack: (project.visualRedoStack ?? []).map(normalizeSnapshot),
    versions: (project.versions ?? []).map((version) => ({ ...version, snapshot: normalizeSnapshot(version.snapshot) })),
    database: {
      ...fallback.database,
      ...database,
      settings: { ...fallback.database.settings, ...database.settings },
      migrations: database.migrations ?? fallback.database.migrations,
      backups: database.backups ?? fallback.database.backups,
    },
    usage: { ...fallback.usage, ...project.usage },
    analytics: { ...fallback.analytics, ...project.analytics },
    scheduledJobs: (project.scheduledJobs ?? fallback.scheduledJobs).map((job) => ({ ...job, executionHistory: job.executionHistory ?? [] })),
  };
}

function findProject(projects: BuilderProject[], projectId: string): BuilderProject {
  const project = projects.find((item) => item.id === projectId);
  if (!project) throw new Error("Project not found for this account.");
  return project;
}

async function mutateProject(
  ownerId: string,
  projectId: string,
  update: (project: BuilderProject) => void,
  waitMs = 110,
): Promise<BuilderProject> {
  await latency(waitMs);
  const projects = readProjects(ownerId);
  const project = clone(findProject(projects, projectId));
  update(project);
  project.updatedAt = timestamp();
  const index = projects.findIndex((item) => item.id === projectId);
  projects[index] = project;
  writeProjects(ownerId, projects);
  return clone(project);
}

function addLog(project: BuilderProject, source: LogEntry["source"], level: LogEntry["level"], message: string): void {
  project.logs.unshift({ id: id("log"), source, level, message, createdAt: timestamp() });
}

function addVersion(project: BuilderProject, label: string, description = ""): void {
  const version: Version = {
    id: id("version"),
    label,
    description,
    createdAt: timestamp(),
    snapshot: makeVersionSnapshot(project),
  };
  project.versions.unshift(version);
  project.versions = project.versions.slice(0, 40);
}

function safePath(path: string): string {
  const normalized = path.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.split("/").some((part) => part === ".." || part === ".")) {
    throw new Error("Enter a valid project-relative file path.");
  }
  return normalized;
}

function stringToProjectName(prompt: string): string {
  const cleaned = prompt.trim().replace(/^(please\s+)?(build|create|make|develop)\s+(me\s+)?(a|an|the)?\s*/i, "");
  const name = cleaned.split(/[.!?\n]/)[0].trim();
  if (!name) return "Untitled app";
  return name.length > 44 ? `${name.slice(0, 41).trim()}...` : name.charAt(0).toUpperCase() + name.slice(1);
}

function escapeJsxText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{/g, "&#123;").replace(/\}/g, "&#125;");
}

function decodeJsxText(value: string): string {
  return value.replace(/&#123;/g, "{").replace(/&#125;/g, "}").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

function applyPrompt(project: BuilderProject, prompt: string): string {
  const normalized = prompt.toLowerCase();
  let response = "I updated the project plan and refreshed the preview. You can continue refining the page or ask for a specific feature.";
  if (/\bpurple\b/.test(normalized)) {
    updateBrandColor(project, "#7257d8");
    response = "The primary brand color is now purple. I updated the preview and the generated stylesheet.";
  } else if (/\bblue\b/.test(normalized)) {
    updateBrandColor(project, "#4569d4");
    response = "The primary brand color is now blue. I updated the preview and generated stylesheet.";
  } else if (/\b(green|sage)\b/.test(normalized)) {
    updateBrandColor(project, "#4e8067");
    response = "The primary brand color is now a calm green. I updated the preview and generated stylesheet.";
  } else if (/(calendar|booking calendar)/.test(normalized)) {
    const path = "app/calendar/page.tsx";
    if (!project.files.some((file) => file.path === path)) {
      project.files.push({ path, language: "typescript", updatedAt: timestamp(), content: `export default function CalendarPage() {\n  return <main><h1>Choose a time</h1><p>Available sessions for ${project.name}.</p></main>;\n}` });
    }
    if (!project.preview.routes.includes("/calendar")) project.preview.routes.push("/calendar");
    response = "I added a calendar route and a starter scheduling page to the project.";
  } else if (/admin|dashboard/.test(normalized)) {
    const path = "app/dashboard/page.tsx";
    if (!project.files.some((file) => file.path === path)) {
      project.files.push({ path, language: "typescript", updatedAt: timestamp(), content: `export default function DashboardPage() {\n  return <main><h1>Project dashboard</h1><p>Manage activity and recent updates.</p></main>;\n}` });
    }
    if (!project.preview.routes.includes("/dashboard")) project.preview.routes.push("/dashboard");
    response = "I added a dashboard route with a starter overview page.";
  } else if (/responsive|mobile/.test(normalized)) {
    const css = project.files.find((file) => file.path === "app/globals.css");
    if (css && !css.content.includes("@media (max-width: 640px)")) {
      css.content += "\n\n@media (max-width: 640px) { .hero { min-height: 480px; padding: 40px 20px; } .hero h1 { font-size: 42px; } }\n";
      css.updatedAt = timestamp();
    }
    response = "I added a small-screen layout rule and refreshed the preview.";
  } else {
    const element = project.preview.elements.find((item) => item.id === "hero-subtitle");
    if (element && /subtitle|description|copy|text/.test(normalized)) {
      const requestedText = prompt.match(/(?:to|with)\s+["“](.+?)["”]/i)?.[1];
      if (requestedText) {
        element.text = requestedText;
        const file = project.files.find((item) => item.path === element.filePath);
        if (file) {
          const source = new RegExp(`(<[a-z][\\w-]*[^>]*\\bid="${element.id}"[^>]*>)[^<]*(<\\/[a-z][\\w-]*>)`, "i");
          file.content = file.content.replace(source, (_match, opening: string, closing: string) => `${opening}${escapeJsxText(requestedText)}${closing}`);
          file.updatedAt = timestamp();
        }
        response = `The preview copy is now “${requestedText}”.`;
      }
    }
  }
  project.preview.refreshedAt = timestamp();
  project.preview.status = "running";
  addVersion(project, "AI update", prompt);
  addLog(project, "agent", "success", `Applied prompt: ${prompt}`);
  return response;
}

function updateBrandColor(project: BuilderProject, color: string): void {
  const css = project.files.find((file) => file.path === "app/globals.css");
  if (css) {
    css.content = css.content.replace(/--brand:\s*[^;]+;/, `--brand: ${color};`);
    css.updatedAt = timestamp();
  }
  for (const element of project.preview.elements) {
    if (element.id === "hero-cta") element.styles.backgroundColor = color;
    if (element.id === "hero-eyebrow") element.styles.color = color;
  }
}

function snapshotFor(project: BuilderProject): ProjectSnapshot {
  return { files: clone(project.files), preview: clone(project.preview) };
}

function syncPreviewFromFile(project: BuilderProject, path: string, content: string): void {
  const tags: Record<string, string[]> = {
    "site-nav": ["header", "nav"],
    "hero-title": ["h1"],
    "hero-subtitle": ["p"],
    "hero-cta": ["button"],
    "hero-eyebrow": ["p"],
    "feature-title": ["h2"],
  };
  for (const element of project.preview.elements) {
    const tagOptions = tags[element.id] ?? [];
    for (const tag of tagOptions) {
      const match = content.match(new RegExp(`<${tag}([^>]*)id="${element.id}"([^>]*)>([^<]*)<\\/${tag}>`, "i"));
      if (match) {
        element.text = decodeJsxText(match[3]);
        break;
      }
    }
    const openingTag = content.match(new RegExp(`<([a-z][\\w-]*)([^>]*\\bid="${element.id}"[^>]*)>`, "i"));
    const inlineStyles = openingTag?.[2].match(/\bstyle=\{\{([\s\S]*?)\}\}/)?.[1];
    if (inlineStyles) {
      for (const [, key, value] of inlineStyles.matchAll(/([a-zA-Z]+)\s*:\s*["']([^"']*)["']/g)) element.styles[key] = value;
    }
  }
  const image = content.match(/<img[^>]*id="hero-image"[^>]*src="([^"]*)"/i);
  if (image) {
    const element = project.preview.elements.find((item) => item.id === "hero-image");
    if (element) element.imageUrl = image[1].replace(/&amp;/g, "&");
  }
  if (path === "app/globals.css") {
    const color = content.match(/--brand:\s*([^;]+);/i)?.[1]?.trim();
    if (color) updateBrandColor(project, color);
  }
  project.preview.refreshedAt = timestamp();
  project.preview.status = "running";
}

function parseSqlValue(raw: string): string | number | boolean | null {
  const value = raw.trim();
  if (/^null$/i.test(value)) return null;
  if (/^true$/i.test(value)) return true;
  if (/^false$/i.test(value)) return false;
  if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
  if ((value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))) {
    return value.slice(1, -1).replace(/''/g, "'");
  }
  throw new Error(`Unsupported SQL value: ${value}`);
}

function splitSqlValues(source: string): string[] {
  const values: string[] = [];
  let current = "";
  let quote = "";
  for (const char of source) {
    if ((char === "'" || char === '"') && (!quote || quote === char)) quote = quote ? "" : char;
    if (char === "," && !quote) {
      values.push(current.trim());
      current = "";
    } else current += char;
  }
  if (quote) throw new Error("SQL contains an unclosed string.");
  values.push(current.trim());
  return values;
}

function whereMatches(row: DatabaseRow, clause: string | undefined): boolean {
  if (!clause) return true;
  const match = clause.trim().match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
  if (!match) throw new Error("Mock SQL supports a single equality condition in WHERE.");
  const expected = parseSqlValue(match[2]);
  return String(row[match[1]] ?? "") === String(expected ?? "");
}

function getTable(project: BuilderProject, environment: BuilderEnvironment, name: string): DatabaseTable {
  const table = project.database[environment].find((item) => item.name.toLowerCase() === name.toLowerCase());
  if (!table) throw new Error(`Table "${name}" does not exist in ${environment}.`);
  return table;
}

function runSelect(project: BuilderProject, environment: BuilderEnvironment, sql: string): SQLResult {
  const match = sql.trim().replace(/;$/, "").match(/^select\s+(.+?)\s+from\s+([a-zA-Z_]\w*)(?:\s+where\s+(.+))?$/i);
  if (!match) throw new Error("Supported SELECT syntax: SELECT * FROM table [WHERE column = value].");
  const table = getTable(project, environment, match[2]);
  const rows = table.rows.filter((row) => whereMatches(row, match[3]));
  const columns = match[1].trim() === "*" ? table.columns.map((column) => column.name) : match[1].split(",").map((column) => column.trim());
  for (const column of columns) {
    if (!table.columns.some((item) => item.name === column)) throw new Error(`Unknown column "${column}" in ${table.name}.`);
  }
  return { columns, rows: rows.map((row) => Object.fromEntries(columns.map((column) => [column, row[column] ?? null])) as DatabaseRow), message: `${rows.length} row(s) returned.` };
}

export const mockBuilderApi: BuilderApi = {
  async listProjects(ownerId) {
    await latency();
    return clone(readProjects(ownerId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  },

  async getProject(ownerId, projectId) {
    await latency();
    return clone(findProject(readProjects(ownerId), projectId));
  },

  async getAgentStatus(ownerId, projectId) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.agentRun);
  },

  async createProject(ownerId, prompt, attachments = []) {
    await latency();
    const text = prompt.trim();
    if (!text) throw new Error("Describe your app before starting a build.");
    const projectId = id("app");
    const name = stringToProjectName(text);
    const project = createDemoProject(ownerId, projectId, name, text, name, "A new application, ready to make your idea real.", "#5148bd", 0);
    project.initialPrompt = text;
    project.status = "building";
    project.preview.status = "building";
    project.messages = [{ id: id("message"), role: "user", content: text, createdAt: timestamp(), attachments: attachments.map((file) => ({ name: file.name, type: file.type, dataUrl: "" })) }];
    project.agentRun = { id: id("run"), status: "running", stage: "Analyzing your idea", progress: 5, startedAt: timestamp() };
    project.versions = [];
    addLog(project, "agent", "info", "Build request accepted by the local mock builder.");
    const projects = readProjects(ownerId);
    projects.unshift(project);
    writeProjects(ownerId, projects);
    return clone(project);
  },

  async updateProject(ownerId, projectId, patch) {
    return mutateProject(ownerId, projectId, (project) => {
      Object.assign(project, clone(patch));
      project.ownerId = ownerId;
      project.id = projectId;
    });
  },

  async deleteProject(ownerId, projectId) {
    await latency();
    const projects = readProjects(ownerId);
    const next = projects.filter((project) => project.id !== projectId);
    if (next.length === projects.length) throw new Error("Project not found for this account.");
    writeProjects(ownerId, next);
  },

  async duplicateProject(ownerId, projectId) {
    await latency();
    const projects = readProjects(ownerId);
    const source = findProject(projects, projectId);
    const duplicate = clone(source);
    duplicate.id = id("app");
    duplicate.ownerId = ownerId;
    duplicate.name = `${source.name} copy`;
    duplicate.settings.name = duplicate.name;
    duplicate.status = "ready";
    duplicate.createdAt = timestamp();
    duplicate.updatedAt = timestamp();
    duplicate.versions = duplicate.versions.map((version) => ({ ...version, id: id("version") }));
    duplicate.logs.unshift({ id: id("log"), source: "agent", level: "info", message: `Duplicated from ${source.name}.`, createdAt: timestamp() });
    projects.unshift(duplicate);
    writeProjects(ownerId, projects);
    return clone(duplicate);
  },

  async importProject(ownerId, data) {
    await latency();
    if (!isBuilderProjectExport(data)) {
      throw new Error("This file is not a valid Builder project export.");
    }
    const project = clone(data);
    project.id = id("import");
    project.ownerId = ownerId;
    project.name = `${data.name.slice(0, 60)} (imported)`;
    project.settings = { ...project.settings, name: project.name };
    project.createdAt = timestamp();
    project.updatedAt = timestamp();
    project.status = "ready";
    const projects = readProjects(ownerId);
    projects.unshift(project);
    writeProjects(ownerId, projects);
    return clone(project);
  },

  async launchBuild(ownerId, projectId) {
    const run: AgentRun = { id: id("run"), status: "running", stage: "Analyzing your idea", progress: 4, startedAt: timestamp() };
    await mutateProject(ownerId, projectId, (project) => {
      project.status = "building";
      project.preview.status = "building";
      project.agentRun = run;
      addLog(project, "agent", "info", "Agent started a project build.");
    });
    return run;
  },

  async setAgentProgress(ownerId, projectId, run) {
    await mutateProject(ownerId, projectId, (project) => {
      project.agentRun = clone(run);
      if (run.status === "running") project.status = "building";
    }, 40);
    return clone(run);
  },

  async finishBuild(ownerId, projectId, response = "Your application is ready. Explore the preview and tell me what you would like to refine.") {
    return mutateProject(ownerId, projectId, (project) => {
      project.status = "ready";
      project.preview.status = "running";
      project.preview.refreshedAt = timestamp();
      project.agentRun = { ...project.agentRun, status: "completed", stage: "Application ready", progress: 100, completedAt: timestamp() };
      project.messages.push({ id: id("message"), role: "assistant", content: response, createdAt: timestamp(), runId: project.agentRun.id });
      addVersion(project, "AI build complete", "Generated the project from the initial prompt.");
      addLog(project, "agent", "success", "Application build completed.");
    });
  },

  async stopAgent(ownerId, projectId) {
    return mutateProject(ownerId, projectId, (project) => {
      project.agentRun = { ...project.agentRun, status: "stopped", stage: "Build stopped", completedAt: timestamp() };
      project.status = "ready";
      project.preview.status = "running";
      project.messages.push({ id: id("message"), role: "assistant", content: "I stopped the current operation. Your saved project changes are still here.", createdAt: timestamp() });
      addLog(project, "agent", "warning", "Agent operation stopped by user.");
    });
  },

  async sendPrompt(ownerId, projectId, prompt, attachments = []) {
    const text = prompt.trim();
    if (!text) throw new Error("Enter a message before sending.");
    return mutateProject(ownerId, projectId, (project) => {
      project.messages.push({ id: id("message"), role: "user", content: text, createdAt: timestamp(), attachments: attachments.map((file) => ({ name: file.name, type: file.type, dataUrl: "" })) });
      const response = applyPrompt(project, text);
      project.messages.push({ id: id("message"), role: "assistant", content: response, createdAt: timestamp() });
      project.agentRun = { id: id("run"), status: "completed", stage: "Changes applied", progress: 100, startedAt: timestamp(), completedAt: timestamp() };
      project.status = "ready";
    });
  },

  async saveFile(ownerId, projectId, path, content) {
    const target = safePath(path);
    return mutateProject(ownerId, projectId, (project) => {
      const file = project.files.find((item) => item.path === target);
      if (!file) throw new Error(`File "${target}" does not exist.`);
      file.content = content;
      file.updatedAt = timestamp();
      syncPreviewFromFile(project, target, content);
      addVersion(project, "Code saved", `Updated ${target}.`);
      addLog(project, "build", "success", `Saved ${target}.`);
    });
  },

  async createFile(ownerId, projectId, path, content = "") {
    const target = safePath(path);
    return mutateProject(ownerId, projectId, (project) => {
      if (project.files.some((item) => item.path === target)) throw new Error(`File "${target}" already exists.`);
      const extension = target.split(".").pop()?.toLowerCase();
      const language = extension === "css" ? "css" : extension === "json" ? "json" : extension === "md" ? "markdown" : "typescript";
      project.files.push({ path: target, content, language, updatedAt: timestamp() });
    });
  },

  async renameFile(ownerId, projectId, oldPath, newPath) {
    const target = safePath(newPath);
    return mutateProject(ownerId, projectId, (project) => {
      if (project.files.some((item) => item.path === target)) throw new Error(`File "${target}" already exists.`);
      const file = project.files.find((item) => item.path === oldPath);
      if (!file) throw new Error(`File "${oldPath}" does not exist.`);
      file.path = target;
      file.updatedAt = timestamp();
      for (const element of project.preview.elements) if (element.filePath === oldPath) element.filePath = target;
    });
  },

  async deleteFile(ownerId, projectId, path) {
    return mutateProject(ownerId, projectId, (project) => {
      if (path === "app/page.tsx" || path === "package.json") throw new Error("This required project file cannot be deleted.");
      const next = project.files.filter((item) => item.path !== path);
      if (next.length === project.files.length) throw new Error(`File "${path}" does not exist.`);
      project.files = next;
    });
  },

  async getFiles(ownerId, projectId) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.files);
  },

  async readFile(ownerId, projectId, path) {
    const project = await this.getProject(ownerId, projectId);
    const file = project.files.find((item) => item.path === path);
    if (!file) throw new Error(`File "${path}" does not exist.`);
    return clone(file);
  },

  async getPreview(ownerId, projectId) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.preview);
  },

  async refreshPreview(ownerId, projectId) {
    return mutateProject(ownerId, projectId, (project) => {
      project.preview.refreshedAt = timestamp();
      project.preview.status = "running";
      addLog(project, "preview", "success", "Preview refreshed.");
    });
  },

  async wakePreview(ownerId, projectId) {
    return mutateProject(ownerId, projectId, (project) => {
      project.preview.status = "running";
      project.preview.refreshedAt = timestamp();
      addLog(project, "preview", "success", "Preview server woke in mock mode.");
    });
  },

  async getElementProperties(ownerId, projectId, elementId) {
    const project = await this.getProject(ownerId, projectId);
    const element = project.preview.elements.find((item) => item.id === elementId);
    if (!element) throw new Error("Preview element not found.");
    return clone(element);
  },

  async updateVisualElement(ownerId, projectId, elementId, patch: Partial<PreviewElement>) {
    return mutateProject(ownerId, projectId, (project) => {
      const element = project.preview.elements.find((item) => item.id === elementId);
      if (!element) throw new Error("Select an editable preview element first.");
      if (patch.imageUrl && !/^(https?:\/\/|data:image\/(?:png|jpeg|gif|webp);base64,)/i.test(patch.imageUrl)) {
        throw new Error("Use an http(s) image URL or a raster image data URL.");
      }
      project.visualUndoStack.push(snapshotFor(project));
      project.visualRedoStack = [];
      const next = { ...element, ...clone(patch), styles: { ...element.styles, ...(patch.styles ?? {}) } };
      Object.assign(element, next);
      const file = project.files.find((item) => item.path === element.filePath);
      if (patch.text !== undefined) {
        if (file) {
          const source = new RegExp(`(<[a-z][\\w-]*[^>]*\\bid="${element.id}"[^>]*>)[^<]*(<\\/[a-z][\\w-]*>)`, "i");
          file.content = file.content.replace(source, (_match, opening: string, closing: string) => `${opening}${escapeJsxText(patch.text!)}${closing}`);
        }
      }
      if (patch.imageUrl !== undefined) {
        if (file) {
          const safeUrl = patch.imageUrl.replace(/["\\]/g, "").replace(/&/g, "&amp;");
          file.content = file.content.replace(/(<img[^>]*id="hero-image"[^>]*src=")[^"]*"/i, (_match, opening: string) => `${opening}${safeUrl}"`);
        }
      }
      if (patch.styles) {
        if (file) {
          const style = Object.entries(patch.styles).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join(", ");
          const elementTag = new RegExp(`<([a-z][\\w-]*)([^>]*\\bid="${element.id}"[^>]*)>`, "i");
          file.content = file.content.replace(elementTag, (_match, tag: string, attributes: string) => {
            const withoutStyle = attributes.replace(/\sstyle=\{\{[\s\S]*?\}\}/, "");
            return `<${tag}${withoutStyle} style={{ ${style} }}>`;
          });
        }
      }
      if (file && (patch.text !== undefined || patch.imageUrl !== undefined || patch.styles !== undefined)) file.updatedAt = timestamp();
      project.preview.refreshedAt = timestamp();
      addVersion(project, "Visual edit", `Updated ${element.name}.`);
      addLog(project, "preview", "success", `Updated ${element.name} in the visual editor.`);
    });
  },

  async undoVisualChange(ownerId, projectId) {
    return mutateProject(ownerId, projectId, (project) => {
      const previous = project.visualUndoStack.pop();
      if (!previous) throw new Error("There are no visual changes to undo.");
      project.visualRedoStack.push(snapshotFor(project));
      project.files = clone(previous.files);
      project.preview = clone(previous.preview);
    });
  },

  async redoVisualChange(ownerId, projectId) {
    return mutateProject(ownerId, projectId, (project) => {
      const next = project.visualRedoStack.pop();
      if (!next) throw new Error("There are no visual changes to redo.");
      project.visualUndoStack.push(snapshotFor(project));
      project.files = clone(next.files);
      project.preview = clone(next.preview);
    });
  },

  async getDatabase(ownerId, projectId, environment) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.database[environment]);
  },

  async getTables(ownerId, projectId, environment) {
    return this.getDatabase(ownerId, projectId, environment);
  },

  async getRows(ownerId, projectId, environment, tableName) {
    const tables = await this.getDatabase(ownerId, projectId, environment);
    const table = tables.find((item) => item.name === tableName);
    if (!table) throw new Error(`Table "${tableName}" does not exist.`);
    return clone(table.rows);
  },

  async createRow(ownerId, projectId, environment, tableName, row) {
    return mutateProject(ownerId, projectId, (project) => {
      const table = getTable(project, environment, tableName);
      table.rows.push({ id: id("row"), ...clone(row) });
    });
  },

  async updateRow(ownerId, projectId, environment, tableName, rowId, patch) {
    return mutateProject(ownerId, projectId, (project) => {
      const table = getTable(project, environment, tableName);
      const row = table.rows.find((item) => item.id === rowId);
      if (!row) throw new Error("Database row not found.");
      Object.assign(row, clone(patch), { id: rowId });
    });
  },

  async deleteRow(ownerId, projectId, environment, tableName, rowId) {
    return mutateProject(ownerId, projectId, (project) => {
      const table = getTable(project, environment, tableName);
      const remaining = table.rows.filter((row) => row.id !== rowId);
      if (remaining.length === table.rows.length) throw new Error("Database row not found.");
      table.rows = remaining;
    });
  },

  async executeSQL(ownerId, projectId, environment, sql) {
    await latency();
    const statement = sql.trim().replace(/;$/, "");
    if (/^select\b/i.test(statement)) {
      const project = findProject(readProjects(ownerId), projectId);
      return runSelect(project, environment, statement);
    }
    let result: SQLResult | null = null;
    await mutateProject(ownerId, projectId, (project) => {
      let match = statement.match(/^insert\s+into\s+([a-zA-Z_]\w*)\s*\(([^)]+)\)\s*values\s*\((.+)\)$/i);
      if (match) {
        const table = getTable(project, environment, match[1]);
        const columns = match[2].split(",").map((column) => column.trim());
        const values = splitSqlValues(match[3]).map(parseSqlValue);
        if (columns.length !== values.length) throw new Error("INSERT column and value counts must match.");
        const row: DatabaseRow = { id: id("row") };
        columns.forEach((column, index) => {
          if (!table.columns.some((item) => item.name === column)) throw new Error(`Unknown column "${column}".`);
          row[column] = values[index];
        });
        table.rows.push(row);
        result = { columns: ["id"], rows: [{ id: row.id }], message: "1 row inserted.", affectedRows: 1 };
        return;
      }
      match = statement.match(/^update\s+([a-zA-Z_]\w*)\s+set\s+(.+?)\s+where\s+(.+)$/i);
      if (match) {
        const table = getTable(project, environment, match[1]);
        const assignments = splitSqlValues(match[2]).map((part) => {
          const entry = part.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
          if (!entry || !table.columns.some((column) => column.name === entry[1])) throw new Error(`Unsupported UPDATE assignment: ${part}`);
          return [entry[1], parseSqlValue(entry[2])] as const;
        });
        let count = 0;
        for (const row of table.rows) if (whereMatches(row, match[3])) {
          for (const [column, value] of assignments) row[column] = value;
          count++;
        }
        result = { columns: [], rows: [], message: `${count} row(s) updated.`, affectedRows: count };
        return;
      }
      match = statement.match(/^delete\s+from\s+([a-zA-Z_]\w*)\s+where\s+(.+)$/i);
      if (match) {
        const table = getTable(project, environment, match[1]);
        const before = table.rows.length;
        table.rows = table.rows.filter((row) => !whereMatches(row, match[2]));
        const count = before - table.rows.length;
        result = { columns: [], rows: [], message: `${count} row(s) deleted.`, affectedRows: count };
        return;
      }
      throw new Error("Supported mock SQL: SELECT, INSERT, UPDATE with WHERE, and DELETE with WHERE.");
    });
    if (!result) throw new Error("SQL did not return a result.");
    return result;
  },

  async askDatabase(ownerId, projectId, environment, question) {
    await latency();
    const project = findProject(readProjects(ownerId), projectId);
    const tableName = project.database[environment].find((table) => question.toLowerCase().includes(table.name.toLowerCase()))?.name;
    if (!tableName) throw new Error("Mention one of the project tables: users, bookings, or products.");
    const table = getTable(project, environment, tableName);
    const countRequested = /\b(how many|count|number of)\b/i.test(question);
    return countRequested
      ? { columns: ["count"], rows: [{ id: "count", count: table.rows.length }], message: `${table.rows.length} rows in ${table.name}.` }
      : { columns: table.columns.map((column) => column.name), rows: clone(table.rows), message: `Showing ${table.rows.length} rows from ${table.name}.` };
  },

  async createBackup(ownerId, projectId, environment) {
    return mutateProject(ownerId, projectId, (project) => {
      project.database.backups.unshift({
        id: id("backup"),
        name: `${environment} backup`,
        createdAt: timestamp(),
        environment,
        tablesSnapshot: clone(project.database[environment]),
      });
    });
  },

  async getBackups(ownerId, projectId) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.database.backups);
  },

  async restoreBackup(ownerId, projectId, backupId) {
    return mutateProject(ownerId, projectId, (project) => {
      const backup = project.database.backups.find((item) => item.id === backupId);
      if (!backup?.tablesSnapshot) throw new Error("This backup does not contain a restorable database snapshot.");
      project.database[backup.environment] = clone(backup.tablesSnapshot);
      project.database.migrations.unshift({ id: id("migration"), name: `Restored ${backup.name}`, appliedAt: timestamp(), environment: backup.environment });
    });
  },

  async createVersion(ownerId, projectId, label, description = "Manual checkpoint") {
    return mutateProject(ownerId, projectId, (project) => addVersion(project, label, description));
  },

  async getVersions(ownerId, projectId) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.versions);
  },

  async restoreVersion(ownerId, projectId, versionId) {
    return mutateProject(ownerId, projectId, (project) => {
      const version = project.versions.find((item) => item.id === versionId);
      if (!version) throw new Error("Version not found.");
      project.files = clone(version.snapshot.files);
      project.preview = clone(version.snapshot.preview);
      project.preview.status = "running";
      project.status = "ready";
      project.agentRun = { id: id("run"), status: "stopped", stage: "Version restored", progress: 100, completedAt: timestamp() };
      addVersion(project, `Restored: ${version.label}`, `Restored version ${version.label}.`);
      addLog(project, "agent", "success", `Restored version ${version.label}.`);
    });
  },

  async compareVersions(ownerId, projectId, firstId, secondId) {
    const project = await this.getProject(ownerId, projectId);
    const first = project.versions.find((version) => version.id === firstId);
    const second = project.versions.find((version) => version.id === secondId);
    if (!first || !second) throw new Error("Choose two existing versions to compare.");
    const firstFiles = new Map(first.snapshot.files.map((file) => [file.path, file.content]));
    const secondFiles = new Map(second.snapshot.files.map((file) => [file.path, file.content]));
    const paths = new Set([...firstFiles.keys(), ...secondFiles.keys()]);
    const added: string[] = [];
    const removed: string[] = [];
    const changed: string[] = [];
    for (const path of paths) {
      if (!firstFiles.has(path)) added.push(path);
      else if (!secondFiles.has(path)) removed.push(path);
      else if (firstFiles.get(path) !== secondFiles.get(path)) changed.push(path);
    }
    return { added, removed, changed };
  },

  async deployProject(ownerId, projectId, environment, provider) {
    return mutateProject(ownerId, projectId, (project) => {
      const deployment = {
        id: id("deploy"),
        environment,
        status: "deployed" as const,
        url: `https://${project.id}-${environment === "production" ? "live" : "preview"}.prooflynk-demo.app`,
        createdAt: timestamp(),
        provider,
        logs: ["Preparing build", "Installing dependencies", "Compiling application", "Running checks", "Creating production bundle", "Publishing application", "Deployment completed"],
      };
      project.deployments.unshift(deployment);
      project.status = "ready";
      addLog(project, "production", "success", `${environment} deployment completed at ${deployment.url}`);
    });
  },

  async getDeployments(ownerId, projectId) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.deployments);
  },

  async getDeploymentLogs(ownerId, projectId, deploymentId) {
    const project = await this.getProject(ownerId, projectId);
    const deployment = project.deployments.find((item) => item.id === deploymentId);
    if (!deployment) throw new Error("Deployment not found.");
    return clone(deployment.logs);
  },

  async rollbackDeployment(ownerId, projectId, deploymentId) {
    return mutateProject(ownerId, projectId, (project) => {
      const deployment = project.deployments.find((item) => item.id === deploymentId);
      if (!deployment) throw new Error("Deployment not found.");
      deployment.status = "rolled-back";
      addLog(project, "production", "warning", `Rolled back deployment ${deployment.id}.`);
    });
  },

  async updateEnvironmentVariables(ownerId, projectId, values: EnvironmentVariable[]) {
    return mutateProject(ownerId, projectId, (project) => { project.environmentVariables = clone(values); });
  },

  async getEnvironmentVariables(ownerId, projectId) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.environmentVariables);
  },

  async updateSecrets(ownerId, projectId, values: Secret[]) {
    return mutateProject(ownerId, projectId, (project) => { project.secrets = clone(values); });
  },

  async getSecrets(ownerId, projectId) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.secrets);
  },

  async getProjectSettings(ownerId, projectId) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.settings);
  },

  async connectDomain(ownerId, projectId, domain: Domain) {
    return mutateProject(ownerId, projectId, (project) => {
      const index = project.domains.findIndex((item) => item.hostname.toLowerCase() === domain.hostname.toLowerCase());
      if (index >= 0) project.domains[index] = clone(domain);
      else project.domains.unshift(clone(domain));
    });
  },

  async getDomainStatus(ownerId, projectId, domainId) {
    const project = await this.getProject(ownerId, projectId);
    const domain = project.domains.find((item) => item.id === domainId);
    if (!domain) throw new Error("Domain not found.");
    return clone(domain);
  },

  async searchDomains(_ownerId, query): Promise<DomainSearchResult[]> {
    await latency();
    const hostname = query.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!hostname || !hostname.includes(".")) throw new Error("Enter a domain such as example.com.");
    return [
      { hostname, available: true, pricePerYear: 14.99 },
      { hostname: hostname.replace(/\.[^.]+$/, ".site"), available: true, pricePerYear: 9.99 },
      { hostname: hostname.replace(/\.[^.]+$/, ".app"), available: false, pricePerYear: 18.99 },
    ];
  },

  async getLogs(ownerId, projectId) {
    const project = await this.getProject(ownerId, projectId);
    return clone(project.logs);
  },

  async clearLogs(ownerId, projectId) {
    return mutateProject(ownerId, projectId, (project) => { project.logs = []; });
  },

  async connectGitHub(ownerId, projectId, repository, branch) {
    if (!repository.includes("/")) throw new Error("Choose a repository in owner/name format.");
    return mutateProject(ownerId, projectId, (project) => {
      project.github = { connected: true, repository, branch, lastSync: timestamp(), history: [{ id: id("sync"), action: "Connected", message: `Connected ${repository} (${branch}).`, createdAt: timestamp() }] };
    });
  },

  async syncGitHub(ownerId, projectId, direction, message) {
    return mutateProject(ownerId, projectId, (project) => {
      if (!project.github.connected) throw new Error("Connect a repository before syncing.");
      project.github.lastSync = timestamp();
      project.github.history.unshift({ id: id("sync"), action: direction === "push" ? "Pushed" : "Pulled", message: message || `${direction} completed`, createdAt: timestamp() });
      addLog(project, "build", "success", `Mock GitHub ${direction} completed.`);
    });
  },

  async importFigma(ownerId, projectId, url) {
    if (!/^https:\/\/(www\.)?figma\.com\/(design|file)\//i.test(url.trim())) throw new Error("Enter a valid Figma design or file URL.");
    return mutateProject(ownerId, projectId, (project) => {
      project.figmaImports.unshift({ url: url.trim(), title: "Imported Figma design", importedAt: timestamp(), status: "imported" });
      project.messages.push({ id: id("message"), role: "assistant", content: "Figma link accepted in mock mode. I added a design reference to this project; no Figma API was contacted.", createdAt: timestamp() });
      addLog(project, "agent", "success", "Figma design imported in mock mode.");
    });
  },

  async resetDemoData(ownerId) {
    await latency();
    const projects = createInitialProjects(ownerId);
    writeProjects(ownerId, projects);
    return clone(projects);
  },
};

export function getProjectDatabaseTables(project: BuilderProject, environment: BuilderEnvironment): DatabaseTable[] {
  return clone(project.database[environment]);
}
