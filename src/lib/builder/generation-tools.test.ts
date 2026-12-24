import assert from "node:assert/strict";
import test from "node:test";
import {
  applyGenerationToolEvent,
  createGenerationTools,
  failRunningGenerationTools,
} from "./generation-tools";

test("advances each website generation agent as a tool", () => {
  let tools = createGenerationTools();
  tools = applyGenerationToolEvent(tools, "generation_started", { step: "business_analysis" });
  assert.deepEqual(tools.map((tool) => [tool.id, tool.status]), [
    ["business_analysis", "running"],
    ["website_planner", "pending"],
    ["content_generation", "pending"],
  ]);

  tools = applyGenerationToolEvent(tools, "step_completed", { step: "business_analysis" });
  assert.equal(tools[0]?.status, "completed");
  assert.equal(tools[1]?.status, "running");

  tools = applyGenerationToolEvent(tools, "step_completed", { step: "website_planner" });
  assert.equal(tools[1]?.status, "completed");
  assert.equal(tools[2]?.status, "running");

  tools = applyGenerationToolEvent(tools, "generation_completed", { step: "completed" });
  assert.equal(tools.every((tool) => tool.status === "completed"), true);
});

test("marks the active agent as failed", () => {
  let tools = applyGenerationToolEvent(createGenerationTools(), "generation_started", { step: "business_analysis" });
  tools = failRunningGenerationTools(tools);
  assert.equal(tools[0]?.status, "failed");
  assert.equal(tools[1]?.status, "pending");
});
