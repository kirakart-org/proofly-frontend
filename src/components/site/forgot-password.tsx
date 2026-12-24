import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Clock, Eye, EyeOff } from "lucide-react";
import { api } from "../../api.js";
import { useProofly } from "../../hooks/use-proofly";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { AuthLegalNotice } from "./auth-book-layout";
import "./auth-page.css";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  function validateEmail(value: string): string {
    if (!value.trim()) return "Enter your email address.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
      return "Enter a valid email address.";
    return "";
  }
  function handleEmailChange(value: string) {
    setEmail(value);
    if (emailError) setEmailError(validateEmail(value));
    setErrorMessage("");
    setSuccessMessage("");
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    const validationError = validateEmail(email);
    setEmailError(validationError);
    if (validationError) return;
    setIsSubmitting(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim() });
      setSuccessMessage(
        "If an account exists with this email, you will receive a password reset link.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to process your request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }
  return (
    <>
      <p className="auth-eyebrow">ACCOUNT RECOVERY</p>
      <h1 id="auth-title" tabIndex={-1}>
        Forgot password?
      </h1>
      <p className="auth-description">
        Enter your registered email address to reset your password.
      </p>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="forgot-email">
            <span>
              Email address
              <span className="auth-required" aria-hidden="true">
                *
              </span>
            </span>
          </label>
          <Input
            id="forgot-email"
            autoComplete="email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => handleEmailChange(event.target.value)}
            placeholder="you@example.com"
            className={emailError ? "auth-input-error" : ""}
            aria-invalid={!!emailError}
            aria-describedby={emailError ? "forgot-email-error" : undefined}
            required
          />
          {emailError && (
            <p
              id="forgot-email-error"
              className="auth-field-error"
              role="alert"
            >
              {emailError}
            </p>
          )}
        </div>
        {errorMessage && (
          <p className="auth-message auth-error" role="alert">
            {errorMessage}
          </p>
        )}
        {successMessage && (
          <div className="auth-success-container" role="status">
            <p className="auth-message auth-success">{successMessage}</p>
            <p className="auth-expiry-note">
              <Clock size={14} aria-hidden="true" />
              This link will expire in 30 minutes.
            </p>
          </div>
        )}
        <Button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Sending..." : "Send reset link"}
        </Button>
      </form>
      <AuthLegalNotice />
      <p className="auth-switch">
        Remember your password?{" "}
        <Link to="/login" replace>
          Log in
        </Link>
      </p>
    </>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const { clearSession } = useProofly();
  const token = searchParams.get("token")?.trim() ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    if (!token) {
      setErrorMessage("This password reset link is missing its token.");
      return;
    }
    if (password.length < 8 || password.length > 128 || !password.trim()) {
      setErrorMessage("Your new password must be between 8 and 128 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post("/auth/reset-password", {
        token,
        new_password: password,
      });
      clearSession();
      setSuccessMessage("Your password has been reset. You can now log in.");
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to reset your password. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <p className="auth-eyebrow">ACCOUNT RECOVERY</p>
      <h1 id="auth-title" tabIndex={-1}>Set a new password</h1>
      <p className="auth-description">
        Choose a new password for your Prooflynk account.
      </p>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="reset-password">New password</label>
          <div className="auth-password-wrapper">
            <Input
              id="reset-password"
              name="new_password"
              autoComplete="new-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setErrorMessage("");
                setSuccessMessage("");
              }}
              placeholder="At least 8 characters"
              required
              minLength={8}
              maxLength={128}
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <div className="auth-field">
          <label htmlFor="reset-password-confirm">Confirm new password</label>
          <Input
            id="reset-password-confirm"
            name="confirm_password"
            autoComplete="new-password"
            type="password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setErrorMessage("");
              setSuccessMessage("");
            }}
            placeholder="Re-enter your new password"
            required
          />
        </div>
        {errorMessage && (
          <p className="auth-message auth-error" role="alert">{errorMessage}</p>
        )}
        {successMessage && (
          <p className="auth-message auth-success" role="status">{successMessage}</p>
        )}
        <Button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Resetting..." : "Reset password"}
        </Button>
      </form>
      <AuthLegalNotice />
      <p className="auth-switch">
        Remember your password? <Link to="/login" replace>Log in</Link>
      </p>
    </>
  );
}
