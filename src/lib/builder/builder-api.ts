import type {
  AgentRun,
  BuilderEnvironment,
  BuilderProject,
  DatabaseRow,
  DatabaseTable,
  DomainSearchResult,
  Domain,
  Deployment,
  EnvironmentVariable,
  LogEntry,
  Preview,
  PreviewElement,
  ProjectFile,
  ProjectSettings,
  SQLResult,
  Secret,
  Version,
} from "./types";
import { mockBuilderApi } from "./mock-builder-api";
import { createHttpBuilderApi } from "./http-builder-api";

export interface BuilderApi {
  listProjects(ownerId: string): Promise<BuilderProject[]>;
  getProject(ownerId: string, projectId: string): Promise<BuilderProject>;
  getAgentStatus(ownerId: string, projectId: string): Promise<AgentRun>;
  createProject(ownerId: string, prompt: string, attachments?: File[]): Promise<BuilderProject>;
  updateProject(ownerId: string, projectId: string, patch: Partial<BuilderProject>): Promise<BuilderProject>;
  deleteProject(ownerId: string, projectId: string): Promise<void>;
  duplicateProject(ownerId: string, projectId: string): Promise<BuilderProject>;
  importProject(ownerId: string, data: unknown): Promise<BuilderProject>;
  launchBuild(ownerId: string, projectId: string): Promise<AgentRun>;
  setAgentProgress(ownerId: string, projectId: string, run: AgentRun): Promise<AgentRun>;
  finishBuild(ownerId: string, projectId: string, response?: string): Promise<BuilderProject>;
  stopAgent(ownerId: string, projectId: string): Promise<BuilderProject>;
  sendPrompt(ownerId: string, projectId: string, prompt: string, attachments?: File[]): Promise<BuilderProject>;
  saveFile(ownerId: string, projectId: string, path: string, content: string): Promise<BuilderProject>;
  createFile(ownerId: string, projectId: string, path: string, content?: string): Promise<BuilderProject>;
  renameFile(ownerId: string, projectId: string, oldPath: string, newPath: string): Promise<BuilderProject>;
  deleteFile(ownerId: string, projectId: string, path: string): Promise<BuilderProject>;
  getFiles(ownerId: string, projectId: string): Promise<ProjectFile[]>;
  readFile(ownerId: string, projectId: string, path: string): Promise<ProjectFile>;
  getPreview(ownerId: string, projectId: string): Promise<Preview>;
  refreshPreview(ownerId: string, projectId: string): Promise<BuilderProject>;
  wakePreview(ownerId: string, projectId: string): Promise<BuilderProject>;
  getElementProperties(ownerId: string, projectId: string, elementId: string): Promise<PreviewElement>;
  updateVisualElement(ownerId: string, projectId: string, elementId: string, patch: Partial<PreviewElement>): Promise<BuilderProject>;
  undoVisualChange(ownerId: string, projectId: string): Promise<BuilderProject>;
  redoVisualChange(ownerId: string, projectId: string): Promise<BuilderProject>;
  getDatabase(ownerId: string, projectId: string, environment: BuilderEnvironment): Promise<DatabaseTable[]>;
  getTables(ownerId: string, projectId: string, environment: BuilderEnvironment): Promise<DatabaseTable[]>;
  getRows(ownerId: string, projectId: string, environment: BuilderEnvironment, table: string): Promise<DatabaseRow[]>;
  createRow(ownerId: string, projectId: string, environment: BuilderEnvironment, table: string, row: Omit<DatabaseRow, "id">): Promise<BuilderProject>;
  updateRow(ownerId: string, projectId: string, environment: BuilderEnvironment, table: string, id: string, patch: Partial<DatabaseRow>): Promise<BuilderProject>;
  deleteRow(ownerId: string, projectId: string, environment: BuilderEnvironment, table: string, id: string): Promise<BuilderProject>;
  executeSQL(ownerId: string, projectId: string, environment: BuilderEnvironment, sql: string): Promise<SQLResult>;
  askDatabase(ownerId: string, projectId: string, environment: BuilderEnvironment, question: string): Promise<SQLResult>;
  createBackup(ownerId: string, projectId: string, environment: BuilderEnvironment): Promise<BuilderProject>;
  getBackups(ownerId: string, projectId: string): Promise<BuilderProject["database"]["backups"]>;
  restoreBackup(ownerId: string, projectId: string, backupId: string): Promise<BuilderProject>;
  createVersion(ownerId: string, projectId: string, label: string, description?: string): Promise<BuilderProject>;
  getVersions(ownerId: string, projectId: string): Promise<Version[]>;
  restoreVersion(ownerId: string, projectId: string, versionId: string): Promise<BuilderProject>;
  compareVersions(ownerId: string, projectId: string, firstId: string, secondId: string): Promise<{ added: string[]; removed: string[]; changed: string[] }>;
  deployProject(ownerId: string, projectId: string, environment: BuilderEnvironment, provider: "Vercel" | "Docker" | "Generic Node.js"): Promise<BuilderProject>;
  getDeployments(ownerId: string, projectId: string): Promise<Deployment[]>;
  getDeploymentLogs(ownerId: string, projectId: string, deploymentId: string): Promise<string[]>;
  rollbackDeployment(ownerId: string, projectId: string, deploymentId: string): Promise<BuilderProject>;
  updateEnvironmentVariables(ownerId: string, projectId: string, values: EnvironmentVariable[]): Promise<BuilderProject>;
  getEnvironmentVariables(ownerId: string, projectId: string): Promise<EnvironmentVariable[]>;
  updateSecrets(ownerId: string, projectId: string, values: Secret[]): Promise<BuilderProject>;
  getSecrets(ownerId: string, projectId: string): Promise<Secret[]>;
  getProjectSettings(ownerId: string, projectId: string): Promise<ProjectSettings>;
  connectDomain(ownerId: string, projectId: string, domain: Domain): Promise<BuilderProject>;
  getDomainStatus(ownerId: string, projectId: string, domainId: string): Promise<Domain>;
  searchDomains(ownerId: string, query: string): Promise<DomainSearchResult[]>;
  getLogs(ownerId: string, projectId: string): Promise<LogEntry[]>;
  clearLogs(ownerId: string, projectId: string): Promise<BuilderProject>;
  connectGitHub(ownerId: string, projectId: string, repository: string, branch: string): Promise<BuilderProject>;
  syncGitHub(ownerId: string, projectId: string, direction: "push" | "pull", message: string): Promise<BuilderProject>;
  importFigma(ownerId: string, projectId: string, url: string): Promise<BuilderProject>;
  resetDemoData(ownerId: string): Promise<BuilderProject[]>;
}

export const builderApi: BuilderApi =
  import.meta.env.VITE_BUILDER_API_MODE === "http"
    ? createHttpBuilderApi(import.meta.env.VITE_BUILDER_API_BASE_URL ?? "/api/builder")
    : mockBuilderApi;

export const builderApiMode = import.meta.env.VITE_BUILDER_API_MODE === "http" ? "http" : "mock";
