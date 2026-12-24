export type GenerationToolStatus = "pending" | "running" | "completed" | "failed";

export type GenerationTool = {
  id: string;
  name: string;
  label: string;
  detail: string;
  status: GenerationToolStatus;
};

const AGENT_TOOLS: Array<Omit<GenerationTool, "status">> = [
  {
    id: "business_analysis",
    name: "business_analysis",
    label: "Business analysis",
    detail: "Reads the business profile, offerings, and brand details.",
  },
  {
    id: "website_planner",
    name: "website_planner",
    label: "Website planner",
    detail: "Plans the page structure, sections, and content order.",
  },
  {
    id: "content_generation",
    name: "content_generation",
    label: "Content generation",
    detail: "Writes the website copy and section content.",
  },
];

function labelForStep(step: string) {
  const known = AGENT_TOOLS.find((tool) => tool.id === step);
  if (known) return known.label;
  return step
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function detailForStep(step: string) {
  return AGENT_TOOLS.find((tool) => tool.id === step)?.detail ?? "Runs this generation step.";
}

export function createGenerationTools(): GenerationTool[] {
  return AGENT_TOOLS.map((tool) => ({ ...tool, status: "pending" }));
}

function ensureTool(tools: GenerationTool[], step: string): GenerationTool[] {
  if (tools.some((tool) => tool.id === step)) return tools;
  return [
    ...tools,
    {
      id: step,
      name: step,
      label: labelForStep(step),
      detail: detailForStep(step),
      status: "pending",
    },
  ];
}

function setToolStatus(tools: GenerationTool[], step: string, status: GenerationToolStatus): GenerationTool[] {
  return ensureTool(tools, step).map((tool) => tool.id === step ? { ...tool, status } : tool);
}

function startNextTool(tools: GenerationTool[], completedStep: string): GenerationTool[] {
  const index = tools.findIndex((tool) => tool.id === completedStep);
  const next = tools[index + 1];
  if (!next || next.status !== "pending") return tools;
  return tools.map((tool) => tool.id === next.id ? { ...tool, status: "running" } : tool);
}

export function applyGenerationToolEvent(
  tools: GenerationTool[],
  eventType: string,
  payload: Record<string, unknown> | null,
): GenerationTool[] {
  const step = typeof payload?.step === "string" ? payload.step : "";
  let next = tools.length > 0 ? tools : createGenerationTools();

  if (eventType === "generation_started") {
    const started = step && step !== "completed" ? step : "business_analysis";
    next = setToolStatus(next, started, "running");
    return next;
  }

  if (eventType === "step_completed" && step) {
    next = setToolStatus(next, step, "completed");
    return startNextTool(next, step);
  }

  if (eventType === "generation_completed") {
    return next.map((tool) => tool.status === "failed" ? tool : { ...tool, status: "completed" });
  }

  if (eventType === "generation_failed") {
    const running = next.find((tool) => tool.status === "running") ?? next.find((tool) => tool.status === "pending");
    if (!running) return next;
    return next.map((tool) => tool.id === running.id ? { ...tool, status: "failed" } : tool);
  }

  if (step && step !== "completed" && step !== "failed") {
    const current = next.find((tool) => tool.id === step);
    if (current?.status === "pending") next = setToolStatus(next, step, "running");
  }

  return next;
}

export function failRunningGenerationTools(tools: GenerationTool[]): GenerationTool[] {
  return applyGenerationToolEvent(tools, "generation_failed", null);
}

export function completeGenerationTools(tools: GenerationTool[]): GenerationTool[] {
  return applyGenerationToolEvent(tools, "generation_completed", null);
}
