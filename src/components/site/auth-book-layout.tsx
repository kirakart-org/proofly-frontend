import { useEffect, useRef, type ReactNode } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { X } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import "./auth-page.css";

export function AuthBookLayout({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previous = document.body.style.overflow;
    const active = document.activeElement;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
      if (active instanceof HTMLElement && active.isConnected) active.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("#auth-title")?.focus({ preventScroll: true });
  }, [pathname]);
  const close = () => navigate("/", { replace: true });
  return (
    <dialog ref={ref} className="proofly-auth auth-modal" aria-labelledby="auth-title"
      onCancel={(event) => { event.preventDefault(); close(); }}>
      <div className="auth-layout">
        <aside className="auth-showcase" aria-label="About Prooflynk">
          <Link className="auth-showcase-brand" to="/" replace aria-label="Prooflynk home">
            <BrandLogo height={34} variant="on-light" />
          </Link>
          <h2>Everything you want to share, <em>in one link.</em></h2>
          <p>Your work. Your brand. Your identity.</p>
          <div className="auth-preview" aria-hidden="true">
            <div className="auth-preview-avatar">P</div>
            <strong>Your profile</strong><span>prooflynk / your-name</span>
            <div>My portfolio</div><div>My services</div><div>Contact me</div>
          </div>
        </aside>
        <section className="auth-card" aria-labelledby="auth-title">
          <button type="button" className="auth-close" onClick={close} aria-label="Close authentication"><X size={20} /></button>
          {children}
        </section>
      </div>
    </dialog>
  );
}

export function AuthLegalNotice() {
  return <p className="auth-legal">By continuing, you agree to our{" "}<a href="/terms.pdf" target="_blank" rel="noopener noreferrer">Terms and Conditions</a>{" "}and{" "}<a href="/privacy-policy.pdf" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</p>;
}
