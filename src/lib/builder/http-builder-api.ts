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
  SQLResult,
  Secret,
} from "./types";
import type { BuilderApi } from "./builder-api";

export function createHttpBuilderApi(baseUrl: string): BuilderApi {
  const root = baseUrl.replace(/\/+$/, "");
  const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(`${root}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        typeof body === "object" && body !== null && "message" in body && typeof body.message === "string"
          ? body.message
          : `Builder API request failed (${response.status}).`;
      throw new Error(message);
    }
    if (typeof body === "object" && body !== null && "data" in body) {
      return (body as { data: T }).data;
    }
    return body as T;
  };
  const owner = (ownerId: string) => `?ownerId=${encodeURIComponent(ownerId)}`;
  const projectPath = (projectId: string) => `/projects/${encodeURIComponent(projectId)}`;
  const json = (method: string, body?: unknown): RequestInit => ({
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  return {
    listProjects: (ownerId) => request(`/projects${owner(ownerId)}`),
    getProject: (ownerId, projectId) => request(`${projectPath(projectId)}${owner(ownerId)}`),
    getAgentStatus: (ownerId, projectId) => request(`${projectPath(projectId)}/agent/status${owner(ownerId)}`),
    createProject: (ownerId, prompt, attachments) =>
      request("/projects", json("POST", { ownerId, prompt, attachmentNames: attachments?.map((file) => file.name) })),
    updateProject: (ownerId, projectId, patch) =>
      request(`${projectPath(projectId)}${owner(ownerId)}`, json("PATCH", patch)),
    deleteProject: (ownerId, projectId) =>
      request(`${projectPath(projectId)}${owner(ownerId)}`, json("DELETE")),
    duplicateProject: (ownerId, projectId) =>
      request(`${projectPath(projectId)}/duplicate${owner(ownerId)}`, json("POST")),
    importProject: (ownerId, data) => request(`/projects/import${owner(ownerId)}`, json("POST", data)),
    launchBuild: (ownerId, projectId) =>
      request(`${projectPath(projectId)}/agent/build${owner(ownerId)}`, json("POST")),
    setAgentProgress: (ownerId, projectId, run) =>
      request(`${projectPath(projectId)}/agent/status${owner(ownerId)}`, json("PUT", run)),
    finishBuild: (ownerId, projectId, response) =>
      request(`${projectPath(projectId)}/agent/complete${owner(ownerId)}`, json("POST", { response })),
    stopAgent: (ownerId, projectId) =>
      request(`${projectPath(projectId)}/agent/stop${owner(ownerId)}`, json("POST")),
    sendPrompt: (ownerId, projectId, prompt, attachments) =>
      request(`${projectPath(projectId)}/agent/messages${owner(ownerId)}`, json("POST", { prompt, attachmentNames: attachments?.map((file) => file.name) })),
    saveFile: (ownerId, projectId, path, content) =>
      request(`${projectPath(projectId)}/files${owner(ownerId)}`, json("PUT", { path, content })),
    createFile: (ownerId, projectId, path, content) =>
      request(`${projectPath(projectId)}/files${owner(ownerId)}`, json("POST", { path, content })),
    renameFile: (ownerId, projectId, oldPath, newPath) =>
      request(`${projectPath(projectId)}/files/rename${owner(ownerId)}`, json("POST", { oldPath, newPath })),
    deleteFile: (ownerId, projectId, path) =>
      request(`${projectPath(projectId)}/files${owner(ownerId)}`, json("DELETE", { path })),
    getFiles: (ownerId, projectId) => request(`${projectPath(projectId)}/files${owner(ownerId)}`),
    readFile: (ownerId, projectId, path) => request(`${projectPath(projectId)}/files/${encodeURIComponent(path)}${owner(ownerId)}`),
    getPreview: (ownerId, projectId) => request(`${projectPath(projectId)}/preview${owner(ownerId)}`),
    refreshPreview: (ownerId, projectId) =>
      request(`${projectPath(projectId)}/preview/refresh${owner(ownerId)}`, json("POST")),
    wakePreview: (ownerId, projectId) => request(`${projectPath(projectId)}/preview/wake${owner(ownerId)}`, json("POST")),
    getElementProperties: (ownerId, projectId, elementId) =>
      request(`${projectPath(projectId)}/visual-elements/${encodeURIComponent(elementId)}${owner(ownerId)}`),
    updateVisualElement: (ownerId, projectId, elementId, patch) =>
      request(`${projectPath(projectId)}/visual-elements/${encodeURIComponent(elementId)}${owner(ownerId)}`, json("PATCH", patch)),
    undoVisualChange: (ownerId, projectId) =>
      request(`${projectPath(projectId)}/visual-elements/undo${owner(ownerId)}`, json("POST")),
    redoVisualChange: (ownerId, projectId) =>
      request(`${projectPath(projectId)}/visual-elements/redo${owner(ownerId)}`, json("POST")),
    getDatabase: (ownerId, projectId, environment) =>
      request(`${projectPath(projectId)}/database/${environment}${owner(ownerId)}`),
    getTables: (ownerId, projectId, environment) =>
      request(`${projectPath(projectId)}/database/${environment}/tables${owner(ownerId)}`),
    getRows: (ownerId, projectId, environment, table) =>
      request(`${projectPath(projectId)}/database/${environment}/${encodeURIComponent(table)}/rows${owner(ownerId)}`),
    createRow: (ownerId, projectId, environment, table, row) =>
      request(`${projectPath(projectId)}/database/${environment}/${encodeURIComponent(table)}/rows${owner(ownerId)}`, json("POST", row)),
    updateRow: (ownerId, projectId, environment, table, id, patch) =>
      request(`${projectPath(projectId)}/database/${environment}/${encodeURIComponent(table)}/rows/${encodeURIComponent(id)}${owner(ownerId)}`, json("PATCH", patch)),
    deleteRow: (ownerId, projectId, environment, table, id) =>
      request(`${projectPath(projectId)}/database/${environment}/${encodeURIComponent(table)}/rows/${encodeURIComponent(id)}${owner(ownerId)}`, json("DELETE")),
    executeSQL: (ownerId, projectId, environment, sql) =>
      request(`${projectPath(projectId)}/database/${environment}/query${owner(ownerId)}`, json("POST", { sql })),
    askDatabase: (ownerId, projectId, environment, question) =>
      request(`${projectPath(projectId)}/database/${environment}/ask${owner(ownerId)}`, json("POST", { question })),
    createBackup: (ownerId, projectId, environment) =>
      request(`${projectPath(projectId)}/database/backups${owner(ownerId)}`, json("POST", { environment })),
    getBackups: (ownerId, projectId) => request(`${projectPath(projectId)}/database/backups${owner(ownerId)}`),
    restoreBackup: (ownerId, projectId, backupId) =>
      request(`${projectPath(projectId)}/database/backups/${encodeURIComponent(backupId)}/restore${owner(ownerId)}`, json("POST")),
    createVersion: (ownerId, projectId, label, description) =>
      request(`${projectPath(projectId)}/versions${owner(ownerId)}`, json("POST", { label, description })),
    getVersions: (ownerId, projectId) => request(`${projectPath(projectId)}/versions${owner(ownerId)}`),
    restoreVersion: (ownerId, projectId, versionId) =>
      request(`${projectPath(projectId)}/versions/${encodeURIComponent(versionId)}/restore${owner(ownerId)}`, json("POST")),
    compareVersions: (ownerId, projectId, firstId, secondId) =>
      request(`${projectPath(projectId)}/versions/compare${owner(ownerId)}`, json("POST", { firstId, secondId })),
    deployProject: (ownerId, projectId, environment, provider) =>
      request(`${projectPath(projectId)}/deployments${owner(ownerId)}`, json("POST", { environment, provider })),
    getDeployments: (ownerId, projectId) => request(`${projectPath(projectId)}/deployments${owner(ownerId)}`),
    getDeploymentLogs: (ownerId, projectId, deploymentId) =>
      request(`${projectPath(projectId)}/deployments/${encodeURIComponent(deploymentId)}/logs${owner(ownerId)}`),
    rollbackDeployment: (ownerId, projectId, deploymentId) =>
      request(`${projectPath(projectId)}/deployments/${encodeURIComponent(deploymentId)}/rollback${owner(ownerId)}`, json("POST")),
    updateEnvironmentVariables: (ownerId, projectId, values) =>
      request(`${projectPath(projectId)}/environment-variables${owner(ownerId)}`, json("PUT", values)),
    getEnvironmentVariables: (ownerId, projectId) => request(`${projectPath(projectId)}/environment-variables${owner(ownerId)}`),
    updateSecrets: (ownerId, projectId, values) =>
      request(`${projectPath(projectId)}/secrets${owner(ownerId)}`, json("PUT", values)),
    getSecrets: (ownerId, projectId) => request(`${projectPath(projectId)}/secrets${owner(ownerId)}`),
    getProjectSettings: (ownerId, projectId) => request(`${projectPath(projectId)}/settings${owner(ownerId)}`),
    connectDomain: (ownerId, projectId, domain) =>
      request(`${projectPath(projectId)}/domains${owner(ownerId)}`, json("POST", domain)),
    getDomainStatus: (ownerId, projectId, domainId) =>
      request(`${projectPath(projectId)}/domains/${encodeURIComponent(domainId)}${owner(ownerId)}`),
    searchDomains: (_ownerId, query) => request(`/domains/search?q=${encodeURIComponent(query)}`),
    getLogs: (ownerId, projectId) =>
      request(`${projectPath(projectId)}/logs${owner(ownerId)}`),
    clearLogs: (ownerId, projectId) =>
      request(`${projectPath(projectId)}/logs${owner(ownerId)}`, json("DELETE")),
    connectGitHub: (ownerId, projectId, repository, branch) =>
      request(`${projectPath(projectId)}/integrations/github${owner(ownerId)}`, json("POST", { repository, branch })),
    syncGitHub: (ownerId, projectId, direction, message) =>
      request(`${projectPath(projectId)}/integrations/github/sync${owner(ownerId)}`, json("POST", { direction, message })),
    importFigma: (ownerId, projectId, url) =>
      request(`${projectPath(projectId)}/integrations/figma${owner(ownerId)}`, json("POST", { url })),
    resetDemoData: (ownerId) => request(`/demo/reset${owner(ownerId)}`, json("POST")),
  };
}
