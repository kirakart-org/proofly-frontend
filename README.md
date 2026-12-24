# Prooflynk frontend

This folder contains a Vite + React + TypeScript frontend with shadcn-style UI
primitives. It opens on the public landing page; use **Create your page** to
enter the interactive workspace.

## Run locally

```powershell
cd frontend
npm install
npm run dev
```

Open the localhost URL printed by Vite. To create a production build, run
`npm run build`.

The authenticated workspace uses the existing business APIs for profiles,
products, services, portfolio items, testimonials, and enquiries. Website
builder design preferences and other UI-only demo state are stored in this
browser's local storage.

## Website Builder

The authenticated workspace includes **Website Builder** below **Enquiries**.
It reuses the public business-page sections and loads the signed-in business's
products, services, portfolio, and testimonials through the existing API. The
full-screen editor has a structured Sections, Pages, and Design inspector,
desktop/tablet/mobile preview, and an AI assistant. History and Settings remain
available from the inspector footer. It supports local undo/redo and saved
versions, and publishes through the existing business-profile endpoint. The
current endpoint publishes the business profile and brand palette; section
layout, font, corner radius, domain, and custom SEO preferences remain local
draft settings until backend support is added.

Website layout, visual preferences, SEO preview values, domain preferences,
and version history are stored in browser `localStorage`, namespaced by the
signed-in Prooflynk account. The assistant applies supported instructions to the
structured website/profile draft locally; it does not make an AI request.
Publishing uses Prooflynk's existing public business-page URL. Custom-domain
connection and custom SEO persistence are not available in the current backend
and are labeled as local-only settings in the UI.

## Main paths

- `src/components/site/landing-page.tsx` — marketing landing page
- `src/components/site/dashboard-layout.tsx` — responsive workspace navigation
- `src/components/site/workspace-page.tsx` — business editor and management views
- `src/components/builder/WebsiteBuilder.tsx` — small-business website builder
- `src/lib/builder/website-config.ts` — structured website configuration and local draft storage
- `src/components/site/public-profile-page.tsx` — shareable profile and enquiry form
- `src/components/ui/` — reusable shadcn-style UI components
- `src/hooks/use-proofly.tsx` — demo state and local persistence
