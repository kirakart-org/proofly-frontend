import type {
  BuilderProject,
  DatabaseTable,
  PreviewElement,
  ProjectFile,
  ProjectSnapshot,
  Version,
} from "./types";

export const mockGitHubRepositories = [
  { name: "prooflynk/demo-store", branches: ["main", "develop"] },
  { name: "studio/booking-platform", branches: ["main", "staging"] },
  { name: "northstar/crm-dashboard", branches: ["main", "develop", "staging"] },
];

const now = new Date();
const iso = (daysAgo = 0) => new Date(now.getTime() - daysAgo * 86_400_000).toISOString();

function makeFiles(name: string, title: string, subtitle: string, color: string): ProjectFile[] {
  const jsxText = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{/g, "&#123;").replace(/\}/g, "&#125;");
  const safeTitle = jsxText(title);
  const safeSubtitle = jsxText(subtitle);
  return [
    {
      path: "package.json",
      language: "json",
      updatedAt: iso(2),
      content: `{\n  "name": "${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}",\n  "version": "0.1.0",\n  "scripts": { "dev": "next dev", "build": "next build" },\n  "dependencies": { "next": "^15.0.0", "react": "^19.0.0" }\n}`,
    },
    {
      path: "app/page.tsx",
      language: "typescript",
      updatedAt: iso(1),
      content: `export default function HomePage() {\n  return (\n    <main>\n      <nav id="site-nav">Studio / Home / About</nav>\n      <section className="hero">\n        <p id="hero-eyebrow" className="eyebrow">A NEW WAY TO CREATE</p>\n        <h1 id="hero-title">${safeTitle}</h1>\n        <p id="hero-subtitle" className="subtitle">${safeSubtitle}</p>\n        <button id="hero-cta">Get started</button>\n        <img id="hero-image" src="" alt="Project preview" />\n      </section>\n      <section className="features"><h2 id="feature-title">Made for your next big idea</h2></section>\n    </main>\n  );\n}`,
    },
    {
      path: "app/layout.tsx",
      language: "typescript",
      updatedAt: iso(2),
      content: `export const metadata = { title: "${name}", description: "${subtitle}" };\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return <html lang="en"><body>{children}</body></html>;\n}`,
    },
    {
      path: "app/globals.css",
      language: "css",
      updatedAt: iso(1),
      content: `:root { --brand: ${color}; --ink: #17211d; --paper: #f7f8f6; }\n* { box-sizing: border-box; }\nbody { margin: 0; color: var(--ink); background: var(--paper); font-family: Inter, sans-serif; }\n.hero { min-height: 620px; display: grid; align-content: center; justify-items: center; gap: 20px; padding: 64px 24px; text-align: center; }\n.hero h1 { max-width: 760px; margin: 0; font-size: clamp(42px, 7vw, 82px); line-height: 1.02; letter-spacing: -.05em; }\n.hero button { padding: 14px 22px; border: 0; border-radius: 999px; background: var(--brand); color: white; }\n.features { padding: 64px 8%; }`,
    },
    {
      path: "components/Navbar.tsx",
      language: "typescript",
      updatedAt: iso(2),
      content: `export function Navbar() {\n  return <header id="site-nav">Studio / Home / About</header>;\n}`,
    },
    {
      path: "components/Hero.tsx",
      language: "typescript",
      updatedAt: iso(1),
      content: `export function Hero() {\n  return <section className="hero"><p id="hero-eyebrow">A NEW WAY TO CREATE</p><h1 id="hero-title">${safeTitle}</h1><p id="hero-subtitle">${safeSubtitle}</p><button id="hero-cta">Get started</button><img id="hero-image" src="" alt="Project preview" /></section>;\n}`,
    },
    {
      path: "components/BookingForm.tsx",
      language: "typescript",
      updatedAt: iso(1),
      content: `export function BookingForm() {\n  return <form><label>Your name<input name="name" /></label><label>Email<input name="email" type="email" /></label><button>Request a booking</button></form>;\n}`,
    },
    {
      path: "components/Footer.tsx",
      language: "typescript",
      updatedAt: iso(1),
      content: `export function Footer() {\n  return <footer>© {new Date().getFullYear()} ${name}. Built with care.</footer>;\n}`,
    },
    {
      path: "lib/utils.ts",
      language: "typescript",
      updatedAt: iso(2),
      content: `export function cn(...values: Array<string | false | undefined>) {\n  return values.filter(Boolean).join(" ");\n}`,
    },
    {
      path: "README.md",
      language: "markdown",
      updatedAt: iso(2),
      content: `# ${name}\n\n${subtitle}\n\n## Getting started\n\nRun \`npm install\` and \`npm run dev\` to start the local development server.`,
    },
  ];
}

function makeElements(title: string, subtitle: string, color: string): PreviewElement[] {
  return [
    { id: "site-nav", name: "Navigation", tag: "header", filePath: "components/Navbar.tsx", lineNumber: 2, text: "Studio  /  Home  /  About", styles: { backgroundColor: "#ffffff", color: "#17211d", padding: "20px 36px", fontSize: "14px", fontWeight: "500", borderRadius: "0px", textAlign: "left", width: "100%" } },
    { id: "hero-eyebrow", name: "Eyebrow", tag: "p", filePath: "components/Hero.tsx", lineNumber: 2, text: "A NEW WAY TO CREATE", styles: { color, fontSize: "12px", fontWeight: "700", padding: "0px", margin: "0px", textAlign: "center" } },
    { id: "hero-title", name: "Hero title", tag: "h1", filePath: "components/Hero.tsx", lineNumber: 2, text: title, styles: { color: "#17211d", fontSize: "64px", fontWeight: "600", padding: "0px", margin: "0px", textAlign: "center", width: "760px" } },
    { id: "hero-subtitle", name: "Hero description", tag: "p", filePath: "components/Hero.tsx", lineNumber: 2, text: subtitle, styles: { color: "#66716b", fontSize: "18px", fontWeight: "400", padding: "0px", margin: "0px", textAlign: "center", width: "560px" } },
    { id: "hero-cta", name: "Primary button", tag: "button", filePath: "components/Hero.tsx", lineNumber: 2, text: "Get started", styles: { color: "#ffffff", backgroundColor: color, fontSize: "14px", fontWeight: "600", padding: "14px 24px", margin: "12px", borderRadius: "999px", textAlign: "center" } },
    { id: "hero-image", name: "Hero image", tag: "img", filePath: "components/Hero.tsx", lineNumber: 2, text: "", imageUrl: "", styles: { color: "#17211d", width: "220px", height: "105px", margin: "12px", borderRadius: "14px", objectFit: "cover" } },
    { id: "feature-title", name: "Section heading", tag: "h2", filePath: "app/page.tsx", lineNumber: 12, text: "Made for your next big idea", styles: { color: "#17211d", fontSize: "36px", fontWeight: "600", padding: "0px", margin: "0px", textAlign: "left" } },
  ];
}

function makeTables(projectName: string): DatabaseTable[] {
  return [
    {
      name: "users",
      columns: [{ name: "id", type: "number", nullable: false }, { name: "name", type: "text", nullable: false }, { name: "email", type: "email", nullable: false }, { name: "created_at", type: "date", nullable: false }],
      rows: [{ id: "1", name: "Taylor Morgan", email: "taylor@example.com", created_at: iso(4) }, { id: "2", name: "Jamie Lee", email: "jamie@example.com", created_at: iso(2) }],
    },
    {
      name: "bookings",
      columns: [{ name: "id", type: "number", nullable: false }, { name: "customer", type: "text", nullable: false }, { name: "email", type: "email", nullable: false }, { name: "status", type: "text", nullable: false }, { name: "amount", type: "number", nullable: false }],
      rows: [{ id: "101", customer: "Alex Rivera", email: "alex@example.com", status: "confirmed", amount: 240 }, { id: "102", customer: "Morgan Chen", email: "morgan@example.com", status: "pending", amount: 180 }],
    },
    {
      name: "products",
      columns: [{ name: "id", type: "number", nullable: false }, { name: "name", type: "text", nullable: false }, { name: "price", type: "number", nullable: false }, { name: "active", type: "boolean", nullable: false }],
      rows: [{ id: "201", name: `${projectName} starter`, price: 49, active: true }],
    },
  ];
}

function snapshot(files: ProjectFile[], elements: PreviewElement[]): ProjectSnapshot {
  return {
    files: structuredClone(files),
    preview: {
      route: "/", routes: ["/", "/about", "/dashboard"], status: "running", refreshedAt: iso(), elements: structuredClone(elements),
      features: [
        { id: "feature-1", title: "Thoughtful design", description: "Built around your idea" },
        { id: "feature-2", title: "Made for people", description: "Simple from the first click" },
        { id: "feature-3", title: "Ready to grow", description: "Flexible and responsive" },
      ],
      dashboardStats: [
        { id: "customers", label: "Active customers", value: "1,284" },
        { id: "revenue", label: "Monthly revenue", value: "$8,420" },
        { id: "conversion", label: "Conversion", value: "6.8%" },
      ],
      calendarDays: ["16", "17", "18", "19", "20", "21", "22"],
      calendarHeading: "Choose a time",
      calendarDescription: "Select a date that works for you.",
      dashboardEyebrow: "WORKSPACE OVERVIEW",
      dashboardGreeting: "Good morning",
      dashboardDescription: "Here is what is happening with your project today.",
      footerLinks: ["Privacy", "Contact"],
    },
  };
}

export function createDemoProject(ownerId: string, id: string, name: string, description: string, title: string, subtitle: string, color: string, daysAgo: number): BuilderProject {
  const files = makeFiles(name, title, subtitle, color);
  const elements = makeElements(title, subtitle, color);
  const preview = { ...snapshot(files, elements).preview, refreshedAt: iso(daysAgo) };
  const createdAt = iso(daysAgo);
  const version: Version = { id: `${id}-v1`, label: "Initial build", description: "Generated the first project version.", createdAt, snapshot: { files: structuredClone(files), preview: structuredClone(preview) } };
  return {
    id, ownerId, name, description, initialPrompt: description, status: "ready", createdAt, updatedAt: createdAt,
    files, preview, visualUndoStack: [], visualRedoStack: [],
    messages: [{ id: `${id}-m1`, role: "user", content: description, createdAt }, { id: `${id}-m2`, role: "assistant", content: `Your ${name} is ready. I created the core pages, components, and a starter database. Tell me what you would like to change next.`, createdAt: iso(Math.max(0, daysAgo - 0.1)) }],
    agentRun: { id: `${id}-run1`, status: "completed", stage: "Application ready", progress: 100, startedAt: createdAt, completedAt: createdAt },
    database: {
      development: makeTables(name),
      production: makeTables(name).map((table) => ({ ...table, rows: structuredClone(table.rows) })),
      migrations: [{ id: `${id}-mig1`, name: "Initial schema", appliedAt: createdAt, environment: "development" }],
      backups: [{ id: `${id}-backup1`, name: "Initial development backup", createdAt, environment: "development", tablesSnapshot: structuredClone(makeTables(name)) }],
      settings: { connectionPooling: true, maxConnections: 10 },
    },
    versions: [version],
    deployments: [{ id: `${id}-deploy1`, environment: "production", status: "deployed", url: `https://${id}.prooflynk-demo.app`, createdAt: iso(Math.max(0, daysAgo - 0.4)), provider: "Vercel", logs: ["Build queued", "Dependencies installed", "Build completed", "Published successfully"] }],
    logs: [{ id: `${id}-log1`, source: "agent", level: "success", message: "Initial project generated successfully.", createdAt }, { id: `${id}-log2`, source: "preview", level: "info", message: "Development preview server is running.", createdAt: iso(Math.max(0, daysAgo - 0.1)) }],
    environmentVariables: [{ key: "NEXT_PUBLIC_APP_NAME", value: name, environment: "development", secret: false }, { key: "DATABASE_URL", value: "mock://development/database", environment: "development", secret: true }, { key: "NEXT_PUBLIC_APP_NAME", value: name, environment: "production", secret: false }],
    secrets: [{ key: "PAYMENTS_SECRET_KEY", value: "mock_secret_demo_only", environment: "development", updatedAt: createdAt }],
    domains: [{ id: `${id}-domain1`, hostname: `${id}.prooflynk-demo.app`, prefix: "www", status: "connected", sslStatus: "active", autoRenew: true, records: [{ type: "CNAME", name: "www", value: "proxy.prooflynk-demo.app" }] }],
    github: { connected: false, repository: "", branch: "main", history: [] },
    figmaImports: [],
    scheduledJobs: [{ id: `${id}-job1`, name: "Daily data cleanup", schedule: "0 2 * * *", enabled: true, nextRunAt: iso(-1), lastRunStatus: "success", executionHistory: [{ id: `${id}-job1-run1`, status: "success", executedAt: iso(1) }] }],
    usage: { credits: 24, buildMinutes: 11, buildMinutesLimit: 60, previewHours: 8, previewHoursLimit: 100, storageMb: 38, storageMbLimit: 500, monthlySpend: 18.45, monthlySpendLimit: 75, monthlyLimit: 100 },
    settings: { name, description, framework: "Next.js", runtime: "Node.js", agentInstructions: "Keep the interface accessible, responsive, and consistent with the project design.", mcpServers: [], paused: false },
    analytics: { pageViews: 1420, visitors: 786, pageViewsChangePercent: 12.4, visitorsChangePercent: 8.2, averageSessionSeconds: 168, sources: [{ name: "Direct", value: 42 }, { name: "Search", value: 35 }, { name: "Social", value: 23 }], devices: [{ name: "Desktop", value: 58 }, { name: "Mobile", value: 35 }, { name: "Tablet", value: 7 }], dailyViews: Array.from({ length: 7 }, (_, index) => ({ day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index], views: [86, 124, 101, 156, 138, 179, 211][index] })) },
    payments: [{ id: "txn_1024", customer: "Alex Rivera", amount: 240, status: "succeeded", createdAt: iso(1) }, { id: "txn_1025", customer: "Jamie Lee", amount: 89, status: "pending", createdAt: iso(0.5) }],
    mobileBuilds: [{ id: `${id}-android1`, platform: "Android", version: "1.0.0", status: "ready", createdAt }],
    apiKeys: [{ id: `${id}-key1`, name: "Development API key", key: `pk_mock_${id}_dev`, createdAt }],
  };
}

export function createInitialProjects(ownerId: string): BuilderProject[] {
  return [
    createDemoProject(ownerId, "photo-studio", "Photography Booking Platform", "A premium booking website for a photography studio with session packages, availability, and client inquiries.", "Capture the moments that matter.", "Thoughtful photography for stories worth remembering.", "#4e6258", 2),
    createDemoProject(ownerId, "harbor-kitchen", "Restaurant Ordering System", "A modern restaurant ordering experience with a seasonal menu, online ordering, and pickup scheduling.", "Good food. Good company.", "Seasonal ingredients, thoughtfully prepared and ready when you are.", "#b46a43", 5),
    createDemoProject(ownerId, "northstar-crm", "SaaS CRM Dashboard", "A clean CRM dashboard for small teams to manage leads, accounts, and sales activity.", "Your pipeline, in focus.", "A calmer way to build meaningful customer relationships.", "#5362a8", 9),
  ];
}

export function makeVersionSnapshot(project: BuilderProject): ProjectSnapshot {
  return { files: structuredClone(project.files), preview: structuredClone(project.preview) };
}
