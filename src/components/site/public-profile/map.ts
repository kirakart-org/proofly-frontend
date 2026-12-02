import { isCurrencyCode, normalizeCurrencyCode } from "../../../lib/currency";
import type {
  PublicBusinessRecord,
  PublicPageContent,
  PublicPageResponse,
  PublicPortfolioRecord,
  PublicProductRecord,
  PublicServiceRecord,
  PublicTestimonialRecord,
} from "./types";

export function isPublicBusinessRecord(value: unknown): value is PublicBusinessRecord {
  if (typeof value !== "object" || value === null) return false;
  const business = value as Record<string, unknown>;
  const optionalStrings = [
    business.bio,
    business.category,
    business.logo_url,
    business.cover_url,
    business.email,
    business.phone,
    business.address,
  ];

  return (
    typeof business.id === "number" &&
    Number.isSafeInteger(business.id) &&
    business.id > 0 &&
    typeof business.name === "string" &&
    typeof business.username === "string" &&
    optionalStrings.every((field) => field === null || typeof field === "string") &&
    typeof business.social_links === "object" &&
    business.social_links !== null &&
    !Array.isArray(business.social_links) &&
    Object.values(business.social_links).every((item) => typeof item === "string") &&
    typeof business.theme === "string" &&
    typeof business.is_published === "boolean"
  );
}

export function isPublicPortfolioRecord(value: unknown): value is PublicPortfolioRecord {
  if (typeof value !== "object" || value === null) return false;
  const project = value as Record<string, unknown>;
  return (
    typeof project.id === "number" &&
    Number.isSafeInteger(project.id) &&
    project.id > 0 &&
    typeof project.business_id === "number" &&
    Number.isSafeInteger(project.business_id) &&
    project.business_id > 0 &&
    typeof project.title === "string" &&
    [project.description, project.category, project.image_url, project.project_url].every(
      (field) => field === null || typeof field === "string",
    ) &&
    typeof project.is_visible === "boolean"
  );
}

export function isPublicProductRecord(value: unknown): value is PublicProductRecord {
  if (typeof value !== "object" || value === null) return false;
  const product = value as Record<string, unknown>;
  return (
    typeof product.id === "number" &&
    Number.isSafeInteger(product.id) &&
    product.id > 0 &&
    typeof product.business_id === "number" &&
    Number.isSafeInteger(product.business_id) &&
    product.business_id > 0 &&
    typeof product.name === "string" &&
    [product.description, product.category, product.image_url, product.contact_url].every(
      (field) => field === null || typeof field === "string",
    ) &&
    (product.type === undefined ||
      product.type === null ||
      product.type === "Product" ||
      product.type === "Service") &&
    (product.price === null || (typeof product.price === "number" && Number.isFinite(product.price))) &&
    (product.currency === undefined ||
      product.currency === null ||
      isCurrencyCode(product.currency)) &&
    typeof product.is_visible === "boolean"
  );
}

function isPublicServicePrice(value: unknown): value is number | string {
  if (typeof value === "number") return Number.isFinite(value) && value >= 0;
  if (typeof value === "string" && value.trim()) {
    const price = Number(value);
    return Number.isFinite(price) && price >= 0;
  }
  return false;
}

export function isPublicServiceRecord(value: unknown): value is PublicServiceRecord {
  if (typeof value !== "object" || value === null) return false;
  const service = value as Record<string, unknown>;
  return (
    typeof service.id === "number" &&
    Number.isSafeInteger(service.id) &&
    service.id > 0 &&
    typeof service.business_id === "number" &&
    Number.isSafeInteger(service.business_id) &&
    service.business_id > 0 &&
    (service.type === "service" || service.type === "product") &&
    typeof service.name === "string" &&
    (service.description === null || typeof service.description === "string") &&
    isPublicServicePrice(service.price) &&
    isCurrencyCode(service.currency) &&
    (service.image_url === null || typeof service.image_url === "string") &&
    typeof service.is_visible === "boolean"
  );
}

export function isPublicTestimonialRecord(value: unknown): value is PublicTestimonialRecord {
  if (typeof value !== "object" || value === null) return false;
  const testimonial = value as Record<string, unknown>;
  return (
    typeof testimonial.id === "number" &&
    Number.isSafeInteger(testimonial.id) &&
    testimonial.id > 0 &&
    typeof testimonial.business_id === "number" &&
    Number.isSafeInteger(testimonial.business_id) &&
    testimonial.business_id > 0 &&
    typeof testimonial.customer_name === "string" &&
    typeof testimonial.feedback === "string" &&
    typeof testimonial.rating === "number" &&
    Number.isInteger(testimonial.rating) &&
    testimonial.rating >= 1 &&
    testimonial.rating <= 5 &&
    (testimonial.photo_url === null || typeof testimonial.photo_url === "string") &&
    typeof testimonial.is_visible === "boolean"
  );
}

export function isPublicPageResponse(value: unknown): value is PublicPageResponse {
  if (typeof value !== "object" || value === null) return false;
  const page = value as Record<string, unknown>;
  const servicesOk =
    page.services === undefined ||
    (Array.isArray(page.services) && page.services.every(isPublicServiceRecord));
  return (
    isPublicBusinessRecord(page.business) &&
    Array.isArray(page.portfolio) &&
    page.portfolio.every(isPublicPortfolioRecord) &&
    Array.isArray(page.products) &&
    page.products.every(isPublicProductRecord) &&
    servicesOk &&
    Array.isArray(page.testimonials) &&
    page.testimonials.every(isPublicTestimonialRecord)
  );
}

export function toPublicPageContent(response: PublicPageResponse): PublicPageContent {
  const business = response.business;
  return {
    business: {
      id: business.id,
      name: business.name,
      slug: business.username,
      tagline: "",
      bio: business.bio ?? "",
      category: business.category ?? "",
      location: business.address ?? "",
      email: business.email ?? "",
      phone: business.phone ?? "",
      instagram: business.social_links.instagram ?? "",
      coverImage: business.cover_url ?? "",
      isPublished: business.is_published,
      logoUrl: business.logo_url ?? "",
      socialLinks: business.social_links,
      theme: business.theme,
    },
    projects: response.portfolio
      .filter((project) => project.is_visible && project.business_id === business.id)
      .map((project) => ({
        id: String(project.id),
        title: project.title,
        category: project.category ?? "",
        caption: project.description ?? "",
        image: project.image_url ?? "",
        projectUrl: project.project_url ?? "",
        isVisible: project.is_visible,
      })),
    offerings: [
      ...(response.services ?? [])
        .filter((service) => service.is_visible && service.business_id === business.id)
        .map((service) => ({
          id: `service-${service.id}`,
          type: "Service" as const,
          title: service.name,
          description: service.description ?? "",
          price: String(service.price),
          currency: normalizeCurrencyCode(service.currency),
          image: service.image_url ?? "",
          isVisible: service.is_visible,
          source: "service" as const,
        })),
      ...response.products
        .filter((product) => product.is_visible && product.business_id === business.id)
        .map((product) => ({
          id: String(product.id),
          type: product.type ?? ("Product" as const),
          title: product.name,
          description: product.description ?? "",
          price: product.price === null ? "" : String(product.price),
          currency: normalizeCurrencyCode(product.currency),
          image: product.image_url ?? "",
          category: product.category ?? "",
          contactUrl: product.contact_url ?? "",
          isVisible: product.is_visible,
        })),
    ],
    testimonials: response.testimonials
      .filter((testimonial) => testimonial.is_visible && testimonial.business_id === business.id)
      .map((testimonial) => ({
        id: String(testimonial.id),
        name: testimonial.customer_name,
        role: "",
        rating: testimonial.rating,
        review: testimonial.feedback,
        date: "",
        photoUrl: testimonial.photo_url ?? "",
        isVisible: testimonial.is_visible,
      })),
  };
}
