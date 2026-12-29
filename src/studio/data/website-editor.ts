import { createDocument } from "./document";
import { StudioGenerator } from "./generation";
import { hasStudioDraft, localStudioStorage } from "./storage";
import {
  legacyBuilderPath,
  legacyStudioDocumentId,
  studioBuilderPath,
  studioDocumentId,
  websiteEditorPath,
  type WebsiteEvidence,
} from "./website-journey";

const generator = new StudioGenerator();

function ownerKey(userId: number | null, email: string | null) {
  if (userId !== null) return `user-${userId}`;
  if (email) return `email-${email}`;
  return null;
}

function legacyOwnerKey(userId: number | null, email: string) {
  return userId === null ? `email:${email.toLowerCase()}` : `user:${userId}`;
}

export function hasLegacyWebsiteDraft(userId: number | null, email: string) {
  try {
    return Boolean(localStorage.getItem(`prooflynk:website-builder:${encodeURIComponent(legacyOwnerKey(userId, email))}`));
  } catch {
    return false;
  }
}

export async function resolveBusinessEditorPath(options: {
  businessId: number;
  userId: number | null;
  email: string;
  isPublished: boolean;
}): Promise<string> {
  const owner = ownerKey(options.userId, options.email);
  const documentId = owner ? studioDocumentId(owner, options.businessId) : "experimental";
  const legacyId = owner ? legacyStudioDocumentId(owner) : "experimental";
  let hasServerStudioWebsite = false;
  try {
    const latest = await generator.loadLatestWebsite(options.businessId);
    if (latest && !hasStudioDraft(documentId)) {
      localStudioStorage.save(createDocument(latest.studioData, documentId));
    }
    hasServerStudioWebsite = Boolean(latest);
  } catch {
    hasServerStudioWebsite = false;
  }

  const evidence: WebsiteEvidence = {
    hasStudioDraft: hasStudioDraft(documentId) || hasStudioDraft(legacyId),
    hasGeneratedDesign: false,
    hasServerStudioWebsite,
    hasLegacyDraft: hasLegacyWebsiteDraft(options.userId, options.email),
    isPublished: options.isPublished,
  };
  return websiteEditorPath(evidence, options.businessId);
}

export { legacyBuilderPath, studioBuilderPath };
