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
