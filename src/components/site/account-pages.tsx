import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, LogOut } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../api.js";
import { useProofly } from "../../hooks/use-proofly";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";

type ActiveSession = {
  id: string;
  created_at: string;
  last_used_at: string | null;
  expires_at: string;
  user_agent: string | null;
  ip_address: string | null;
};

function isActiveSession(value: unknown): value is ActiveSession {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.id === "string" &&
    typeof session.created_at === "string" &&
    (typeof session.last_used_at === "string" ||
      session.last_used_at === null) &&
    typeof session.expires_at === "string" &&
    (typeof session.user_agent === "string" || session.user_agent === null) &&
    (typeof session.ip_address === "string" || session.ip_address === null)
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export function ProfilePage() {
  const { userEmail, userName, notify } = useProofly();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    if (!currentPassword) {
      setErrorMessage("Enter your current password.");
      return;
    }
    if (
      newPassword.length < 8 ||
      newPassword.length > 128 ||
      !newPassword.trim()
    ) {
      setErrorMessage(
        "Your new password must be between 8 and 128 characters.",
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("The new passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post("/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      navigate("/login?passwordChanged=1", { replace: true });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to change your password. Please try again.";
      setErrorMessage(message);
      notify(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="page-stack account-page">
      <PageHeading
        eyebrow="YOUR ACCOUNT"
        title="Profile"
        description="Manage your account details and password."
      />
      <Card className="settings-card">
        <CardHeader>
          <CardTitle>Profile details</CardTitle>
          <p>Your Prooflynk account information.</p>
        </CardHeader>
        <CardContent>
          <div className="setting-row">
            <div className="setting-avatar">
              {userName.slice(0, 2).toUpperCase() || "A"}
            </div>
            <div>
              <strong>{userName || "Prooflynk member"}</strong>
              <small>{userEmail}</small>
            </div>
          </div>
          <div className="account-page-links">
            <p>
              <Link to="/app/sessions">Manage active sessions</Link>
            </p>
          </div>
        </CardContent>
      </Card>
      <Card className="settings-card">
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <p>You will need to sign in again after changing your password.</p>
        </CardHeader>
        <CardContent>
          <form
            className="account-password-form"
            onSubmit={handleChangePassword}
            noValidate
          >
            <label className="form-field">
              <span>Current password</span>
              <Input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                maxLength={128}
                required
              />
            </label>
            <label className="form-field">
              <span>New password</span>
              <Input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                minLength={8}
                maxLength={128}
                required
              />
            </label>
            <label className="form-field">
              <span>Confirm new password</span>
              <Input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                maxLength={128}
                required
              />
            </label>
            {errorMessage && (
              <p className="auth-message auth-error" role="alert">
                {errorMessage}
              </p>
            )}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Change password"}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Link className="account-back-link" to="/app/settings">
        <ArrowLeft aria-hidden="true" size={17} />
        Back to Settings
      </Link>
    </div>
  );
}

export function SessionsPage() {
  const { logoutAll, notify } = useProofly();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [revokingId, setRevokingId] = useState("");
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  async function loadSessions() {
    setStatus("loading");
    setErrorMessage("");
    try {
      const response = await api.get("/auth/sessions");
      const payload = response as { sessions?: unknown };
      if (
        !Array.isArray(payload?.sessions) ||
        !payload.sessions.every(isActiveSession)
      ) {
        throw new Error("The sessions response was incomplete or invalid.");
      }
      setSessions(payload.sessions);
      setStatus("ready");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to load active sessions.";
      setErrorMessage(message);
      notify(message, "error");
      setStatus("error");
    }
  }

  useEffect(() => {
    void loadSessions();
  }, []);

  async function revokeSession(id: string) {
    setRevokingId(id);
    setErrorMessage("");
    setActionMessage("");
    try {
      await api.delete(`/auth/sessions/${encodeURIComponent(id)}`);
      setSessions((current) => current.filter((session) => session.id !== id));
      setActionMessage("Session revoked.");
      notify("Session revoked.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to revoke this session.";
      setErrorMessage(message);
      notify(message, "error");
    } finally {
      setRevokingId("");
    }
  }

  async function handleLogoutAll() {
    setIsLoggingOutAll(true);
    setErrorMessage("");
    try {
      await logoutAll();
      navigate("/login", { replace: true });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to log out all sessions.";
      setErrorMessage(message);
      notify(message, "error");
    } finally {
      setIsLoggingOutAll(false);
    }
  }

  return (
    <div className="page-stack account-page">
      <PageHeading
        eyebrow="YOUR ACCOUNT"
        title="Active sessions"
        description="Review devices signed in to your account and revoke access you no longer need."
      />
      <Card className="settings-card">
        <CardHeader>
          <CardTitle>Your sessions</CardTitle>
          <p>Signing out all sessions will return you to the login page.</p>
        </CardHeader>
        <CardContent>
          {status === "loading" && (
            <p role="status">Loading active sessions...</p>
          )}
          {status === "error" && (
            <div role="alert">
              <p className="auth-message auth-error">{errorMessage}</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void loadSessions()}
              >
                Try again
              </Button>
            </div>
          )}
          {status === "ready" && sessions.length === 0 && (
            <p>You have no active sessions.</p>
          )}
          {status === "ready" &&
            sessions.map((session) => (
              <div className="active-session-row" key={session.id}>
                <div>
                  <strong>{session.user_agent || "Unknown device"}</strong>
                  <small>
                    {session.ip_address || "IP address unavailable"}
                  </small>
                  <small>Created {formatDate(session.created_at)}</small>
                  <small>
                    Last active{" "}
                    {session.last_used_at
                      ? formatDate(session.last_used_at)
                      : "Not recorded"}
                  </small>
                  <small>Expires {formatDate(session.expires_at)}</small>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={Boolean(revokingId)}
                  onClick={() => void revokeSession(session.id)}
                >
                  {revokingId === session.id ? "Revoking..." : "Revoke"}
                </Button>
              </div>
            ))}
          {actionMessage && (
            <p className="auth-message auth-success" role="status">
              {actionMessage}
            </p>
          )}
          {errorMessage && status !== "error" && (
            <p className="auth-message auth-error" role="alert">
              {errorMessage}
            </p>
          )}
          <Button
            type="button"
            variant="destructive"
            className="session-logout-button"
            disabled={isLoggingOutAll}
            onClick={() => void handleLogoutAll()}
          >
            <LogOut aria-hidden="true" size={17} />
            {isLoggingOutAll ? "Signing out..." : "Log out all sessions"}
          </Button>
        </CardContent>
      </Card>
      <Link className="account-back-link" to="/app/profile">
        <ArrowLeft aria-hidden="true" size={17} />
        Back to profile
      </Link>
    </div>
  );
}

function PageHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="page-eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
}
