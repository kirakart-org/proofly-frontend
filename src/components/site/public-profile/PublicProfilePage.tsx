import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, ApiError } from "../../../api.js";
import { resolveAccent } from "./accent";
import { AboutSection, getAboutFacts } from "./AboutSection";
import { ContactSection } from "./ContactSection";
import { FloatingContactButton } from "./FloatingContactButton";
import { GallerySection } from "./GallerySection";
import { isPublicPageResponse, toPublicPageContent } from "./map";
import { ProductsSection } from "./ProductsSection";
import { PublicFooter } from "./PublicFooter";
import { PublicHero, HERO_BIO_LIMIT } from "./PublicHero";
import { PublicNavbar } from "./PublicNavbar";
import { usePublicSeo } from "./seo";
import { EmptyStateGuard } from "./shared";
import {
  PublicProfileError,
  PublicProfileNotFound,
  PublicProfileSkeleton,
  PublicProfileSubscriptionExpired,
} from "./states";
import { TestimonialsSection } from "./TestimonialsSection";
import type { NavItem, PublicPageContent, PublicPageStatus, SectionId } from "./types";
import { cleanContact, telHref, whatsappHref } from "./utils";
import { isSubscriptionRequiredError } from "../../../lib/subscription";

type SectionConfig = {
  id: SectionId;
  /** Label used in the navbar. */
  label: string;
  when: boolean;
  render: () => ReactNode;
};

export function PublicProfilePage({
  username,
  onUpgrade,
}: {
  username?: string;
  onUpgrade?: () => void;
} = {}) {
  const { slug = "" } = useParams();
  const pageUsername = username ?? slug;
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get("preview") === "1";
  const prooflyHomeUrl = username ? "https://prooflynk.app/" : "/";
  const editorUrl = username ? "https://prooflynk.app/app/business" : "/app/business";

  const [page, setPage] = useState<PublicPageContent | null>(null);
  const [status, setStatus] = useState<PublicPageStatus>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [subscriptionExpired, setSubscriptionExpired] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [enquiryAbout, setEnquiryAbout] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setPage(null);
    setStatus("loading");
    setErrorMessage("");
    setSubscriptionExpired(false);
    setEnquiryAbout(null);

    if (!pageUsername) {
      setStatus("notFound");
      return () => {
        active = false;
      };
    }

    api
      .get(`/pages/${encodeURIComponent(pageUsername)}`)
      .then((response) => {
        if (!isPublicPageResponse(response)) {
          throw new Error("The public page response was incomplete or invalid.");
        }
        if (response.business.username !== pageUsername || !response.business.is_published) {
          if (active) setStatus("notFound");
          return;
        }
        if (!active) return;
        setPage(toPublicPageContent(response));
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) {
          setStatus("notFound");
          return;
        }
        if (isSubscriptionRequiredError(error)) {
          setSubscriptionExpired(true);
          setStatus("error");
          return;
        }
        setErrorMessage(error instanceof Error ? error.message : "Unable to load this page.");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [pageUsername, retryCount]);

  usePublicSeo(status === "ready" ? page : null, pageUsername);

  const accent = useMemo(() => resolveAccent(page?.business.theme), [page?.business.theme]);

  const handleEnquire = useCallback((title: string) => {
    setEnquiryAbout(title);
    const target = document.getElementById("contact");
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, []);

  const clearAbout = useCallback(() => setEnquiryAbout(null), []);

  if (status === "loading") return <PublicProfileSkeleton />;
  if (status === "error") {
    if (subscriptionExpired) {
      return (
        <PublicProfileSubscriptionExpired
          homeUrl={prooflyHomeUrl}
          onRetry={() => setRetryCount((count) => count + 1)}
          onUpgrade={onUpgrade ?? (() => window.location.assign(`${prooflyHomeUrl}app/billing`))}
        />
      );
    }
    return <PublicProfileError message={errorMessage} homeUrl={prooflyHomeUrl} onRetry={() => setRetryCount((count) => count + 1)} />;
  }
  if (status === "notFound" || !page) {
    return <PublicProfileNotFound homeUrl={prooflyHomeUrl} previewUrl={isPreview ? editorUrl : undefined} />;
  }

  const { business, projects, offerings, testimonials } = page;
  const location = cleanContact(business.location);
  const phone = cleanContact(business.phone);
  const avgRating = testimonials.length
    ? testimonials.reduce((sum, item) => sum + item.rating, 0) / testimonials.length
    : null;
  const facts = getAboutFacts({
    business,
    location,
    offeringCount: offerings.length,
    projectCount: projects.length,
    avgRating,
    testimonialCount: testimonials.length,
  });
  const hasExtraBio = business.bio.trim().length > HERO_BIO_LIMIT;

  const sections: SectionConfig[] = [
    {
      id: "about",
      label: "About",
      when: hasExtraBio || facts.length > 0,
      render: () => <AboutSection business={business} facts={facts} />,
    },
    {
      id: "products",
      label: "Products",
      when: offerings.length > 0,
      render: () => <ProductsSection businessName={business.name} items={offerings} onEnquire={handleEnquire} />,
    },
    {
      id: "portfolio",
      label: "Portfolio",
      when: projects.length > 0,
      render: () => <GallerySection businessName={business.name} projects={projects} />,
    },
    {
      id: "testimonials",
      label: "Reviews",
      when: testimonials.length > 0,
      render: () => <TestimonialsSection items={testimonials} />,
    },
    {
      id: "contact",
      label: "Contact",
      when: true,
      render: () => <ContactSection business={business} aboutProduct={enquiryAbout} onClearAbout={clearAbout} />,
    },
  ];
  const active = sections.filter((section) => section.when);
  const navItems: NavItem[] = active.map(({ id, label }) => ({ id, label }));
  const hasContent = active.some((section) => section.id !== "contact" && section.id !== "about") || Boolean(business.bio);

  return (
    <div className="pp" data-preset={accent.preset} style={accent.style}>
      <a className="pp-skip" href="#pp-main">Skip to main content</a>
      {isPreview ? (
        <div className="pp-preview">
          <span>Preview mode · this is how visitors see your page</span>
          {username ? (
            <a href={editorUrl}><ArrowLeft size={14} aria-hidden="true" /> Back to editor</a>
          ) : (
            <Link to="/app/business"><ArrowLeft size={14} aria-hidden="true" /> Back to editor</Link>
          )}
        </div>
      ) : null}
      <PublicNavbar name={business.name} logoUrl={business.logoUrl ?? ""} items={navItems} />
      <main id="pp-main" tabIndex={-1}>
        <PublicHero
          business={business}
          location={location}
          hasProducts={offerings.length > 0}
          hasProjects={projects.length > 0}
          avgRating={avgRating}
          testimonialCount={testimonials.length}
        />
        {hasContent ? null : (
          <section className="pp-section" aria-label="More details">
            <div className="pp-container"><p className="pp-empty">More details from {business.name} are coming soon.</p></div>
          </section>
        )}
        {sections.map((section) => (
          <EmptyStateGuard key={section.id} show={section.when}>
            {section.render()}
          </EmptyStateGuard>
        ))}
      </main>
      <PublicFooter business={business} />
      <FloatingContactButton
        businessName={business.name}
        whatsapp={phone ? whatsappHref(phone) : ""}
        tel={phone ? telHref(phone) : ""}
      />
    </div>
  );
}
