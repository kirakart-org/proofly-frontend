import { useEffect } from "react";
import { getPublicProfileUrl } from "../../../lib/public-profile";
import type { PublicPageContent } from "./types";
import { cleanContact, safeExternalUrl, truncate } from "./utils";

type MetaKey = { attr: "name" | "property"; key: string };

function upsertMeta({ attr, key }: MetaKey, content: string, undo: Array<() => void>) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (element) {
    const previous = element.getAttribute("content");
    undo.push(() => {
      if (previous === null) element?.removeAttribute("content");
      else element?.setAttribute("content", previous);
    });
  } else {
    element = document.createElement("meta");
    element.setAttribute(attr, key);
    document.head.appendChild(element);
    const created = element;
    undo.push(() => created.remove());
  }
  element.setAttribute("content", content);
}

function absoluteUrl(value: string) {
  const url = safeExternalUrl(value);
  return url ?? "";
}

export function buildJsonLd(page: PublicPageContent, canonical: string) {
  const { business, offerings, testimonials } = page;
  const image = absoluteUrl(business.coverImage) || absoluteUrl(business.logoUrl ?? "");
  const email = cleanContact(business.email);
  const phone = cleanContact(business.phone);
  const address = cleanContact(business.location);
  const sameAs = Object.values(business.socialLinks ?? {})
    .map((value) => (cleanContact(value) ? safeExternalUrl(value) : null))
    .filter((value): value is string => Boolean(value));

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    url: canonical,
  };
  if (business.bio) data.description = truncate(business.bio, 300);
  if (image) data.image = image;
  if (email) data.email = email;
  if (phone) data.telephone = phone;
  if (address) data.address = { "@type": "PostalAddress", streetAddress: address };
  if (sameAs.length) data.sameAs = sameAs;
  if (testimonials.length) {
    const total = testimonials.reduce((sum, item) => sum + item.rating, 0);
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number((total / testimonials.length).toFixed(2)),
      reviewCount: testimonials.length,
      bestRating: 5,
      worstRating: 1,
    };
  }
  if (offerings.length) {
    data.hasOfferCatalog = {
      "@type": "OfferCatalog",
      name: `${business.name} products and services`,
      itemListElement: offerings.map((item) => {
        const itemOffered: Record<string, unknown> = {
          "@type": item.type === "Service" ? "Service" : "Product",
          name: item.title,
        };
        if (item.description) itemOffered.description = truncate(item.description, 300);
        const itemImage = absoluteUrl(item.image);
        if (itemImage) itemOffered.image = itemImage;
        const offer: Record<string, unknown> = { "@type": "Offer", itemOffered };
        const price = Number(item.price);
        if (item.price.trim() && Number.isFinite(price)) {
          offer.price = price;
          offer.priceCurrency = item.currency ?? "INR";
        }
        return offer;
      }),
    };
  }
  return data;
}

/** Title, description, OG/Twitter, canonical and JSON-LD for the public page. Restored on unmount. */
export function usePublicSeo(page: PublicPageContent | null, username: string) {
  useEffect(() => {
    if (!page) return;
    const { business } = page;
    const undo: Array<() => void> = [];
    const canonical = getPublicProfileUrl(username) || window.location.href.split("#")[0];
    const title = `${business.name} | Prooflynk`;
    const description = truncate(
      business.bio || `${business.name}${business.category ? ` — ${business.category}` : ""}. View products, work and get in touch.`,
      160,
    );
    const image = absoluteUrl(business.coverImage) || absoluteUrl(business.logoUrl ?? "");

    const previousTitle = document.title;
    document.title = title;
    undo.push(() => {
      document.title = previousTitle;
    });

    upsertMeta({ attr: "name", key: "description" }, description, undo);
    upsertMeta({ attr: "property", key: "og:type" }, "website", undo);
    upsertMeta({ attr: "property", key: "og:site_name" }, "Prooflynk", undo);
    upsertMeta({ attr: "property", key: "og:title" }, title, undo);
    upsertMeta({ attr: "property", key: "og:description" }, description, undo);
    upsertMeta({ attr: "property", key: "og:url" }, canonical, undo);
    upsertMeta({ attr: "name", key: "twitter:card" }, image ? "summary_large_image" : "summary", undo);
    upsertMeta({ attr: "name", key: "twitter:title" }, title, undo);
    upsertMeta({ attr: "name", key: "twitter:description" }, description, undo);
    if (image) {
      upsertMeta({ attr: "property", key: "og:image" }, image, undo);
      upsertMeta({ attr: "name", key: "twitter:image" }, image, undo);
    }

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (link) {
      const previousHref = link.getAttribute("href");
      undo.push(() => {
        if (previousHref === null) link?.removeAttribute("href");
        else link?.setAttribute("href", previousHref);
      });
    } else {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
      const created = link;
      undo.push(() => created.remove());
    }
    link.href = canonical;

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "pp-jsonld";
    script.textContent = JSON.stringify(buildJsonLd(page, canonical)).replace(/</g, "\\u003c");
    document.head.appendChild(script);
    undo.push(() => script.remove());

    return () => undo.reverse().forEach((fn) => fn());
  }, [page, username]);
}
