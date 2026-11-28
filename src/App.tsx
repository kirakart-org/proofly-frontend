import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ProoflyProvider, useProofly } from "./hooks/use-proofly";
import { DashboardLayout } from "./components/site/dashboard-layout";
import { WorkspacePage } from "./components/site/workspace-page";
import { PublicProfilePage } from "./components/site/public-profile-page";
import { AuthPage } from "./components/site/auth-page";
import { getSubdomainUsername } from "./lib/public-profile";
import { ForgotPasswordPage } from "./components/site/forgot-password";
import { AuthBookLayout } from "./components/site/auth-book-layout";
import LandingPage from "./components/site/landing-page";

function ProtectedDashboard() {
  const { isAuthenticated } = useProofly();
  return isAuthenticated ? (
    <DashboardLayout />
  ) : (
    <Navigate to="/login" replace />
  );
}

function AppRoutes() {
  const location = useLocation();
  const path = location.pathname;
  const isAuth = ["/login", "/register", "/forgot-password"].includes(path);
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
        <Route path="/app" element={<ProtectedDashboard />}>
          <Route index element={<WorkspacePage section="overview" />} />
          <Route path=":section" element={<WorkspacePage />} />
        </Route>
        <Route path="/p/:slug" element={<PublicProfilePage />} />
        <Route path="*" element={<LandingPage />} />
      </Routes>
      {isAuth && (
        <AuthBookLayout>
          {path === "/forgot-password" ? (
            <ForgotPasswordPage />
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
    return <PublicProfilePage username={subdomainUsername} />;
  return (
    <ProoflyProvider>
      <AppRoutes />
    </ProoflyProvider>
  );
}
