import { createDocument, type StudioDocument } from "./document";

/** Persistence boundary. Swap this for an API-backed store later. */
export interface StudioStorage {
  load(id: string): StudioDocument | null;
  save(document: StudioDocument): void;
  clear(id: string): void;
}

const key = (id: string) => `prooflynk-studio:${id}`;

export const localStudioStorage: StudioStorage = {
  load(id) {
    try {
      const raw = localStorage.getItem(key(id));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed?.data) return null;
      return { ...createDocument(parsed.data, id), updatedAt: parsed.updatedAt ?? new Date().toISOString() };
    } catch {
      return null;
    }
  },
  save(document) {
    localStorage.setItem(key(document.id), JSON.stringify(document));
  },
  clear(id) {
    localStorage.removeItem(key(id));
  },
};

export function hasStudioDraft(id: string) {
  return localStudioStorage.load(id) !== null;
}

export function hasGeneratedDesignRecord(documentId: string) {
  try {
    return Boolean(localStorage.getItem(`prooflynk-studio-design:${documentId}`));
  } catch {
    return false;
  }
}

export function studioDraftUpdatedAt(id: string) {
  return localStudioStorage.load(id)?.updatedAt ?? null;
}

export function markStudioPreview(businessId: number) {
  try {
    localStorage.setItem(`prooflynk-studio-preview:${businessId}`, new Date().toISOString());
  } catch {
    // Preview freshness is optional.
  }
}

export function studioPreviewStamp(businessId: number) {
  try {
    return localStorage.getItem(`prooflynk-studio-preview:${businessId}`);
  } catch {
    return null;
  }
}

function studioStorageKeys() {
  const keys: string[] = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const storageKey = localStorage.key(index);
    if (storageKey?.startsWith("prooflynk-studio:experimental:")) keys.push(storageKey);
  }
  return keys;
}

function hasBusinessScopedStudioDocument() {
  try {
    return studioStorageKeys().some((storageKey) => /:business-\d+$/.test(storageKey));
  } catch {
    return false;
  }
}

/** Finds a saved Studio website for one business, including older document keys. */
export function loadStudioDocumentForBusiness(
  businessId: number,
  preferredId?: string | null,
  legacyId?: string | null,
) {
  if (preferredId) {
    const preferred = localStudioStorage.load(preferredId);
    if (preferred) return preferred;
  }
  try {
    const suffix = `:business-${businessId}`;
    for (const storageKey of studioStorageKeys()) {
      if (!storageKey.endsWith(suffix)) continue;
      const document = localStudioStorage.load(storageKey.slice("prooflynk-studio:".length));
      if (document) return document;
    }
    if (legacyId && !hasBusinessScopedStudioDocument()) {
      return localStudioStorage.load(legacyId);
    }
  } catch {
    return null;
  }
  return null;
}
