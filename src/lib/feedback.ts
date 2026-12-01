import { api, ApiError } from "../api.js";

export const FEEDBACK_DRAFT_KEY = "proofly-feedback-draft";
export const FEEDBACK_SUBMITTED_EVENT = "proofly-feedback-submitted";

export const FEEDBACK_CATEGORIES = [
  {
    value: "feature_request",
    label: "Feature Request",
    placeholder: "What would make building your page easier?",
  },
  {
    value: "bug_report",
    label: "Bug Report",
    placeholder: "What happened? What did you expect to happen?",
  },
  {
    value: "improvement",
    label: "Improvement",
    placeholder: "What could work a little better?",
  },
  {
    value: "user_experience",
    label: "User Experience",
    placeholder: "What felt confusing, slow, or delightful?",
  },
  {
    value: "other",
    label: "Other",
    placeholder: "Tell us what’s on your mind.",
  },
] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]["value"];
export type FeedbackSource = "sidebar" | "account" | "help" | "milestone";

export type FeedbackDraft = {
  category: FeedbackCategory | null;
  rating: number | null;
  message: string;
  email: string;
  contactPermission: boolean;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATING_LABELS = ["Poor", "Fair", "Good", "Great", "Excellent"] as const;

export function isFeedbackCategory(value: unknown): value is FeedbackCategory {
  return FEEDBACK_CATEGORIES.some((item) => item.value === value);
}

export function ratingLabel(rating: number | null) {
  if (rating === null || rating < 1 || rating > 5) return "No rating selected";
  return RATING_LABELS[rating - 1];
}

export function categoryPlaceholder(category: FeedbackCategory | null) {
  return (
    FEEDBACK_CATEGORIES.find((item) => item.value === category)?.placeholder ??
    "Share a few details so we know what to improve."
  );
}

export function isValidFeedbackEmail(value: string) {
  return EMAIL_PATTERN.test(value.trim());
}

export function setupFeedbackStorageKey(userId: number | null) {
  return `proofly-feedback-setup-dismissed:${userId ?? "account"}`;
}

export function isSetupFeedbackDismissed(userId: number | null) {
  if (userId === null) return false;
  try {
    return window.localStorage.getItem(setupFeedbackStorageKey(userId)) === "1";
  } catch {
    return false;
  }
}

export function dismissSetupFeedbackPrompt(userId: number | null) {
  if (userId === null) return;
  try {
    window.localStorage.setItem(setupFeedbackStorageKey(userId), "1");
  } catch {
    // Ignore storage failures. The prompt can show again next visit.
  }
  window.dispatchEvent(new CustomEvent(FEEDBACK_SUBMITTED_EVENT));
}

export function readFeedbackDraft(): FeedbackDraft | null {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FeedbackDraft>;
    const rating =
      typeof parsed.rating === "number" && parsed.rating >= 1 && parsed.rating <= 5
        ? parsed.rating
        : null;
    return {
      category: isFeedbackCategory(parsed.category) ? parsed.category : null,
      rating,
      message: typeof parsed.message === "string" ? parsed.message.slice(0, 1000) : "",
      email: typeof parsed.email === "string" ? parsed.email.slice(0, 255) : "",
      contactPermission: parsed.contactPermission === true,
    };
  } catch {
    return null;
  }
}

export function writeFeedbackDraft(draft: FeedbackDraft) {
  const empty =
    !draft.category &&
    draft.rating === null &&
    !draft.message.trim() &&
    !draft.email.trim() &&
    !draft.contactPermission;
  try {
    if (empty) {
      window.localStorage.removeItem(FEEDBACK_DRAFT_KEY);
      return;
    }
    window.localStorage.setItem(FEEDBACK_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore quota and private-mode failures.
  }
}

export function clearFeedbackDraft() {
  try {
    window.localStorage.removeItem(FEEDBACK_DRAFT_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export function feedbackErrorMessage(error: unknown) {
  const fallback = "We couldn’t send that. Please try again.";
  if (!(error instanceof Error)) return fallback;
  const message = error.message.replace(/^Value error,\s*/i, "").trim();
  if (error instanceof ApiError && error.status === 429) {
    return message || "You can send up to 5 notes an hour. Please try again later.";
  }
  if (!message || message.length > 280 || message.startsWith("{") || message.startsWith("[")) {
    return fallback;
  }
  return message;
}

export async function submitFeedback(input: {
  category: FeedbackCategory;
  rating: number | null;
  message: string;
  email: string;
  contactPermission: boolean;
  honeypot: string;
}) {
  if (input.honeypot.trim()) return;

  const email = input.email.trim();
  await api.post("/feedback", {
    category: input.category,
    message: input.message.trim(),
    contact_permission: input.contactPermission,
    ...(input.rating ? { rating: input.rating } : {}),
    ...(email ? { email } : {}),
  });
}
