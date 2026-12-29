import { useState } from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import {
  getSubscriptionPresentation,
  isSubscriptionActivationPending,
} from "../../lib/subscription";
import { useProofly } from "../../hooks/use-proofly";
import {
  useSubscriptionCheckout,
  type PaidPlanCode,
} from "../../hooks/use-subscription-checkout";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import "./plan-limit-upgrade-dialog.css";

const plans: {
  code: PaidPlanCode;
  name: string;
  price: number;
  description: string;
  features: string[];
}[] = [
  {
    code: "pro",
    name: "Pro",
    price: 199,
    description: "More room for your work and a polished professional page.",
    features: [
      "Unlimited portfolio projects",
      "Premium profile themes",
      "Advanced page analytics",
    ],
  },
  {
    code: "business",
    name: "Business",
    price: 499,
    description: "Everything in Pro, plus tools for a growing business.",
    features: [
      "Everything in Pro",
      "Custom domain support",
      "Advanced business insights",
      "Priority support",
    ],
  },
];

export function PlanLimitUpgradeDialog() {
  const {
    planLimitPrompt,
    dismissPlanLimitPrompt,
    notify,
    refreshSubscription,
    subscriptionInfo,
    upgradeModalOpen,
    closeUpgradeModal,
  } = useProofly();
  const { checkoutPlan, pendingPlan } = useSubscriptionCheckout();
  const [notice, setNotice] = useState<{
    type: "pending" | "cancelled" | "error";
    message: string;
  } | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const recommendedPlan = planLimitPrompt?.upgrade_plan?.toLowerCase();
  const isPlanLimitOpen = Boolean(planLimitPrompt);
  const isProPortfolioLimit =
    subscriptionInfo?.status.toLowerCase() === "active" &&
    subscriptionInfo.hasAccess &&
    subscriptionInfo.planCode?.toLowerCase().includes("pro") === true &&
    /portfolio/i.test(planLimitPrompt?.message ?? "");

  async function handlePlanSelect(code: PaidPlanCode, name: string) {
    setNotice(null);
    const result = await checkoutPlan(code, name);
    if (result.status === "completed") {
      const active =
        result.subscription?.hasAccess === true &&
        !getSubscriptionPresentation(result.subscription).requiresUpgrade;
      if (active) {
        setNotice(null);
        dismissPlanLimitPrompt();
        closeUpgradeModal();
      } else if (result.statusRefreshError) {
        setNotice({
          type: "error",
          message: `Payment was verified, but subscription status could not be refreshed: ${result.statusRefreshError}`,
        });
      } else if (
        result.subscription &&
        isSubscriptionActivationPending(result.subscription)
      ) {
        setNotice({
          type: "pending",
          message:
            "Payment was verified. Activation may take a moment while the webhook confirms your subscription.",
        });
      } else {
        const status = result.subscription?.status ?? "unknown";
        setNotice({
          type: "error",
          message: `Payment was verified, but the backend has not confirmed active access. Status: ${status}.`,
        });
      }
    } else if (result.status === "dismissed") {
      setNotice({
        type: result.message ? "error" : "cancelled",
        message:
          result.message ??
          "Checkout was cancelled. Your subscription status was refreshed. You can try again anytime.",
      });
    } else if (result.status === "error") {
      setNotice({ type: "error", message: result.message });
    }
  }

  async function handleRefreshStatus() {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const subscription = await refreshSubscription();
      const active =
        subscription.hasAccess &&
        !getSubscriptionPresentation(subscription).requiresUpgrade;
      if (active) {
        dismissPlanLimitPrompt();
        closeUpgradeModal();
        notify("Your subscription is active.");
      } else if (isSubscriptionActivationPending(subscription)) {
        setNotice({
          type: "pending",
          message: `The latest subscription status is "${subscription.status}". Activation is still pending.`,
        });
      } else {
        setNotice({
          type: "error",
          message: `The backend has not confirmed active access. Status: ${subscription.status}.`,
        });
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to refresh subscription status.";
      setNotice({ type: "error", message });
      notify(message, "error");
    } finally {
      setIsRefreshing(false);
    }
  }

  return (
    <Dialog
      open={isPlanLimitOpen || upgradeModalOpen}
      onOpenChange={(open) => {
        if (!open) {
          setNotice(null);
          dismissPlanLimitPrompt();
          closeUpgradeModal();
        }
      }}
    >
      <DialogContent className="plan-limit-dialog">
        <div className="plan-limit-dialog-body">
          <div className="plan-limit-eyebrow">
            <Sparkles size={14} />
            {isPlanLimitOpen ? "PLAN LIMIT REACHED" : "CHOOSE YOUR PLAN"}
          </div>
          <DialogHeader className="plan-limit-header">
            <DialogTitle className="plan-limit-title">
              {isProPortfolioLimit
                ? "Pro includes unlimited projects"
                : isPlanLimitOpen
                  ? planLimitPrompt?.code === "BUSINESS_LIMIT_REACHED"
                    ? "You've reached your business limit."
                    : "You've reached a limit on your current plan."
                  : "Choose the plan that fits your work"}
            </DialogTitle>
            <DialogDescription className="plan-limit-description">
              {isProPortfolioLimit
                ? "Your Pro plan includes unlimited portfolio projects. The portfolio service returned a limit that does not apply to your plan."
                : isPlanLimitOpen
                  ? planLimitPrompt?.limit != null
                    ? `Your current plan supports ${planLimitPrompt.limit} ${planLimitPrompt.code === "BUSINESS_LIMIT_REACHED" ? "businesses" : "items of this type"}. ${planLimitPrompt.upgrade_plan ? `Upgrade to ${planLimitPrompt.upgrade_plan === "business" ? "Business" : "Pro"} to add more.` : "Manage your subscription to continue."}`
                    : planLimitPrompt?.message ??
                      "You’ve reached the limit for your current plan. Choose a plan to keep growing."
                  : "Upgrade your workspace with a monthly Pro or Business subscription."}
            </DialogDescription>
          </DialogHeader>

          {isProPortfolioLimit ? (
            <div className="plan-limit-notice plan-limit-notice-error" role="alert">
              <p>
                Refresh the page and try again. If the limit persists, contact
                support so the account entitlement can be checked.
              </p>
            </div>
          ) : planLimitPrompt?.current !== null &&
            planLimitPrompt?.limit !== null &&
            planLimitPrompt?.current !== undefined &&
            planLimitPrompt?.limit !== undefined && (
              <div className="plan-limit-usage">
                <span>Current usage</span>
                <strong>
                  {planLimitPrompt.current} of {planLimitPrompt.limit}
                </strong>
              </div>
            )}

          {!isProPortfolioLimit && (
            <div className="plan-limit-plan-grid">
              {plans.map((plan) => {
                const isRecommended = recommendedPlan
                  ? recommendedPlan === plan.code
                  : plan.code === "pro";
                return (
                  <article
                    key={plan.code}
                    className={`plan-limit-plan-card${isRecommended ? " plan-limit-plan-card-featured" : ""}`}
                  >
                    {isRecommended && (
                      <span className="plan-limit-recommended">Recommended</span>
                    )}
                    <h3>{plan.name}</h3>
                    <p className="plan-limit-plan-description">{plan.description}</p>
                    <p className="plan-limit-price">
                      <strong>₹{plan.price}</strong>
                      <span>/ month</span>
                    </p>
                    <ul>
                      {plan.features.map((feature) => (
                        <li key={feature}>
                          <Check size={15} />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <Button
                      className="plan-limit-plan-button"
                      variant={isRecommended ? "accent" : "outline"}
                      disabled={pendingPlan !== null || notice?.type === "pending"}
                      onClick={() => void handlePlanSelect(plan.code, plan.name)}
                    >
                      {pendingPlan === plan.code ? "Opening checkout…" : `Choose ${plan.name}`}
                      {pendingPlan === null && <ArrowRight size={15} />}
                    </Button>
                  </article>
                );
              })}
            </div>
          )}

          {notice && (
            <div className={`plan-limit-notice plan-limit-notice-${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>
              <p>{notice.message}</p>
              {notice.type === "pending" && (
                <button
                  type="button"
                  disabled={isRefreshing}
                  onClick={() => void handleRefreshStatus()}
                >
                  {isRefreshing ? "Refreshing…" : "Refresh subscription status"}
                </button>
              )}
            </div>
          )}

          <p className="plan-limit-secure-note">
            Secure recurring payments with Razorpay. Cancel anytime.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
