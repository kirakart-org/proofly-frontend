import { BusinessLogo } from "./shared";
import { getSocialItems } from "./utils";
import type { Business } from "../../../types";
import { BrandLogo } from "../brand-logo";

export function PublicFooter({ business }: { business: Business }) {
  const socials = getSocialItems(business.socialLinks);
  return (
    <footer className="pp-footer">
      <div className="pp-container pp-footer-inner">
        <div className="pp-footer-brand">
          <BusinessLogo name={business.name} src={business.logoUrl ?? ""} size="sm" />
          <strong>{business.name}</strong>
        </div>
        {socials.length > 0 ? (
          <nav className="pp-footer-links" aria-label="Social links">
            {socials.map(({ label, url }) => (
              <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label}</a>
            ))}
          </nav>
        ) : null}
        <p className="pp-footer-meta">
          © {new Date().getFullYear()} {business.name}
          <span aria-hidden="true"> · </span>
          <a href="https://prooflynk.app" target="_blank" rel="noopener noreferrer" aria-label="Powered by Prooflynk">
            Powered by <BrandLogo height={18} />
          </a>
        </p>
      </div>
    </footer>
  );
}
