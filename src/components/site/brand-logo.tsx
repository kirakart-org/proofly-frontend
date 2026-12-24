import logoOnDark from "../../assets/logo-header-white.png";
import logoOnLight from "../../assets/logo-header.png";

type BrandLogoProps = {
  className?: string;
  height?: number;
  variant?: "auto" | "on-dark" | "on-light";
};

export function BrandLogo({
  className = "",
  height = 28,
  variant = "auto",
}: BrandLogoProps) {
  return (
    <span
      className={`brand-logo${className ? ` ${className}` : ""}`}
      data-variant={variant}
      style={{ height }}
    >
      <img className="brand-logo-on-light" src={logoOnLight} alt="Prooflynk" />
      <img className="brand-logo-on-dark" src={logoOnDark} alt="Prooflynk" />
    </span>
  );
}
