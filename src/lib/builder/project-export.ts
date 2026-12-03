import type { BuilderProject } from "./types";

export function createPortableProject(project: BuilderProject): BuilderProject {
  const portable = structuredClone(project);
  portable.secrets = portable.secrets.map((secret) => ({ ...secret, value: "" }));
  portable.environmentVariables = portable.environmentVariables.map((variable) =>
    variable.secret ? { ...variable, value: "" } : variable,
  );
  portable.apiKeys = portable.apiKeys.map((key) => ({ ...key, key: "" }));
  return portable;
}
