export type BuilderProjectStatus = "ready" | "building" | "paused" | "error";
export type BuilderEnvironment = "development" | "production";

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface ProjectFile {
  path: string;
  content: string;
  language: string;
  updatedAt: string;
}

export interface PreviewElement {
  id: string;
  name: string;
  tag: string;
  filePath: string;
  lineNumber: number;
  text: string;
  imageUrl?: string;
  styles: Record<string, string>;
}

export interface Preview {
  route: string;
  routes: string[];
  status: "running" | "sleeping" | "building";
  refreshedAt: string;
  elements: PreviewElement[];
  features: Array<{ id: string; title: string; description: string }>;
  dashboardStats: Array<{ id: string; label: string; value: string }>;
  calendarDays: string[];
  calendarHeading: string;
  calendarDescription: string;
  dashboardEyebrow: string;
  dashboardGreeting: string;
  dashboardDescription: string;
  footerLinks: string[];
}

export interface AgentRun {
  id: string;
  status: "idle" | "running" | "completed" | "stopped" | "error";
  stage: string;
  progress: number;
  startedAt?: string;
  completedAt?: string;
  error?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
  attachments?: Array<{ name: string; dataUrl: string; type: string }>;
  runId?: string;
}

export interface DatabaseColumn {
  name: string;
  type: "text" | "number" | "boolean" | "date" | "email";
  nullable: boolean;
}

export interface DatabaseRow {
  id: string;
  [column: string]: string | number | boolean | null;
}

export interface DatabaseTable {
  name: string;
  columns: DatabaseColumn[];
  rows: DatabaseRow[];
}

export interface DatabaseState {
  development: DatabaseTable[];
  production: DatabaseTable[];
  migrations: Array<{ id: string; name: string; appliedAt: string; environment: BuilderEnvironment }>;
  backups: Array<{ id: string; name: string; createdAt: string; environment: BuilderEnvironment; tablesSnapshot?: DatabaseTable[] }>;
  settings: { connectionPooling: boolean; maxConnections: number };
}

export interface ProjectSnapshot {
  files: ProjectFile[];
  preview: Preview;
}

export interface Version {
  id: string;
  label: string;
  description: string;
  createdAt: string;
  snapshot: ProjectSnapshot;
}

export interface Deployment {
  id: string;
  environment: BuilderEnvironment;
  status: "queued" | "building" | "deployed" | "failed" | "rolled-back";
  url: string;
  createdAt: string;
  provider: "Vercel" | "Docker" | "Generic Node.js";
  logs: string[];
}

export interface LogEntry {
  id: string;
  source: "agent" | "preview" | "production" | "build" | "error";
  level: "info" | "success" | "warning" | "error";
  message: string;
  createdAt: string;
}

export interface EnvironmentVariable {
  key: string;
  value: string;
  environment: BuilderEnvironment;
  secret: boolean;
}

export interface Secret {
  key: string;
  value: string;
  environment: BuilderEnvironment;
  updatedAt: string;
}

export interface Domain {
  id: string;
  hostname: string;
  prefix: string;
  status: "pending" | "connected" | "error";
  sslStatus: "pending" | "active";
  autoRenew: boolean;
  records: Array<{ type: "A" | "AAAA" | "CNAME" | "TXT"; name: string; value: string }>;
}

export interface GitHubConnection {
  connected: boolean;
  repository: string;
  branch: string;
  lastSync?: string;
  history: Array<{ id: string; action: string; message: string; createdAt: string }>;
}

export interface FigmaImport {
  url: string;
  title: string;
  importedAt: string;
  status: "ready" | "imported";
}

export interface ScheduledJob {
  id: string;
  name: string;
  schedule: string;
  enabled: boolean;
  nextRunAt: string;
  lastRunStatus: "success" | "failed" | "never";
  executionHistory: Array<{ id: string; status: "success" | "failed"; executedAt: string }>;
}

export interface Usage {
  credits: number;
  buildMinutes: number;
  buildMinutesLimit: number;
  previewHours: number;
  previewHoursLimit: number;
  storageMb: number;
  storageMbLimit: number;
  monthlySpend: number;
  monthlySpendLimit: number;
  monthlyLimit: number;
}

export interface ProjectSettings {
  name: string;
  description: string;
  framework: "Next.js";
  runtime: "Node.js";
  agentInstructions: string;
  mcpServers: Array<{ name: string; url: string; enabled: boolean }>;
  paused: boolean;
}

export interface Analytics {
  pageViews: number;
  visitors: number;
  pageViewsChangePercent: number;
  visitorsChangePercent: number;
  averageSessionSeconds: number;
  sources: Array<{ name: string; value: number }>;
  devices: Array<{ name: string; value: number }>;
  dailyViews: Array<{ day: string; views: number }>;
}

export interface PaymentTransaction {
  id: string;
  customer: string;
  amount: number;
  status: "succeeded" | "pending" | "refunded";
  createdAt: string;
}

export interface ProjectApiKey {
  id: string;
  name: string;
  key: string;
  createdAt: string;
}

export interface MobileBuild {
  id: string;
  platform: "Android" | "iOS";
  version: string;
  status: "ready" | "building" | "uploaded" | "failed";
  createdAt: string;
}

export interface BuilderProject {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  initialPrompt: string;
  status: BuilderProjectStatus;
  createdAt: string;
  updatedAt: string;
  files: ProjectFile[];
  preview: Preview;
  visualUndoStack: ProjectSnapshot[];
  visualRedoStack: ProjectSnapshot[];
  messages: ChatMessage[];
  agentRun: AgentRun;
  database: DatabaseState;
  versions: Version[];
  deployments: Deployment[];
  logs: LogEntry[];
  environmentVariables: EnvironmentVariable[];
  secrets: Secret[];
  domains: Domain[];
  github: GitHubConnection;
  figmaImports: FigmaImport[];
  scheduledJobs: ScheduledJob[];
  usage: Usage;
  settings: ProjectSettings;
  analytics: Analytics;
  payments: PaymentTransaction[];
  mobileBuilds: MobileBuild[];
  apiKeys: ProjectApiKey[];
}

export interface ApiResponse<T> {
  data: T;
  error: null | { code: string; message: string };
}

export interface AgentStatus {
  run: AgentRun;
}

export interface SQLResult {
  columns: string[];
  rows: DatabaseRow[];
  message: string;
  affectedRows?: number;
}

export interface DomainSearchResult {
  hostname: string;
  available: boolean;
  pricePerYear: number;
}
