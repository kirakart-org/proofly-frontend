import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useProofly } from "../hooks/use-proofly";
import { StudioGenerator } from "./data/generation";
import { normalizeStudioData } from "./data/document";
import { loadStudioDocumentForBusiness } from "./data/storage";
import { legacyStudioDocumentId, studioDocumentId } from "./data/website-journey";
import { type StudioData } from "./library/config";
import { StudioSiteRender } from "./StudioSiteRender";

const generator = new StudioGenerator();

export default function StudioPreviewPage() {
  const { userId, userEmail, isAuthenticated, isAuthLoading } = useProofly();
  const [params] = useSearchParams();
  const businessId = Number(params.get("business"));
  const [data, setData] = useState<StudioData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated || !Number.isSafeInteger(businessId) || businessId < 1) return;
    const owner = userId !== null ? `user-${userId}` : userEmail ? `email-${userEmail}` : null;
    const documentId = owner ? studioDocumentId(owner, businessId) : null;
    const legacyId = owner ? legacyStudioDocumentId(owner) : null;
    const local = loadStudioDocumentForBusiness(businessId, documentId, legacyId);
    if (local) {
      setData(normalizeStudioData(local.data));
      return;
    }
    const controller = new AbortController();
    generator.loadLatestWebsite(businessId, controller.signal).then((latest) => {
      if (latest) setData(normalizeStudioData(latest.studioData));
      else setError("No Studio website is saved for this business.");
    }).catch(() => setError("Couldn't load this website preview."));
    return () => controller.abort();
  }, [businessId, isAuthenticated, isAuthLoading, userEmail, userId]);

  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p role="status">Loading website preview...</p>;
  return <StudioSiteRender data={data} />;
}
