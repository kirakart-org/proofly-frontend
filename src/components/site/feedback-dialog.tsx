import {
  ArrowUp,
  Bug,
  Check,
  Ellipsis,
  Layout,
  Lightbulb,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { useProofly } from "../../hooks/use-proofly";
import {
  FEEDBACK_CATEGORIES,
  categoryPlaceholder,
  clearFeedbackDraft,
  dismissSetupFeedbackPrompt,
  feedbackErrorMessage,
  isValidFeedbackEmail,
  ratingLabel,
  readFeedbackDraft,
  submitFeedback,
  writeFeedbackDraft,
  type FeedbackCategory,
  type FeedbackSource,
} from "../../lib/feedback";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import "../../styles/feedback.css";

const CATEGORY_ICONS: Record<FeedbackCategory, LucideIcon> = {
  feature_request: Lightbulb,
  bug_report: Bug,
  improvement: ArrowUp,
  user_experience: Layout,
  other: Ellipsis,
};

type FeedbackDialogProps = {
  open: boolean;
  session: number;
  categoryPreset?: FeedbackCategory;
  source: FeedbackSource | string;
  returnFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
};

function resizeMessage(element: HTMLTextAreaElement) {
  element.style.height = "auto";
  element.style.height = `${Math.min(element.scrollHeight, 220)}px`;
}

export function FeedbackDialog({
  open,
  session,
  categoryPreset,
  returnFocusRef,
  onClose,
}: FeedbackDialogProps) {
  const { notify, userEmail, userId } = useProofly();
  const userEmailRef = useRef(userEmail);
  const openRef = useRef(open);
  userEmailRef.current = userEmail;
  openRef.current = open;

  const [category, setCategory] = useState<FeedbackCategory | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [contactPermission, setContactPermission] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [phase, setPhase] = useState<"form" | "success">("form");
  const [error, setError] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);

  useLayoutEffect(() => {
    if (!open) return;
    const draft = readFeedbackDraft();
    setCategory(categoryPreset ?? draft?.category ?? null);
    setRating(draft?.rating ?? null);
    setHoverRating(null);
    setMessage(draft?.message ?? "");
    setEmail(draft?.email || userEmailRef.current);
    setContactPermission(draft?.contactPermission ?? false);
    setHoneypot("");
    setSubmitting(false);
    setPhase("form");
    setError("");
    setConfirmClose(false);
  }, [open, session, categoryPreset]);

  useEffect(() => {
    if (phase === "success") {
      clearFeedbackDraft();
      return;
    }
    if (!open) return;
    const handle = window.setTimeout(() => {
      writeFeedbackDraft({ category, rating, message, email, contactPermission });
    }, 250);
    return () => window.clearTimeout(handle);
  }, [open, phase, category, rating, message, email, contactPermission]);

  useEffect(() => {
    if (phase !== "success") return;
    document.getElementById("feedback-success-close")?.focus();
  }, [phase]);

  const messageCount = message.trim().length;
  const emailValue = email.trim();
  const emailError =
    emailValue && !isValidFeedbackEmail(emailValue)
      ? "Enter a valid email."
      : contactPermission && !emailValue
        ? "Add an email if we can contact you."
        : "";
  const messageError =
    message.length > 1000
      ? "Keep it under 1000 characters."
      : messageCount > 0 && messageCount < 10
        ? "Use at least 10 characters."
        : "";
  const canSubmit = Boolean(category) && messageCount >= 10 && messageCount <= 1000 && !emailError;
  const previewRating = hoverRating ?? rating;

  const finishClose = () => {
    writeFeedbackDraft({ category, rating, message, email, contactPermission });
    setConfirmClose(false);
    onClose();
  };

  const requestClose = () => {
    if (submitting) return;
    if (confirmClose) {
      setConfirmClose(false);
      return;
    }
    if (phase === "success") {
      onClose();
      return;
    }
    if (message.trim()) {
      writeFeedbackDraft({ category, rating, message, email, contactPermission });
      setConfirmClose(true);
      return;
    }
    onClose();
  };

  const chooseRating = (next: number | null) => {
    setRating(next);
    const star = next ?? 1;
    window.requestAnimationFrame(() => {
      document.getElementById(`feedback-star-${star}`)?.focus();
    });
  };

  const onRatingKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      chooseRating(Math.min(5, (rating ?? 0) + 1));
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      const next = (rating ?? 1) - 1;
      chooseRating(next < 1 ? null : next);
    } else if (event.key === "Home") {
      event.preventDefault();
      chooseRating(1);
    } else if (event.key === "End") {
      event.preventDefault();
      chooseRating(5);
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      chooseRating(null);
    }
  };

  const chooseCategory = (next: FeedbackCategory) => {
    setCategory(next);
    window.requestAnimationFrame(() => {
      document.getElementById(`feedback-category-${next}`)?.focus();
    });
  };

  const onCategoryKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = FEEDBACK_CATEGORIES.findIndex((item) => item.value === category);
    const last = FEEDBACK_CATEGORIES.length - 1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      const nextIndex = index < 0 ? 0 : (index + 1) % FEEDBACK_CATEGORIES.length;
      chooseCategory(FEEDBACK_CATEGORIES[nextIndex].value);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      const nextIndex = index < 0 ? last : (index - 1 + FEEDBACK_CATEGORIES.length) % FEEDBACK_CATEGORIES.length;
      chooseCategory(FEEDBACK_CATEGORIES[nextIndex].value);
    } else if (event.key === "Home") {
      event.preventDefault();
      chooseCategory(FEEDBACK_CATEGORIES[0].value);
    } else if (event.key === "End") {
      event.preventDefault();
      chooseCategory(FEEDBACK_CATEGORIES[FEEDBACK_CATEGORIES.length - 1].value);
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || !category || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await submitFeedback({
        category,
        rating,
        message,
        email,
        contactPermission,
        honeypot,
      });
      clearFeedbackDraft();
      dismissSetupFeedbackPrompt(userId);
      if (openRef.current) {
        setPhase("success");
      } else {
        notify("Thanks, we read every message");
      }
    } catch (reason) {
      const nextError = feedbackErrorMessage(reason);
      if (openRef.current) setError(nextError);
      else notify(nextError, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) requestClose();
      }}
    >
      <DialogContent
        className="feedback-dialog"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const root = document.getElementById("feedback-category");
          const selected = root?.querySelector<HTMLElement>("[aria-checked='true']");
          const first = root?.querySelector<HTMLElement>("button");
          (selected ?? first)?.focus();
        }}
        onCloseAutoFocus={(event) => {
          const trigger = returnFocusRef.current;
          if (!trigger) return;
          event.preventDefault();
          trigger.focus();
        }}
        aria-busy={submitting}
      >
        <div className="feedback-dialog-scroll">
          {phase === "success" ? (
            <div className="feedback-success" role="status">
              <span className="feedback-success-icon" aria-hidden="true">
                <Check size={22} />
              </span>
              <DialogHeader className="mb-0 items-center pr-0 text-center">
                <DialogTitle>Thanks, we read every message</DialogTitle>
                <DialogDescription>Your note is with the Prooflynk team.</DialogDescription>
              </DialogHeader>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Help us improve</DialogTitle>
                <DialogDescription>
                  Your feedback helps us build a better website-building experience.
                </DialogDescription>
              </DialogHeader>
              <form id="feedback-form" noValidate onSubmit={(event) => void onSubmit(event)}>
                <div className="feedback-field">
                  <span className="feedback-label" id="feedback-category-label">
                    Feedback category
                  </span>
                  <div
                    id="feedback-category"
                    role="radiogroup"
                    aria-labelledby="feedback-category-label"
                    className="feedback-chips"
                    onKeyDown={onCategoryKeyDown}
                  >
                    {FEEDBACK_CATEGORIES.map((item) => {
                      const Icon = CATEGORY_ICONS[item.value];
                      const selected = category === item.value;
                      return (
                        <button
                          key={item.value}
                          id={`feedback-category-${item.value}`}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          tabIndex={selected || (category === null && item.value === "feature_request") ? 0 : -1}
                          className="feedback-chip"
                          onClick={() => setCategory(item.value)}
                        >
                          <Icon size={15} aria-hidden="true" />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="feedback-field">
                  <span className="feedback-label" id="feedback-rating-label">
                    Overall experience rating
                    <span className="feedback-optional">Optional</span>
                  </span>
                  <div
                    role="radiogroup"
                    aria-labelledby="feedback-rating-label"
                    className="feedback-stars"
                    onKeyDown={onRatingKeyDown}
                    onMouseLeave={() => setHoverRating(null)}
                  >
                    {[1, 2, 3, 4, 5].map((value) => {
                      const active = previewRating !== null && value <= previewRating;
                      const selected = rating === value;
                      return (
                        <button
                          key={value}
                          id={`feedback-star-${value}`}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`${value} ${value === 1 ? "star" : "stars"}, ${ratingLabel(value)}`}
                          tabIndex={selected || (rating === null && value === 1) ? 0 : -1}
                          className={`feedback-star${active && !selected ? " is-preview" : ""}`}
                          onMouseEnter={() => setHoverRating(value)}
                          onFocus={() => setHoverRating(value)}
                          onBlur={() => setHoverRating(null)}
                          onClick={() => setRating(rating === value ? null : value)}
                        >
                          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                            <path
                              d="M12 3.2 14.7 8.7 20.8 9.6 16.4 13.9 17.4 20 12 17.2 6.6 20 7.6 13.9 3.2 9.6 9.3 8.7 12 3.2Z"
                              fill={active ? "currentColor" : "none"}
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      );
                    })}
                  </div>
                  <div className="feedback-rating-row">
                    <p className="feedback-rating-value" id="feedback-rating-value" aria-live="polite">
                      {ratingLabel(previewRating)}
                    </p>
                    {rating !== null && (
                      <button type="button" className="feedback-clear" onClick={() => chooseRating(null)}>
                        Clear rating
                      </button>
                    )}
                  </div>
                </div>

                <div className="feedback-field">
                  <label className="feedback-label" htmlFor="feedback-message">
                    Tell us more
                  </label>
                  <Textarea
                    id="feedback-message"
                    className="feedback-textarea min-h-24"
                    value={message}
                    maxLength={1000}
                    rows={4}
                    required
                    aria-required="true"
                    aria-invalid={Boolean(messageError)}
                    aria-describedby="feedback-message-hint feedback-message-count"
                    placeholder={categoryPlaceholder(category)}
                    disabled={submitting}
                    onChange={(event) => {
                      setMessage(event.target.value);
                      resizeMessage(event.target);
                    }}
                  />
                  <div className="feedback-message-meta">
                    <p id="feedback-message-hint" className={messageError ? "feedback-error" : "feedback-hint"} aria-live="polite">
                      {messageError || "At least 10 characters."}
                      {category === "bug_report" ? " If you can, include the steps that led to the bug." : ""}
                    </p>
                    <span id="feedback-message-count" className="feedback-counter">
                      {message.length}/1000
                    </span>
                  </div>
                </div>

                <div className="feedback-field">
                  <label className="feedback-label" htmlFor="feedback-email">
                    Email
                    <span className="feedback-optional">Optional</span>
                  </label>
                  <Input
                    id="feedback-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    maxLength={255}
                    disabled={submitting}
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={emailError ? "feedback-email-error" : undefined}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                  {emailError && (
                    <p id="feedback-email-error" className="feedback-error" role="alert">
                      {emailError}
                    </p>
                  )}
                  <label className="feedback-check">
                    <input
                      type="checkbox"
                      checked={contactPermission}
                      disabled={submitting}
                      onChange={(event) => setContactPermission(event.target.checked)}
                    />
                    I’m happy to be contacted about my feedback.
                  </label>
                </div>

                <div className="feedback-honeypot" aria-hidden="true">
                  <label htmlFor="feedback-company-website">Company website</label>
                  <input
                    id="feedback-company-website"
                    name="company_website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(event) => setHoneypot(event.target.value)}
                  />
                </div>

                {error && (
                  <p className="feedback-banner" role="alert">
                    {error}
                  </p>
                )}
              </form>
            </>
          )}
        </div>
        <div className="feedback-dialog-footer">
          {confirmClose ? (
            <div className="feedback-confirm" role="group" aria-label="Close without sending">
              <p>Close without sending? We’ll keep a draft on this device.</p>
              <div className="feedback-confirm-actions">
                <Button type="button" variant="outline" onClick={() => setConfirmClose(false)}>
                  Keep editing
                </Button>
                <Button type="button" onClick={finishClose}>
                  Close
                </Button>
              </div>
            </div>
          ) : phase === "success" ? (
            <Button id="feedback-success-close" type="button" variant="accent" onClick={onClose}>
              Close
            </Button>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={requestClose} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" form="feedback-form" variant="accent" disabled={!canSubmit || submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> Sending…
                  </>
                ) : error ? (
                  "Try again"
                ) : (
                  "Submit Feedback"
                )}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
