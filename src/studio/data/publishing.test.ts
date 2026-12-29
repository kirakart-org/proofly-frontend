import assert from "node:assert/strict";
import test from "node:test";
import { canPublishWebsite, publishStudioWebsite, readPublishError, studioStatusLabel, StudioPublishError, unpublishStudioWebsite } from "./publishing";
import type { StudioGenerator } from "./generation";

const studioData = { root: { props: { title: "Latest editor draft" } }, content: [], zones: {} } as never;

test("status labels cover the publishing workflow", () => {
  assert.equal(studioStatusLabel("unsaved"), "Unsaved changes");
  assert.equal(studioStatusLabel("saving"), "Saving");
  assert.equal(studioStatusLabel("saved"), "Saved draft");
  assert.equal(studioStatusLabel("publishing"), "Publishing");
  assert.equal(studioStatusLabel("published"), "Published");
  assert.equal(studioStatusLabel("unpublishing"), "Unpublishing");
  assert.equal(studioStatusLabel("unpublished"), "Unpublished");
  assert.equal(studioStatusLabel("publish_failed"), "Publish failed");
});

test("publish saves the latest editor draft before creating a snapshot", async () => {
  const calls: string[] = [];
  const generator = {
    saveWebsite: async (_businessId: number, data: { root: { props: { title: string } } }) => {
      calls.push(`save:${data.root.props.title}`);
      return { revision: 4 };
    },
    publishWebsite: async (_businessId: number, revision: number) => {
      calls.push(`publish:${revision}`);
      return { revision, publishedAt: "2026-12-30T00:00:00Z" };
    },
    currentRevision: () => 4,
  } as unknown as StudioGenerator;
  const client = {
    get: async (path: string) => {
      calls.push(path);
      return { has_access: true, permissions: { can_publish: true } };
    },
    put: async (path: string, body?: unknown) => {
      calls.push(`${path}:${JSON.stringify(body)}`);
      return {
        id: 12,
        name: "Flour & Fern",
        username: "flourandfern",
        bio: null,
        category: null,
        logo_url: null,
        cover_url: null,
        email: null,
        phone: null,
        address: null,
        social_links: {},
        theme: "amber",
        is_published: true,
      };
    },
  };
  const result = await publishStudioWebsite({ generator, client, businessId: 12, studioData });
  assert.deepEqual(calls, [
    "save:Latest editor draft",
    "/subscription/permissions",
    "publish:4",
    '/business/12:{"is_published":true}',
  ]);
  assert.equal(result.publicUrl, "https://flourandfern.prooflynk.app");
  assert.equal(result.revision, 4);
});

test("subscription denial stops publishing before the snapshot is written", async () => {
  let published = false;
  const generator = {
    saveWebsite: async () => ({ revision: 2 }),
    publishWebsite: async () => {
      published = true;
      return { revision: 2, publishedAt: null };
    },
    currentRevision: () => 2,
  } as unknown as StudioGenerator;
  await assert.rejects(
    () => publishStudioWebsite({
      generator,
      client: {
        get: async () => ({ has_access: false, permissions: { can_publish: false } }),
        put: async () => {
          throw new Error("should not publish business");
        },
      },
      businessId: 12,
      studioData,
    }),
    (error: unknown) => error instanceof StudioPublishError && error.status === 402,
  );
  assert.equal(published, false);
});

test("publish errors stay recoverable", () => {
  assert.equal(readPublishError(new StudioPublishError("conflict", 409, { code: "STUDIO_REVISION_CONFLICT" })).conflict, true);
  assert.equal(readPublishError(new StudioPublishError("auth", 401, null)).message.includes("Sign in"), true);
  assert.equal(readPublishError(new StudioPublishError("denied", 403, null)).message.includes("permission"), true);
  assert.equal(readPublishError(new StudioPublishError("expired", 402, { code: "SUBSCRIPTION_REQUIRED" })).upgrade, true);
  assert.equal(readPublishError(new StudioPublishError("invalid", 422, null)).message.includes("invalid"), true);
  assert.equal(readPublishError(new TypeError("Failed to fetch")).message.includes("Network"), true);
  assert.equal(readPublishError(new StudioPublishError("missing", 404, null)).message.includes("access"), true);
});

test("revision conflict stops publishing before a newer server draft can be overwritten", async () => {
  let published = false;
  await assert.rejects(
    () => publishStudioWebsite({
      generator: {
        saveWebsite: async () => {
          throw Object.assign(new Error("conflict"), { status: 409, details: { code: "STUDIO_REVISION_CONFLICT" } });
        },
        publishWebsite: async () => {
          published = true;
          return { revision: 5, publishedAt: null };
        },
        currentRevision: () => 4,
      } as unknown as StudioGenerator,
      client: {
        get: async () => ({ has_access: true, permissions: { can_publish: true } }),
        put: async () => {
          throw new Error("should not publish business");
        },
      },
      businessId: 12,
      studioData,
    }),
    (error: unknown) => readPublishError(error).conflict,
  );
  assert.equal(published, false);
});

test("unpublish only flips the business publish flag", async () => {
  const calls: string[] = [];
  await unpublishStudioWebsite({
    businessId: 12,
    client: {
      get: async () => ({}),
      put: async (path, body) => {
        calls.push(`${path}:${JSON.stringify(body)}`);
        return {
          id: 12,
          name: "Flour & Fern",
          username: "flourandfern",
          bio: null,
          category: null,
          logo_url: null,
          cover_url: null,
          email: null,
          phone: null,
          address: null,
          social_links: {},
          theme: "amber",
          is_published: false,
        };
      },
    },
  });
  assert.deepEqual(calls, ['/business/12:{"is_published":false}']);
});

test("permission reader requires can_publish", async () => {
  assert.equal(await canPublishWebsite({ get: async () => ({ has_access: true, permissions: { can_publish: true } }), put: async () => ({}) }), true);
  assert.equal(await canPublishWebsite({ get: async () => ({ has_access: true, permissions: { can_publish: false } }), put: async () => ({}) }), false);
});
