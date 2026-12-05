import {
  ArrowLeft,
  Check,
  Clock3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  GripVertical,
  History,
  Image,
  LayoutTemplate,
  Layers,
  LoaderCircle,
  Monitor,
  Palette,
  Paperclip,
  Plus,
  Redo2,
  Send,
  Save,
  Settings2,
  Smartphone,
  Sparkles,
  Tablet,
  Undo2,
  Upload,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { api } from "../../api.js";
import { useProofly } from "../../hooks/use-proofly";
import { Skeleton } from "../ui/skeleton";
import {
  isBusinessApiProfile,
  toBusinessDraft,
  toBusinessPayload,
  unwrapBusinessApiProfile,
} from "../../lib/business-profile";
import { getPublicProfileUrl } from "../../lib/public-profile";
import type { Business, Offering, Project, Testimonial } from "../../types";
import {
  createWebsiteConfig,
  generateWebsiteConfig,
  loadWebsiteDraft,
  saveWebsiteDraft,
  type WebsiteConfig,
  type WebsiteSection,
  type WebsiteSectionId,
  type WebsiteVersion,
} from "../../lib/builder/website-config";
import { Button } from "../ui/button";
import { ThemeToggle } from "../ui/theme-toggle";
import { AboutSection, getAboutFacts } from "../site/public-profile/AboutSection";
import { ContactDetails } from "../site/public-profile/ContactSection";
import { GallerySection } from "../site/public-profile/GallerySection";
import { ProductsSection } from "../site/public-profile/ProductsSection";
import { PublicFooter } from "../site/public-profile/PublicFooter";
import { PublicHero } from "../site/public-profile/PublicHero";
import { PublicNavbar } from "../site/public-profile/PublicNavbar";
import { TestimonialsSection } from "../site/public-profile/TestimonialsSection";
import {
  isPublicPageResponse,
  isPublicPortfolioRecord,
  isPublicProductRecord,
  isPublicServiceRecord,
  isPublicTestimonialRecord,
  toPublicPageContent,
} from "../site/public-profile/map";
import type {
  NavItem,
  PublicBusinessRecord,
  PublicPageResponse,
  PublicPortfolioRecord,
  PublicProductRecord,
  PublicServiceRecord,
  PublicTestimonialRecord,
} from "../site/public-profile/types";
import { resolveAccent } from "../site/public-profile/accent";
import { cleanContact } from "../site/public-profile/utils";
import { SectionHeader } from "../site/public-profile/shared";
import "../../styles/public-profile.css";
import "../../styles/website-builder.css";

type WebsiteTab = "sections" | "pages" | "design" | "history" | "settings";
type PreviewDevice = "desktop" | "tablet" | "mobile";
type AssistantMessage = { id: string; role: "assistant" | "user"; text: string };
type DraftSnapshot = { business: Business; config: WebsiteConfig };
type CollectionResult = PromiseSettledResult<unknown>;

const PANEL_TABS: Array<{ id: "sections" | "pages" | "design"; label: string; icon: typeof Layers }> = [
  { id: "sections", label: "Sections", icon: Layers },
  { id: "pages", label: "Pages", icon: FileText },
  { id: "design", label: "Design", icon: Palette },
];

const ASSISTANT_SUGGESTIONS = [
  "Make the design more minimal",
  "Rewrite the hero headline",
  "Add a testimonials section",
  "Use a warmer colour palette",
];

const SECTION_LABELS: Record<WebsiteSectionId, string> = {
  hero: "Hero",
  about: "About",
  offerings: "Products & services",
  portfolio: "Portfolio",
  testimonials: "Testimonials",
  contact: "Contact",
};

function ownerKey(userId: number | null, email: string) {
  return userId === null ? `email:${email.toLowerCase()}` : `user:${userId}`;
}

function requireRecords<T>(
  result: CollectionResult,
  isRecord: (value: unknown) => value is T,
  label: string,
  businessId: number,
): T[] {
  if (result.status === "rejected") throw result.reason;
  if (!Array.isArray(result.value) || !result.value.every(isRecord)) {
    throw new Error(`The ${label} response was incomplete or invalid.`);
  }
  if (result.value.some((record) => {
    const item = record as { business_id?: unknown };
    return item.business_id !== businessId;
  })) {
    throw new Error(`The ${label} response contains an item from another business.`);
  }
  return result.value;
}

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Saved version" : date.toLocaleString();
}

function makeVersion(config: WebsiteConfig, business: Business, label: string): WebsiteVersion {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label,
    createdAt: new Date().toISOString(),
    config: structuredClone(config),
    business: structuredClone(business),
  };
}

function buildPublicBusiness(business: Business): PublicBusinessRecord | null {
  if (typeof business.id !== "number") return null;
  return {
    id: business.id,
    name: business.name,
    username: business.slug,
    bio: business.bio || null,
    category: business.category || null,
    logo_url: business.logoUrl || null,
    cover_url: business.coverImage || null,
    email: business.email || null,
    phone: business.phone || null,
    address: business.location || null,
    social_links: business.socialLinks ?? {},
    theme: business.theme || "violet",
    is_published: business.isPublished,
  };
}

function WebsiteBuilderSkeleton() {
  return (
    <div className="website-builder website-builder-skeleton" role="status" aria-label="Loading website builder">
      <header className="website-builder-topbar website-builder-skeleton-topbar">
        <Skeleton className="wb-skeleton-brand" />
        <Skeleton className="wb-skeleton-device-group" />
        <div className="website-builder-topbar-actions">
          <Skeleton className="wb-skeleton-icon" />
          <Skeleton className="wb-skeleton-icon" />
          <Skeleton className="wb-skeleton-save" />
          <Skeleton className="wb-skeleton-publish" />
        </div>
      </header>
      <div className="website-builder-workspace website-builder-skeleton-workspace">
        <aside className="website-builder-inspector" aria-hidden="true">
          <div className="website-builder-inspector-tabs wb-skeleton-tabs">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton className="wb-skeleton-tab" key={index} />
            ))}
          </div>
          <div className="website-builder-inspector-content wb-skeleton-panel">
            <Skeleton className="skeleton-card-title" />
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton className="wb-skeleton-row" key={index} />
            ))}
          </div>
        </aside>
        <div className="website-builder-canvas wb-skeleton-canvas" aria-hidden="true">
          <Skeleton className="wb-skeleton-preview-header" />
          <Skeleton className="wb-skeleton-preview-hero" />
          <div className="wb-skeleton-preview-grid">
            <Skeleton className="wb-skeleton-preview-card" />
            <Skeleton className="wb-skeleton-preview-card" />
            <Skeleton className="wb-skeleton-preview-card" />
          </div>
        </div>
        <aside className="website-builder-assistant" aria-hidden="true">
          <header className="website-builder-assistant-header">
            <Skeleton className="wb-skeleton-assistant-icon" />
            <div>
              <Skeleton className="skeleton-line" />
              <Skeleton className="skeleton-line skeleton-line-short" />
            </div>
          </header>
          <div className="wb-skeleton-chat">
            <Skeleton className="wb-skeleton-bubble" />
            <Skeleton className="wb-skeleton-bubble is-short" />
            <Skeleton className="wb-skeleton-composer" />
            <Skeleton className="wb-skeleton-generate" />
          </div>
        </aside>
      </div>
    </div>
  );
}

function AssistantPanel({
  messages,
  onSend,
  onGenerate,
  onUndo,
  canUndo,
  busy,
}: {
  messages: AssistantMessage[];
  onSend: (prompt: string) => void;
  onGenerate: () => void;
  onUndo: () => void;
  canUndo: boolean;
  busy: boolean;
}) {
  const [prompt, setPrompt] = useState("");
  const lastAssistantMessageId = [...messages].reverse().find((message) => message.role === "assistant")?.id;

  function sendPrompt() {
    const value = prompt.trim();
    if (!value || busy) return;
    onSend(value);
    setPrompt("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    sendPrompt();
  }

  return (
    <aside className="website-builder-assistant" aria-label="Website AI assistant">
      <header className="website-builder-assistant-header">
        <span className="website-builder-assistant-icon"><Sparkles size={16} /></span>
        <div><strong>Assistant</strong><small>Work with your business details</small></div>
      </header>
      <div className="website-builder-chat-messages" aria-live="polite" aria-relevant="additions">
        {messages.map((message) => message.role === "user" ? (
          <p key={message.id} className="website-builder-message is-user">{message.text}</p>
        ) : (
          <article key={message.id} className="website-builder-message-card">
            <p>{message.text}</p>
            {message.id === lastAssistantMessageId && (
              <button type="button" onClick={onUndo} disabled={!canUndo} className="website-builder-undo-message">
                Undo this change
              </button>
            )}
          </article>
        ))}
        {busy && <p className="website-builder-message is-assistant">Updating your website…</p>}
      </div>
      <form onSubmit={submit} className="website-builder-chat-form">
        <div className="website-builder-suggestions">
          {ASSISTANT_SUGGESTIONS.map((suggestion) => (
            <button key={suggestion} type="button" disabled={busy} onClick={() => onSend(suggestion)}>
              {suggestion}
            </button>
          ))}
        </div>
        <div className="website-builder-chat-composer">
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                sendPrompt();
              }
            }}
            placeholder="Describe a change to your website…"
            rows={2}
            aria-label="Describe a website change"
            disabled={busy}
          />
          <div className="website-builder-chat-composer-actions">
            <button type="button" aria-label="Attachments are not available" title="Attachments are not available" disabled>
              <Paperclip size={14} />
            </button>
            <button
              type="submit"
              disabled={busy || !prompt.trim()}
              className="website-builder-send-button"
              aria-label="Send message"
            >
              <Send size={14} />
            </button>
          </div>
        </div>
        <div className="website-builder-chat-footer">
          <button type="button" className="website-builder-generate-button" disabled={busy} onClick={onGenerate}>
            <Sparkles size={13} aria-hidden="true" />
            <span>Generate from business data</span>
          </button>
          <small className="website-builder-assistant-disclaimer">Structured draft assistant · no external AI request</small>
        </div>
      </form>
    </aside>
  );
}

function ContactPreview({
  business,
  enquiryAbout,
}: {
  business: Business;
  enquiryAbout: string;
}) {
  return (
    <section className="pp-section" id="contact">
      <div className="pp-container">
        <SectionHeader
          id="pp-contact-title"
          eyebrow="Contact"
          title="Let's talk"
          description={`Get in touch with ${business.name}.`}
        />
        {enquiryAbout && (
          <p className="website-builder-enquiry-preview">
            Enquiry preview: interested in <strong>{enquiryAbout}</strong>. The live website will use your existing enquiry form.
          </p>
        )}
        <ContactDetails business={business} />
        <div className="website-builder-contact-note">
          <strong>Contact form preview</strong>
          <span>Enquiry submissions are disabled in the editor preview.</span>
        </div>
      </div>
    </section>
  );
}

function WebsitePreview({
  business,
  offerings,
  projects,
  testimonials,
  config,
  designMode,
  selectedSection,
  enquiryAbout,
  onSelect,
  onEnquire,
}: {
  business: Business;
  offerings: Offering[];
  projects: Project[];
  testimonials: Testimonial[];
  config: WebsiteConfig;
  designMode: boolean;
  selectedSection: WebsiteSectionId;
  enquiryAbout: string;
  onSelect: (id: WebsiteSectionId) => void;
  onEnquire: (title: string) => void;
}) {
  const accent = resolveAccent(`${config.accentColor} ${config.style}`);
  const fontFamily = config.font === "serif"
    ? '"DM Serif Display", Georgia, serif'
    : config.font === "system"
      ? "system-ui, -apple-system, Segoe UI, sans-serif"
      : '"DM Sans", system-ui, -apple-system, Segoe UI, sans-serif';
  const cornerRadius = config.cornerRadius ?? 16;
  const previewStyle: CSSProperties & Record<`--${string}`, string> = {
    ...accent.style,
    "--font-sans": fontFamily,
    "--font-serif": fontFamily,
    "--radius-sm": `${Math.max(3, cornerRadius * 0.55)}px`,
    "--radius-md": `${cornerRadius}px`,
    "--radius-lg": `${cornerRadius * 1.4}px`,
  };
  const location = cleanContact(business.location);
  const visibleOfferings = offerings.filter((item) => item.isVisible !== false);
  const visibleProjects = projects.filter((item) => item.isVisible !== false);
  const visibleTestimonials = testimonials.filter((item) => item.isVisible !== false);
  const rating = visibleTestimonials.length
    ? visibleTestimonials.reduce((sum, item) => sum + item.rating, 0) / visibleTestimonials.length
    : null;
  const facts = getAboutFacts({
    business,
    location,
    offeringCount: visibleOfferings.length,
    projectCount: visibleProjects.length,
    avgRating: rating,
    testimonialCount: visibleTestimonials.length,
  });
  const navMap: Partial<Record<WebsiteSectionId, NavItem["id"]>> = {
    hero: undefined,
    about: "about",
    offerings: "products",
    portfolio: "portfolio",
    testimonials: "testimonials",
    contact: "contact",
  };
  const navItems: NavItem[] = config.sections.flatMap((item) => {
    const id = navMap[item.id];
    return item.enabled && id
      ? [{
          id,
          label: item.id === "offerings"
            ? "Products"
            : item.id === "testimonials"
              ? "Reviews"
              : SECTION_LABELS[item.id],
        }]
      : [];
  });

  const renderSection = (section: WebsiteSection): ReactNode => {
    if (!section.enabled) return null;
    switch (section.id) {
      case "hero":
        return (
          <PublicHero
            business={business}
            location={location}
            hasProducts={visibleOfferings.length > 0 && Boolean(config.sections.find((item) => item.id === "offerings")?.enabled)}
            hasProjects={visibleProjects.length > 0 && Boolean(config.sections.find((item) => item.id === "portfolio")?.enabled)}
            avgRating={rating}
            testimonialCount={visibleTestimonials.length}
          />
        );
      case "about":
        return <AboutSection business={business} facts={facts} />;
      case "offerings":
        return <ProductsSection businessName={business.name} items={visibleOfferings} onEnquire={onEnquire} />;
      case "portfolio":
        return <GallerySection businessName={business.name} projects={visibleProjects} />;
      case "testimonials":
        return <TestimonialsSection items={visibleTestimonials} />;
      case "contact":
        return <ContactPreview business={business} enquiryAbout={enquiryAbout} />;
    }
  };

  return (
    <div className="pp website-builder-public-page" data-preset={accent.preset} style={previewStyle}>
      <PublicNavbar name={business.name || "Your business"} logoUrl={business.logoUrl ?? ""} items={navItems} />
      <main id="pp-main" tabIndex={-1}>
        {config.sections.map((section) => (
          <div
            key={section.id}
            className={`website-builder-preview-section${designMode ? " is-selectable" : ""}${selectedSection === section.id ? " is-selected" : ""}`}
            data-section-id={section.id}
            onClick={(event) => {
              if (!designMode) return;
              event.preventDefault();
              event.stopPropagation();
              onSelect(section.id);
            }}
          >
            {renderSection(section)}
          </div>
        ))}
      </main>
      <PublicFooter business={business} />
    </div>
  );
}

export function WebsiteBuilder() {
  const { data, setData, userEmail, userId, businessStatus, notify } = useProofly();
  const ownerId = ownerKey(userId, userEmail);
  const [tab, setTab] = useState<WebsiteTab>("sections");
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [previewClosed, setPreviewClosed] = useState(false);
  const [previewMinimized, setPreviewMinimized] = useState(false);
  const [previewZoomed, setPreviewZoomed] = useState(false);
  const [selectedSection, setSelectedSection] = useState<WebsiteSectionId>("hero");
  const [selectedPage, setSelectedPage] = useState<WebsiteSectionId>("hero");
  const [draggedSectionId, setDraggedSectionId] = useState<WebsiteSectionId | null>(null);
  const [businessDraft, setBusinessDraft] = useState<Business>(data.business);
  const [config, setConfig] = useState<WebsiteConfig>(() =>
    createWebsiteConfig(data.business, data.offerings, data.projects, data.testimonials),
  );
  const [versions, setVersions] = useState<WebsiteVersion[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [contentLoadedBusinessId, setContentLoadedBusinessId] = useState<number | null>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState("");
  const [contentReloadCount, setContentReloadCount] = useState(0);
  const [storageError, setStorageError] = useState("");
  const [activeAction, setActiveAction] = useState<"save" | "publish" | null>(null);
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [enquiryAbout, setEnquiryAbout] = useState("");
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "I can update your structured website draft. Ask for a style, section, headline, or business detail change.",
    },
  ]);
  const [undoStack, setUndoStack] = useState<DraftSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<DraftSnapshot[]>([]);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const businessId = data.business.id;
    if (!businessId) {
      setContentLoadedBusinessId(null);
      setContentLoading(false);
      setContentError("");
      return;
    }
    let active = true;
    setContentLoading(true);
    setContentError("");

    const load = async () => {
      const id = encodeURIComponent(String(businessId));
      const [portfolioResult, productsResult, servicesResult, testimonialsResult] =
        await Promise.allSettled([
          api.get(`/portfolio?business_id=${id}`),
          api.get(`/products?business_id=${id}`),
          api.get(`/services/business/${id}`),
          api.get(`/testimonials?business_id=${id}`),
        ]);
      const errors: string[] = [];
      const readRequired = <T,>(
        result: CollectionResult,
        guard: (value: unknown) => value is T,
        label: string,
      ): T[] => {
        try {
          return requireRecords(result, guard, label, businessId);
        } catch (error) {
          errors.push(error instanceof Error ? error.message : `Unable to load ${label}.`);
          return [];
        }
      };
      const portfolio = readRequired<PublicPortfolioRecord>(
        portfolioResult, isPublicPortfolioRecord, "portfolio",
      );
      const products = readRequired<PublicProductRecord>(
        productsResult, isPublicProductRecord, "products",
      );
      const testimonials = readRequired<PublicTestimonialRecord>(
        testimonialsResult, isPublicTestimonialRecord, "testimonials",
      );
      let services: PublicServiceRecord[] = [];
      if (servicesResult.status === "fulfilled") {
        services = readRequired<PublicServiceRecord>(
          servicesResult, isPublicServiceRecord, "services",
        );
      } else {
        errors.push(servicesResult.reason instanceof Error
          ? servicesResult.reason.message
          : "Unable to load services.");
      }

      const businessRecord = buildPublicBusiness(data.business);
      if (!businessRecord) throw new Error("The business ID is missing.");
      const response: PublicPageResponse = {
        business: businessRecord,
        portfolio,
        products,
        services,
        testimonials,
      };
      if (!isPublicPageResponse(response)) {
        throw new Error("The website content response was incomplete or invalid.");
      }
      const page = toPublicPageContent(response);
      if (!active) return;
      setData((current) => ({
        ...current,
        offerings: page.offerings,
        projects: page.projects,
        testimonials: page.testimonials,
      }));
      setContentError(errors.join(" "));
    };

    void load()
      .catch((error: unknown) => {
        if (active) setContentError(error instanceof Error ? error.message : "Unable to load business website data.");
      })
      .finally(() => {
        if (active) {
          setContentLoading(false);
          setContentLoadedBusinessId(businessId);
        }
      });
    return () => { active = false; };
  }, [contentReloadCount, data.business.id, setData]);

  useEffect(() => {
    if (initialized || businessStatus === "loading") return;
    if (data.business.id && contentLoadedBusinessId !== data.business.id) return;
    if (contentLoading) return;
    const fallback = createWebsiteConfig(
      data.business,
      data.offerings,
      data.projects,
      data.testimonials,
    );
    const loaded = loadWebsiteDraft(ownerId, fallback);
    setBusinessDraft(data.business);
    setConfig(loaded.config);
    setVersions(loaded.versions);
    setStorageError(loaded.error);
    setInitialized(true);
  }, [
    businessStatus,
    contentLoadedBusinessId,
    contentLoading,
    data.business,
    data.offerings,
    data.projects,
    data.testimonials,
    initialized,
    ownerId,
  ]);

  useEffect(() => {
    if (!initialized || storageError) return;
    try {
      saveWebsiteDraft(ownerId, config, versions);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Could not save your website draft locally.");
    }
  }, [config, initialized, ownerId, storageError, versions]);

  const applyDraft = useCallback((next: DraftSnapshot) => {
    setUndoStack((current) => [...current.slice(-29), { business: businessDraft, config }]);
    setRedoStack([]);
    setBusinessDraft(next.business);
    setConfig(next.config);
    setStorageError("");
  }, [businessDraft, config]);

  const activeOfferings = data.offerings;
  const publicUrl = getPublicProfileUrl(businessDraft.slug);
  const hasBusiness = typeof businessDraft.id === "number";
  const currentSnapshot = { business: businessDraft, config };

  const reorderSection = (sourceId: WebsiteSectionId, targetId: WebsiteSectionId) => {
    const sourceIndex = config.sections.findIndex((section) => section.id === sourceId);
    const targetIndex = config.sections.findIndex((section) => section.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;
    const sections = [...config.sections];
    const [moved] = sections.splice(sourceIndex, 1);
    sections.splice(targetIndex, 0, moved);
    applyDraft({ business: businessDraft, config: { ...config, sections } });
  };

  const addNextSection = () => {
    const nextSection = config.sections.find((section) => !section.enabled);
    if (nextSection) updateSection(nextSection.id, true);
  };

  const scrollToSection = (id: WebsiteSectionId) => {
    setSelectedPage(id);
    setSelectedSection(id);
    previewRef.current
      ?.querySelector<HTMLElement>(`[data-section-id="${id}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updateBusiness = (
    key: "name" | "bio" | "category" | "location" | "email" | "phone" | "coverImage" | "logoUrl",
    value: string,
  ) => {
    applyDraft({
      business: { ...businessDraft, [key]: value },
      config: key === "name"
        ? { ...config, seoTitle: config.seoTitle === businessDraft.name ? value : config.seoTitle }
        : key === "bio"
          ? { ...config, seoDescription: config.seoDescription === businessDraft.bio ? value.slice(0, 160) : config.seoDescription }
          : config,
    });
  };

  const updateConfig = (patch: Partial<WebsiteConfig>) => {
    applyDraft({ business: businessDraft, config: { ...config, ...patch } });
  };

  const updateSection = (id: WebsiteSectionId, enabled: boolean) => {
    updateConfig({
      sections: config.sections.map((section) =>
        section.id === id ? { ...section, enabled } : section,
      ),
    });
  };

  const undo = () => {
    const previous = undoStack[undoStack.length - 1];
    if (!previous) return;
    setUndoStack((current) => current.slice(0, -1));
    setRedoStack((current) => [...current, currentSnapshot]);
    setBusinessDraft(previous.business);
    setConfig(previous.config);
  };

  const redo = () => {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    setRedoStack((current) => current.slice(0, -1));
    setUndoStack((current) => [...current, currentSnapshot]);
    setBusinessDraft(next.business);
    setConfig(next.config);
  };

  const saveOrPublish = async (publish: boolean) => {
    if (!hasBusiness) {
      notify("Create your business profile before saving or publishing a website.", "error");
      return;
    }
    setActiveAction(publish ? "publish" : "save");
    const candidate: Business = {
      ...businessDraft,
      theme: `${config.accentColor} ${config.style}`,
      isPublished: publish || businessDraft.isPublished,
    };
    try {
      const response = unwrapBusinessApiProfile(
        await api.put(`/business/${candidate.id}`, toBusinessPayload(candidate, true)),
      );
      if (!isBusinessApiProfile(response)) {
        throw new Error("The business profile response was incomplete or invalid.");
      }
      const savedBusiness = toBusinessDraft(response);
      if (publish && !savedBusiness.isPublished) {
        throw new Error("The server did not confirm that the website was published.");
      }
      setData((current) => ({ ...current, business: savedBusiness }));
      setBusinessDraft(savedBusiness);
      const version = makeVersion(config, savedBusiness, publish ? "Published website" : "Saved website");
      setVersions((current) => [version, ...current].slice(0, 20));
      setStorageError("");
      notify(
        publish
          ? `Business page published: ${getPublicProfileUrl(savedBusiness.slug)}`
          : "Business profile and brand palette saved. Other layout settings remain in this browser draft.",
        "success",
      );
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save the website.", "error");
    } finally {
      setActiveAction(null);
    }
  };

  const uploadBusinessImage = async (file: File, field: "coverImage" | "logoUrl") => {
    if (!file.type.startsWith("image/")) {
      notify("Choose an image file.", "error");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      notify("Choose an image smaller than 8 MB.", "error");
      return;
    }
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await api.post("/uploads/image", formData);
      if (typeof response !== "object" || response === null) {
        throw new Error("The image upload response was invalid.");
      }
      const imageUrl = (response as Record<string, unknown>).image_url;
      if (typeof imageUrl !== "string" || !/^https?:\/\//i.test(imageUrl)) {
        throw new Error("The image upload response did not include a valid image URL.");
      }
      updateBusiness(field, imageUrl);
      notify("Image uploaded. Save the website to apply it.", "success");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Image upload failed.", "error");
    }
  };

  const saveVersion = () => {
    const version = makeVersion(config, businessDraft, "Manual save");
    setVersions((current) => [version, ...current].slice(0, 20));
    setStorageError("");
    notify("Website version saved.", "success");
  };

  const restoreVersion = (version: WebsiteVersion) => {
    applyDraft({ business: version.business, config: version.config });
    notify("Version restored to the editor. Save to publish these changes.", "success");
  };

  const handleAssistant = (prompt: string) => {
    setAssistantBusy(true);
    const lower = prompt.toLowerCase();
    let nextBusiness = businessDraft;
    let nextConfig = config;
    let result = "";
    const colorNames: Record<string, string> = {
      blue: "#2876a8",
      green: "#2f765c",
      forest: "#2f765c",
      purple: "#6c5ce7",
      violet: "#6c5ce7",
      rose: "#ba5575",
      pink: "#ba5575",
      orange: "#a76b21",
      amber: "#a76b21",
    };
    const color = Object.entries(colorNames).find(([name]) => lower.includes(name));
    const titleMatch = prompt.match(/(?:headline|title|business name)\s+(?:to|as)\s+["“]?(.+?)["”]?$/i);
    const bioMatch = prompt.match(/(?:description|subtitle|about text|bio)\s+(?:to|as)\s+["“]?(.+?)["”]?$/i);
    const sectionNames: Array<[RegExp, WebsiteSectionId]> = [
      [/\b(hero|banner)\b/, "hero"],
      [/\babout\b/, "about"],
      [/\b(products?|services?|offerings?)\b/, "offerings"],
      [/\b(portfolio|gallery|work)\b/, "portfolio"],
      [/\b(testimonials?|reviews?)\b/, "testimonials"],
      [/\b(contact|enquiries?)\b/, "contact"],
    ];

    if (titleMatch?.[1]) {
      nextBusiness = { ...nextBusiness, name: titleMatch[1].replace(/["”]$/, "").trim() };
      result = "Updated the website headline.";
    }
    if (bioMatch?.[1]) {
      nextBusiness = { ...nextBusiness, bio: bioMatch[1].replace(/["”]$/, "").trim() };
      result = "Updated the business description.";
    }
    if (color) {
      nextConfig = { ...nextConfig, accentColor: color[1] };
      result = `Changed the brand color to ${color[0]}.`;
    }
    if (/\bminimal\b/.test(lower)) {
      nextConfig = { ...nextConfig, style: "minimal" };
      result = "Applied a minimal visual style.";
    } else if (/\bbold\b/.test(lower)) {
      nextConfig = { ...nextConfig, style: "bold" };
      result = "Applied a bold visual style.";
    } else if (/\bgradient\b/.test(lower)) {
      nextConfig = { ...nextConfig, style: "soft-gradient" };
      result = "Applied a soft gradient visual style.";
    }
    if (/\bserif\b/.test(lower)) {
      nextConfig = { ...nextConfig, font: "serif" };
      result = "Changed the website font to a serif style.";
    } else if (/\bsans\b|\bsimple font\b/.test(lower)) {
      nextConfig = { ...nextConfig, font: "sans" };
      result = "Changed the website font to a clean sans-serif style.";
    }
    const section = sectionNames.find(([pattern]) => pattern.test(lower));
    if (section && /\b(hide|remove|disable)\b/.test(lower)) {
      nextConfig = {
        ...nextConfig,
        sections: nextConfig.sections.map((item) =>
          item.id === section[1] ? { ...item, enabled: false } : item,
        ),
      };
      result = `Hid the ${SECTION_LABELS[section[1]]} section.`;
    } else if (section && /\b(show|add|enable)\b/.test(lower)) {
      nextConfig = {
        ...nextConfig,
        sections: nextConfig.sections.map((item) =>
          item.id === section[1] ? { ...item, enabled: true } : item,
        ),
      };
      result = `Added the ${SECTION_LABELS[section[1]]} section.`;
    }
    if (/\b(generate|create|build)\b/.test(lower) && !result) {
      nextConfig = generateWebsiteConfig(
        businessDraft,
        activeOfferings,
        data.projects,
        data.testimonials,
      );
      result = `Generated a ${businessDraft.category || "small business"} website using your profile, ${activeOfferings.length} products/services, ${data.projects.length} portfolio items, and ${data.testimonials.length} testimonials.`;
    }
    if (!result) {
      result = "I couldn't map that request to a website setting. Try asking for a headline, color, font, visual style, or section change.";
    } else {
      applyDraft({ business: nextBusiness, config: nextConfig });
    }
    setAssistantMessages((current) => [
      ...current,
      { id: `u-${Date.now()}`, role: "user", text: prompt },
      { id: `a-${Date.now()}`, role: "assistant", text: result },
    ]);
    setAssistantBusy(false);
  };

  const generateFromBusiness = () => {
    const generated = generateWebsiteConfig(
      businessDraft,
      data.offerings,
      data.projects,
      data.testimonials,
    );
    applyDraft({ business: businessDraft, config: generated });
    setAssistantMessages((current) => [
      ...current,
      {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: `Generated a ${businessDraft.category || "small business"} website using your profile, ${data.offerings.length} products/services, ${data.projects.length} portfolio items, and ${data.testimonials.length} testimonials.`,
      },
    ]);
  };

  const currentProfileBusiness = useMemo(
    () => ({ ...businessDraft, theme: config.accentColor }),
    [businessDraft, config.accentColor],
  );

  if (businessStatus === "loading" || !initialized || contentLoading) {
    return <WebsiteBuilderSkeleton />;
  }

  return (
    <div className="website-builder">
      <header className="website-builder-topbar">
        <div className="website-builder-topbar-brand">
          <Link to="/app" className="website-builder-back" aria-label="Back to dashboard" title="Back to dashboard">
            <ArrowLeft size={16} />
          </Link>
          <span className="website-builder-topbar-divider" />
          <span className="website-builder-site-name">{businessDraft.name || "Your business website"}</span>
          <span className={`website-builder-status${businessDraft.isPublished ? " is-live" : ""}`}>
            {businessDraft.isPublished ? "Live" : "Draft"}
          </span>
        </div>
        <div className="website-builder-device-picker" role="group" aria-label="Preview device">
          {([
            ["desktop", Monitor, "Desktop"],
            ["tablet", Tablet, "Tablet"],
            ["mobile", Smartphone, "Mobile"],
          ] as const).map(([id, Icon, label]) => (
            <button key={id} type="button" className={device === id ? "is-active" : ""} aria-label={`${label} preview`} aria-pressed={device === id} title={label} onClick={() => setDevice(id)}>
              <Icon size={15} />
            </button>
          ))}
        </div>
        <div className="website-builder-topbar-actions">
          <ThemeToggle className="website-builder-theme-toggle" />
          <button type="button" className="website-builder-topbar-icon" onClick={undo} disabled={!undoStack.length} aria-label="Undo" title="Undo">
            <Undo2 size={15} />
          </button>
          <button type="button" className="website-builder-topbar-icon" onClick={redo} disabled={!redoStack.length} aria-label="Redo" title="Redo">
            <Redo2 size={15} />
          </button>
          <span className="website-builder-save-state" role="status">
            {storageError ? <span className="is-error" title={storageError}>Not saved</span> : <><Check size={13} /> Saved</>}
          </span>
          {publicUrl && businessDraft.isPublished ? (
            <a className="website-builder-preview-link" href={publicUrl} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> Preview
            </a>
          ) : (
            <button
              type="button"
              className="website-builder-preview-link"
              title="Scroll to the website preview"
              onClick={() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              <ExternalLink size={14} /> Preview
            </button>
          )}
          <Button className="website-builder-publish-button" variant="accent" size="sm" disabled={!hasBusiness || activeAction !== null} onClick={() => void saveOrPublish(true)}>
            {activeAction === "publish" ? <LoaderCircle size={14} className="website-builder-spin" /> : <Globe size={14} />}
            {businessDraft.isPublished ? "Publish changes" : "Publish"}
          </Button>
        </div>
      </header>

      {(contentError || storageError || businessStatus === "error" || !hasBusiness) && (
        <div className="website-builder-alerts">
        {!hasBusiness && (
          <div className="website-builder-alert" role="status">
            <span>Create a business profile before you can save or publish this website.</span>
            <Link to="/app/business">Set up business profile <ArrowLeft size={14} /></Link>
          </div>
        )}
        {contentError && (
          <div className="website-builder-alert is-warning" role="alert">
            <span>{contentError}</span>
            <button type="button" onClick={() => setContentReloadCount((count) => count + 1)}>Retry business data</button>
          </div>
        )}
        {storageError && <div className="website-builder-alert is-warning" role="alert">Draft storage: {storageError}</div>}
        {businessStatus === "error" && (
          <div className="website-builder-alert is-warning" role="alert">
            Your business profile could not be loaded. <Link to="/app/business">Open business profile settings</Link>
          </div>
        )}
        </div>
      )}

      <div className={`website-builder-workspace${previewZoomed ? " is-preview-zoomed" : ""}`}>
        <aside className="website-builder-inspector" aria-label="Website editor">
          <nav className="website-builder-inspector-tabs" aria-label="Editor panels">
            {PANEL_TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" className={tab === id ? "is-active" : ""} onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined}>
                <Icon size={14} /><span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="website-builder-inspector-content">
            {tab === "sections" && (
              <section className="website-builder-sections-panel">
                <p className="website-builder-panel-label">Home page</p>
                <ul className="website-builder-section-list">
                  {config.sections.map((section) => (
                    <li
                      key={section.id}
                      className={`website-builder-section-item${section.enabled ? "" : " is-hidden"}${draggedSectionId === section.id ? " is-dragging" : ""}`}
                      draggable
                      onDragStart={(event) => {
                        setDraggedSectionId(section.id);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", section.id);
                      }}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        const sourceId = draggedSectionId ?? event.dataTransfer.getData("text/plain") as WebsiteSectionId;
                        if (sourceId) reorderSection(sourceId, section.id);
                        setDraggedSectionId(null);
                      }}
                      onDragEnd={() => setDraggedSectionId(null)}
                    >
                      <GripVertical size={14} className="website-builder-drag-handle" aria-hidden="true" />
                      <button
                        type="button"
                        className="website-builder-section-name"
                        onClick={() => {
                          setSelectedSection(section.id);
                          setTab("design");
                        }}
                      >
                        {SECTION_LABELS[section.id]}
                      </button>
                      <button
                        type="button"
                        className="website-builder-visibility-button"
                        onClick={() => updateSection(section.id, !section.enabled)}
                        aria-label={`${section.enabled ? "Hide" : "Show"} ${SECTION_LABELS[section.id]} section`}
                        title={section.enabled ? "Hide section" : "Show section"}
                      >
                        {section.enabled ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="website-builder-add-section"
                  onClick={addNextSection}
                  disabled={config.sections.every((section) => section.enabled)}
                >
                  <Plus size={14} /> Add section
                </button>
                <p className="website-builder-panel-hint">Drag to reorder · Use the eye to show or hide a section.</p>
              </section>
            )}

            {tab === "pages" && (
              <section className="website-builder-pages-panel">
                <p className="website-builder-panel-label">Pages</p>
                {([
                  ["hero", "Home"],
                  ["offerings", "Products & services"],
                  ["contact", "Contact"],
                ] as const).map(([id, label]) => {
                  const enabled = config.sections.some((section) => section.id === id && section.enabled);
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`website-builder-page-link${selectedPage === id ? " is-active" : ""}`}
                      disabled={!enabled}
                      title={enabled ? `Jump to ${label}` : "Enable this section in Sections first"}
                      onClick={() => scrollToSection(id)}
                    >
                      <LayoutTemplate size={14} /> <span>{label}</span>
                      <span className="website-builder-page-link-count">
                        {id === "offerings" ? data.offerings.length : ""}
                      </span>
                    </button>
                  );
                })}
                <p className="website-builder-panel-hint">These links jump to sections on your single-page business website.</p>
              </section>
            )}

            {tab === "design" && (
              <section className="website-builder-design-panel">
                <p className="website-builder-panel-label">Design</p>
                <label className="website-builder-field">
                  <span>Accent colour</span>
                  <div className="website-builder-colour-options">
                    {["#6c5ce7", "#2f765c", "#a76b21", "#ba5575", "#2876a8"].map((color) => (
                      <button
                        key={color}
                        type="button"
                        style={{ backgroundColor: color }}
                        className={config.accentColor.toLowerCase() === color ? "is-active" : ""}
                        aria-label={`Set accent colour to ${color}`}
                        title={color}
                        onClick={() => updateConfig({ accentColor: color })}
                      />
                    ))}
                    <label className="website-builder-custom-colour" title="Choose a custom accent colour">
                      <input type="color" value={config.accentColor} aria-label="Custom accent colour" onChange={(event) => updateConfig({ accentColor: event.target.value })} />
                      <span>+</span>
                    </label>
                  </div>
                </label>
                <label className="website-builder-field">
                  <span>Visual style</span>
                  <select value={config.style} onChange={(event) => updateConfig({ style: event.target.value as WebsiteConfig["style"] })}>
                    <option value="minimal">Minimal</option>
                    <option value="soft-gradient">Soft gradient</option>
                    <option value="bold">Bold</option>
                  </select>
                </label>
                <label className="website-builder-field">
                  <span>Typeface</span>
                  <select value={config.font} onChange={(event) => updateConfig({ font: event.target.value as WebsiteConfig["font"] })}>
                    <option value="sans">Sans serif</option>
                    <option value="serif">Serif</option>
                    <option value="system">System</option>
                  </select>
                </label>
                <label className="website-builder-field">
                  <span className="website-builder-range-label">Corner radius <output>{config.cornerRadius ?? 16}px</output></span>
                  <input
                    className="website-builder-range"
                    type="range"
                    min="0"
                    max="32"
                    step="1"
                    value={config.cornerRadius ?? 16}
                    onChange={(event) => updateConfig({ cornerRadius: Number(event.target.value) })}
                  />
                </label>
                <label className="website-builder-field">
                  <span>Business name / hero headline</span>
                  <input value={businessDraft.name} onChange={(event) => updateBusiness("name", event.target.value)} />
                </label>
                <label className="website-builder-field">
                  <span>Business description</span>
                  <textarea value={businessDraft.bio} rows={3} onChange={(event) => updateBusiness("bio", event.target.value)} />
                </label>
                <label className="website-builder-field">
                  <span>Business category / industry</span>
                  <input value={businessDraft.category} onChange={(event) => updateBusiness("category", event.target.value)} />
                </label>
                <label className="website-builder-field">
                  <span>Edit section</span>
                  <select value={selectedSection} onChange={(event) => setSelectedSection(event.target.value as WebsiteSectionId)}>
                    {config.sections.map((section) => <option key={section.id} value={section.id}>{SECTION_LABELS[section.id]}</option>)}
                  </select>
                </label>
                {selectedSection === "hero" && (
                  <div className="website-builder-image-controls">
                    <label className="website-builder-field"><span>Cover image URL</span><input value={businessDraft.coverImage} onChange={(event) => updateBusiness("coverImage", event.target.value)} placeholder="https://…" /></label>
                    <label className="website-builder-upload">
                      <Upload size={14} /> Upload cover image
                      <input type="file" accept="image/*" onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadBusinessImage(file, "coverImage");
                        event.currentTarget.value = "";
                      }} />
                    </label>
                    <label className="website-builder-field"><span>Logo image URL</span><input value={businessDraft.logoUrl ?? ""} onChange={(event) => updateBusiness("logoUrl", event.target.value)} placeholder="https://…" /></label>
                    <label className="website-builder-upload">
                      <Image size={14} /> Upload logo
                      <input type="file" accept="image/*" onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadBusinessImage(file, "logoUrl");
                        event.currentTarget.value = "";
                      }} />
                    </label>
                  </div>
                )}
                {selectedSection === "contact" && (
                  <div className="website-builder-image-controls">
                    <label className="website-builder-field"><span>Email</span><input type="email" value={businessDraft.email} onChange={(event) => updateBusiness("email", event.target.value)} /></label>
                    <label className="website-builder-field"><span>Phone</span><input value={businessDraft.phone} onChange={(event) => updateBusiness("phone", event.target.value)} /></label>
                    <label className="website-builder-field"><span>Location</span><input value={businessDraft.location} onChange={(event) => updateBusiness("location", event.target.value)} /></label>
                  </div>
                )}
                <div className="website-builder-content-managers">
                  <span>Manage products, services, portfolio, and testimonials from your workspace.</span>
                  <div>
                    <Link to="/app/offerings">Products & services</Link>
                    <Link to="/app/portfolio">Portfolio</Link>
                    <Link to="/app/testimonials">Testimonials</Link>
                  </div>
                </div>
                <Button variant="accent" size="sm" onClick={() => void saveOrPublish(false)} disabled={!hasBusiness || activeAction !== null}>
                  {activeAction === "save" ? <LoaderCircle size={14} className="website-builder-spin" /> : <Save size={14} />} Save
                </Button>
              </section>
            )}

            {tab === "history" && (
              <section className="website-builder-history-panel">
                <div className="website-builder-panel-heading">
                  <p className="website-builder-panel-label">Version history</p>
                  <Button variant="outline" size="sm" onClick={saveVersion}><Save size={14} /> Save version</Button>
                </div>
                {versions.length === 0 ? (
                  <div className="website-builder-empty-history"><Clock3 size={22} /><strong>No saved versions yet</strong><span>Save or publish to create your first checkpoint.</span></div>
                ) : versions.map((version) => (
                  <article key={version.id} className="website-builder-version">
                    <div className="website-builder-version-icon"><History size={16} /></div>
                    <div><strong>{version.label}</strong><span>{formatTime(version.createdAt)} · {version.business.name || "Untitled business"}</span></div>
                    <Button size="sm" variant="outline" onClick={() => restoreVersion(version)}>Restore</Button>
                  </article>
                ))}
              </section>
            )}

            {tab === "settings" && (
              <section className="website-builder-settings">
                <p className="website-builder-panel-label">Settings</p>
                <article className="website-builder-settings-card">
                  <h3><Globe size={17} /> Public website</h3>
                  <p>{businessDraft.isPublished ? "Your business page is published." : "Publish to make your business page available to visitors."}</p>
                  {publicUrl ? <a href={publicUrl} target="_blank" rel="noreferrer">{publicUrl}</a> : <span className="website-builder-muted">Add a business username to create your public URL.</span>}
                  <div className="website-builder-settings-actions">
                    <Button variant="accent" size="sm" disabled={!hasBusiness || activeAction !== null} onClick={() => void saveOrPublish(true)}>
                      <Globe size={14} /> {businessDraft.isPublished ? "Publish changes" : "Publish website"}
                    </Button>
                    <Link to="/app/business">Edit business profile</Link>
                  </div>
                  <p className="website-builder-backend-note">Publishing updates the existing business profile and brand palette. Section order, visibility, and font preferences remain in this browser draft because the current API does not store website configuration.</p>
                </article>
                <article className="website-builder-settings-card">
                  <h3><Globe size={17} /> Custom domain</h3>
                  <label className="website-builder-field">
                    <span>Preferred domain</span>
                    <input value={config.customDomain} onChange={(event) => updateConfig({ customDomain: event.target.value })} placeholder="www.yourbusiness.com" />
                  </label>
                  <p className="website-builder-backend-note">Domain connection and DNS management are not available in the current backend. This preference is saved locally and does not connect or redirect a domain.</p>
                </article>
                <article className="website-builder-settings-card">
                  <h3><Sparkles size={17} /> Search engine preview</h3>
                  <label className="website-builder-field">
                    <span>Page title</span>
                    <input value={config.seoTitle} maxLength={70} onChange={(event) => updateConfig({ seoTitle: event.target.value })} />
                  </label>
                  <label className="website-builder-field">
                    <span>Meta description</span>
                    <textarea value={config.seoDescription} maxLength={160} rows={3} onChange={(event) => updateConfig({ seoDescription: event.target.value })} />
                  </label>
                  <div className="website-builder-search-result">
                    <strong>{config.seoTitle || businessDraft.name || "Your business"}</strong>
                    <span>{publicUrl || "https://prooflynk.app/p/your-business"}</span>
                    <p>{config.seoDescription || "Add a short description of your business website."}</p>
                  </div>
                  <p className="website-builder-backend-note">Custom SEO metadata is stored in this browser draft. The current business API publishes the existing profile fields only, so these values are preview-only until backend support is added.</p>
                </article>
                <div className="website-builder-settings-footer">
                  <Button variant="outline" onClick={() => void saveOrPublish(false)} disabled={!hasBusiness || activeAction !== null}><Save size={14} /> Save profile and design</Button>
                  {storageError && <span role="alert">{storageError}</span>}
                </div>
              </section>
            )}
          </div>

          <div className="website-builder-inspector-footer">
            <div className="website-builder-inspector-tools">
              <button type="button" className={tab === "history" ? "is-active" : ""} onClick={() => setTab("history")}>
                <History size={13} /> History
              </button>
              <button type="button" className={tab === "settings" ? "is-active" : ""} onClick={() => setTab("settings")}>
                <Settings2 size={13} /> Settings
              </button>
            </div>
            {publicUrl && businessDraft.isPublished ? (
              <a href={publicUrl} target="_blank" rel="noreferrer"><Globe size={13} /> {publicUrl.replace(/^https?:\/\//, "")}</a>
            ) : (
              <span><Globe size={13} /> {publicUrl ? "Publish to activate your public URL" : "Add a business username to set a URL"}</span>
            )}
          </div>
        </aside>

        <main ref={previewRef} className="website-builder-canvas" aria-label="Website preview canvas">
          {previewClosed ? (
            <div className="website-builder-preview-closed">
              <p>Website preview is closed.</p>
              <button type="button" onClick={() => setPreviewClosed(false)}>Reopen preview</button>
            </div>
          ) : (
            <div className={`website-builder-canvas-device is-${device}${previewMinimized ? " is-minimized" : ""}`}>
              <div className="website-builder-browser-bar">
                <div className="website-builder-browser-controls">
                  <button
                    type="button"
                    className="website-builder-browser-control is-close"
                    aria-label="Close preview"
                    title="Close preview"
                    onClick={() => {
                      setPreviewClosed(true);
                      setPreviewMinimized(false);
                      setPreviewZoomed(false);
                    }}
                  />
                  <button
                    type="button"
                    className="website-builder-browser-control is-minimize"
                    aria-label={previewMinimized ? "Restore preview" : "Minimize preview"}
                    title={previewMinimized ? "Restore preview" : "Minimize preview"}
                    aria-pressed={previewMinimized}
                    onClick={() => setPreviewMinimized((minimized) => !minimized)}
                  />
                  <button
                    type="button"
                    className="website-builder-browser-control is-zoom"
                    aria-label={previewZoomed ? "Exit full screen preview" : "Expand preview"}
                    title={previewZoomed ? "Exit full screen preview" : "Expand preview"}
                    aria-pressed={previewZoomed}
                    onClick={() => setPreviewZoomed((zoomed) => !zoomed)}
                  />
                </div>
                <div className="website-builder-browser-address"><Globe size={11} /> {publicUrl?.replace(/^https?:\/\//, "") || "your-business.prooflynk.app"}</div>
              </div>
              {!previewMinimized && (
                <div className="website-builder-preview-content">
                  <WebsitePreview
                    business={currentProfileBusiness}
                    offerings={data.offerings}
                    projects={data.projects}
                    testimonials={data.testimonials}
                    config={config}
                    designMode={tab === "design"}
                    selectedSection={selectedSection}
                    enquiryAbout={enquiryAbout}
                    onSelect={(id) => {
                      setSelectedSection(id);
                      setTab("design");
                    }}
                    onEnquire={(title) => {
                      setEnquiryAbout(title);
                      scrollToSection("contact");
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </main>

        <AssistantPanel
          messages={assistantMessages}
          onSend={handleAssistant}
          onGenerate={generateFromBusiness}
          onUndo={undo}
          canUndo={undoStack.length > 0}
          busy={assistantBusy}
        />
      </div>
    </div>
  );
}

