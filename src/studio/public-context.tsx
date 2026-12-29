import { createContext, useContext } from "react";

export type StudioPublicSite = {
  businessId: number;
};

export const StudioPublicContext = createContext<StudioPublicSite | null>(null);

export function useStudioPublicSite() {
  return useContext(StudioPublicContext);
}
