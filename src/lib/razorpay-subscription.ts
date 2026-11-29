const RAZORPAY_CHECKOUT_URL = "https://checkout.razorpay.com/v1/checkout.js";

export type RazorpayPaymentResponse = {
  razorpay_payment_id: string;
  razorpay_subscription_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  subscription_id: string;
  name: string;
  description: string;
  currency: "INR";
  handler: (response: RazorpayPaymentResponse) => void;
  modal: { ondismiss: () => void };
};

type RazorpayFailure = {
  error?: {
    description?: string;
    reason?: string;
  };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => {
      open: () => void;
      on: (event: "payment.failed", handler: (response: RazorpayFailure) => void) => void;
    };
  }
}

let checkoutScriptPromise: Promise<void> | null = null;

function loadCheckoutScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  if (checkoutScriptPromise) return checkoutScriptPromise;

  checkoutScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = RAZORPAY_CHECKOUT_URL;
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) {
        resolve();
      } else {
        checkoutScriptPromise = null;
        reject(new Error("Razorpay Checkout loaded but is unavailable."));
      }
    };
    script.onerror = () => {
      checkoutScriptPromise = null;
      script.remove();
      reject(new Error("Unable to load Razorpay Checkout. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });

  return checkoutScriptPromise;
}

export async function openRazorpaySubscriptionCheckout(options: {
  key: string;
  subscriptionId: string;
  name: string;
  description: string;
  currency: "INR";
  onSuccess: (response: RazorpayPaymentResponse) => Promise<void>;
}): Promise<"success" | "dismissed"> {
  await loadCheckoutScript();
  const Razorpay = window.Razorpay;
  if (!Razorpay) {
    throw new Error("Razorpay Checkout is unavailable. Please try again.");
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let handlingSuccess = false;
    const settle = (result: "success" | "dismissed") => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    const checkout = new Razorpay({
      key: options.key,
      subscription_id: options.subscriptionId,
      name: options.name,
      description: options.description,
      currency: options.currency,
      handler: async (response) => {
        handlingSuccess = true;
        if (
          !response.razorpay_payment_id ||
          !response.razorpay_subscription_id ||
          !response.razorpay_signature
        ) {
          fail(new Error("Razorpay returned incomplete payment details."));
          return;
        }

        try {
          await options.onSuccess(response);
          settle("success");
        } catch (error) {
          fail(error instanceof Error ? error : new Error("Payment verification failed."));
        }
      },
      modal: {
        ondismiss: () => {
          if (!handlingSuccess) settle("dismissed");
        },
      },
    });

    checkout.on("payment.failed", (response) => {
      fail(
        new Error(
          response.error?.description ||
            response.error?.reason ||
            "The payment could not be completed. Please try again.",
        ),
      );
    });
    checkout.open();
  });
}
