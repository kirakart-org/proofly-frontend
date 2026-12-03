import type { Business, Offering, Project, Testimonial } from "../../../types";

export type PublicBusinessRecord = {
  id: number;
  name: string;
  username: string;
  bio: string | null;
  category: string | null;
  logo_url: string | null;
  cover_url: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  social_links: Record<string, string>;
  theme: string;
  is_published: boolean;
};

export type PublicPortfolioRecord = {
  id: number;
  business_id: number;
  title: string;
  description: string | null;
  category: string | null;
  image_url: string | null;
  project_url: string | null;
  is_visible: boolean;
};

export type PublicProductRecord = {
  id: number;
  business_id: number;
  name: string;
  description: string | null;
  category: string | null;
  type?: "Product" | "Service" | null;
  price: number | null;
  currency?: string | null;
  image_url: string | null;
  contact_url: string | null;
  is_visible: boolean;
};

export type PublicServiceRecord = {
  id: number;
  business_id: number;
  type: "service" | "product";
  name: string;
  description: string | null;
  price: number | string;
  currency: string;
  image_url: string | null;
  is_visible: boolean;
};

export type PublicTestimonialRecord = {
  id: number;
  business_id: number;
  customer_name: string;
  feedback: string;
  rating: number;
  photo_url: string | null;
  is_visible: boolean;
};

export type PublicPageResponse = {
  business: PublicBusinessRecord;
  portfolio: PublicPortfolioRecord[];
  products: PublicProductRecord[];
  services?: PublicServiceRecord[];
  testimonials: PublicTestimonialRecord[];
};

export type PublicPageContent = {
  business: Business;
  projects: Project[];
  offerings: Offering[];
  testimonials: Testimonial[];
};

export type PublicPageStatus = "loading" | "ready" | "notFound" | "error";

export type ThemePreset = "minimal" | "soft-gradient" | "bold";

export type SectionId = "about" | "products" | "portfolio" | "testimonials" | "contact";

export type NavItem = { id: SectionId; label: string };

export type EnquiryPayload = {
  business_id: number;
  name: string;
  email: string;
  phone: string | null;
  message: string;
};
