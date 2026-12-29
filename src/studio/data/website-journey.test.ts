import assert from "node:assert/strict";
import test from "node:test";
import { defaultWebsitePrompt, resolveWebsiteJourney, studioDocumentId, websiteEditorPath } from "./website-journey";

const empty = {
  hasStudioDraft: false,
  hasGeneratedDesign: false,
  hasServerStudioWebsite: false,
  hasLegacyDraft: false,
  isPublished: false,
};

test("first-time users with no website open onboarding", () => {
  assert.deepEqual(resolveWebsiteJourney(empty), { state: "no_website", openEditor: false, reason: "none" });
});

test("studio drafts, generated sites and server documents open the editor", () => {
  assert.equal(resolveWebsiteJourney({ ...empty, hasStudioDraft: true }).openEditor, true);
  assert.equal(resolveWebsiteJourney({ ...empty, hasGeneratedDesign: true }).reason, "generated");
  assert.equal(resolveWebsiteJourney({ ...empty, hasServerStudioWebsite: true }).openEditor, true);
});

test("studio documents open the editor even when a business is published", () => {
  assert.equal(resolveWebsiteJourney({ ...empty, hasStudioDraft: true, isPublished: true }).openEditor, true);
  assert.equal(resolveWebsiteJourney({ ...empty, isPublished: true }).state, "published");
  assert.equal(websiteEditorPath({ ...empty, isPublished: true, hasLegacyDraft: true }, 12), "/app/builder?business=12");
});

test("creating a new website is explicit and does not depend on an empty draft", () => {
  const journey = resolveWebsiteJourney({ ...empty, hasStudioDraft: true, forceOnboarding: true });
  assert.equal(journey.state, "onboarding");
  assert.equal(journey.openEditor, false);
});

test("document ids stay scoped to the selected business", () => {
  assert.equal(studioDocumentId("user-4", 12), "experimental:user-4:business-12");
  assert.match(defaultWebsitePrompt("Daily Crumb", "Bakery"), /bakery website for Daily Crumb/);
});
