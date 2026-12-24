export const BUSINESS_CATEGORIES = [
  "Technology",
  "Photography",
  "Fashion & Beauty",
  "Food & Restaurant",
  "Retail & Shopping",
  "Health & Fitness",
  "Education",
  "Professional Services",
  "Home Services",
  "Other",
] as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

export type ManagedBusiness = {
  id: number;
  name: string;
  slug: string;
  tagline: string;
  bio: string;
  category: string;
  whatYouDo: string;
  location: string;
  email: string;
  phone: string;
  instagram: string;
  linkedin: string;
  youtube: string;
  website: string;
  logoUrl: string;
  coverUrl?: string;
  socialLinks?: Record<string, string>;
  theme: string;
  isPublished: boolean;
  createdAt: string;
  pageViews: number;
  enquiries: number;
  portfolioCount: number;
  productCount: number;
  testimonialCount: number;
  profileComplete: boolean;
  aiCreditsUsed: number;
};

export const THEME_OPTIONS = [
  { value: "modern-minimal", label: "Modern (Minimal)" },
  { value: "classic-warm", label: "Classic (Warm)" },
  { value: "bold-contrast", label: "Bold (Contrast)" },
  { value: "violet", label: "Violet" },
] as const;

export function createEmptyManagedBusiness(partial?: Partial<ManagedBusiness>): ManagedBusiness {
  return {
    id: 0,
    name: "",
    slug: "",
    tagline: "",
    bio: "",
    category: BUSINESS_CATEGORIES[0],
    whatYouDo: "",
    location: "",
    email: "",
    phone: "",
    instagram: "",
    linkedin: "",
    youtube: "",
    website: "",
    logoUrl: "",
    coverUrl: "",
    socialLinks: {},
    theme: "violet",
    isPublished: false,
    createdAt: "",
    pageViews: 0,
    enquiries: 0,
    portfolioCount: 0,
    productCount: 0,
    testimonialCount: 0,
    profileComplete: false,
    aiCreditsUsed: 0,
    ...partial,
  };
}

export function formatPageViews(value: number) {
  return new Intl.NumberFormat("de-DE").format(value);
}

export function slugifyBusinessName(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}
