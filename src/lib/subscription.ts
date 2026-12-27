export const SUBSCRIPTION_API_BASE_PATH = "/subscription";

export type SubscriptionInfo = {
  status: string;
  planCode: string | null;
  daysRemaining: number | null;
  trialEndsAt: string | null;
  hasAccess: boolean;
};

export type SubscriptionPresentation = {
  label: string;
  requiresUpgrade: boolean;
};

export function isSubscriptionActivationPending(
  subscription: SubscriptionInfo,
): boolean {
  const status = subscription.status.toLowerCase().replace(/[\s-]+/g, "_");
  return (
    !subscription.hasAccess &&
    ["created", "authenticated", "pending", "processing"].includes(status)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isSubscriptionRequiredError(value: unknown, depth = 0): boolean {
  if (depth > 5 || value == null) return false;

  if (typeof value === "string") {
    if (value.includes("SUBSCRIPTION_REQUIRED")) return true;
    try {
      return isSubscriptionRequiredError(JSON.parse(value), depth + 1);
    } catch {
      return false;
    }
  }

  if (!isRecord(value)) return false;
  if (value.code === "SUBSCRIPTION_REQUIRED") return true;

  return ["details", "detail", "error", "errors", "message", "data"].some((key) =>
    isSubscriptionRequiredError(value[key], depth + 1),
  );
}

function readPlanCode(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (!isRecord(value)) return null;

  const code = value.code ?? value.plan_code ?? value.name ?? value.id;
  return typeof code === "string" && code.trim() ? code.trim() : null;
}

export function readSubscriptionInfo(value: unknown): SubscriptionInfo {
  if (!isRecord(value)) {
    throw new Error("The subscription status response was incomplete.");
  }

  const subscription = isRecord(value.subscription) ? value.subscription : {};
  const statusValue =
    subscription.status ??
    subscription.subscription_status ??
    value.subscription_status ??
    value.status ??
    value.state;
  const status = typeof statusValue === "string" ? statusValue : "";
  const planCode =
    readPlanCode(subscription.plan_code ?? subscription.plan) ??
    readPlanCode(value.plan_code ?? value.plan ?? value.current_plan);
  const daysValue =
    subscription.trial_days_remaining ??
    subscription.trial_days_left ??
    subscription.days_remaining ??
    subscription.days_left ??
    value.trial_days_remaining ??
    value.trial_days_left ??
    value.days_remaining ??
    value.days_left;
  const daysRemaining =
    typeof daysValue === "number" && Number.isFinite(daysValue)
      ? Math.max(0, Math.floor(daysValue))
      : null;
  const trialEndValue =
    subscription.trial_end ??
    subscription.trial_ends_at ??
    value.trial_end ??
    value.trial_ends_at;
  const trialEndsAt =
    typeof trialEndValue === "string" && Number.isFinite(Date.parse(trialEndValue))
      ? trialEndValue
      : null;
  const normalizedStatus = status.toLowerCase().replace(/[\s-]+/g, "_");
  const hasAccess =
    ["active", "trial", "trialing"].includes(normalizedStatus) &&
    (subscription.has_access === true || value.has_access === true);

  if (!status && !planCode && !hasAccess) {
    throw new Error("The subscription status response did not include a plan or status.");
  }

  return {
    status: status || "unknown",
    planCode,
    daysRemaining,
    trialEndsAt,
    hasAccess,
  };
}

export function getTrialEndLabel(subscription: SubscriptionInfo): string | null {
  const status = subscription.status.toLowerCase().replace(/[\s-]+/g, "_");
  const planCode = subscription.planCode?.toLowerCase().replace(/[\s-]+/g, "_") ?? "";
  if (!status.includes("trial") && !planCode.includes("trial")) return null;
  if (!subscription.trialEndsAt) return null;

  const trialEnd = new Date(subscription.trialEndsAt);
  const formattedDate = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(trialEnd);
  return `Free trial ends ${formattedDate}`;
}

export function getSubscriptionPresentation(
  subscription: SubscriptionInfo,
): SubscriptionPresentation {
  const status = subscription.status.toLowerCase().replace(/[\s-]+/g, "_");
  const planCode = subscription.planCode?.toLowerCase().replace(/[\s-]+/g, "_") ?? "";
  const isTrial =
    status.includes("trial") ||
    planCode.includes("trial");

  if (isTrial) {
    const remaining =
      subscription.daysRemaining === null
        ? ""
        : ` · ${subscription.daysRemaining} ${subscription.daysRemaining === 1 ? "day" : "days"} left`;
    return { label: `Free trial${remaining}`, requiresUpgrade: true };
  }

  if (planCode === "free" || status === "free") {
    return { label: "Free plan", requiresUpgrade: true };
  }

  const paidPlan =
    planCode.includes("business") ? "Business" : planCode.includes("pro") ? "Pro" : null;
  if (subscription.hasAccess && paidPlan) {
    return { label: paidPlan, requiresUpgrade: false };
  }

  if (subscription.hasAccess) {
    return {
      label: paidPlan ?? "Active subscription",
      requiresUpgrade: false,
    };
  }

  if (status === "active") {
    return {
      label: paidPlan ? `${paidPlan} · Access not confirmed` : "Subscription access not confirmed",
      requiresUpgrade: true,
    };
  }

  const statusesRequiringUpgrade = [
    "free",
    "inactive",
    "expired",
    "cancelled",
    "canceled",
    "past_due",
    "unpaid",
    "none",
    "not_subscribed",
    "created",
    "authenticated",
    "pending",
    "processing",
  ];
  if (statusesRequiringUpgrade.includes(status)) {
    return {
      label: paidPlan ? `${paidPlan} · Upgrade needed` : "Subscription required",
      requiresUpgrade: true,
    };
  }

  if (paidPlan) {
    return { label: `${paidPlan} · Upgrade needed`, requiresUpgrade: true };
  }

  return { label: status.replace(/_/g, " "), requiresUpgrade: false };
}
