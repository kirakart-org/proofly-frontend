import { ArrowLeft, Check, Lock, RotateCcw } from "lucide-react";
import type { CSSProperties } from "react";

function Sk({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={`pp-skel ${className}`.trim()} style={style} />;
}

export function PublicProfileSkeleton() {
  return (
    <div className="pp" role="status" aria-busy="true" aria-label="Loading business page">
      <div className="pp-nav is-scrolled">
        <div className="pp-container pp-nav-inner">
          <span className="pp-brand"><Sk className="pp-skel-circle" /><Sk style={{ width: 140, height: 18 }} /></span>
          <Sk style={{ width: 36, height: 36, borderRadius: 999 }} />
        </div>
      </div>
      <div className="pp-hero">
        <div className="pp-container pp-hero-grid">
          <div className="pp-hero-copy">
            <Sk style={{ width: 160, height: 14 }} />
            <Sk style={{ width: "88%", height: 56, marginTop: 16 }} />
            <Sk style={{ width: "62%", height: 56, marginTop: 10 }} />
            <Sk style={{ width: "92%", height: 16, marginTop: 24 }} />
            <Sk style={{ width: "76%", height: 16, marginTop: 10 }} />
            <div className="pp-hero-ctas"><Sk style={{ width: 160, height: 52, borderRadius: 14 }} /><Sk style={{ width: 160, height: 52, borderRadius: 14 }} /></div>
          </div>
          <Sk className="pp-hero-visual" style={{ minHeight: 320 }} />
        </div>
      </div>
      <div className="pp-section">
        <div className="pp-container">
          <Sk style={{ width: 220, height: 36, marginBottom: 32 }} />
          <div className="pp-product-grid">
            {Array.from({ length: 3 }, (_, index) => (
              <div className="pp-card" key={index}>
                <Sk style={{ width: "100%", aspectRatio: "4 / 3", borderRadius: 0 }} />
                <div style={{ padding: 20, display: "grid", gap: 10 }}>
                  <Sk style={{ width: "60%", height: 20 }} />
                  <Sk style={{ width: "100%", height: 14 }} />
                  <Sk style={{ width: "40%", height: 14 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PublicProfileNotFound({ homeUrl, previewUrl }: { homeUrl: string; previewUrl?: string }) {
  return (
    <div className="pp pp-state">
      <main id="pp-main" className="pp-state-card">
        <span className="pp-state-code" aria-hidden="true">404</span>
        <h1>This page isn't available</h1>
        <p>It may be unpublished, or the address might have changed.</p>
        <a className="pp-btn pp-btn-primary" href={previewUrl ?? homeUrl}>
          <ArrowLeft size={16} aria-hidden="true" /> {previewUrl ? "Back to the editor" : "Back to Prooflynk"}
        </a>
      </main>
    </div>
  );
}

export function PublicProfileError({
  message,
  homeUrl,
  onRetry,
}: {
  message: string;
  homeUrl: string;
  onRetry: () => void;
}) {
  return (
    <div className="pp pp-state">
      <main id="pp-main" className="pp-state-card" role="alert">
        <h1>We couldn't load this page</h1>
        <p>{message || "Something went wrong. Please try again."}</p>
        <div className="pp-hero-ctas" style={{ justifyContent: "center" }}>
          <button type="button" className="pp-btn pp-btn-primary" onClick={onRetry}>
            <RotateCcw size={16} aria-hidden="true" /> Try again
          </button>
          <a className="pp-btn pp-btn-ghost" href={homeUrl}>
            <ArrowLeft size={16} aria-hidden="true" /> Back to Prooflynk
          </a>
        </div>
      </main>
    </div>
  );
}

export function PublicProfileSubscriptionExpired({
  homeUrl,
  onRetry,
  onUpgrade,
}: {
  homeUrl: string;
  onRetry: () => void;
  onUpgrade: () => void;
}) {
  const features = [
    "Your professional business page",
    "Portfolio and services",
    "Client testimonials",
    "Enquiries through WhatsApp",
  ];

  return (
    <div className="pp pp-expired">
      <main className="pp-expired-card" role="alert">
        <section className="pp-expired-intro">
          <span className="pp-expired-icon" aria-hidden="true"><Lock size={18} /></span>
          <h1>Your plan has ended</h1>
          <p>Your trial or subscription has expired. Upgrade to keep using Prooflynk.</p>
          <div className="pp-expired-actions">
            <button type="button" className="pp-expired-retry" onClick={onRetry}>
              <RotateCcw size={15} aria-hidden="true" /> Try again
            </button>
            <a className="pp-expired-back" href={homeUrl}>
              <ArrowLeft size={15} aria-hidden="true" /> Back to Prooflynk
            </a>
          </div>
        </section>
        <section className="pp-expired-offer">
          <h2>Prooflynk Pro</h2>
          <ul>
            {features.map((feature) => (
              <li key={feature}><Check size={15} aria-hidden="true" /> {feature}</li>
            ))}
          </ul>
          <button type="button" className="pp-expired-upgrade" onClick={onUpgrade}>
            Upgrade plan
          </button>
        </section>
      </main>
    </div>
  );
}
