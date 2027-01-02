import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  CircleHelp,
  CreditCard,
  Copy,
  Gift,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  MessageSquareHeart,
  MessageSquareText,
  PackageOpen,
  Search,
  Settings2,
  Star,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api, ApiError } from "../../api.js";
import { getPublicProfileUrl } from "../../lib/public-profile";
import { readReferralSummary } from "../../lib/referrals";
import { getSubscriptionPresentation, getTrialEndLabel } from "../../lib/subscription";
import { useProofly } from "../../hooks/use-proofly";
import { BrandLogo } from "./brand-logo";
import { Button } from "../ui/button";
import { ThemeToggle } from "../ui/theme-toggle";
import { FeedbackProvider, useFeedback } from "./feedback-provider";

const navigation = [
  { path: "overview", label: "Overview", icon: LayoutDashboard },
  { path: "business", label: "My Businesses", icon: Building2 },
  { path: "offerings", label: "Products & Services", icon: PackageOpen },
  { path: "portfolio", label: "Portfolio", icon: BriefcaseBusiness },
  { path: "testimonials", label: "Testimonials", icon: Star },
  { path: "enquiries", label: "Enquiries", icon: MessageSquareText },
  { path: "builder", label: "Website Builder", icon: LayoutTemplate },
];

const commandItems = [
  { label: "Overview", to: "/app", keywords: "home dashboard" },
  { label: "My Businesses", to: "/app/business", keywords: "edit page profile businesses" },
  { label: "Products & Services", to: "/app/offerings", keywords: "offerings" },
  { label: "Portfolio", to: "/app/portfolio", keywords: "projects" },
  { label: "Testimonials", to: "/app/testimonials", keywords: "reviews" },
  { label: "Enquiries", to: "/app/enquiries", keywords: "leads inbox" },
  { label: "Website Builder", to: "/app/builder", keywords: "website design preview pages site studio" },
  { label: "Legacy Website Builder", to: "/app/builder/legacy", keywords: "website legacy old classic builder publish" },
  { label: "Referrals & Rewards", to: "/app/referrals", keywords: "invite" },
  { label: "Billing & Usage", to: "/app/billing", keywords: "plan invoice usage" },
  { label: "Settings", to: "/app/settings", keywords: "account plan" },
  { label: "Help & support", to: "/app/help", keywords: "feedback bug support" },
];

export function DashboardLayout() {
  return (
    <FeedbackProvider>
      <DashboardShell />
    </FeedbackProvider>
  );
}

function DashboardShell() {
  const { open: openFeedback } = useFeedback();
  const {
    data,
    notify,
    clearSession,
    logout,
    userEmail,
    subscriptionInfo,
    subscriptionStatus,
    subscriptionError,
    refreshSubscription,
    openUpgradeModal,
  } = useProofly();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isRefreshingSubscription, setIsRefreshingSubscription] = useState(false);
  const [isCopyingReferralLink, setIsCopyingReferralLink] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const commandInputRef = useRef<HTMLInputElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const isWebsiteBuilder = location.pathname.startsWith("/app/builder");
  const isReferralsPage = location.pathname.startsWith("/app/referrals");
  const publicProfileUrl = getPublicProfileUrl(data.business.slug);
  const accountInitials = userEmail.split("@")[0].slice(0, 2).toUpperCase() || "A";
  const accountName = userEmail.split("@")[0] || "Account";
  const subscriptionPresentation = subscriptionInfo
    ? getSubscriptionPresentation(subscriptionInfo)
    : null;
  const trialEndLabel = subscriptionInfo ? getTrialEndLabel(subscriptionInfo) : null;
  const title =
    (location.pathname.startsWith("/app/builder")
      ? "Website Builder"
      : navigation.find((item) => location.pathname.endsWith(`/${item.path}`))?.label) ??
    ({
      "/app": "Overview",
      "/app/business": "My Businesses",
      "/app/billing": "Billing & Usage",
      "/app/settings": "Settings",
      "/app/help": "Help & support",
      "/app/profile": "Profile",
      "/app/sessions": "Active sessions",
    }[location.pathname] ?? "Settings");
  const pageIsLive = Boolean(data.business.id && data.business.isPublished && publicProfileUrl);

  const filteredCommands = useMemo(() => {
    const query = commandQuery.trim().toLowerCase();
    if (!query) return commandItems;
    return commandItems.filter((item) =>
      `${item.label} ${item.keywords}`.toLowerCase().includes(query),
    );
  }, [commandQuery]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
      }
      if (event.key === "Escape") {
        setCommandOpen(false);
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!commandOpen) {
      setCommandQuery("");
      return;
    }
    const frame = window.requestAnimationFrame(() => commandInputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [commandOpen]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [accountMenuOpen]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setAccountMenuOpen(false);
    try {
      await logout();
      notify("You have been logged out.");
      navigate("/login", { replace: true });
    } catch {
      notify("Unable to end your session. Please try again.", "error");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleCopyReferralLink = async () => {
    if (isCopyingReferralLink) return;
    setIsCopyingReferralLink(true);
    try {
      const response = await api.get("/referrals/me");
      const { referralLink } = readReferralSummary(response);
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable in this browser.");
      }
      await navigator.clipboard.writeText(referralLink);
      notify("Referral link copied.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession();
        navigate("/login", { replace: true });
        return;
      }
      notify(
        error instanceof Error ? error.message : "Could not copy your referral link.",
        "error",
      );
    } finally {
      setIsCopyingReferralLink(false);
    }
  };

  const retrySubscriptionStatus = async () => {
    if (isRefreshingSubscription) return;
    setIsRefreshingSubscription(true);
    try {
      await refreshSubscription();
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Unable to load subscription status.",
        "error",
      );
    } finally {
      setIsRefreshingSubscription(false);
    }
  };

  const runCommand = (to: string) => {
    setCommandOpen(false);
    navigate(to);
  };

  return (
    <div className={`workspace-shell${isWebsiteBuilder ? " is-website-builder" : ""}`}>
      <header className="workspace-topbar">
        <div className="topbar-left">
          <Button
            variant="ghost"
            size="icon"
            className="mobile-menu-button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={16} strokeWidth={1.5} />
          </Button>
          <span className="brand-lockup workspace-brand">
            <BrandLogo height={30} />
          </span>
          <span className="crumb-slash">/</span>
          <span className="crumb-label">{title}</span>
        </div>
        <div className="topbar-actions">
          <button
            type="button"
            className="topbar-search"
            onClick={() => setCommandOpen(true)}
            aria-label="Open search"
          >
            <Search size={16} strokeWidth={1.5} />
            <span>Search</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button
            type="button"
            className="topbar-icon-button"
            aria-label="Notifications"
            title="No new notifications"
          >
            <Bell size={16} strokeWidth={1.5} />
          </button>
          {data.business.id && publicProfileUrl ? (
            <a
              href={publicProfileUrl}
              target="_blank"
              rel="noreferrer"
              className={`preview-link ${pageIsLive ? "is-live" : "is-draft"}`}
            >
              <span className="status-dot" aria-hidden="true" />
              <span>View live page</span>
              <ArrowUpRight size={16} strokeWidth={1.5} />
            </a>
          ) : null}
          <ThemeToggle />
          <span className="topbar-divider" />
          <div className="account-dropdown" ref={accountRef}>
            <button
              className="user-menu"
              type="button"
              aria-label="Account menu"
              aria-haspopup="menu"
              aria-expanded={accountMenuOpen}
              onClick={() => setAccountMenuOpen((open) => !open)}
            >
              <span className="user-avatar">{accountInitials}</span>
              <span className="user-email">{accountName}</span>
              <ChevronDown size={16} strokeWidth={1.5} />
            </button>
            {accountMenuOpen && (
              <div className="account-menu" role="menu">
                {subscriptionStatus === "loading" && (
                  <div className="account-menu-plan" role="status">
                    Checking plan…
                  </div>
                )}
                {subscriptionStatus === "ready" && subscriptionPresentation && (
                  <div className="account-menu-plan">
                    <span className="account-plan-badge">{subscriptionPresentation.label}</span>
                    {trialEndLabel ? <span className="account-menu-trial-end">{trialEndLabel}</span> : null}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        openUpgradeModal();
                      }}
                    >
                      Manage plan
                    </button>
                  </div>
                )}
                {subscriptionStatus === "error" && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isRefreshingSubscription}
                    onClick={() => void retrySubscriptionStatus()}
                    title={subscriptionError}
                  >
                    Plan unavailable · Retry
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    openFeedback({ source: "account" });
                  }}
                >
                  <MessageSquareHeart size={14} /> Send feedback
                </button>
                <Link
                  to="/app/settings"
                  role="menuitem"
                  onClick={() => setAccountMenuOpen(false)}
                >
                  Settings
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  disabled={isLoggingOut}
                  onClick={() => void handleLogout()}
                >
                  <LogOut size={14} /> {isLoggingOut ? "Logging out…" : "Log out"}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {mobileOpen && (
        <button
          className="mobile-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <div className="workspace-body">
        <aside className={`workspace-sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
          <div className="sidebar-mobile-head">
            <span className="brand-lockup">
              <BrandLogo height={28} />
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X size={16} strokeWidth={1.5} />
            </Button>
          </div>
          <div className="workspace-label">Your workspace</div>
          <nav className="workspace-nav" aria-label="Workspace">
            {navigation.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path === "overview" ? "/app" : `/app/${path}`}
                end={path === "overview"}
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={16} strokeWidth={1.5} />
                <span>{label}</span>
                {path === "enquiries" &&
                  data.leads.filter((lead) => lead.status === "New").length > 0 && (
                    <span className="nav-count">
                      {data.leads.filter((lead) => lead.status === "New").length}
                    </span>
                  )}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-referral-promo">
            <div className={`sidebar-referral-card${isReferralsPage ? " active" : ""}`}>
              <NavLink
                to="/app/referrals"
                className="sidebar-referral-heading"
                onClick={() => setMobileOpen(false)}
                aria-label="Open referral details"
              >
                <Gift size={16} strokeWidth={1.5} aria-hidden="true" />
                <strong>Refer and earn</strong>
                <ArrowRight size={16} strokeWidth={1.5} className="sidebar-referral-arrow" aria-hidden="true" />
              </NavLink>
              <span className="sidebar-referral-description">
                Invite a friend and earn rewards.
              </span>
              <button
                type="button"
                className="sidebar-referral-cta"
                onClick={() => void handleCopyReferralLink()}
                disabled={isCopyingReferralLink}
              >
                <Copy size={14} strokeWidth={1.5} aria-hidden="true" />
                {isCopyingReferralLink ? "Copying link..." : "Get invite link"}
              </button>
            </div>
          </div>
          <div className="sidebar-footer sidebar-footer-with-referral">
            <div className="workspace-label">Account</div>
            <NavLink to="/app/billing" onClick={() => setMobileOpen(false)}>
              <CreditCard size={16} strokeWidth={1.5} /> Billing & Usage
            </NavLink>
            <NavLink to="/app/settings" onClick={() => setMobileOpen(false)}>
              <Settings2 size={16} strokeWidth={1.5} /> Settings
            </NavLink>
            <NavLink to="/app/help" onClick={() => setMobileOpen(false)}>
              <CircleHelp size={16} strokeWidth={1.5} /> Help & support
            </NavLink>
          </div>
        </aside>
        <main className={`workspace-main${isWebsiteBuilder ? " is-website-builder" : ""}`} id="main-content">
          <Outlet />
        </main>
      </div>

      {commandOpen && (
        <div className="command-palette" role="dialog" aria-modal="true" aria-label="Command palette">
          <button
            type="button"
            className="command-palette-backdrop"
            aria-label="Close search"
            onClick={() => setCommandOpen(false)}
          />
          <div className="command-palette-panel">
            <div className="command-palette-input">
              <Search size={16} />
              <input
                ref={commandInputRef}
                value={commandQuery}
                onChange={(event) => setCommandQuery(event.target.value)}
                placeholder="Jump to a page…"
                aria-label="Search workspace"
              />
              <kbd>Esc</kbd>
            </div>
            <div className="command-palette-list" role="listbox">
              {filteredCommands.length === 0 && (
                <p className="command-palette-empty">No matching pages.</p>
              )}
              {filteredCommands.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  role="option"
                  className="command-palette-item"
                  onClick={() => runCommand(item.to)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
