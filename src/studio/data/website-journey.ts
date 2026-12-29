export const WEBSITE_CREATION_STATES = [
  "no_website",
  "onboarding",
  "generating",
  "generated",
  "editing",
  "saved",
  "published",
] as const;

export type WebsiteCreationState = (typeof WEBSITE_CREATION_STATES)[number];

export type WebsiteEvidence = {
  hasStudioDraft: boolean;
  hasGeneratedDesign: boolean;
  hasServerStudioWebsite: boolean;
  hasLegacyDraft: boolean;
  isPublished: boolean;
  forceOnboarding?: boolean;
};

export type ResolvedWebsiteJourney = {
  state: WebsiteCreationState;
  openEditor: boolean;
  reason: "studio-draft" | "generated" | "server-studio" | "legacy" | "published" | "none" | "new-website";
};

/** Decide whether the builder should open the editor or first-time onboarding. */
export function resolveWebsiteJourney(evidence: WebsiteEvidence): ResolvedWebsiteJourney {
  if (evidence.forceOnboarding) {
    return { state: "onboarding", openEditor: false, reason: "new-website" };
  }
  if (evidence.hasStudioDraft) return { state: evidence.isPublished ? "published" : "editing", openEditor: true, reason: "studio-draft" };
  if (evidence.hasGeneratedDesign) return { state: "generated", openEditor: true, reason: "generated" };
  if (evidence.hasServerStudioWebsite) return { state: "generated", openEditor: true, reason: "server-studio" };
  if (evidence.hasLegacyDraft) return { state: "editing", openEditor: false, reason: "legacy" };
  if (evidence.isPublished) return { state: "published", openEditor: false, reason: "published" };
  return { state: "no_website", openEditor: false, reason: "none" };
}

export function studioBuilderPath(businessId?: number | null) {
  return businessId ? `/app/builder?business=${businessId}` : "/app/builder";
}

export function legacyBuilderPath(businessId?: number | null) {
  return businessId ? `/app/builder/legacy?business=${businessId}` : "/app/builder/legacy";
}

export function websiteEditorPath(_evidence: WebsiteEvidence, businessId?: number | null) {
  return studioBuilderPath(businessId);
}

export function studioDocumentId(owner: string, businessId: number) {
  return `experimental:${owner}:business-${businessId}`;
}

export function legacyStudioDocumentId(owner: string) {
  return `experimental:${owner}`;
}

export function defaultWebsitePrompt(name: string, category: string) {
  const business = name.trim() || "this business";
  const kind = category.trim();
  return kind
    ? `A clear, welcoming ${kind.toLowerCase()} website for ${business} that shows what we offer and makes it easy to get in touch.`
    : `A clear, welcoming website for ${business} that shows what we offer and makes it easy to get in touch.`;
}

export function examplePrompts(category: string) {
  const kind = category.toLowerCase();
  if (/restaurant|food|cafe|bakery|catering/.test(kind)) {
    return [
      "A warm neighbourhood site that highlights our bestsellers and makes ordering or visiting easy.",
      "Show our menu, story and reviews, with a clear way to reserve or get in touch.",
      "A refined food website for first-time visitors who want to know what to try.",
    ];
  }
  if (/photo|design|art|creative|fashion|studio/.test(kind)) {
    return [
      "A cinematic portfolio that puts the work first and makes booking a session simple.",
      "An elegant studio site for clients who want to see recent projects and enquire.",
      "A minimal creative website with a strong hero and a clear contact path.",
    ];
  }
  if (/agency|consult|freelance|market/.test(kind)) {
    return [
      "A confident agency website that explains our services and invites a project enquiry.",
      "A modern site for decision-makers who need proof of work and a clear next step.",
      "Show selected work, services and testimonials without a long sales pitch.",
    ];
  }
  return [
    "A welcoming website that explains what we do and makes it easy to get in touch.",
    "Show our services, proof and contact details for first-time visitors.",
    "A polished site focused on trust, clarity and one primary action.",
  ];
}
