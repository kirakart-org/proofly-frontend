import { isBusinessApiProfile, unwrapBusinessApiProfile } from "../../lib/business-profile";
import { getPublicProfileUrl } from "../../lib/public-profile";
import { isSubscriptionRequiredError, SUBSCRIPTION_API_BASE_PATH } from "../../lib/subscription";
import type { StudioData } from "../library/config";
import type { StudioGenerator } from "./generation";

export type StudioPublishState =
  | "unsaved"
  | "saving"
  | "saved"
  | "publishing"
  | "published"
  | "unpublishing"
  | "unpublished"
  | "publish_failed";

export type StudioPublishClient = {
  get: (path: string) => Promise<unknown>;
  put: (path: string, body?: unknown) => Promise<unknown>;
};

export type PublishStudioResult = {
  revision: number;
  publishedAt: string | null;
  username: string;
  publicUrl: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export class StudioPublishError extends Error {
  status: number;
  details: unknown;
  constructor(message: string, status: number, details: unknown = null) {
    super(message);
    this.name = "StudioPublishError";
    this.status = status;
    this.details = details;
  }
}

function apiFailure(error: unknown) {
  if (!isRecord(error) && !(error instanceof Error)) return null;
  const status = isRecord(error) && typeof error.status === "number" ? error.status : null;
  if (status === null) return null;
  return {
    status,
    message: error instanceof Error ? error.message : "",
    details: isRecord(error) ? error.details : null,
  };
}

export function studioStatusLabel(state: StudioPublishState) {
  switch (state) {
    case "unsaved":
      return "Unsaved changes";
    case "saving":
      return "Saving";
    case "saved":
      return "Saved draft";
    case "publishing":
      return "Publishing";
    case "published":
      return "Published";
    case "unpublishing":
      return "Unpublishing";
    case "unpublished":
      return "Unpublished";
    case "publish_failed":
      return "Publish failed";
  }
}

export function readPublishError(error: unknown) {
  const failure = apiFailure(error);
  if (failure) {
    if (failure.status === 401) return { message: "Sign in again to save or publish this website.", upgrade: false, conflict: false };
    if (failure.status === 403) return { message: "You do not have permission to publish this website.", upgrade: false, conflict: false };
    if (failure.status === 404) return { message: "This website could not be found, or you do not have access to it.", upgrade: false, conflict: false };
    if (failure.status === 402 || isSubscriptionRequiredError(error) || isSubscriptionRequiredError(failure.details)) {
      return { message: "Your trial or subscription has expired. Upgrade to publish this website.", upgrade: true, conflict: false };
    }
    if (failure.status === 409) {
      return { message: "A newer draft is already saved. Reload the latest version before publishing.", upgrade: false, conflict: true };
    }
    if (failure.status === 422) return { message: "This website could not be published because the Studio data is invalid.", upgrade: false, conflict: false };
    if (failure.status >= 500) return { message: "The server could not finish publishing. Your draft is unchanged. Try again.", upgrade: false, conflict: false };
    return { message: failure.message || "Publishing failed. Try again.", upgrade: false, conflict: false };
  }
  if (error instanceof TypeError) return { message: "Network error. Check your connection and try again.", upgrade: false, conflict: false };
  return { message: error instanceof Error && error.message ? error.message : "Publishing failed. Try again.", upgrade: false, conflict: false };
}

export async function loadOwnedBusiness(client: StudioPublishClient, businessId: number) {
  const response = unwrapBusinessApiProfile(await client.get(`/business/${businessId}`));
  if (!isBusinessApiProfile(response) || response.id !== businessId) {
    throw new Error("The business profile could not be loaded.");
  }
  return response;
}

export async function canPublishWebsite(client: StudioPublishClient) {
  const response = await client.get(`${SUBSCRIPTION_API_BASE_PATH}/permissions`);
  if (!isRecord(response) || !isRecord(response.permissions)) {
    throw new Error("Publishing permission could not be confirmed.");
  }
  return response.permissions.can_publish === true && response.has_access === true;
}

export async function setBusinessPublished(client: StudioPublishClient, businessId: number, isPublished: boolean) {
  const response = unwrapBusinessApiProfile(await client.put(`/business/${businessId}`, { is_published: isPublished }));
  if (!isBusinessApiProfile(response) || response.id !== businessId || response.is_published !== isPublished) {
    throw new Error("The publish status was not confirmed by the server.");
  }
  return response;
}

export async function publishStudioWebsite(options: {
  generator: StudioGenerator;
  client: StudioPublishClient;
  businessId: number;
  studioData: StudioData;
}): Promise<PublishStudioResult> {
  const client = options.client;
  const saved = await options.generator.saveWebsite(options.businessId, options.studioData);
  const allowed = await canPublishWebsite(client);
  if (!allowed) {
    throw new StudioPublishError("Your trial or subscription has expired. Upgrade to publish this website.", 402, {
      code: "SUBSCRIPTION_REQUIRED",
      message: "Your trial or subscription has expired.",
    });
  }
  const snapshot = await options.generator.publishWebsite(options.businessId, saved.revision ?? options.generator.currentRevision(options.businessId));
  const business = await setBusinessPublished(client, options.businessId, true);
  return {
    revision: snapshot.revision,
    publishedAt: snapshot.publishedAt,
    username: business.username,
    publicUrl: getPublicProfileUrl(business.username),
  };
}

export async function unpublishStudioWebsite(options: {
  client: StudioPublishClient;
  businessId: number;
}) {
  return setBusinessPublished(options.client, options.businessId, false);
}
