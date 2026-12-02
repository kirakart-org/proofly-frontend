import {
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  ChevronDown,
  CircleHelp,
  CreditCard,
  Gift,
  Globe2,
  LayoutDashboard,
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
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { getPublicProfileUrl } from "../../lib/public-profile";
import { getSubscriptionPresentation } from "../../lib/subscription";
import { useProofly } from "../../hooks/use-proofly";
import { Button } from "../ui/button";
import { ThemeToggle } from "../ui/theme-toggle";
import { useFeedback } from "./feedback-provider";

const navigation = [
  { path: "overview", label: "Overview", icon: LayoutDashboard },
  { path: "business", label: "Business page", icon: Globe2 },
  { path: "offerings", label: "Products & services", icon: PackageOpen },
  { path: "portfolio", label: "Portfolio", icon: BriefcaseBusiness },
  { path: "testimonials", label: "Testimonials", icon: Star },
  { path: "enquiries", label: "Enquiries", icon: MessageSquareText },
  { path: "referrals", label: "Referrals & Rewards", icon: Gift },
];

const commandItems = [
  { label: "Overview", to: "/app", keywords: "home dashboard" },
  {
    label: "Business page",
    to: "/app/business",
    keywords: "edit page profile",
  },
  { label: "Products & services", to: "/app/offerings", keywords: "offerings" },
  { label: "Portfolio", to: "/app/portfolio", keywords: "projects" },
  { label: "Testimonials", to: "/app/testimonials", keywords: "reviews" },
  { label: "Enquiries", to: "/app/enquiries", keywords: "leads inbox" },
  { label: "Referrals & Rewards", to: "/app/referrals", keywords: "invite" },
  { label: "Settings", to: "/app/settings", keywords: "account plan" },
  {
    label: "Help & support",
    to: "/app/help",
    keywords: "feedback bug support",
  },
];

export function DashboardLayout() {
  return <DashboardShell />;
}

function DashboardShell() {
  const { open: openFeedback } = useFeedback();
  const {
    data,
    notify,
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
  const [isRefreshingSubscription, setIsRefreshingSubscription] =
    useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const commandInputRef = useRef<HTMLInputElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const publicProfileUrl = getPublicProfileUrl(data.business.slug);
  const accountInitials =
    userEmail.split("@")[0].slice(0, 2).toUpperCase() || "A";
  const accountName = userEmail.split("@")[0] || "Account";
  const subscriptionPresentation = subscriptionInfo
    ? getSubscriptionPresentation(subscriptionInfo)
    : null;
  const title =
    navigation.find((item) => location.pathname.endsWith(`/${item.path}`))
      ?.label ??
    {
      "/app": "Overview",
      "/app/settings": "Settings",
      "/app/help": "Help & support",
      "/app/profile": "Profile",
      "/app/sessions": "Active sessions",
    }[location.pathname] ??
    "Settings";
  const pageIsLive = Boolean(
    data.business.id && data.business.isPublished && publicProfileUrl,
  );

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
    const frame = window.requestAnimationFrame(() =>
      commandInputRef.current?.focus(),
    );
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

  const retrySubscriptionStatus = async () => {
    if (isRefreshingSubscription) return;
    setIsRefreshingSubscription(true);
    try {
      await refreshSubscription();
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load subscription status.",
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
    <div className="workspace-shell">
      <header className="workspace-topbar">
        <div className="topbar-left">
          <Button
            variant="ghost"
            size="icon"
            className="mobile-menu-button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={19} />
          </Button>
          <span className="brand-lockup workspace-brand">
            <span className="brand-mark">
              <span />
              <span />
              <span />
            </span>
            <span>prooflynk</span>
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
            <Search size={15} />
            <span>Search</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button
            type="button"
            className="topbar-icon-button"
            aria-label="Notifications"
            title="No new notifications"
          >
            <Bell size={16} />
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
              <ArrowUpRight size={15} />
            </a>
          ) : null}
          <ThemeToggle />
          <span className="topbar-divider" />
          <div className="account-dropdown" ref={accountRef}>
            <button
              className={`user-menu ${accountMenuOpen ? "is-open" : ""}`}
              type="button"
              aria-label="Account menu"
              aria-haspopup="menu"
              aria-expanded={accountMenuOpen}
              onClick={() => setAccountMenuOpen((open) => !open)}
            >
              <span className="user-avatar">{accountInitials}</span>
              <span className="user-email">{accountName}</span>
              <ChevronDown size={14} />
            </button>
            {accountMenuOpen && (
              <div className="account-menu" role="menu">
                <div
                  className="account-menu-profile"
                  role="group"
                  aria-label="Signed in account"
                >
                  <span className="account-menu-avatar">{accountInitials}</span>
                  <span className="account-menu-identity">
                    <strong>{accountName}</strong>
                    <small>{userEmail}</small>
                  </span>
                </div>
                <div className="account-menu-divider" role="separator" />
                {subscriptionStatus === "loading" && (
                  <div className="account-menu-plan" role="status">
                    Checking plan…
                  </div>
                )}
                {subscriptionStatus === "ready" && subscriptionPresentation && (
                  <div
                    className="account-menu-plan"
                    role="group"
                    aria-label="Subscription plan"
                  >
                    <div className="account-menu-plan-top">
                      <span className="account-menu-plan-label">CURRENT PLAN</span>
                      <span className="account-plan-badge">
                        {subscriptionPresentation.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      className="account-menu-manage"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        openUpgradeModal();
                      }}
                    >
                      <CreditCard size={15} />
                      <span>Manage plan</span>
                      <ArrowUpRight size={14} />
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
                    <span className="account-menu-item-icon">
                      <CircleHelp size={15} />
                    </span>
                    <span>Plan unavailable · Retry</span>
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
                  <span className="account-menu-item-icon">
                    <MessageSquareHeart size={15} />
                  </span>
                  <span>Send feedback</span>
                </button>
                <Link
                  to="/app/settings"
                  role="menuitem"
                  onClick={() => setAccountMenuOpen(false)}
                >
                  <span className="account-menu-item-icon">
                    <Settings2 size={15} />
                  </span>
                  <span>Settings</span>
                </Link>
                <div
                  className="account-menu-divider account-menu-divider-footer"
                  role="separator"
                />
                <button
                  type="button"
                  role="menuitem"
                  className="account-menu-logout"
                  disabled={isLoggingOut}
                  onClick={() => void handleLogout()}
                >
                  <span className="account-menu-item-icon">
                    <LogOut size={15} />
                  </span>
                  <span>{isLoggingOut ? "Logging out…" : "Log out"}</span>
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
        <aside
          className={`workspace-sidebar ${mobileOpen ? "sidebar-open" : ""}`}
        >
          <div className="sidebar-mobile-head">
            <span className="brand-lockup">
              <span className="brand-mark">
                <span />
                <span />
                <span />
              </span>
              <span>prooflynk</span>
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X size={18} />
            </Button>
          </div>
          <div className="workspace-label">YOUR WORKSPACE</div>
          <nav className="workspace-nav" aria-label="Workspace">
            {navigation.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path === "overview" ? "/app" : `/app/${path}`}
                end={path === "overview"}
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{label}</span>
                {path === "enquiries" &&
                  data.leads.filter((lead) => lead.status === "New").length >
                    0 && (
                    <span className="nav-count">
                      {
                        data.leads.filter((lead) => lead.status === "New")
                          .length
                      }
                    </span>
                  )}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer">
            <button
              type="button"
              title="Send feedback"
              onClick={() => {
                setMobileOpen(false);
                openFeedback({ source: "sidebar" });
              }}
            >
              <MessageSquareHeart size={17} /> Send feedback
            </button>
            <NavLink to="/app/settings" onClick={() => setMobileOpen(false)}>
              <Settings2 size={17} /> Settings
            </NavLink>
            <NavLink to="/app/help" onClick={() => setMobileOpen(false)}>
              <CircleHelp size={17} /> Help & support
            </NavLink>
          </div>
        </aside>
        <main className="workspace-main" id="main-content">
          <Outlet />
        </main>
      </div>

      {commandOpen && (
        <div
          className="command-palette"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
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
