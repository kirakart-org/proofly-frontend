import assert from "node:assert/strict";
import test from "node:test";
import { getPublicProfileUrl, getSubdomainUsername } from "./public-profile";

test("public profile URLs keep the existing subdomain format", () => {
  assert.equal(getPublicProfileUrl("flourandfern"), "https://flourandfern.prooflynk.app");
  assert.equal(getSubdomainUsername("flourandfern.prooflynk.app"), "flourandfern");
  assert.equal(getSubdomainUsername("www.prooflynk.app"), null);
  assert.equal(getSubdomainUsername("prooflynk.app"), null);
  assert.equal(getSubdomainUsername("localhost"), null);
});
