import type { StudioData } from "../library/config";

export const PUBLIC_STUDIO_SCHEMA_VERSION = 1;

export type PublicStudioSnapshot = {
  exists: true;
  username: string;
  businessId: number;
  title: string;
  description: string;
  schemaVersion: number;
  revision: number;
  studioData: StudioData;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function rootProps(studioData: Record<string, unknown>) {
  const root = isRecord(studioData.root) ? studioData.root : null;
  return root && isRecord(root.props) ? root.props : {};
}

export function readPublicStudioResponse(value: unknown, username: string): PublicStudioSnapshot | { exists: false } {
  if (!isRecord(value) || value.username !== username) return { exists: false };
  if (value.exists !== true) return { exists: false };
  if (value.schema_version !== PUBLIC_STUDIO_SCHEMA_VERSION) return { exists: false };
  if (!Number.isSafeInteger(value.business_id) || (value.business_id as number) < 1) return { exists: false };
  if (!isRecord(value.studio_data) || !Array.isArray(value.studio_data.content) || value.studio_data.content.length === 0) {
    return { exists: false };
  }
  const props = rootProps(value.studio_data);
  const title = typeof value.title === "string" && value.title.trim()
    ? value.title.trim()
    : typeof props.title === "string" ? props.title : "Website";
  const description = typeof value.description === "string"
    ? value.description.trim()
    : typeof props.description === "string" ? props.description : "";
  return {
    exists: true,
    username,
    businessId: value.business_id as number,
    title,
    description,
    schemaVersion: PUBLIC_STUDIO_SCHEMA_VERSION,
    revision: typeof value.revision === "number" ? value.revision : 0,
    studioData: value.studio_data as StudioData,
  };
}

export function isMissingPublicRoute(status: number, details: unknown) {
  return status === 404 && details === "Not Found";
}

export function isUnpublishedPublicPage(status: number, details: unknown) {
  return status === 404 && details === "Page not found";
}
