import {
  Check,
  Copy,
  Gift,
  Link2,
  Share2,
  Users,
} from "lucide-react";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, ApiError } from "../../api.js";
import { useProofly } from "../../hooks/use-proofly";
import {
  REFERRAL_REWARD_TARGET,
  formatReferralDate,
  formatReferralStatus,
  getReferralRewardProgress,
  readReferralSummary,
  type ReferralSummary,
} from "../../lib/referrals";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Skeleton } from "../ui/skeleton";

function PageHeading({
  eyebrow,
  title,
  description,
  action,
  className = "",
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`page-heading ${className}`.trim()}>
      <div>
        <div className="page-eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  );
}

async function copyText(value: string) {
  if (!navigator.clipboard?.writeText) {
    throw new Error("Clipboard access is unavailable in this browser.");
  }
  await navigator.clipboard.writeText(value);
}

export function ReferralsPage() {
  const { notify, clearSession } = useProofly();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const redirectForUnauthorized = useCallback(
    (error: unknown) => {
      if (!(error instanceof ApiError) || error.status !== 401) return false;
      clearSession();
      navigate("/login", { replace: true });
      return true;
    },
    [clearSession, navigate],
  );

  const loadReferrals = useCallback(async () => {
    setStatus("loading");
    setErrorMessage("");
    try {
      const response = await api.get("/referrals/me");
      setSummary(readReferralSummary(response));
      setStatus("ready");
    } catch (error) {
      if (redirectForUnauthorized(error)) return;
      setSummary(null);
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to load referral information.",
      );
      setStatus("error");
    }
  }, [redirectForUnauthorized]);

  useEffect(() => {
    void loadReferrals();
  }, [loadReferrals]);

  const handleCopy = async () => {
    if (!summary?.referralLink) return;
    try {
      await copyText(summary.referralLink);
      setCopied(true);
      notify("Referral link copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not copy your referral link.",
        "error",
      );
    }
  };

  const handleCopyCode = async () => {
    if (!summary?.referralCode) return;
    try {
      await copyText(summary.referralCode);
      setCopiedCode(true);
      notify("Referral code copied.");
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not copy your referral code.",
        "error",
      );
    }
  };

  const handleShare = async () => {
    if (!summary?.referralLink || isSharing) return;
    setIsSharing(true);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: "Join me on Prooflynk",
          text: "Create your business page on Prooflynk with my referral link.",
          url: summary.referralLink,
        });
        notify("Referral link shared.");
      } else {
        await copyText(summary.referralLink);
        setCopied(true);
        notify("Sharing is unavailable here, so the link was copied instead.");
        window.setTimeout(() => setCopied(false), 1800);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try {
        await copyText(summary.referralLink);
        setCopied(true);
        notify("Could not open share sheet, so the link was copied instead.");
        window.setTimeout(() => setCopied(false), 1800);
      } catch (copyError) {
        notify(
          copyError instanceof Error
            ? copyError.message
            : "Could not share or copy your referral link.",
          "error",
        );
      }
    } finally {
      setIsSharing(false);
    }
  };

  if (status === "loading") return <ReferralsSkeleton />;

  if (status === "error" || !summary) {
    return (
      <div className="page-stack">
        <PageHeading
          eyebrow="GROW TOGETHER"
          title="Grow with Prooflynk"
          description="Invite businesses to create their page and earn free Pro access."
        />
        <div className="referral-state" role="alert">
          <p>{errorMessage || "Unable to load referral information."}</p>
          <Button variant="outline" onClick={() => void loadReferrals()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const progress = getReferralRewardProgress(summary);

  return (
    <div className="page-stack">
      <PageHeading
        className="referral-page-heading"
        eyebrow="GROW TOGETHER"
        title="Grow with Prooflynk"
        description="Invite businesses to create their page and earn free Pro access."
        action={
          <div className="referral-hero-highlight">
            <Gift size={18} />
            <span>
              Earn {progress.rewardDaysPerMilestone} days of Pro for every{" "}
              {REFERRAL_REWARD_TARGET} qualified referrals.
            </span>
          </div>
        }
      />

      <section className="referral-progress-grid">
        <Card className="referral-progress-card">
          <CardHeader>
            <CardTitle>Referral progress</CardTitle>
            <p>Qualified referrals toward your next Pro reward.</p>
          </CardHeader>
          <CardContent>
            <div className="referral-progress-meta">
              <strong>{progress.primaryLabel}</strong>
              <span>{progress.secondaryLabel}</span>
            </div>
            <div
              className="progress-track referral-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={REFERRAL_REWARD_TARGET}
              aria-valuenow={progress.displayProgress}
              aria-label="Qualified referrals toward next reward"
            >
              <span style={{ width: `${progress.progressPercent}%` }} />
            </div>
            <div className="referral-stat-row">
              <div>
                <span>Total invited</span>
                <strong>{summary.invitedCount}</strong>
              </div>
              <div>
                <span>Total qualified</span>
                <strong>{summary.qualifiedCount}</strong>
              </div>
              <div>
                <span>Days earned</span>
                <strong>{progress.calculatedRewardDays}</strong>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="referral-link-card">
          <CardHeader>
            <CardTitle>Your referral link</CardTitle>
            <p>Share this link. Your referral code cannot be changed.</p>
          </CardHeader>
          <CardContent>
            <label className="referral-link-field">
              <span>Referral link</span>
              <Input value={summary.referralLink} readOnly aria-readonly="true" />
            </label>
            <div className="referral-link-actions">
              <Button type="button" onClick={() => void handleCopy()}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? "Copied!" : "Copy link"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isSharing}
                onClick={() => void handleShare()}
              >
                <Share2 size={15} />
                {isSharing ? "Sharing…" : "Share"}
              </Button>
            </div>
            {copied && (
              <p className="referral-copy-success" role="status">
                Referral link copied to clipboard.
              </p>
            )}
            <p className="referral-code-note">
              Code:{" "}
              <button
                type="button"
                className="referral-code-copy"
                aria-label={
                  copiedCode ? "Referral code copied" : "Copy referral code"
                }
                onClick={() => void handleCopyCode()}
              >
                <code>{summary.referralCode}</code>
                {copiedCode ? (
                  <Check size={13} aria-hidden="true" />
                ) : (
                  <Copy size={13} aria-hidden="true" />
                )}
              </button>
            </p>
          </CardContent>
        </Card>
      </section>

      <Card className="referral-table-card">
        <CardHeader className="referral-section-head">
          <div>
            <CardTitle>Referral tracking</CardTitle>
            <p>Businesses that joined with your link.</p>
          </div>
          <Badge>
            <Users size={13} /> {summary.referrals.length} referral
            {summary.referrals.length === 1 ? "" : "s"}
          </Badge>
        </CardHeader>
        <CardContent>
          {summary.referrals.length === 0 ? (
            <div className="referral-empty" role="status">
              <Link2 size={18} />
              <h2>No referrals yet</h2>
              <p>Share your link to start inviting businesses.</p>
            </div>
          ) : (
            <>
              <div className="referral-table-wrap">
                <table className="referral-table">
                  <thead>
                    <tr>
                      <th>Referred business</th>
                      <th>Date joined</th>
                      <th>Status</th>
                      <th>Qualification date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.referrals.map((referral) => (
                      <tr key={referral.id}>
                        <td>{referral.label}</td>
                        <td>{formatReferralDate(referral.joinedAt)}</td>
                        <td>
                          <Badge className={`referral-status ${referral.status}`}>
                            {formatReferralStatus(referral.status)}
                          </Badge>
                        </td>
                        <td>{formatReferralDate(referral.qualifiedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="referral-mobile-list">
                {summary.referrals.map((referral) => (
                  <div className="referral-mobile-card" key={`mobile-${referral.id}`}>
                    <div className="referral-mobile-top">
                      <strong>{referral.label}</strong>
                      <Badge className={`referral-status ${referral.status}`}>
                        {formatReferralStatus(referral.status)}
                      </Badge>
                    </div>
                    <div className="referral-mobile-meta">
                      <span>Joined {formatReferralDate(referral.joinedAt)}</span>
                      <span>Qualified {formatReferralDate(referral.qualifiedAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="referral-rewards-card">
        <CardHeader>
          <CardTitle>Reward history</CardTitle>
          <p>Pro access earned through qualified referrals.</p>
        </CardHeader>
        <CardContent>
          {!summary.rewards || summary.rewards.length === 0 ? (
            <div className="referral-empty" role="status">
              <Gift size={18} />
              <h2>No rewards yet</h2>
              <p>
                After {REFERRAL_REWARD_TARGET} qualified referrals, your Pro reward will
                appear here.
              </p>
            </div>
          ) : (
            <div className="referral-reward-list">
              {summary.rewards.map((reward) => (
                <div className="referral-reward-row" key={reward.id}>
                  <div>
                    <strong>{reward.milestone}</strong>
                    <small>Earned {formatReferralDate(reward.earnedAt)}</small>
                  </div>
                  <div className="referral-reward-meta">
                    <span>{reward.rewardDays} days of Pro</span>
                    <Badge>{reward.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="referral-howto-card">
        <CardHeader>
          <CardTitle>How it works</CardTitle>
          <p>Four clear steps from invite to Pro reward.</p>
        </CardHeader>
        <CardContent>
          <ol className="referral-howto-list">
            <li>
              <span>1</span>
              <div>
                <strong>Share your referral link</strong>
                <p>Send your unique link to businesses who could use a Prooflynk page.</p>
              </div>
            </li>
            <li>
              <span>2</span>
              <div>
                <strong>They register with your link</strong>
                <p>A business creates an account using the referral link you shared.</p>
              </div>
            </li>
            <li>
              <span>3</span>
              <div>
                <strong>They publish and stay live</strong>
                <p>
                  They publish their Prooflynk business page and keep it published for 7
                  continuous days.
                </p>
              </div>
            </li>
            <li>
              <span>4</span>
              <div>
                <strong>Earn your Pro reward</strong>
                <p>
                  After {REFERRAL_REWARD_TARGET} qualified referrals, you receive{" "}
                  {progress.rewardDaysPerMilestone} days of Pro access.
                </p>
              </div>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

function ReferralsSkeleton() {
  return (
    <div className="page-stack" role="status" aria-label="Loading referrals">
      <div className="referral-hero referral-hero-skeleton">
        <div>
          <Skeleton className="skeleton-eyebrow" />
          <Skeleton className="skeleton-heading-title" />
          <Skeleton className="skeleton-heading-copy" />
        </div>
        <Skeleton className="referral-hero-highlight-skeleton" />
      </div>
      <section className="referral-progress-grid">
        <Card>
          <CardContent className="referral-skeleton-block">
            <Skeleton className="skeleton-card-title" />
            <Skeleton className="skeleton-card-copy" />
            <Skeleton className="skeleton-progress" />
            <div className="referral-stat-row">
              {Array.from({ length: 3 }, (_, index) => (
                <span key={index}>
                  <Skeleton className="skeleton-line-short" />
                  <Skeleton className="skeleton-metric-number" />
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="referral-skeleton-block">
            <Skeleton className="skeleton-card-title" />
            <Skeleton className="skeleton-card-copy" />
            <Skeleton className="skeleton-published-url" />
            <Skeleton className="skeleton-published-actions" />
          </CardContent>
        </Card>
      </section>
      <Card>
        <CardContent className="referral-skeleton-block">
          <Skeleton className="skeleton-card-title" />
          <Skeleton className="skeleton-card-copy" />
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton className="skeleton-line" key={index} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export function OverviewReferralCard() {
  const { notify, clearSession } = useProofly();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const redirectForUnauthorized = useCallback(
    (error: unknown) => {
      if (!(error instanceof ApiError) || error.status !== 401) return false;
      clearSession();
      navigate("/login", { replace: true });
      return true;
    },
    [clearSession, navigate],
  );

  const loadReferrals = useCallback(async () => {
    setStatus("loading");
    setErrorMessage("");
    try {
      const response = await api.get("/referrals/me");
      setSummary(readReferralSummary(response));
      setStatus("ready");
    } catch (error) {
      if (redirectForUnauthorized(error)) return;
      setSummary(null);
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to load referral details.",
      );
      setStatus("error");
    }
  }, [redirectForUnauthorized]);

  useEffect(() => {
    void loadReferrals();
  }, [loadReferrals]);

  const handleInvite = async () => {
    if (!summary?.referralLink) return;
    try {
      await copyText(summary.referralLink);
      setCopied(true);
      notify("Invite link copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not copy your referral link.",
        "error",
      );
    }
  };

  const progress = summary ? getReferralRewardProgress(summary) : null;

  return (
    <Card className="overview-referral-banner">
      <CardContent className="overview-referral-banner-content">
        {status === "loading" && (
          <div className="overview-referral-skeleton" role="status" aria-label="Loading referral card">
            <Skeleton className="skeleton-line" />
            <Skeleton className="skeleton-progress" />
          </div>
        )}
        {status === "error" && (
          <div className="overview-referral-error" role="alert">
            <p>{errorMessage}</p>
            <Button variant="outline" size="sm" onClick={() => void loadReferrals()}>
              Retry
            </Button>
          </div>
        )}
        {status === "ready" && summary && progress && (
          <>
            <div className="overview-referral-banner-copy">
              <span className="overview-referral-icon" aria-hidden="true">
                <Gift size={16} />
              </span>
              <div>
                <strong>Invite & earn Pro</strong>
                <p>
                  {summary.qualifiedCount} of {REFERRAL_REWARD_TARGET} invited
                  {progress.remainingForNext > 0
                    ? ` · ${progress.remainingForNext} more to reward`
                    : ""}
                </p>
              </div>
            </div>
            <div
              className="progress-track overview-referral-banner-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={REFERRAL_REWARD_TARGET}
              aria-valuenow={progress.displayProgress}
            >
              <span style={{ width: `${progress.progressPercent}%` }} />
            </div>
            <div className="overview-referral-banner-actions">
              <Button type="button" size="sm" variant="accent" onClick={() => void handleInvite()}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Copied" : "Invite"}
              </Button>
              <Button asChild size="sm" variant="ghost">
                <Link to="/app/referrals">Details</Link>
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
