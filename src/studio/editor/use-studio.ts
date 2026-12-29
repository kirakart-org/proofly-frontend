import { createContext, useContext } from "react";
import { createUsePuck, type Viewport } from "@puckeditor/core";
import type { StudioConfig, StudioData } from "../library/config";
import type { StudioPublishState } from "../data/publishing";
import type { StudioGeneration } from "./use-generation";

export const useStudioPuck = createUsePuck<StudioConfig>();

export const ROOT_ZONE = "root:default-zone";

export const studioViewports: (Viewport & { id: "desktop" | "tablet" | "mobile"; width: number })[] = [
  { id: "desktop", width: 1280, height: "auto", label: "Desktop", icon: "Monitor" },
  { id: "tablet", width: 820, height: "auto", label: "Tablet", icon: "Tablet" },
  { id: "mobile", width: 390, height: "auto", label: "Mobile", icon: "Smartphone" },
];

export type StudioSession = {
  savedAt: string | null;
  dirty: boolean;
  published: boolean;
  publishState: StudioPublishState;
  publicUrl: string;
  busy: boolean;
  conflict: boolean;
  legacyAvailable: boolean;
  save: (data: StudioData) => Promise<void>;
  publish: (data: StudioData) => Promise<void>;
  unpublish: () => Promise<void>;
  reloadLatest: () => Promise<void>;
  businessId: number | null;
  notify: (message: string) => void;
  generation: StudioGeneration | null;
  onCreateNewWebsite?: () => void;
};

export const StudioSessionContext = createContext<StudioSession | null>(null);

export function useStudioSession() {
  const session = useContext(StudioSessionContext);
  if (!session) throw new Error("useStudioSession must be used inside StudioEditor");
  return session;
}
