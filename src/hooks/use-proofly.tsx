import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import {
  api,
  ApiError,
  type PlanLimitReachedDetails,
} from "../api.js";
import {
  createEmptyBusiness, 
  isBusinessApiProfile,
  toBusinessDraft,
  unwrapBusinessApiProfile,
} from "../lib/business-profile";
import type { ProoflyData } from "../types";
import {
  SUBSCRIPTION_API_BASE_PATH,
  readSubscriptionInfo,
  type SubscriptionInfo,
} from "../lib/subscription";

type ProoflyContextValue = {
  data: ProoflyData;
  setData: Dispatch<SetStateAction<ProoflyData>>;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  authRestoreError: string;
  userEmail: string;
  userName: string;
  userId: number | null;
  businessStatus: "loading" | "ready" | "empty" | "error";
  businessError: string;
  subscriptionInfo: SubscriptionInfo | null;
  subscriptionStatus: "loading" | "ready" | "empty" | "error";
  subscriptionError: string;
  refreshSubscription: () => Promise<SubscriptionInfo>;
  planLimitPrompt: PlanLimitReachedDetails | null;
  dismissPlanLimitPrompt: () => void;
  upgradeModalOpen: boolean;
  openUpgradeModal: () => void;
  closeUpgradeModal: () => void;
  authenticate: (token: string, email: string, name?: string) => void;
  reloadBusiness: () => void;
  clearSession: () => void;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  notify: (message: string, type?: ToastType) => void;
};

type ToastType = "success" | "error" | "info";
type ToastMessage = { message: string; type: ToastType };

const ProoflyContext = createContext<ProoflyContextValue | null>(null);

type AuthUser = {
  id: number;
  name: string;
  email: string;
};

function readAuthUser(response: unknown): AuthUser {
  if (typeof response !== "object" || response === null) {
    throw new Error("The account response was incomplete or invalid.");
  }
  const data = response as { user?: unknown };
  if (typeof data.user !== "object" || data.user === null) {
    throw new Error("The account response was incomplete or invalid.");
  }
  const user = data.user as Record<string, unknown>;
  if (
    typeof user.id !== "number" ||
    typeof user.name !== "string" ||
    typeof user.email !== "string"
  ) {
    throw new Error("The account response was incomplete or invalid.");
  }
  return { id: user.id, name: user.name, email: user.email };
}

function createEmptyData(): ProoflyData {
  return {
    business: createEmptyBusiness(),
    offerings: [],
    projects: [],
    testimonials: [],
    leads: [],
    settings: { emailAlerts: true, searchIndexing: true },
  };
}

export function ProoflyProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ProoflyData>(createEmptyData);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [accessToken, setCurrentAccessToken] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState("");
  const [userName, setUserName] = useState("");
  const [userId, setUserId] = useState<number | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authRestoreError, setAuthRestoreError] = useState("");
  const [businessStatus, setBusinessStatus] = useState<ProoflyContextValue["businessStatus"]>(
    "loading",
  );
  const [businessError, setBusinessError] = useState("");
  const [businessReloadCount, setBusinessReloadCount] = useState(0);
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] =
    useState<ProoflyContextValue["subscriptionStatus"]>("loading");
  const [subscriptionError, setSubscriptionError] = useState("");
  const [planLimitPrompt, setPlanLimitPrompt] =
    useState<PlanLimitReachedDetails | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const subscriptionRequestId = useRef(0);

  const clearSession = useCallback(() => {
    subscriptionRequestId.current += 1;
    api.setAccessToken(null);
    setCurrentAccessToken(null);
    setUserEmail("");
    setUserName("");
    setUserId(null);
    setData(createEmptyData());
    setBusinessStatus("empty");
    setBusinessError("");
    setSubscriptionInfo(null);
    setSubscriptionStatus("empty");
    setSubscriptionError("");
    setPlanLimitPrompt(null);
    setUpgradeModalOpen(false);
    setAuthRestoreError("");
  }, []);
  const dismissPlanLimitPrompt = useCallback(() => setPlanLimitPrompt(null), []);
  const openUpgradeModal = useCallback(() => setUpgradeModalOpen(true), []);
  const closeUpgradeModal = useCallback(() => setUpgradeModalOpen(false), []);

  const refreshSubscription = useCallback(async () => {
    if (!accessToken) {
      throw new Error("Log in to view your subscription.");
    }

    const requestId = ++subscriptionRequestId.current;
    setSubscriptionStatus("loading");
    setSubscriptionError("");
    try {
      const info = readSubscriptionInfo(
        await api.get(`${SUBSCRIPTION_API_BASE_PATH}/status`),
      );
      if (requestId === subscriptionRequestId.current) {
        setSubscriptionInfo(info);
        setSubscriptionStatus("ready");
      }
      return info;
    } catch (error) {
      if (requestId === subscriptionRequestId.current) {
        setSubscriptionError(
          error instanceof Error ? error.message : "Unable to load subscription status.",
        );
        setSubscriptionStatus("error");
      }
      throw error;
    }
  }, [accessToken]);

  useEffect(() => {
    api.setSessionExpiredHandler(clearSession);
    api.setPlanLimitReachedHandler(setPlanLimitPrompt);
    return () => {
      api.setSessionExpiredHandler(() => {});
      api.setPlanLimitReachedHandler(() => {});
    };
  }, [clearSession]);

  useEffect(() => {
    window.localStorage.removeItem("token");
    window.localStorage.removeItem("proofly-user-email");
    void api.refreshAccessToken()
      .then(async (token) => {
        const user = readAuthUser(await api.get("/auth/me"));
        api.setAccessToken(token);
        setCurrentAccessToken(token);
        setUserEmail(user.email);
        setUserName(user.name);
        setUserId(user.id);
      })
      .catch((error: unknown) => {
        api.setAccessToken(null);
        setCurrentAccessToken(null);
        if (!(error instanceof ApiError && error.status === 401)) {
          setAuthRestoreError(
            error instanceof Error
              ? error.message
              : "Unable to restore your session. Please try again.",
          );
        }
      })
      .finally(() => setIsAuthLoading(false));
  }, []);

  useEffect(() => {
    if (!accessToken || userId !== null) return;
    let active = true;
    api
      .get("/auth/me")
      .then((response) => {
        if (!active) return;
        setUserId(readAuthUser(response).id);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [accessToken, userId]);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!accessToken) {
      setBusinessStatus("empty");
      return;
    }

    let active = true;
    setBusinessStatus("loading");
    setBusinessError("");

    api.get("/business/me")
      .then((response) => {
        if (!active) return;
        const profile = unwrapBusinessApiProfile(response);
        if (profile === null) {
          setData(createEmptyData());
          setBusinessStatus("empty");
          return;
        }
        if (!isBusinessApiProfile(profile)) {
          throw new Error("The business profile response was incomplete or invalid.");
        }
        setData((current) => ({
          ...createEmptyData(),
          settings: current.settings,
          business: toBusinessDraft(profile),
        }));
        setBusinessStatus("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          clearSession();
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setData(createEmptyData());
          setBusinessStatus("empty");
          return;
        }
        setBusinessError(error instanceof Error ? error.message : "Unable to load your business profile.");
        setBusinessStatus("error");
      });

    return () => {
      active = false;
    };
  }, [accessToken, businessReloadCount, isAuthLoading]);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!accessToken) {
      setSubscriptionInfo(null);
      setSubscriptionStatus("empty");
      setSubscriptionError("");
      return;
    }
    void refreshSubscription().catch(() => {});
  }, [accessToken, isAuthLoading, refreshSubscription]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const notify = useCallback((message: string, type: ToastType = "success") => {
    setToast({ message, type });
  }, []);
  const authenticate = useCallback((token: string, email: string, name = "") => {
    subscriptionRequestId.current += 1;
    api.setAccessToken(token);
    setCurrentAccessToken(token);
    setUserEmail(email);
    setUserName(name);
    setUserId(null);
    setData(createEmptyData());
    setBusinessStatus("loading");
    setBusinessError("");
    setSubscriptionInfo(null);
    setSubscriptionStatus("loading");
    setSubscriptionError("");
    setAuthRestoreError("");
    setBusinessReloadCount((count) => count + 1);
  }, []);
  const reloadBusiness = useCallback(() => setBusinessReloadCount((count) => count + 1), []);
  const logout = useCallback(async () => {
    if (accessToken) {
      await api.post("/auth/logout");
    }
    clearSession();
  }, [accessToken, clearSession]);
  const logoutAll = useCallback(async () => {
    await api.post("/auth/logout-all");
    clearSession();
  }, [clearSession]);
  const isAuthenticated = Boolean(accessToken);
  const value = useMemo(
    () => ({
      data,
      setData,
      isAuthenticated,
      isAuthLoading,
      authRestoreError,
      userEmail,
      userName,
      userId,
      businessStatus,
      businessError,
      subscriptionInfo,
      subscriptionStatus,
      subscriptionError,
      refreshSubscription,
      planLimitPrompt,
      dismissPlanLimitPrompt,
      upgradeModalOpen,
      openUpgradeModal,
      closeUpgradeModal,
      authenticate,
      reloadBusiness,
      clearSession,
      logout,
      logoutAll,
      notify,
    }),
    [data, isAuthenticated, isAuthLoading, authRestoreError, userEmail, userName, userId, businessStatus, businessError, subscriptionInfo, subscriptionStatus, subscriptionError, refreshSubscription, planLimitPrompt, dismissPlanLimitPrompt, upgradeModalOpen, openUpgradeModal, closeUpgradeModal, authenticate, reloadBusiness, clearSession, logout, logoutAll, notify],
  );

  return (
    <ProoflyContext.Provider value={value}>
      {children}
      {toast && (
        <div className={`toast toast-${toast.type}`} role={toast.type === "error" ? "alert" : "status"} aria-live={toast.type === "error" ? "assertive" : "polite"}>
          <span className="toast-icon" aria-hidden="true">
            {toast.type === "error" ? <AlertCircle size={17} /> : toast.type === "info" ? <Info size={17} /> : <CheckCircle2 size={17} />}
          </span>
          <span className="toast-message">{toast.message}</span>
          <button type="button" className="toast-dismiss" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X size={15} />
          </button>
        </div>
      )}
    </ProoflyContext.Provider>
  );
}

export function useProofly() {
  const context = useContext(ProoflyContext);
  if (!context) throw new Error("useProofly must be used within ProoflyProvider");
  return context;
}
