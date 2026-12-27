import {
  Building2,
  BriefcaseBusiness,
  Camera,
  ExternalLink,
  Eye,
  ChevronDown,
  Link2,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, api } from "../../api";
import { useProofly } from "../../hooks/use-proofly";
import {
  isBusinessApiProfile,
  readBusinessList,
  toBusinessDraft,
  toBusinessPayload,
  unwrapBusinessApiProfile,
  type BusinessApiProfile,
} from "../../lib/business-profile";
import { getPublicProfileUrl } from "../../lib/public-profile";
import type { Business } from "../../types";
import {
  BUSINESS_CATEGORIES,
  THEME_OPTIONS,
  createEmptyManagedBusiness,
  formatPageViews,
  slugifyBusinessName,
  type ManagedBusiness,
} from "../../lib/managed-business";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Skeleton } from "../ui/skeleton";
import { Textarea } from "../ui/textarea";

type EditorTab = "details" | "contact" | "social" | "advanced";
type StatusFilter = "all" | "published" | "draft";

type NewBusinessForm = {
  name: string;
  category: string;
  bio: string;
  logoUrl: string;
  email: string;
  phone: string;
  location: string;
  slug: string;
};

const HEADLINE_MAX = 90;

const EMPTY_NEW_BUSINESS: NewBusinessForm = {
  name: "",
  category: BUSINESS_CATEGORIES[0],
  bio: "",
  logoUrl: "",
  email: "",
  phone: "",
  location: "",
  slug: "",
};

function categoryIcon(category: string) {
  const normalized = category.toLowerCase();
  if (normalized.includes("photo")) return Camera;
  if (normalized.includes("food") || normalized.includes("restaurant")) return UtensilsCrossed;
  if (normalized.includes("retail") || normalized.includes("shop") || normalized.includes("ecommerce")) {
    return BriefcaseBusiness;
  }
  return Building2;
}

function Field({
  label,
  children,
  className = "",
  hint,
}: {
  label: string;
  children: ReactNode;
  className?: string;
  hint?: ReactNode;
}) {
  return (
    <label className={`form-field ${className}`}>
      <span>{label}</span>
      {children}
      {hint}
    </label>
  );
}

function StatusBadge({ published }: { published: boolean }) {
  return (
    <span className={`publish-badge${published ? "" : " is-draft"}`}>
      <i />
      {published ? "Published" : "Draft"}
    </span>
  );
}

function BusinessAvatar({ business, size = "md" }: { business: ManagedBusiness; size?: "sm" | "md" }) {
  const Icon = categoryIcon(business.category);
  const className = `mb-avatar mb-avatar-${size}`;
  if (business.logoUrl) {
    return <img src={business.logoUrl} alt="" className={`${className} mb-avatar-image`} />;
  }
  return (
    <span className={`${className} mb-avatar-fallback`} aria-hidden="true">
      <Icon size={size === "sm" ? 16 : 18} strokeWidth={1.8} />
    </span>
  );
}

function displayPagePath(slug: string) {
  return getPublicProfileUrl(slug);
}

function BusinessListDropdown({
  businesses,
  selectedId,
  onSelect,
}: {
  businesses: ManagedBusiness[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const selected = businesses.find((item) => item.id === selectedId) ?? businesses[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!selected) return null;

  return (
    <div className="overview-business-switcher mb-business-picker" ref={menuRef}>
      <button
        type="button"
        className="overview-business-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="All businesses"
        onClick={() => setOpen((current) => !current)}
      >
        <span className="overview-business-avatar is-initial" aria-hidden="true">
          {selected.logoUrl ? <img src={selected.logoUrl} alt="" /> : businessInitial(selected.name)}
        </span>
        <span className="overview-business-trigger-copy">
          <strong>{selected.name}</strong>
          <small>{businesses.length === 1 ? selected.category || "Business" : `${businesses.length} businesses`}</small>
        </span>
        <ChevronDown size={16} className={`overview-business-chevron${open ? " is-open" : ""}`} aria-hidden="true" />
      </button>
      {open ? (
        <div className="overview-business-menu" role="listbox" aria-label="All businesses">
          {businesses.map((business) => {
            const isSelected = business.id === selected.id;
            return (
              <button
                key={business.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`overview-business-option${isSelected ? " is-selected" : ""}`}
                onClick={() => {
                  onSelect(business.id);
                  setOpen(false);
                }}
              >
                <span className="overview-business-avatar is-initial" aria-hidden="true">
                  {business.logoUrl ? <img src={business.logoUrl} alt="" /> : businessInitial(business.name)}
                </span>
                <span className="overview-business-trigger-copy">
                  <strong>{business.name}</strong>
                  <small>{business.category || "Business"}</small>
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function businessInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "B";
}

function MyBusinessesSkeleton() {
  return (
    <div className="page-stack my-businesses-page" role="status" aria-label="Loading businesses">
      <div className="page-heading skeleton-heading">
        <div>
          <Skeleton className="skeleton-eyebrow" />
          <Skeleton className="skeleton-heading-title" />
          <Skeleton className="skeleton-heading-copy" />
        </div>
      </div>
      <div className="mb-toolbar mb-skeleton-toolbar">
        <Skeleton className="mb-skeleton-search" />
        <Skeleton className="mb-skeleton-picker" />
        <Skeleton className="mb-skeleton-filters" />
      </div>
      <section className="mb-list-section" aria-hidden="true">
        <div className="mb-list">
          {Array.from({ length: 3 }, (_, index) => (
            <div className="mb-list-card mb-skeleton-card" key={index}>
              <Skeleton className="mb-skeleton-avatar" />
              <span className="mb-list-card-copy">
                <Skeleton className="skeleton-line" />
                <Skeleton className="skeleton-line skeleton-line-short" />
              </span>
              <Skeleton className="skeleton-status" />
            </div>
          ))}
        </div>
        <Skeleton className="mb-skeleton-add" />
      </section>
      <section className="mb-detail-panel mb-skeleton-detail" aria-hidden="true">
        <div className="mb-detail-header">
          <div className="mb-detail-identity">
            <Skeleton className="mb-skeleton-avatar-lg" />
            <div className="mb-detail-copy">
              <Skeleton className="skeleton-card-title" />
              <Skeleton className="skeleton-line skeleton-line-short" />
            </div>
          </div>
          <Skeleton className="mb-skeleton-actions" />
        </div>
        <div className="mb-stats">
          {Array.from({ length: 3 }, (_, index) => (
            <div className="mb-stat" key={index}>
              <Skeleton className="skeleton-metric-label" />
              <Skeleton className="skeleton-metric-number" />
            </div>
          ))}
        </div>
        <div className="mb-tabs mb-skeleton-tabs">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton className="mb-skeleton-tab" key={index} />
          ))}
        </div>
        <div className="mb-tab-panel">
          <div className="mb-form-block">
            <Skeleton className="skeleton-card-title" />
            <Skeleton className="skeleton-card-copy" />
            <div className="form-grid">
              {Array.from({ length: 4 }, (_, index) => (
                <span key={index}>
                  <Skeleton className="skeleton-field-label" />
                  <Skeleton className="skeleton-field-input" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const STORED_BUSINESS_IDS_KEY = "prooflynk.managedBusinessIds";

function storeBusinessIds(ids: number[]) {
  try {
    window.localStorage.setItem(
      STORED_BUSINESS_IDS_KEY,
      JSON.stringify([...new Set(ids.filter((id) => id > 0))]),
    );
  } catch {
    // Ignore storage failures in private browsing.
  }
}

function readDashboardCounts(value: unknown) {
  if (typeof value !== "object" || value === null) return undefined;
  const record = value as Record<string, unknown>;
  const pageViews = record.total_page_views;
  const enquiries = record.total_enquiries;
  if (
    typeof pageViews !== "number" ||
    !Number.isSafeInteger(pageViews) ||
    pageViews < 0 ||
    typeof enquiries !== "number" ||
    !Number.isSafeInteger(enquiries) ||
    enquiries < 0
  ) {
    return undefined;
  }
  return { pageViews, enquiries };
}

function toManagedBusiness(
  profile: BusinessApiProfile,
  counts?: { pageViews: number; enquiries: number },
): ManagedBusiness {
  const links = profile.social_links ?? {};
  return createEmptyManagedBusiness({
    id: profile.id,
    name: profile.name,
    slug: profile.username,
    bio: profile.bio ?? "",
    category: profile.category ?? "",
    location: profile.address ?? "",
    email: profile.email ?? "",
    phone: profile.phone ?? "",
    instagram: links.instagram ?? "",
    linkedin: links.linkedin ?? "",
    youtube: links.youtube ?? "",
    website: links.website ?? "",
    logoUrl: profile.logo_url ?? "",
    coverUrl: profile.cover_url ?? "",
    socialLinks: links,
    theme: profile.theme || "violet",
    isPublished: profile.is_published,
    createdAt: "",
    pageViews: counts?.pageViews ?? 0,
    enquiries: counts?.enquiries ?? 0,
    profileComplete: Boolean(profile.name.trim() && (profile.bio ?? "").trim()),
  });
}

function socialLinksFromDraft(draft: ManagedBusiness) {
  const links = { ...(draft.socialLinks ?? {}) };
  const assign = (key: string, value: string) => {
    const trimmed = value.trim();
    if (trimmed) links[key] = trimmed;
    else delete links[key];
  };
  assign("instagram", draft.instagram);
  assign("linkedin", draft.linkedin);
  assign("youtube", draft.youtube);
  assign("website", draft.website);
  return links;
}

function managedToBusiness(draft: ManagedBusiness): Business {
  return {
    id: draft.id,
    name: draft.name,
    slug: draft.slug,
    tagline: draft.tagline,
    bio: draft.bio,
    category: draft.category,
    location: draft.location,
    email: draft.email,
    phone: draft.phone,
    instagram: draft.instagram,
    coverImage: draft.coverUrl ?? "",
    isPublished: draft.isPublished,
    logoUrl: draft.logoUrl,
    theme: draft.theme,
    socialLinks: socialLinksFromDraft(draft),
  };
}

function managedToApiProfile(business: ManagedBusiness): BusinessApiProfile {
  return {
    id: business.id,
    name: business.name,
    username: business.slug,
    bio: business.bio || null,
    category: business.category || null,
    logo_url: business.logoUrl || null,
    cover_url: business.coverUrl || null,
    email: business.email || null,
    phone: business.phone || null,
    address: business.location || null,
    social_links: business.socialLinks ?? {},
    theme: business.theme,
    is_published: business.isPublished,
  };
}

async function uploadLogoFile(file: File) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Choose an image smaller than 8 MB.");
  }
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.post("/uploads/image", formData);
  if (typeof response !== "object" || response === null) {
    throw new Error("The image upload response was invalid.");
  }
  const imageUrl = (response as Record<string, unknown>).image_url;
  if (typeof imageUrl !== "string" || !imageUrl.startsWith("https://")) {
    throw new Error("The image upload response did not include an image URL.");
  }
  return imageUrl;
}

export function MyBusinessesPage() {
  const { notify, data, setData, businessStatus, clearSession } = useProofly();
  const navigate = useNavigate();
  const businessId = data.business.id;
  const detailRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [businesses, setBusinesses] = useState<ManagedBusiness[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<number | null>(null);
  const [loadStatus, setLoadStatus] = useState<"loading" | "ready" | "error" | "empty">("loading");
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<ManagedBusiness>(() => createEmptyManagedBusiness({ createdAt: "" }));
  const [activeTab, setActiveTab] = useState<EditorTab>("details");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [newBusiness, setNewBusiness] = useState<NewBusinessForm>(EMPTY_NEW_BUSINESS);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof NewBusinessForm, string>>>({});
  const [slugTouched, setSlugTouched] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const selected = businesses.find((item) => item.id === selectedBusinessId) ?? null;

  useEffect(() => {
    if (businessStatus === "loading") return;
    let active = true;

    const load = async () => {
      setLoadStatus("loading");
      setLoadError("");
      try {
        const profiles = readBusinessList(await api.get("/businesses/list"));
        if (!active) return;
        if (profiles.length === 0) {
          setBusinesses([]);
          setSelectedBusinessId(null);
          setLoadStatus("empty");
          return;
        }

        const loaded = await Promise.all(
          profiles.map(async (profile) => {
            try {
              const dashboard = await api.get(
                `/dashboard?business_id=${encodeURIComponent(String(profile.id))}`,
              );
              return toManagedBusiness(profile, readDashboardCounts(dashboard));
            } catch (error) {
              if (error instanceof ApiError && error.status === 401) throw error;
              return toManagedBusiness(profile);
            }
          }),
        );
        if (!active) return;
        if (loaded.length === 0) {
          setBusinesses([]);
          setSelectedBusinessId(null);
          setLoadStatus("empty");
          return;
        }

        setBusinesses(loaded);
        setSelectedBusinessId((current) =>
          current && loaded.some((item) => item.id === current) ? current : loaded[0].id,
        );
        const primary = loaded.find((item) => item.id === businessId) ?? loaded[0];
        setData((current) => ({
          ...current,
          business: {
            ...toBusinessDraft(
              {
                id: primary.id,
                name: primary.name,
                username: primary.slug,
                bio: primary.bio || null,
                category: primary.category || null,
                logo_url: primary.logoUrl || null,
                cover_url: primary.coverUrl || null,
                email: primary.email || null,
                phone: primary.phone || null,
                address: primary.location || null,
                social_links: primary.socialLinks ?? {},
                theme: primary.theme,
                is_published: primary.isPublished,
              },
              current.business.tagline,
            ),
          },
        }));
        setLoadStatus("ready");
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          clearSession();
          navigate("/login", { replace: true });
          return;
        }
        setLoadError(error instanceof Error ? error.message : "Unable to load your businesses.");
        setLoadStatus("error");
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [businessId, businessStatus, clearSession, navigate, retryCount, setData]);

  const counts = useMemo(
    () => ({
      all: businesses.length,
      published: businesses.filter((item) => item.isPublished).length,
      draft: businesses.filter((item) => !item.isPublished).length,
    }),
    [businesses],
  );

  const filteredBusinesses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return businesses.filter((business) => {
      if (statusFilter === "published" && !business.isPublished) return false;
      if (statusFilter === "draft" && business.isPublished) return false;
      if (!query) return true;
      return [business.name, business.category, business.slug]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [businesses, searchQuery, statusFilter]);

  useEffect(() => {
    if (!selected) return;
    setDraft({ ...selected });
    setActiveTab("details");
    setMenuOpen(false);
  }, [selected]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [menuOpen]);

  const isDirty = selected ? JSON.stringify(draft) !== JSON.stringify(selected) : false;

  const changeDraft = <K extends keyof ManagedBusiness>(key: K, value: ManagedBusiness[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const handleSelectBusiness = (id: number) => {
    if (id === selectedBusinessId) {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (isDirty && !window.confirm("You have unsaved changes. Switch businesses anyway?")) {
      return;
    }
    const nextBusiness = businesses.find((item) => item.id === id);
    if (!nextBusiness) return;
    const profile = managedToApiProfile(nextBusiness);
    setSelectedBusinessId(id);
    setData((current) => ({
      ...current,
      business: toBusinessDraft(profile, current.business.tagline),
    }));
    window.requestAnimationFrame(() => {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const handleDiscard = () => {
    if (!selected) return;
    setDraft({ ...selected });
    notify("Changes discarded.");
  };

  const rememberBusiness = (saved: ManagedBusiness) => {
    setBusinesses((current) => {
      const next = current.some((item) => item.id === saved.id)
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [...current, saved];
      storeBusinessIds(next.map((item) => item.id));
      return next;
    });
    setSelectedBusinessId(saved.id);
    setDraft(saved);
    setData((current) => ({
      ...current,
      business: toBusinessDraft(managedToApiProfile(saved), current.business.tagline),
    }));
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.name.trim()) {
      notify("Business name is required.", "error");
      return;
    }
    if (!draft.slug.trim()) {
      notify("Page slug is required.", "error");
      setActiveTab("advanced");
      return;
    }
    const slugTaken = businesses.some(
      (item) => item.id !== draft.id && item.slug === draft.slug.trim().toLowerCase(),
    );
    if (slugTaken) {
      notify("That page slug is already used by another business.", "error");
      setActiveTab("advanced");
      return;
    }
    if (typeof draft.id !== "number" || draft.id < 1) {
      notify("This business is still loading. Try again in a moment.", "error");
      return;
    }

    const nextDraft: ManagedBusiness = {
      ...draft,
      name: draft.name.trim(),
      slug: draft.slug.trim(),
      tagline: draft.tagline.trim().slice(0, HEADLINE_MAX),
      bio: draft.bio.trim(),
      category: draft.category.trim(),
      whatYouDo: draft.whatYouDo.trim(),
      location: draft.location.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
    };

    setSaving(true);
    try {
      const response = unwrapBusinessApiProfile(
        await api.put(`/business/${nextDraft.id}`, toBusinessPayload(managedToBusiness(nextDraft), true)),
      );
      if (!isBusinessApiProfile(response)) {
        throw new Error("The updated business profile response was incomplete or invalid.");
      }
      const saved = toManagedBusiness(response, {
        pageViews: nextDraft.pageViews,
        enquiries: nextDraft.enquiries,
      });
      saved.tagline = nextDraft.tagline;
      saved.whatYouDo = nextDraft.whatYouDo;
      rememberBusiness(saved);
      setLoadStatus("ready");
      notify(saved.isPublished ? "Business saved and published." : "Business changes saved.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession();
        navigate("/login", { replace: true });
        return;
      }
      if (error instanceof ApiError && error.status === 409) {
        setActiveTab("advanced");
        notify("That username is already taken. Choose a different page slug and try again.", "error");
        return;
      }
      notify(error instanceof Error ? error.message : "Unable to save this business.", "error");
    } finally {
      setSaving(false);
    }
  };

  const openAddModal = () => {
    setNewBusiness(EMPTY_NEW_BUSINESS);
    setFormErrors({});
    setSlugTouched(false);
    setAddOpen(true);
  };

  const updateNewBusiness = <K extends keyof NewBusinessForm>(key: K, value: NewBusinessForm[K]) => {
    setNewBusiness((current) => {
      const next = { ...current, [key]: value };
      if (key === "name" && !slugTouched) {
        next.slug = slugifyBusinessName(String(value));
      }
      return next;
    });
    setFormErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleLogoUpload = async (event: ChangeEvent<HTMLInputElement>, target: "new" | "draft") => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Please choose an image file.", "error");
      return;
    }
    try {
      const imageUrl = await uploadLogoFile(file);
      if (target === "new") updateNewBusiness("logoUrl", imageUrl);
      else changeDraft("logoUrl", imageUrl);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession();
        navigate("/login", { replace: true });
        return;
      }
      notify(error instanceof Error ? error.message : "Unable to upload that image.", "error");
    }
  };

  const validateNewBusiness = () => {
    const errors: Partial<Record<keyof NewBusinessForm, string>> = {};
    if (!newBusiness.name.trim()) errors.name = "Business name is required.";
    if (!newBusiness.category.trim()) errors.category = "Choose a category.";
    if (!newBusiness.bio.trim()) errors.bio = "Add a short description.";
    if (!newBusiness.email.trim()) errors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newBusiness.email.trim())) {
      errors.email = "Enter a valid email.";
    }
    if (!newBusiness.phone.trim()) errors.phone = "Phone / WhatsApp is required.";
    if (!newBusiness.location.trim()) errors.location = "Address is required.";
    const slug = newBusiness.slug.trim().toLowerCase();
    if (!slug) errors.slug = "Page slug is required.";
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      errors.slug = "Use lowercase letters, numbers, and hyphens only.";
    } else if (businesses.some((item) => item.slug === slug)) {
      errors.slug = "That page slug is already taken.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateBusiness = async (event: FormEvent) => {
    event.preventDefault();
    if (!validateNewBusiness() || creating) return;

    const createdDraft = createEmptyManagedBusiness({
      name: newBusiness.name.trim(),
      slug: newBusiness.slug.trim().toLowerCase(),
      bio: newBusiness.bio.trim(),
      category: newBusiness.category,
      email: newBusiness.email.trim(),
      phone: newBusiness.phone.trim(),
      location: newBusiness.location.trim(),
      logoUrl: newBusiness.logoUrl,
      tagline: newBusiness.bio.trim().slice(0, HEADLINE_MAX),
      whatYouDo: newBusiness.category,
      createdAt: "",
      isPublished: false,
    });

    setCreating(true);
    try {
      const response = unwrapBusinessApiProfile(
        await api.post("/business", toBusinessPayload(managedToBusiness(createdDraft), false)),
      );
      if (!isBusinessApiProfile(response)) {
        throw new Error("The business profile response was incomplete or invalid.");
      }
      const confirmed = unwrapBusinessApiProfile(
        await api.get(`/business/${encodeURIComponent(String(response.id))}`),
      );
      if (!isBusinessApiProfile(confirmed)) {
        throw new Error("The new business could not be loaded.");
      }
      const saved = toManagedBusiness(confirmed);
      saved.tagline = createdDraft.tagline;
      saved.whatYouDo = createdDraft.whatYouDo;
      rememberBusiness(saved);
      setLoadStatus("ready");
      setStatusFilter("all");
      setSearchQuery("");
      setAddOpen(false);
      setNewBusiness(EMPTY_NEW_BUSINESS);
      notify(`${saved.name} has been created.`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession();
        navigate("/login", { replace: true });
        return;
      }
      if (error instanceof ApiError && error.status === 409) {
        setFormErrors((current) => ({
          ...current,
          slug: "That page slug is already taken.",
        }));
        notify("That page slug is already taken. Choose a different page slug and try again.", "error");
        return;
      }
      notify(error instanceof Error ? error.message : "Unable to create this business.", "error");
    } finally {
      setCreating(false);
    }
  };

  const previewUrl = draft.slug ? `${getPublicProfileUrl(draft.slug)}?preview=1` : null;
  const headlineLength = draft.tagline.length;
  const tabs: { id: EditorTab; label: string }[] = [
    { id: "details", label: "Business details" },
    { id: "contact", label: "Contact & location" },
    { id: "social", label: "Social links" },
    { id: "advanced", label: "Advanced" },
  ];
  const filters: { id: StatusFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: counts.all },
    { id: "published", label: "Published", count: counts.published },
    { id: "draft", label: "Draft", count: counts.draft },
  ];

  if (businessStatus === "loading" || loadStatus === "loading") {
    return <MyBusinessesSkeleton />;
  }

  if (loadStatus === "error") {
    return (
      <div className="page-stack my-businesses-page">
        <div className="page-heading">
          <div>
            <div className="page-eyebrow">BUSINESS MANAGEMENT</div>
            <h1>My Businesses</h1>
            <p>Manage all your businesses and their websites in one place.</p>
          </div>
        </div>
        <div className="dashboard-state" role="alert">
          <p>{loadError}</p>
          <Button variant="outline" onClick={() => setRetryCount((count) => count + 1)}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-stack my-businesses-page">
      <div className="page-heading">
        <div>
          <div className="page-eyebrow">BUSINESS MANAGEMENT</div>
          <h1>My Businesses</h1>
          <p>Manage all your businesses and their websites in one place.</p>
        </div>
      </div>

      <div className="mb-toolbar">
        <label className="mb-search">
          <Search size={16} aria-hidden="true" />
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search businesses"
            aria-label="Search businesses"
          />
        </label>
        <BusinessListDropdown
          businesses={businesses}
          selectedId={selectedBusinessId}
          onSelect={handleSelectBusiness}
        />
        <div className="mb-filter-tabs" role="tablist" aria-label="Filter by status">
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === filter.id}
              className={statusFilter === filter.id ? "is-active" : ""}
              onClick={() => setStatusFilter(filter.id)}
            >
              {filter.label}
              <span>{filter.count}</span>
            </button>
          ))}
        </div>
      </div>

      <section className="mb-list-section" aria-label="Your businesses">
        <div className="mb-list">
          {filteredBusinesses.map((business) => {
            const isSelected = business.id === selectedBusinessId;
            return (
              <button
                key={business.id}
                type="button"
                className={`mb-list-card${isSelected ? " is-selected" : ""}`}
                onClick={() => handleSelectBusiness(business.id)}
                aria-pressed={isSelected}
              >
                <BusinessAvatar business={business} size="sm" />
                <span className="mb-list-card-copy">
                  <strong>{business.name}</strong>
                  <small>{business.category}</small>
                </span>
                <StatusBadge published={business.isPublished} />
              </button>
            );
          })}
          {filteredBusinesses.length === 0 && (
            <div className="mb-list-empty" role="status">
              No businesses match this search or filter.
            </div>
          )}
        </div>
        <button type="button" className="mb-add-dashed" onClick={openAddModal}>
          <Plus size={16} /> Add another business
        </button>
      </section>

      <section className="mb-detail-panel" aria-label="Selected business" ref={detailRef}>
        {!selected ? (
          <div className="mb-empty-detail-content">
            <p>Select a business to edit its page, or add a new one.</p>
            <Button type="button" variant="accent" onClick={openAddModal}>
              <Plus size={15} /> Add another business
            </Button>
          </div>
        ) : (
          <form className="mb-detail-form" onSubmit={handleSave}>
            <header className="mb-detail-header">
              <div className="mb-detail-identity">
                <BusinessAvatar business={draft} />
                <div className="mb-detail-copy">
                  <div className="mb-detail-title-row">
                    <h2>{draft.name || "Untitled business"}</h2>
                    <StatusBadge published={draft.isPublished} />
                  </div>
                  <div className="mb-detail-meta">
                    {draft.slug ? (
                      <a
                        href={previewUrl ?? "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="mb-detail-path"
                      >
                        <Link2 size={13} />
                        {displayPagePath(draft.slug)}
                      </a>
                    ) : (
                      <span className="mb-detail-path is-muted">No page slug yet</span>
                    )}
                    {draft.createdAt ? <span>Created {draft.createdAt}</span> : null}
                  </div>
                </div>
              </div>
              <div className="mb-detail-actions">
                {previewUrl ? (
                  <Button asChild variant="outline" size="sm">
                    <a href={previewUrl} target="_blank" rel="noreferrer">
                      <Eye size={14} /> Preview
                    </a>
                  </Button>
                ) : (
                  <Button type="button" variant="outline" size="sm" disabled>
                    <Eye size={14} /> Preview
                  </Button>
                )}
                <Button asChild size="sm">
                  <Link to="/app/builder">
                    Open builder <ExternalLink size={14} />
                  </Link>
                </Button>
                <div className="mb-more-menu" ref={menuRef}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="More actions"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((open) => !open)}
                  >
                    <MoreHorizontal size={16} />
                  </Button>
                  {menuOpen && (
                    <div className="mb-more-dropdown" role="menu">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          changeDraft("isPublished", !draft.isPublished);
                          setMenuOpen(false);
                        }}
                      >
                        {draft.isPublished ? "Unpublish page" : "Publish page"}
                      </button>
                      {previewUrl && (
                        <a href={previewUrl} target="_blank" rel="noreferrer" role="menuitem">
                          View live page
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </header>

            <div className="mb-stats" aria-label="Business quick stats">
              <div className="mb-stat">
                <span>PAGE VIEWS</span>
                <strong>{formatPageViews(draft.pageViews)}</strong>
              </div>
              <div className="mb-stat">
                <span>ENQUIRIES</span>
                <strong>{draft.enquiries}</strong>
              </div>
              <div className="mb-stat">
                <span>VISIBILITY</span>
                <strong>{draft.isPublished ? "Public" : "Private"}</strong>
              </div>
            </div>

            <div className="mb-tabs" role="tablist" aria-label="Business editor sections">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={activeTab === tab.id ? "is-active" : ""}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mb-tab-panel">
              {activeTab === "details" && (
                <div className="mb-form-block">
                  <div className="mb-form-intro">
                    <h3>Start with the essentials</h3>
                    <p>Give people a clear introduction to what this business does.</p>
                  </div>
                  <div className="form-grid">
                    <Field label="Business name">
                      <Input
                        required
                        value={draft.name}
                        onChange={(event) => changeDraft("name", event.target.value)}
                      />
                    </Field>
                    <Field label="Category">
                      <select
                        value={draft.category}
                        onChange={(event) => changeDraft("category", event.target.value)}
                      >
                        {BUSINESS_CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                        {!BUSINESS_CATEGORIES.includes(
                          draft.category as (typeof BUSINESS_CATEGORIES)[number],
                        ) &&
                          draft.category && (
                            <option value={draft.category}>{draft.category}</option>
                          )}
                      </select>
                    </Field>
                    <Field
                      label="Headline"
                      className="full-field"
                      hint={
                        <span className="mb-field-meta">
                          <small>Shown at the top of your public page.</small>
                          <small className={headlineLength >= HEADLINE_MAX ? "is-limit" : ""}>
                            {headlineLength}/{HEADLINE_MAX}
                          </small>
                        </span>
                      }
                    >
                      <Input
                        value={draft.tagline}
                        maxLength={HEADLINE_MAX}
                        onChange={(event) => changeDraft("tagline", event.target.value)}
                        placeholder="What makes this business special?"
                      />
                    </Field>
                    <Field label="About your business" className="full-field">
                      <Textarea
                        rows={5}
                        value={draft.bio}
                        onChange={(event) => changeDraft("bio", event.target.value)}
                      />
                    </Field>
                    <Field label="What do you do?">
                      <Input
                        value={draft.whatYouDo}
                        onChange={(event) => changeDraft("whatYouDo", event.target.value)}
                      />
                    </Field>
                    <Field label="Business address">
                      <Input
                        value={draft.location}
                        onChange={(event) => changeDraft("location", event.target.value)}
                      />
                    </Field>
                    <Field label="Theme / Industry style" className="full-field">
                      <select
                        value={draft.theme}
                        onChange={(event) => changeDraft("theme", event.target.value)}
                      >
                        {THEME_OPTIONS.map((theme) => (
                          <option key={theme.value} value={theme.value}>
                            {theme.label}
                          </option>
                        ))}
                        {!THEME_OPTIONS.some((theme) => theme.value === draft.theme) && draft.theme ? (
                          <option value={draft.theme}>{draft.theme}</option>
                        ) : null}
                      </select>
                    </Field>
                  </div>
                </div>
              )}

              {activeTab === "contact" && (
                <div className="mb-form-block">
                  <div className="mb-form-intro">
                    <h3>Contact & location</h3>
                    <p>Make it easy for customers to reach you.</p>
                  </div>
                  <div className="form-grid">
                    <Field label="Contact email">
                      <Input
                        type="email"
                        value={draft.email}
                        onChange={(event) => changeDraft("email", event.target.value)}
                      />
                    </Field>
                    <Field label="Phone or WhatsApp">
                      <Input
                        value={draft.phone}
                        onChange={(event) => changeDraft("phone", event.target.value)}
                      />
                    </Field>
                    <Field label="Business address" className="full-field">
                      <Input
                        value={draft.location}
                        onChange={(event) => changeDraft("location", event.target.value)}
                      />
                    </Field>
                  </div>
                </div>
              )}

              {activeTab === "social" && (
                <div className="mb-form-block">
                  <div className="mb-form-intro">
                    <h3>Social links</h3>
                    <p>Point visitors to the places you already show up online.</p>
                  </div>
                  <div className="form-grid">
                    <Field label="Instagram">
                      <Input
                        value={draft.instagram}
                        onChange={(event) => changeDraft("instagram", event.target.value)}
                      />
                    </Field>
                    <Field label="LinkedIn">
                      <Input
                        value={draft.linkedin}
                        onChange={(event) => changeDraft("linkedin", event.target.value)}
                      />
                    </Field>
                    <Field label="YouTube">
                      <Input
                        value={draft.youtube}
                        onChange={(event) => changeDraft("youtube", event.target.value)}
                      />
                    </Field>
                    <Field label="Website">
                      <Input
                        value={draft.website}
                        onChange={(event) => changeDraft("website", event.target.value)}
                      />
                    </Field>
                  </div>
                </div>
              )}

              {activeTab === "advanced" && (
                <div className="mb-form-block">
                  <div className="mb-form-intro">
                    <h3>Advanced</h3>
                    <p>Page address, branding, and visibility for this business.</p>
                  </div>
                  <div className="form-grid">
                    <Field label="Website page slug" className="full-field">
                      <div className="slug-input">
                        <span>prooflynk.app/</span>
                        <Input
                          required
                          value={draft.slug}
                          onChange={(event) =>
                            changeDraft(
                              "slug",
                              event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                            )
                          }
                        />
                      </div>
                    </Field>
                    <Field label="Business logo" className="full-field">
                      <div className="mb-logo-upload">
                        <BusinessAvatar business={draft} />
                        <div className="mb-logo-upload-actions">
                          <label className="mb-file-button">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(event) => void handleLogoUpload(event, "draft")}
                            />
                            Upload logo
                          </label>
                          {draft.logoUrl ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => changeDraft("logoUrl", "")}
                            >
                              Remove
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </Field>
                    <Field label="Page visibility" className="full-field">
                      <label className="switch-row">
                        <span className={`switch ${draft.isPublished ? "switch-on" : ""}`}>
                          <i />
                        </span>
                        <input
                          type="checkbox"
                          checked={draft.isPublished}
                          onChange={(event) => changeDraft("isPublished", event.target.checked)}
                        />
                        <span>
                          <strong>{draft.isPublished ? "Published" : "Draft mode"}</strong>
                          <small>
                            {draft.isPublished
                              ? "Anyone with the link can see this page."
                              : "Only you can see this page right now."}
                          </small>
                        </span>
                      </label>
                    </Field>
                  </div>
                </div>
              )}
            </div>

            <footer className="mb-detail-footer">
              <Button type="button" variant="outline" disabled={!isDirty} onClick={handleDiscard}>
                Discard
              </Button>
              <Button type="submit" variant="accent" disabled={!isDirty || saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </footer>
          </form>
        )}
      </section>

      <Dialog open={addOpen} onOpenChange={(open) => !open && setAddOpen(false)}>
        <DialogContent className="mb-add-dialog">
          <DialogHeader>
            <DialogTitle>Add New Business</DialogTitle>
            <DialogDescription>
              Create another business under your account. You can refine the page after saving.
            </DialogDescription>
          </DialogHeader>
          <form className="dialog-form" onSubmit={handleCreateBusiness}>
            <Field label="Business name">
              <Input
                value={newBusiness.name}
                onChange={(event) => updateNewBusiness("name", event.target.value)}
                placeholder="e.g. Harbor Kitchen"
              />
              {formErrors.name && <small className="mb-field-error">{formErrors.name}</small>}
            </Field>
            <Field label="Business category">
              <select
                value={newBusiness.category}
                onChange={(event) => updateNewBusiness("category", event.target.value)}
              >
                {BUSINESS_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {formErrors.category && <small className="mb-field-error">{formErrors.category}</small>}
            </Field>
            <Field label="Business description">
              <Textarea
                rows={4}
                value={newBusiness.bio}
                onChange={(event) => updateNewBusiness("bio", event.target.value)}
                placeholder="A short description of what this business does."
              />
              {formErrors.bio && <small className="mb-field-error">{formErrors.bio}</small>}
            </Field>
            <Field label="Business logo">
              <div className="mb-logo-upload">
                <span className="mb-avatar mb-avatar-md mb-avatar-fallback" aria-hidden="true">
                  {newBusiness.logoUrl ? (
                    <img src={newBusiness.logoUrl} alt="" className="mb-avatar mb-avatar-md mb-avatar-image" />
                  ) : (
                    <Sparkles size={18} strokeWidth={1.8} />
                  )}
                </span>
                <div className="mb-logo-upload-actions">
                  <label className="mb-file-button">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => void handleLogoUpload(event, "new")}
                    />
                    Upload logo
                  </label>
                  {newBusiness.logoUrl ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => updateNewBusiness("logoUrl", "")}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              </div>
            </Field>
            <div className="dialog-two-col">
              <Field label="Business email">
                <Input
                  type="email"
                  value={newBusiness.email}
                  onChange={(event) => updateNewBusiness("email", event.target.value)}
                />
                {formErrors.email && <small className="mb-field-error">{formErrors.email}</small>}
              </Field>
              <Field label="Phone / WhatsApp">
                <Input
                  value={newBusiness.phone}
                  onChange={(event) => updateNewBusiness("phone", event.target.value)}
                />
                {formErrors.phone && <small className="mb-field-error">{formErrors.phone}</small>}
              </Field>
            </div>
            <Field label="Business address">
              <Input
                value={newBusiness.location}
                onChange={(event) => updateNewBusiness("location", event.target.value)}
              />
              {formErrors.location && <small className="mb-field-error">{formErrors.location}</small>}
            </Field>
            <Field label="Website page slug">
              <div className="slug-input">
                <span>prooflynk.app/</span>
                <Input
                  value={newBusiness.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    updateNewBusiness(
                      "slug",
                      event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                    );
                  }}
                />
              </div>
              {formErrors.slug && <small className="mb-field-error">{formErrors.slug}</small>}
            </Field>
            <div className="dialog-actions">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={creating}>
                {creating ? "Creating…" : "Create Business"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
