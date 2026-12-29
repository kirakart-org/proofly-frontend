import { useEffect, useState } from "react";
import { useProofly } from "../../hooks/use-proofly";
import { StudioGenerator } from "../../studio/data/generation";
import { normalizeStudioData } from "../../studio/data/document";
import { loadStudioDocumentForBusiness, studioPreviewStamp } from "../../studio/data/storage";
import { legacyStudioDocumentId, studioDocumentId } from "../../studio/data/website-journey";
import { type StudioData } from "../../studio/library/config";
import { StudioSiteRender } from "../../studio/StudioSiteRender";

const generator = new StudioGenerator();

export function WebsitePreview({
  businessId,
  title,
}: {
  businessId: number | null;
  title: string;
}) {
  const { userId, userEmail } = useProofly();
  const [data, setData] = useState<StudioData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "empty">("loading");
  const owner = userId !== null ? `user-${userId}` : userEmail ? `email-${userEmail}` : null;
  const documentId = owner && businessId ? studioDocumentId(owner, businessId) : null;
  const legacyId = owner ? legacyStudioDocumentId(owner) : null;
  const stamp = businessId ? studioPreviewStamp(businessId) : null;

  useEffect(() => {
    setData(null);
    setStatus("loading");
    if (!businessId) {
      setStatus("empty");
      return;
    }

    const local = loadStudioDocumentForBusiness(businessId, documentId, legacyId);
    if (local) {
      setData(normalizeStudioData(local.data));
      setStatus("ready");
      return;
    }

    let cancelled = false;
    generator.loadLatestWebsite(businessId).then((latest) => {
      if (cancelled) return;
      if (latest) {
        setData(normalizeStudioData(latest.studioData));
        setStatus("ready");
      } else {
        setStatus("empty");
      }
    }).catch(() => {
      if (!cancelled) setStatus("empty");
    });
    return () => {
      cancelled = true;
    };
  }, [businessId, documentId, legacyId, stamp]);

  if (status !== "ready" || !data) {
    return (
      <div className="website-thumb website-thumb--empty" role="img" aria-label={`${title} website preview`}>
        <strong>{title}</strong>
        <small>{status === "loading" ? "Loading website preview..." : "No website builder preview yet"}</small>
      </div>
    );
  }

  return (
    <div className="website-thumb" aria-label={`${title} website preview`}>
      <div className="website-thumb__canvas">
        <StudioSiteRender data={data} />
      </div>
    </div>
  );
}
