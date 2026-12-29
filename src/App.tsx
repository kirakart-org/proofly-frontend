import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ProoflyProvider, useProofly } from "./hooks/use-proofly";
import { ThemeProvider } from "./hooks/use-theme";
import { DashboardLayout } from "./components/site/dashboard-layout";
import { WorkspacePage } from "./components/site/workspace-page";
import { WebsiteBuilder } from "./components/builder/WebsiteBuilder";
import { PublicSitePage } from "./components/site/public-profile/PublicSitePage";
import { AuthPage } from "./components/site/auth-page";
import { getSubdomainUsername } from "./lib/public-profile";
import { ForgotPasswordPage, ResetPasswordPage } from "./components/site/forgot-password";
import { AuthBookLayout } from "./components/site/auth-book-layout";
import LandingPage from "./components/site/landing-page";
import { PlanLimitUpgradeDialog } from "./components/site/plan-limit-upgrade-dialog";
import { GoogleOAuthProvider } from "@react-oauth/google";

const StudioPage = lazy(() => import("./studio/ExperimentalStudioPage"));
const StudioPreviewPage = lazy(() => import("./studio/StudioPreviewPage"));

function ProtectedDashboard() {
  const { isAuthenticated, isAuthLoading, authRestoreError } = useProofly();
  if (isAuthLoading) {
    return <div className="auth-restore-state" role="status">Restoring your session...</div>;
  }
  if (authRestoreError) {
    return (
      <div className="auth-restore-state" role="alert">
        <p>{authRestoreError}</p>
        <button type="button" onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  }
  return isAuthenticated ? (
    <DashboardLayout />
  ) : (
    <Navigate to="/login" replace />
  );
}

function ProtectedStudioPreview() {
  const { isAuthenticated, isAuthLoading } = useProofly();
  if (isAuthLoading) return <div className="auth-restore-state" role="status">Loading preview...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return (
    <Suspense fallback={<div className="auth-restore-state" role="status">Loading preview...</div>}>
      <StudioPreviewPage />
    </Suspense>
  );
}

function AppRoutes() {
  const { openUpgradeModal } = useProofly();
  const location = useLocation();
  const path = location.pathname;
  const isAuth = ["/login", "/register", "/forgot-password", "/reset-password"].includes(path);
  return (
    <>
      <Routes
        location={
          isAuth
            ? { ...location, pathname: "/", search: "", hash: "" }
            : location
        }
      >
        <Route path="/" element={<LandingPage />} />
        <Route path="/pricing" element={<LandingPage initialSection="pricing" />} />
        <Route path="/studio/preview" element={<ProtectedStudioPreview />} />
        <Route path="/app" element={<ProtectedDashboard />}>
          <Route index element={<WorkspacePage section="overview" />} />
          <Route path="builder">
            <Route
              index
              element={
                <Suspense fallback={<div className="auth-restore-state" role="status">Loading studio...</div>}>
                  <StudioPage />
                </Suspense>
              }
            />
            <Route path="legacy" element={<WebsiteBuilder />} />
            <Route path="preview" element={<Navigate to={`/studio/preview${window.location.search}`} replace />} />
            <Route path=":projectId" element={<Navigate to="/app/builder/legacy" replace />} />
          </Route>
          <Route path=":section" element={<WorkspacePage />} />
        </Route>
        <Route path="/studio/experimental" element={<Navigate to="/app/builder" replace />} />
        <Route path="/p/:slug" element={<PublicSitePage onUpgrade={openUpgradeModal} />} />
        <Route path="*" element={<LandingPage />} />
      </Routes>
      {isAuth && (
        <AuthBookLayout>
          {path === "/forgot-password" ? <ForgotPasswordPage /> : path === "/reset-password" ? (
            <ResetPasswordPage />
          ) : (
            <AuthPage mode={path === "/register" ? "register" : "login"} />
          )}
        </AuthBookLayout>
      )}
    </>
  );
}

export default function App() {
  const subdomainUsername = getSubdomainUsername(window.location.hostname);
  if (subdomainUsername)
    return (
      <ThemeProvider>
        <PublicSitePage
          username={subdomainUsername}
          onUpgrade={() => window.location.assign("https://prooflynk.app/app/billing")}
        />
      </ThemeProvider>
    );
  const app = (
    <ThemeProvider>
      <ProoflyProvider>
        <PlanLimitUpgradeDialog />
        <AppRoutes />
      </ProoflyProvider>
    </ThemeProvider>
  );
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  return googleClientId ? (
    <GoogleOAuthProvider clientId={googleClientId}>{app}</GoogleOAuthProvider>
  ) : (
    app
  );
}
