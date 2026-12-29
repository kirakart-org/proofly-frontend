import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, ApiError } from "../../../api.js";
import { isSubscriptionRequiredError } from "../../../lib/subscription";
import { normalizeStudioData } from "../../../studio/data/document";
import { StudioSiteRender } from "../../../studio/StudioSiteRender";
import {
  isMissingPublicRoute,
  isUnpublishedPublicPage,
  readPublicStudioResponse,
  type PublicStudioSnapshot,
} from "../../../studio/public/public-studio";
import { PublicProfilePage } from "./PublicProfilePage";
import {
  PublicProfileError,
  PublicProfileNotFound,
  PublicProfileSkeleton,
  PublicProfileSubscriptionExpired,
} from "./states";
import { useStudioPublicSeo } from "./studio-seo";

type Status = "loading" | "studio" | "legacy" | "notFound" | "error";

export function PublicSitePage({
  username,
  onUpgrade,
}: {
  username?: string;
  onUpgrade?: () => void;
} = {}) {
  const { slug = "" } = useParams();
  const pageUsername = username ?? slug;
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get("preview") === "1";
  const prooflyHomeUrl = username ? "https://prooflynk.app/" : "/";
  const editorUrl = username ? "https://prooflynk.app/app/business" : "/app/business";
  const [snapshot, setSnapshot] = useState<PublicStudioSnapshot | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [subscriptionExpired, setSubscriptionExpired] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setSnapshot(null);
    setStatus("loading");
    setErrorMessage("");
    setSubscriptionExpired(false);

    if (!pageUsername) {
      setStatus("notFound");
      return () => {
        active = false;
      };
    }

    api
      .get(`/pages/${encodeURIComponent(pageUsername)}/studio`)
      .then((response) => {
        if (!active) return;
        const parsed = readPublicStudioResponse(response, pageUsername);
        if (parsed.exists) {
          setSnapshot({ ...parsed, studioData: normalizeStudioData(parsed.studioData) });
          setStatus("studio");
          return;
        }
        setStatus("legacy");
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && isUnpublishedPublicPage(error.status, error.details)) {
          setStatus("notFound");
          return;
        }
        if (error instanceof ApiError && isMissingPublicRoute(error.status, error.details)) {
          setStatus("legacy");
          return;
        }
        if (isSubscriptionRequiredError(error)) {
          setSubscriptionExpired(true);
          setStatus("error");
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setStatus("legacy");
          return;
        }
        setErrorMessage(error instanceof Error ? error.message : "Unable to load this page.");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [pageUsername, retryCount]);

  useStudioPublicSeo(status === "studio" ? snapshot : null, pageUsername);

  if (status === "legacy") {
    return <PublicProfilePage username={username} onUpgrade={onUpgrade} />;
  }
  if (status === "loading") return <PublicProfileSkeleton />;
  if (status === "error") {
    if (subscriptionExpired) {
      return (
        <PublicProfileSubscriptionExpired
          homeUrl={prooflyHomeUrl}
          onRetry={() => setRetryCount((count) => count + 1)}
          onUpgrade={onUpgrade ?? (() => window.location.assign(`${prooflyHomeUrl}app/billing`))}
        />
      );
    }
    return (
      <PublicProfileError
        message={errorMessage}
        homeUrl={prooflyHomeUrl}
        onRetry={() => setRetryCount((count) => count + 1)}
      />
    );
  }
  if (status === "notFound" || !snapshot) {
    return <PublicProfileNotFound homeUrl={prooflyHomeUrl} previewUrl={isPreview ? editorUrl : undefined} />;
  }

  return (
    <>
      {isPreview ? (
        <div className="pp pp-preview">
          <span>Preview mode · this is how visitors see your page</span>
          {username ? (
            <a href={editorUrl}><ArrowLeft size={14} aria-hidden="true" /> Back to editor</a>
          ) : (
            <Link to="/app/business"><ArrowLeft size={14} aria-hidden="true" /> Back to editor</Link>
          )}
        </div>
      ) : null}
      <StudioSiteRender data={snapshot.studioData} businessId={snapshot.businessId} live />
    </>
  );
}
