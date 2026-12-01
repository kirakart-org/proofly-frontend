import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { MessageSquareHeart, X } from "lucide-react";
import { useProofly } from "../../hooks/use-proofly";
import {
  FEEDBACK_SUBMITTED_EVENT,
  dismissSetupFeedbackPrompt,
  isSetupFeedbackDismissed,
  type FeedbackCategory,
  type FeedbackSource,
} from "../../lib/feedback";
import { FeedbackDialog } from "./feedback-dialog";

export type FeedbackOpenOptions = {
  category?: FeedbackCategory;
  source?: FeedbackSource | string;
};

type FeedbackContextValue = {
  open: (options?: FeedbackOpenOptions) => void;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [session, setSession] = useState(0);
  const [options, setOptions] = useState<FeedbackOpenOptions>({});
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const open = useCallback((next?: FeedbackOpenOptions) => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOptions(next ?? {});
    setSession((value) => value + 1);
    setIsOpen(true);
  }, []);

  const value = useMemo(() => ({ open }), [open]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <FeedbackDialog
        open={isOpen}
        session={session}
        categoryPreset={options.category}
        source={options.source ?? "sidebar"}
        returnFocusRef={returnFocusRef as RefObject<HTMLElement | null>}
        onClose={() => setIsOpen(false)}
      />
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) {
    throw new Error("useFeedback must be used within FeedbackProvider.");
  }
  return context;
}

export function SetupFeedbackPrompt({ visible }: { visible: boolean }) {
  const { open } = useFeedback();
  const { userId } = useProofly();
  const [dismissed, setDismissed] = useState(() => isSetupFeedbackDismissed(userId));

  useEffect(() => {
    setDismissed(isSetupFeedbackDismissed(userId));
  }, [userId]);

  useEffect(() => {
    const onSubmitted = () => setDismissed(true);
    window.addEventListener(FEEDBACK_SUBMITTED_EVENT, onSubmitted);
    return () => window.removeEventListener(FEEDBACK_SUBMITTED_EVENT, onSubmitted);
  }, []);

  if (!visible || userId === null || dismissed) return null;

  return (
    <div className="feedback-milestone" role="note">
      <MessageSquareHeart size={16} aria-hidden="true" />
      <p>How was setup? Share quick feedback</p>
      <button
        type="button"
        className="feedback-milestone-share"
        onClick={() => open({ category: "user_experience", source: "milestone" })}
      >
        Share feedback
      </button>
      <button
        type="button"
        className="feedback-milestone-dismiss"
        aria-label="Dismiss feedback prompt"
        onClick={() => {
          dismissSetupFeedbackPrompt(userId);
          setDismissed(true);
        }}
      >
        <X size={16} />
      </button>
    </div>
  );
}
