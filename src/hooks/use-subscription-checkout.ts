import { useCallback, useRef, useState } from "react";
import { api } from "../api.js";
import {
  SUBSCRIPTION_API_BASE_PATH,
  getSubscriptionPresentation,
  isSubscriptionActivationPending,
  type SubscriptionInfo,
} from "../lib/subscription";
import {
  openRazorpaySubscriptionCheckout,
  type RazorpayPaymentResponse,
} from "../lib/razorpay-subscription";
import { useProofly } from "./use-proofly";

export type PaidPlanCode = "pro" | "business";

export type SubscriptionCheckoutResult =
  | {
      status: "completed";
      subscription: SubscriptionInfo | null;
      statusRefreshError: string | null;
    }
  | { status: "dismissed"; message?: string }
  | { status: "busy" }
  | { status: "error"; message: string };

function readCheckoutResponse(value: unknown) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("The checkout response was incomplete or invalid.");
  }

  const data = value as Record<string, unknown>;
  if (
    typeof data.subscription_id !== "string" ||
    !/^sub_[A-Za-z0-9]+$/.test(data.subscription_id)
  ) {
    throw new Error("The checkout response did not include a valid Razorpay subscription ID.");
  }
  if (
    typeof data.razorpay_key_id !== "string" ||
    !/^rzp_(?:test|live)_[A-Za-z0-9]+$/.test(data.razorpay_key_id)
  ) {
    throw new Error("The checkout response did not include a valid Razorpay Key ID.");
  }
  return {
    subscriptionId: data.subscription_id,
    key: data.razorpay_key_id,
  };
}

export function useSubscriptionCheckout() {
  const { isAuthenticated, isAuthLoading, notify, refreshSubscription } = useProofly();
  const checkoutInProgress = useRef(false);
  const [pendingPlan, setPendingPlan] = useState<PaidPlanCode | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const checkoutPlan = useCallback(
    async (planCode: PaidPlanCode, planName: string): Promise<SubscriptionCheckoutResult> => {
      if (checkoutInProgress.current) return { status: "busy" };
      if (isAuthLoading || !isAuthenticated) {
        const message = isAuthLoading
          ? "Please wait while we restore your session, then try again."
          : "Please log in to upgrade your subscription.";
        setCheckoutError(message);
        notify(message, "info");
        return { status: "error", message };
      }

      checkoutInProgress.current = true;
      setPendingPlan(planCode);
      setCheckoutError(null);
      try {
        const checkout = readCheckoutResponse(
          await api.post(`${SUBSCRIPTION_API_BASE_PATH}/checkout`, {
            plan_code: planCode,
          }),
        );
        let latestSubscription: SubscriptionInfo | null = null;
        let statusRefreshError: string | null = null;
        const outcome = await openRazorpaySubscriptionCheckout({
          key: checkout.key,
          subscriptionId: checkout.subscriptionId,
          name: "Prooflynk",
          description: `${planName} subscription`,
          currency: "INR",
          onSuccess: async (payment: RazorpayPaymentResponse) => {
            await api.post(`${SUBSCRIPTION_API_BASE_PATH}/verify`, {
              razorpay_payment_id: payment.razorpay_payment_id,
              razorpay_subscription_id: payment.razorpay_subscription_id,
              razorpay_signature: payment.razorpay_signature,
            });
            try {
              latestSubscription = await refreshSubscription();
              if (
                latestSubscription.hasAccess &&
                !getSubscriptionPresentation(latestSubscription).requiresUpgrade
              ) {
                notify("Your subscription is active.");
              } else if (isSubscriptionActivationPending(latestSubscription)) {
                notify(
                  "Payment was verified. Activation may take a moment while the webhook confirms your subscription.",
                  "info",
                );
              } else {
                notify(
                  `Payment was verified, but the backend has not confirmed active access. Status: ${latestSubscription.status}.`,
                  "error",
                );
              }
            } catch (error) {
              statusRefreshError =
                error instanceof Error
                  ? error.message
                  : "Unable to refresh subscription status.";
              notify(
                `Payment was verified, but subscription status could not be refreshed: ${statusRefreshError}`,
                "error",
              );
            }
          },
        });

        if (outcome === "dismissed") {
          let cleanupError: string | null = null;
          try {
            await api.post(`${SUBSCRIPTION_API_BASE_PATH}/checkout/abandon`, {
              razorpay_subscription_id: checkout.subscriptionId,
            });
          } catch (error) {
            cleanupError =
              error instanceof Error
                ? error.message
                : "Unable to cancel the checkout subscription.";
          }

          try {
            await refreshSubscription();
          } catch (error) {
            cleanupError ??=
              error instanceof Error
                ? error.message
                : "Unable to refresh subscription status.";
          }

          if (cleanupError) {
            const message = `Checkout was cancelled, but its status could not be fully confirmed: ${cleanupError}`;
            notify(message, "error");
            return { status: "dismissed", message };
          }

          notify("Checkout was cancelled. You can try again anytime.", "info");
          return { status: "dismissed" };
        }

        return {
          status: "completed",
          subscription: latestSubscription,
          statusRefreshError,
        };
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to complete checkout. Please try again.";
        setCheckoutError(message);
        notify(message, "error");
        return { status: "error", message };
      } finally {
        checkoutInProgress.current = false;
        setPendingPlan(null);
      }
    },
    [isAuthenticated, isAuthLoading, notify, refreshSubscription],
  );

  const clearCheckoutError = useCallback(() => setCheckoutError(null), []);

  return {
    checkoutPlan,
    pendingPlan,
    checkoutError,
    clearCheckoutError,
  };
}
