import React, { useMemo, useState } from "react";
import {
  Search, Plus, ExternalLink, MoreHorizontal, ShoppingBag, Camera, UtensilsCrossed,
  ChevronRight, Sparkles, Check, Circle, Eye, Wand2, MapPin, Globe, Info,
} from "lucide-react";

/* ------------------------------------------------------------------ *
 * My Businesses — redesigned for UX.
 *
 * FONTS: this file sets NO font-family anywhere, so everything inherits
 * your existing typography. The only hook is DISPLAY below: replace it
 * with whatever class you already use on the "My Businesses" heading
 * (e.g. "font-serif", "font-display"). Leave it "" to inherit.
 *
 * COLORS: uses shadcn tokens (bg-card, border-border, bg-primary, ...)
 * so your existing indigo/violet primary and dark theme carry over.
 * ------------------------------------------------------------------ */
const DISPLAY = "font-display"; // <- your existing heading class

type Status = "published" | "draft";
type Biz = {
  id: string; name: string; category: string; status: Status; slug: string;
  headline: string; about: string; does: string; address: string; theme: string;
  icon: React.ElementType; created: string; views: number; enquiries: number;
};

const SEED: Biz[] = [
  {
    id: "zepto", name: "Zepto Corporation", category: "Retail & Ecommerce", status: "published",
    slug: "zepto-corporation", icon: ShoppingBag, created: "12 Nov 2026", views: 1284, enquiries: 18,
    headline: "Quick and convenient online shopping for everyday essentials.",
    about: "Zepto Corporation delivers groceries and household essentials with a focus on speed, reliability, and a clean shopping experience for busy customers.",
    does: "Online retail & grocery delivery", address: "Chennai, Tamil Nadu, India", theme: "Modern (Minimal)",
  },
  {
    id: "studio", name: "Studio Photography", category: "Photography", status: "published",
    slug: "studio-photography", icon: Camera, created: "02 Nov 2026", views: 642, enquiries: 7,
    headline: "", about: "", does: "", address: "", theme: "Modern (Minimal)",
  },
  {
    id: "harbor", name: "Harbor Kitchen", category: "Food & Restaurant", status: "draft",
    slug: "harbor-kitchen", icon: UtensilsCrossed, created: "28 Nov 2026", views: 0, enquiries: 0,
    headline: "", about: "", does: "", address: "", theme: "Modern (Minimal)",
  },
];

const CATEGORIES = ["Retail & Ecommerce", "Photography", "Food & Restaurant", "Services", "Health & Fitness"];
const THEMES = ["Modern (Minimal)", "Bold", "Classic", "Editorial"];
const TABS = ["Business details", "Contact & location", "Social links", "Advanced"] as const;

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- small building blocks ---------- */

function StatusPill({ status }: { status: Status }) {
  const live = status === "published";
  return (
    <span className={cx(
      "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
      live ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20" : "bg-amber-500/10 text-amber-400 ring-amber-500/20",
    )}>
      <span className={cx("h-1.5 w-1.5 rounded-full", live ? "bg-emerald-400" : "bg-amber-400")} />
      {live ? "Published" : "Draft"}
    </span>
  );
}

function Field({ label, hint, counter, children, className }: {
  label: string; hint?: string; counter?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <label className={cx("block", className)}>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[13px] font-medium text-foreground">{label}</span>
        {counter && <span className="text-[11px] tabular-nums text-muted-foreground">{counter}</span>}
      </div>
      {children}
      {hint && <p className="mt-1.5 text-[12px] leading-snug text-muted-foreground">{hint}</p>}
    </label>
  );
}

const inputCls =
  "w-full rounded-lg border border-border bg-background/40 px-3 py-2.5 text-[14px] text-foreground " +
  "placeholder:text-muted-foreground/60 transition-colors hover:border-foreground/20 " +
  "focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15";

/* ---------- left: business list ---------- */

function BusinessList({ items, activeId, onSelect }: {
  items: Biz[]; activeId: string; onSelect: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | Status>("all");

  const shown = useMemo(
    () => items.filter(b =>
      (filter === "all" || b.status === filter) &&
      b.name.toLowerCase().includes(q.toLowerCase())),
    [items, q, filter],
  );

  return (
    <aside className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q} onChange={e => setQ(e.target.value)} placeholder="Search businesses"
          className={cx(inputCls, "pl-9")}
        />
      </div>

      <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-card/50 p-1">
        {(["all", "published", "draft"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={cx(
              "rounded-md py-1.5 text-[12px] font-medium capitalize transition-colors",
              filter === f ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground",
            )}>
            {f}
          </button>
        ))}
      </div>

      <ul className="flex flex-col gap-2">
        {shown.map(b => {
          const active = b.id === activeId;
          return (
            <li key={b.id}>
              <button onClick={() => onSelect(b.id)}
                className={cx(
                  "group relative flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all",
                  active
                    ? "border-primary/40 bg-primary/10 shadow-[0_0_0_1px_hsl(var(--primary)/0.15)]"
                    : "border-border bg-card/50 hover:border-foreground/20 hover:bg-card",
                )}>
                {active && <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-primary" />}
                <span className={cx(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                  active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground",
                )}>
                  <b.icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-foreground">{b.name}</span>
                  <span className="mt-0.5 flex items-center gap-2">
                    <span className="truncate text-[12px] text-muted-foreground">{b.category}</span>
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1.5">
                  <StatusPill status={b.status} />
                  <ChevronRight className={cx("h-4 w-4 transition-transform",
                    active ? "text-primary" : "text-muted-foreground/50 group-hover:translate-x-0.5")} />
                </span>
              </button>
            </li>
          );
        })}
        {shown.length === 0 && (
          <li className="rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            No businesses match your search.
          </li>
        )}
      </ul>

      <button className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border py-3 text-[13px] font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary">
        <Plus className="h-4 w-4" /> Add another business
      </button>
    </aside>
  );
}

/* ---------- right: detail ---------- */

function completeness(b: Biz) {
  const checks = [
    { label: "Business name", done: !!b.name },
    { label: "Headline", done: b.headline.trim().length > 10 },
    { label: "About section", done: b.about.trim().length > 60 },
    { label: "What you do", done: !!b.does.trim() },
    { label: "Address", done: !!b.address.trim() },
  ];
  const pct = Math.round((checks.filter(c => c.done).length / checks.length) * 100);
  return { checks, pct };
}

function Detail({ saved, onSave, onToggleStatus }: {
  saved: Biz; onSave: (b: Biz) => void; onToggleStatus: (id: string) => void;
}) {
  const [draft, setDraft] = useState<Biz>(saved);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Business details");

  // reset when switching business
  React.useEffect(() => setDraft(saved), [saved.id]); // eslint-disable-line

  const dirty = JSON.stringify({ ...draft, status: 0 }) !== JSON.stringify({ ...saved, status: 0 });
  const set = <K extends keyof Biz>(k: K, v: Biz[K]) => setDraft(d => ({ ...d, [k]: v }));
  const { checks, pct } = completeness(draft);
  const live = saved.status === "published";

  return (
    <section className="relative flex min-w-0 flex-col rounded-2xl border border-border bg-card/60">
      {/* header */}
      <header className="flex flex-wrap items-center gap-4 border-b border-border p-5">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <saved.icon className="h-6 w-6" strokeWidth={1.6} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <h2 className={cx("truncate text-[22px] font-semibold tracking-tight text-foreground", DISPLAY)}>{saved.name}</h2>
            <StatusPill status={saved.status} />
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <Globe className="h-3.5 w-3.5" /> prooflynk.app/{saved.slug}
            <span className="text-border">•</span> Created {saved.created}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-muted">
            <Eye className="h-4 w-4" /> Preview
          </button>
          <button className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-[13px] font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90">
            Open builder <ExternalLink className="h-3.5 w-3.5" />
          </button>
          <button aria-label="More" className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* quick stats */}
      <div className="grid grid-cols-3 divide-x divide-border border-b border-border">
        {[
          { k: "Page views", v: saved.views.toLocaleString() },
          { k: "Enquiries", v: saved.enquiries },
          { k: "Visibility", v: live ? "Public" : "Hidden" },
        ].map(s => (
          <div key={s.k} className="px-5 py-3">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{s.k}</div>
            <div className="mt-0.5 text-[16px] font-semibold tabular-nums text-foreground">{s.v}</div>
          </div>
        ))}
      </div>

      {/* tabs */}
      <nav className="flex gap-1 overflow-x-auto border-b border-border px-3">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={cx(
              "relative whitespace-nowrap px-3 py-3 text-[13px] font-medium transition-colors",
              tab === t ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}>
            {t}
            {tab === t && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary" />}
          </button>
        ))}
      </nav>

      {/* body */}
      <div className="grid gap-6 p-5 pb-24 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {tab === "Business details" ? (
            <div className="flex flex-col gap-6">
              <div>
                <h3 className={cx("text-[18px] font-semibold tracking-tight text-foreground", DISPLAY)}>Start with the essentials</h3>
                <p className="mt-1 text-[13px] text-muted-foreground">Give people a clear, warm introduction to what you do.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Business name">
                  <input className={inputCls} value={draft.name} onChange={e => set("name", e.target.value)} />
                </Field>
                <Field label="Category">
                  <select className={inputCls} value={draft.category} onChange={e => set("category", e.target.value)}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </Field>
              </div>

              <Field label="Headline" counter={`${draft.headline.length}/90`}
                hint="Shown at the top of your page. One sentence that says what you offer.">
                <input className={inputCls} maxLength={90} value={draft.headline}
                  placeholder="e.g. Fresh groceries at your door in 10 minutes"
                  onChange={e => set("headline", e.target.value)} />
              </Field>

              <Field label="About your business" counter={`${draft.about.length}/400`}>
                <div className="relative">
                  <textarea rows={4} maxLength={400} className={cx(inputCls, "resize-none pb-11")}
                    value={draft.about} placeholder="Tell customers who you are, what you offer and why they can trust you."
                    onChange={e => set("about", e.target.value)} />
                  <button type="button"
                    className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1 text-[12px] font-medium text-primary transition-colors hover:bg-primary/20">
                    <Wand2 className="h-3.5 w-3.5" /> Improve with AI
                  </button>
                </div>
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="What do you do?">
                  <input className={inputCls} value={draft.does} placeholder="e.g. Wedding photography"
                    onChange={e => set("does", e.target.value)} />
                </Field>
                <Field label="Business address">
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input className={cx(inputCls, "pl-9")} value={draft.address} placeholder="City, State, Country"
                      onChange={e => set("address", e.target.value)} />
                  </div>
                </Field>
              </div>

              <Field label="Theme">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {THEMES.map(t => (
                    <button key={t} type="button" onClick={() => set("theme", t)}
                      className={cx(
                        "rounded-lg border px-3 py-2.5 text-left text-[13px] transition-colors",
                        draft.theme === t
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                      )}>
                      <span className="flex items-center justify-between">
                        {t} {draft.theme === t && <Check className="h-3.5 w-3.5 text-primary" />}
                      </span>
                    </button>
                  ))}
                </div>
              </Field>
            </div>
          ) : (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border text-center">
              <Info className="h-5 w-5 text-muted-foreground" />
              <p className="text-[13px] text-muted-foreground">“{tab}” fields go here.</p>
            </div>
          )}
        </div>

        {/* right rail */}
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-border bg-background/40 p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-foreground">Page completeness</span>
              <span className="text-[13px] font-semibold tabular-nums text-primary">{pct}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
            <ul className="mt-3 flex flex-col gap-1.5">
              {checks.map(c => (
                <li key={c.label} className="flex items-center gap-2 text-[12px]">
                  {c.done
                    ? <Check className="h-3.5 w-3.5 text-emerald-400" />
                    : <Circle className="h-3.5 w-3.5 text-muted-foreground/50" />}
                  <span className={c.done ? "text-muted-foreground line-through decoration-muted-foreground/40" : "text-foreground"}>
                    {c.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-background/40">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <span className="text-[12px] font-medium text-foreground">Live preview</span>
              <span className="text-[11px] text-muted-foreground">updates as you type</span>
            </div>
            <div className="p-4">
              <div className="mb-3 h-16 rounded-lg bg-gradient-to-br from-primary/30 to-primary/5" />
              <div className="text-[14px] font-semibold leading-tight text-foreground">{draft.name || "Your business"}</div>
              <div className="mt-1 text-[12px] leading-snug text-muted-foreground">
                {draft.headline || "Your headline appears here."}
              </div>
              <div className="mt-3 inline-flex rounded-md bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground">Contact us</div>
            </div>
          </div>

          <button onClick={() => onToggleStatus(saved.id)}
            className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-left transition-colors hover:bg-muted">
            <span>
              <span className="block text-[13px] font-medium text-foreground">{live ? "Unpublish page" : "Publish page"}</span>
              <span className="block text-[12px] text-muted-foreground">{live ? "Hide it from the public" : "Make it visible to everyone"}</span>
            </span>
            <span className={cx("relative h-5 w-9 rounded-full transition-colors", live ? "bg-emerald-500" : "bg-muted")}>
              <span className={cx("absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all", live ? "left-[18px]" : "left-0.5")} />
            </span>
          </button>
        </div>
      </div>

      {/* sticky save bar: only appears when something changed */}
      <div className={cx(
        "pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4 transition-all duration-200",
        dirty ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
      )}>
        <div className="pointer-events-auto flex w-full max-w-xl items-center gap-3 rounded-xl border border-border bg-card/95 px-4 py-2.5 shadow-2xl backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          <span className="flex-1 text-[13px] text-foreground">You have unsaved changes</span>
          <button onClick={() => setDraft(saved)}
            className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground">
            Discard
          </button>
          <button onClick={() => onSave(draft)}
            className="rounded-lg bg-primary px-3.5 py-1.5 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90">
            Save changes
          </button>
        </div>
      </div>
    </section>
  );
}

/* ---------- page ---------- */

export default function MyBusinessesPage() {
  const [items, setItems] = useState<Biz[]>(SEED);
  const [activeId, setActiveId] = useState(SEED[0].id);
  const active = items.find(b => b.id === activeId)!;

  const published = items.filter(b => b.status === "published").length;

  return (
    <div className="mx-auto w-full max-w-[1240px] px-8 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Business management</p>
          <h1 className={cx("mt-2 text-[34px] font-semibold leading-none tracking-tight text-foreground", DISPLAY)}>My Businesses</h1>
          <p className="mt-2 text-[14px] text-muted-foreground">
            {items.length} businesses · {published} live · {items.length - published} in draft
          </p>
        </div>
        <button className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90">
          <Plus className="h-4 w-4" /> Add new business
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <BusinessList items={items} activeId={activeId} onSelect={setActiveId} />
        <Detail
          saved={active}
          onSave={b => setItems(xs => xs.map(x => (x.id === b.id ? b : x)))}
          onToggleStatus={id => setItems(xs => xs.map(x =>
            x.id === id ? { ...x, status: x.status === "published" ? "draft" : "published" } : x))}
        />
      </div>
    </div>
  );
}
