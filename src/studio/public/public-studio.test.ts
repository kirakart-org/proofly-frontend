import assert from "node:assert/strict";
import test from "node:test";
import { buildStudioEnquiry, validateStudioEnquiry } from "./enquiry";
import { isMissingPublicRoute, isUnpublishedPublicPage, readPublicStudioResponse } from "./public-studio";

const studioData = {
  root: {
    props: {
      title: "Flour & Fern",
      description: "Bakery in Indiranagar",
      palette: "hearth",
      accent: "",
      typography: "editorial",
      corners: "soft",
      density: "regular",
      layoutWidth: "standard",
      imageStyle: "natural",
    },
  },
  content: [{ type: "Hero", props: { id: "Hero-1", title: "Fresh bread", variant: "split" } }],
  zones: {},
};

test("published snapshot parser accepts schema version 1", () => {
  const parsed = readPublicStudioResponse({
    exists: true,
    username: "flourandfern",
    business_id: 12,
    title: "Flour & Fern",
    description: "Bakery in Indiranagar",
    schema_version: 1,
    revision: 3,
    studio_data: studioData,
  }, "flourandfern");
  assert.equal(parsed.exists, true);
  if (parsed.exists) {
    assert.equal(parsed.businessId, 12);
    assert.equal(parsed.studioData.root.props?.title, "Flour & Fern");
  }
});

test("draft payloads, wrong usernames and unsupported schemas are rejected", () => {
  assert.deepEqual(readPublicStudioResponse({ exists: false, username: "flourandfern" }, "flourandfern"), { exists: false });
  assert.deepEqual(readPublicStudioResponse({
    exists: true,
    username: "other",
    business_id: 12,
    schema_version: 1,
    studio_data: studioData,
  }, "flourandfern"), { exists: false });
  assert.deepEqual(readPublicStudioResponse({
    exists: true,
    username: "flourandfern",
    business_id: 12,
    schema_version: 99,
    studio_data: studioData,
  }, "flourandfern"), { exists: false });
});

test("missing production route falls back, unpublished pages do not", () => {
  assert.equal(isMissingPublicRoute(404, "Not Found"), true);
  assert.equal(isUnpublishedPublicPage(404, "Page not found"), true);
  assert.equal(isUnpublishedPublicPage(404, "Not Found"), false);
});

test("studio enquiry validation and payload use the published business id", () => {
  assert.equal(validateStudioEnquiry({ name: "", email: "bad", subject: "", message: "" }).name, "Please enter your name.");
  assert.deepEqual(validateStudioEnquiry({
    name: "Ada",
    email: "ada@example.com",
    subject: "Cake",
    message: "Need a cake",
  }), {});
  assert.deepEqual(buildStudioEnquiry(12, {
    name: " Ada ",
    email: " ada@example.com ",
    subject: "Cake",
    message: "Need a cake",
  }), {
    business_id: 12,
    name: "Ada",
    email: "ada@example.com",
    phone: null,
    message: "Cake\n\nNeed a cake",
  });
});
