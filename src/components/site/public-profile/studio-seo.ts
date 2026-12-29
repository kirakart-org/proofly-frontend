import { useEffect } from "react";
import { getPublicProfileUrl } from "../../../lib/public-profile";
import type { StudioData } from "../../../studio/library/config";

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

function heroImage(data: StudioData) {
  const hero = data.content.find((section) => section.type === "Hero");
  const image = hero?.props && "image" in hero.props ? hero.props.image : "";
  return typeof image === "string" && /^https?:\/\//i.test(image) ? image : "";
}

function truncate(value: string, limit: number) {
  const text = value.trim();
  return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
}

export function useStudioPublicSeo(
  snapshot: { title: string; description: string; studioData: StudioData } | null,
  username: string,
) {
  useEffect(() => {
    if (!snapshot) return;
    const undo: Array<() => void> = [];
    const canonical = getPublicProfileUrl(username) || window.location.href.split("#")[0];
    const title = `${snapshot.title} | Prooflynk`;
    const description = truncate(snapshot.description || `${snapshot.title} on Prooflynk.`, 160);
    const image = heroImage(snapshot.studioData);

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
    script.id = "studio-jsonld";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: snapshot.title,
      description,
      url: canonical,
    }).replace(/</g, "\\u003c");
    document.head.appendChild(script);
    undo.push(() => script.remove());

    return () => undo.reverse().forEach((fn) => fn());
  }, [snapshot, username]);
}
