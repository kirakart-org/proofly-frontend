import { ImageIcon, Star } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";
import { getInitials } from "./utils";

/** Fade-up on scroll via IntersectionObserver. CSS disables motion for reduced-motion users. */
export function Reveal({
  children,
  as: Tag = "div",
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const style: CSSProperties | undefined = delay ? { transitionDelay: `${delay}ms` } : undefined;
  return (
    <Tag ref={ref} className={`pp-reveal${visible ? " is-visible" : ""} ${className}`.trim()} style={style}>
      {children}
    </Tag>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  id,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  id: string;
}) {
  return (
    <div className="pp-section-header">
      <p className="pp-eyebrow">{eyebrow}</p>
      <h2 id={id}>{title}</h2>
      {description ? <p className="pp-section-desc">{description}</p> : null}
    </div>
  );
}

export function BusinessLogo({ name, src, size = "md" }: { name: string; src: string; size?: "sm" | "md" | "lg" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const cls = `pp-logo pp-logo-${size}`;
  return src && !failed ? (
    <img className={cls} src={src} alt={`${name} logo`} onError={() => setFailed(true)} />
  ) : (
    <span className={`${cls} pp-logo-fallback`} role="img" aria-label={`${name} logo`}>
      {getInitials(name)}
    </span>
  );
}

/** Image with graceful, text-free fallback (never shows editor placeholder copy). */
export function SafeImage({
  src,
  alt,
  className = "",
  loading = "lazy",
}: {
  src: string | undefined;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}) {
  const [failed, setFailed] = useState(false);
  const url = (src ?? "").trim();
  useEffect(() => setFailed(false), [url]);
  return (
    <div className={`pp-img ${className}`.trim()}>
      {url && !failed ? (
        <img src={url} alt={alt} loading={loading} decoding="async" onError={() => setFailed(true)} />
      ) : (
        <div className="pp-img-fallback" role="img" aria-label={alt}>
          <ImageIcon size={28} strokeWidth={1.5} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

export function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span className="pp-stars" role="img" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={size}
          aria-hidden="true"
          fill={index < Math.round(rating) ? "currentColor" : "none"}
          strokeWidth={1.6}
        />
      ))}
    </span>
  );
}

export function Spinner() {
  return <span className="pp-spinner" aria-hidden="true" />;
}

/** Renders children only when there is something to show. */
export function EmptyStateGuard({
  show,
  children,
  fallback = null,
}: {
  show: boolean;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return <>{show ? children : fallback}</>;
}
