import assert from "node:assert/strict";
import test from "node:test";
import { toBusinessPayload } from "../business-profile";
import { createWebsiteConfig, loadWebsiteDraft, saveWebsiteDraft } from "./website-config";
import {
  loadAIWebsiteIntoEditor,
  mapAIWebsiteToEditor,
  type EditorWebsiteSnapshot,
} from "./ai-website";

const EXAMPLE_WEBSITE = {
  website: {
    type: "single_page",
    business_name: "Example Studio",
    theme: {
      primary_color: "#172554",
      font_style: "modern",
      visual_style: "minimal",
    },
    sections: [
      {
        type: "hero",
        heading: "Create Something Extraordinary",
        description: "Professional creative services...",
        cta: {
          label: "Explore Services",
          action: "scroll_to_services",
        },
      },
      {
        type: "about",
        heading: "About Us",
        description: "A studio focused on thoughtful brand work.",
      },
      { type: "services", items: [] },
      { type: "testimonials", items: [] },
      { type: "contact", items: [] },
    ],
  },
};

const FLAT_GENERATED_CONTENT = {
  website_type: "single_page",
  business_name: "Bloom & Root",
  tagline: "Thoughtful flowers for every moment",
  seo_title: "Bloom & Root | Local Florist",
  seo_description: "Seasonal flowers and thoughtful arrangements in Chennai.",
  sections: [
    {
      type: "hero",
      headline: "Flowers with meaning",
      description: "Seasonal arrangements made by hand.",
      primary_cta: { label: "Explore flowers", action: "scroll" },
      content: {
        logo_url: "https://cdn.example.com/bloom-logo.png",
        cover_url: "https://cdn.example.com/bloom-cover.jpg",
      },
    },
    {
      type: "product_catalog",
      items: [{
        name: "Sunday bouquet",
        description: "A seasonal bouquet.",
        price: 48,
        currency: "USD",
        image_url: "https://cdn.example.com/sunday-bouquet.jpg",
      }],
    },
    { type: "about_us", description: "A neighborhood flower studio." },
    {
      type: "services",
      items: [{ title: "Wedding flowers", description: "Florals for your day." }],
    },
    {
      type: "contact",
      contact_items: [
        { type: "email", value: "hello@bloom.example" },
        { type: "phone", value: "+1 555 0100" },
        { type: "location", value: "Chennai" },
      ],
    },
  ],
};

function currentSite(): EditorWebsiteSnapshot {
  return {
    business: {
      id: 7,
      name: "Old Name",
      slug: "old-name",
      tagline: "Old tagline",
      bio: "Old bio",
      category: "Design",
      location: "Chennai",
      email: "old@example.com",
      phone: "999",
      instagram: "oldstudio",
      coverImage: "https://cdn.example.com/cover.jpg",
      isPublished: true,
      logoUrl: "https://cdn.example.com/logo.jpg",
      socialLinks: { instagram: "oldstudio" },
      theme: "violet",
    },
    config: {
      sections: [
        { id: "hero", enabled: true },
        { id: "about", enabled: true },
        { id: "offerings", enabled: false },
        { id: "portfolio", enabled: true },
        { id: "testimonials", enabled: false },
        { id: "contact", enabled: true },
      ],
      accentColor: "#112233",
      cornerRadius: 12,
      style: "bold",
      font: "serif",
      seoTitle: "Old Name",
      seoDescription: "Old bio",
      customDomain: "www.old.example",
    },
    offerings: [{
      id: "existing-service",
      type: "Service",
      title: "Existing",
      description: "Keep me if services are absent",
      price: "10",
      image: "",
      source: "service",
    }],
    projects: [{
      id: "project-1",
      title: "Poster",
      category: "Print",
      caption: "A poster",
      image: "",
    }],
    testimonials: [{
      id: "existing-review",
      name: "Existing",
      role: "Client",
      rating: 5,
      review: "Great",
      date: "",
    }],
  };
}

test("maps the example website into the editor draft", () => {
  const result = mapAIWebsiteToEditor(EXAMPLE_WEBSITE, currentSite());
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.deepEqual(result.warnings, []);
  assert.deepEqual(
    result.draft.config.sections.map((section) => [section.id, section.enabled]),
    [
      ["hero", true],
      ["about", true],
      ["offerings", true],
      ["testimonials", true],
      ["contact", true],
      ["portfolio", false],
    ],
  );
  assert.equal(result.draft.config.accentColor, "#172554");
  assert.equal(result.draft.config.font, "sans");
  assert.equal(result.draft.config.style, "minimal");
  assert.equal(result.draft.config.cornerRadius, 12);
  assert.equal(result.draft.config.customDomain, "www.old.example");
  assert.equal(result.draft.business.name, "Example Studio");
  assert.equal(result.draft.business.tagline, "Create Something Extraordinary");
  assert.equal(
    result.draft.business.bio,
    "Professional creative services...\n\nA studio focused on thoughtful brand work.",
  );
  assert.equal(result.draft.business.isPublished, false);
  assert.equal(result.draft.business.id, 7);
  assert.equal(result.draft.business.slug, "old-name");
  assert.equal(result.draft.business.email, "old@example.com");
  assert.equal(result.draft.business.theme, "#172554 minimal");
  assert.deepEqual(result.draft.offerings, []);
  assert.deepEqual(result.draft.testimonials, []);
  assert.equal(result.draft.projects[0]?.title, "Poster");
  assert.equal(result.draft.config.seoTitle, "Example Studio");

  const payload = toBusinessPayload(result.draft.business, true);
  assert.equal(payload.name, "Example Studio");
  assert.equal(payload.username, "old-name");
  assert.equal(payload.is_published, false);
  assert.equal(payload.theme, "#172554 minimal");
  assert.equal(payload.email, "old@example.com");
});

test("maps flat generated_content and combines products and services in editor offerings", () => {
  const result = mapAIWebsiteToEditor(FLAT_GENERATED_CONTENT, currentSite());
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.draft.business.name, "Bloom & Root");
  assert.equal(result.draft.business.tagline, "Thoughtful flowers for every moment");
  assert.equal(result.draft.business.bio, "Seasonal arrangements made by hand.\n\nA neighborhood flower studio.");
  assert.equal(result.draft.business.logoUrl, "https://cdn.example.com/bloom-logo.png");
  assert.equal(result.draft.business.coverImage, "https://cdn.example.com/bloom-cover.jpg");
  assert.equal(result.draft.business.email, "hello@bloom.example");
  assert.equal(result.draft.business.phone, "+1 555 0100");
  assert.equal(result.draft.business.location, "Chennai");
  assert.deepEqual(result.draft.offerings.map(({ type, title, image }) => [type, title, image]), [
    ["Product", "Sunday bouquet", "https://cdn.example.com/sunday-bouquet.jpg"],
    ["Service", "Wedding flowers", ""],
  ]);
  assert.equal(result.draft.offerings[0]?.currency, "USD");
  assert.equal(result.draft.config.seoTitle, "Bloom & Root | Local Florist");
  assert.equal(result.draft.config.seoDescription, "Seasonal flowers and thoughtful arrangements in Chennai.");
  assert.deepEqual(
    result.draft.config.sections.filter((section) => section.enabled).map((section) => section.id),
    ["hero", "offerings", "about", "contact"],
  );
});

test("ignores and removes legacy API-backed editor content from browser storage", () => {
  const storage = new Map<string, string>();
  const originalWindow = globalThis.window;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
    },
  });

  try {
    const mapped = mapAIWebsiteToEditor(FLAT_GENERATED_CONTENT, currentSite());
    assert.equal(mapped.ok, true);
    if (!mapped.ok) return;
    const draft = mapped.draft;
    storage.set(
      "prooflynk:website-builder:user-7",
      JSON.stringify({
        config: draft.config,
        versions: [],
        editorContent: {
          business: draft.business,
          offerings: draft.offerings,
          projects: draft.projects,
          testimonials: draft.testimonials,
        },
      }),
    );

    const restored = loadWebsiteDraft(
      "user-7",
      createWebsiteConfig(currentSite().business, [], [], []),
    );
    assert.equal(restored.error, "");
    assert.equal("editorContent" in restored, false);
    assert.equal(restored.config.seoTitle, "Bloom & Root | Local Florist");

    saveWebsiteDraft("user-7", restored.config, restored.versions);
    const saved = JSON.parse(storage.get("prooflynk:website-builder:user-7") ?? "{}") as Record<string, unknown>;
    assert.equal("editorContent" in saved, false);
  } finally {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});

test("accepts the example website as a JSON string and loads it once", () => {
  const applied: EditorWebsiteSnapshot[] = [];
  const errors: string[][] = [];
  const loaded = loadAIWebsiteIntoEditor(JSON.stringify(EXAMPLE_WEBSITE), {
    current: currentSite(),
    apply: (draft) => applied.push(draft),
    onError: (nextErrors) => errors.push(nextErrors),
  });

  assert.equal(loaded, true);
  assert.equal(applied.length, 1);
  assert.deepEqual(errors, []);
  assert.equal(applied[0]?.business.isPublished, false);
  assert.equal(applied[0]?.config.sections.filter((section) => section.enabled).length, 5);
});

test("maps service, testimonial, and contact items onto existing editor records", () => {
  const result = mapAIWebsiteToEditor({
    website: {
      type: "single_page",
      business_name: "Example Studio",
      sections: [
        { type: "hero", heading: "Hello" },
        {
          type: "services",
          items: [
            { name: "Brand identity", description: "Logos and systems", price: 1200 },
            null,
            { title: "Web design", price: "800", image: "https://cdn.example.com/web.jpg" },
          ],
        },
        {
          type: "testimonials",
          items: [{ author: "Ada", role: "Founder", quote: "Wonderful work", rating: 4 }],
        },
        {
          type: "contact",
          items: [
            { type: "email", value: "hello@example.com" },
            { label: "Phone", value: "+91 90000 00000" },
            { type: "address", value: "Mumbai" },
          ],
        },
      ],
    },
  }, currentSite());

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.draft.offerings.map((item) => [item.id, item.title, item.price, item.type]), [
    ["ai-service-1-brand-identity", "Brand identity", "1200", "Service"],
    ["ai-service-3-web-design", "Web design", "800", "Service"],
  ]);
  assert.equal(result.draft.offerings[1]?.image, "https://cdn.example.com/web.jpg");
  assert.equal(result.draft.testimonials[0]?.id, "ai-testimonial-1-ada");
  assert.equal(result.draft.testimonials[0]?.name, "Ada");
  assert.equal(result.draft.testimonials[0]?.review, "Wonderful work");
  assert.equal(result.draft.testimonials[0]?.rating, 4);
  assert.equal(result.draft.business.email, "hello@example.com");
  assert.equal(result.draft.business.phone, "+91 90000 00000");
  assert.equal(result.draft.business.location, "Mumbai");
  assert.equal(result.warnings.some((warning) => warning.includes("Services item 2")), true);
});

test("preserves AI section order and keeps omitted editor sections available", () => {
  const result = mapAIWebsiteToEditor({
    website: {
      type: "single_page",
      sections: [
        { type: "contact" },
        { type: "about", description: "Our story" },
        { type: "hero", heading: "Welcome" },
      ],
    },
  }, currentSite());

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(
    result.draft.config.sections.map((section) => [section.id, section.enabled]),
    [
      ["contact", true],
      ["about", true],
      ["hero", true],
      ["offerings", false],
      ["portfolio", false],
      ["testimonials", false],
    ],
  );
  assert.equal(result.draft.offerings[0]?.id, "existing-service");
  assert.equal(result.draft.testimonials[0]?.id, "existing-review");
  assert.equal(result.draft.business.tagline, "Welcome");
  assert.equal(result.draft.business.bio, "Our story");
});

test("skips unknown sections without dropping the website", () => {
  const result = mapAIWebsiteToEditor({
    website: {
      type: "single_page",
      business_name: "Example Studio",
      sections: [
        { type: "hero", heading: "Hello" },
        { type: "faq", items: [{ question: "Hours?" }] },
        null,
        { heading: "Missing type" },
        { type: "about", description: "Still here" },
      ],
    },
  }, currentSite());

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(
    result.draft.config.sections.filter((section) => section.enabled).map((section) => section.id),
    ["hero", "about"],
  );
  assert.equal(result.warnings.some((warning) => warning.includes("faq")), true);
  assert.equal(result.warnings.some((warning) => warning.includes("not an object")), true);
  assert.equal(result.warnings.some((warning) => warning.includes("no type")), true);
  assert.equal(result.draft.business.bio, "Still here");
});

test("keeps the current theme when theme values are invalid", () => {
  const result = mapAIWebsiteToEditor({
    website: {
      type: "single_page",
      sections: [{ type: "hero" }],
      theme: {
        primary_color: "blueish",
        font_style: "comic",
        visual_style: "neon",
      },
    },
  }, currentSite());

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.draft.config.accentColor, "#112233");
  assert.equal(result.draft.config.font, "serif");
  assert.equal(result.draft.config.style, "bold");
  assert.equal(result.warnings.length, 3);
});

test("reports structural errors and does not apply a partial website", () => {
  const cases: Array<{ input: unknown; error: string }> = [
    { input: "{not json", error: "Invalid JSON" },
    { input: {}, error: "Missing website object." },
    { input: { website: null }, error: "Missing website object." },
    { input: { website: { type: "single_page" } }, error: "Missing sections." },
    { input: { website: { type: "single_page", sections: "hero" } }, error: "Website sections must be an array." },
    { input: { website: { type: "multi_page", sections: [] } }, error: "Only single-page websites" },
    { input: [], error: "JSON object" },
  ];

  for (const item of cases) {
    let applied = false;
    const errors: string[] = [];
    const loaded = loadAIWebsiteIntoEditor(item.input, {
      current: currentSite(),
      apply: () => { applied = true; },
      onError: (nextErrors) => errors.push(...nextErrors),
    });
    assert.equal(loaded, false, item.error);
    assert.equal(applied, false, item.error);
    assert.equal(errors.some((error) => error.includes(item.error)), true, errors.join(" | "));
  }
});

test("treats an empty section list as a draft with no enabled sections", () => {
  const result = mapAIWebsiteToEditor({
    website: { type: "single_page", business_name: "Example Studio", sections: [] },
  }, currentSite());

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.draft.config.sections.every((section) => !section.enabled), true);
  assert.equal(result.draft.business.name, "Example Studio");
  assert.equal(result.draft.business.isPublished, false);
  assert.equal(result.warnings.some((warning) => warning.includes("no sections")), true);
});
