import { useEffect, useMemo } from "react";
import { useProofly } from "../hooks/use-proofly";
import { StudioGenerator } from "./data/generation";
import { StudioEditor } from "./editor/StudioEditor";
import type { StudioGenerationConfig } from "./editor/use-generation";
import { dailyCrumbTemplate } from "./templates/daily-crumb";

const generator = new StudioGenerator();

export default function ExperimentalStudioPage() {
  const { isAuthenticated, isAuthLoading, userId, userEmail, data } = useProofly();
  const defaultBusinessId = typeof data.business.id === "number" ? data.business.id : null;

  useEffect(() => {
    const previous = document.title;
    document.title = "Studio · Prooflynk";
    return () => {
      document.title = previous;
    };
  }, []);

  const generation = useMemo<StudioGenerationConfig>(
    () => ({ generator, userId, authenticated: isAuthenticated, defaultBusinessId }),
    [userId, isAuthenticated, defaultBusinessId],
  );

  if (isAuthLoading) return <div className="auth-restore-state" role="status">Loading studio...</div>;

  // Each account gets its own draft so generated websites stay with their owner.
  const owner = isAuthenticated ? (userId !== null ? `user-${userId}` : `email-${userEmail}`) : null;
  const documentId = owner ? `experimental:${owner}` : "experimental";

  return <StudioEditor key={documentId} documentId={documentId} createInitialData={dailyCrumbTemplate.create} generation={generation} />;
}
