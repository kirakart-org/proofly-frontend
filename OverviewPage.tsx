import React, { useState } from "react";
import {
  Eye, FolderOpen, Package, Star, MessageSquare, Check, ArrowRight, Copy, Share2,
  Pencil, ExternalLink, ChevronDown, Sparkles, Gift, X, Crown, Inbox, TrendingUp,
} from "lucide-react";

/* ------------------------------------------------------------------ *
 * Overview — redesigned for UX.
 *
 * FONTS: no font-family is set in this file, everything inherits your
 * current typography. Set DISPLAY to the class you already use for
 * "Welcome back, Jayasurya." (or leave "" to inherit).
 *
 * COLORS: shadcn tokens (bg-card, border-border, bg-primary ...), so your
 * existing violet primary and dark theme carry over.
 *
 * LAYOUT FIX: the old page sat in a narrow centred column with huge empty
 * margins. This one fills the content area up to max-w-[1240px] and uses
 * a 12-col grid: main (8) + side rail (4).
 * ------------------------------------------------------------------ */
const DISPLAY = "font-display"; // <- your existing heading class

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- data (replace with real props / queries) ---------- */
const BUSINESSES = [
  { id: "zepto", name: "Zepto Corporation", category: "Retail & Ecommerce", credits: 180 },
  { id: "studio", name: "Studio Photography", category: "Photography", credits: 110 },
  { id: "harbor", name: "Harbor Kitchen", category: "Food & Restaurant", credits: 50 },
];

const STATS = [
  { k: "Page views", v: "96", sub: "Total views", icon: Eye, tone: "text-sky-400 bg-sky-500/10" },
  { k: "Enquiries", v: "1", sub: "1 new, needs reply", icon: MessageSquare, tone: "text-violet-400 bg-violet-500/10", highlight: true },
  { k: "Products", v: "5", sub: "On your page", icon: Package, tone: "text-emerald-400 bg-emerald-500/10" },
  { k: "Portfolio items", v: "1", sub: "On your page", icon: FolderOpen, tone: "text-amber-400 bg-amber-500/10" },
  { k: "Testimonials", v: "0", sub: "Collect your first review", icon: Star, tone: "text-pink-400 bg-pink-500/10", cta: true },
];

const STEPS = [
  { title: "Complete your business profile", desc: "Zepto Corporation profile looks ready.", done: true },
  { title: "Add products to your page", desc: "5 products on your page.", done: true },
  { title: "Showcase your best work", desc: "1 portfolio item.", done: true },
  { title: "Add a little social proof", desc: "Send a review link to your first happy customer.", done: false, cta: "Start" },
];

const ENQUIRIES = [
  { name: "Ananya Rao", email: "ananya@example.com", fresh: true, when: "Today" },
];

/* ---------- pieces ---------- */

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cx("rounded-2xl border border-border bg-card/60", className)}>{children}</div>;
}

function CardHead({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5">
      <div>
        <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
        {sub && <p className="mt-0.5 text-[13px] text-muted-foreground">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

function BusinessSwitcher({ activeId, onChange }: { activeId: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const active = BUSINESSES.find(b => b.id === activeId)!;
  return (
    <div className="relative">
      <button onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2.5 rounded-xl border border-border bg-card/60 py-1.5 pl-1.5 pr-3 transition-colors hover:bg-card">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-[13px] font-semibold text-primary">
          {active.name[0]}
        </span>
        <span className="text-left">
          <span className="block text-[13px] font-medium leading-tight text-foreground">{active.name}</span>
          <span className="block text-[11px] leading-tight text-muted-foreground">{active.category}</span>
        </span>
        <ChevronDown className={cx("ml-1 h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <ul className="absolute left-0 top-full z-20 mt-2 w-64 rounded-xl border border-border bg-card p-1.5 shadow-2xl">
            {BUSINESSES.map(b => (
              <li key={b.id}>
                <button onClick={() => { onChange(b.id); setOpen(false); }}
                  className={cx("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted",
                    b.id === activeId && "bg-primary/10")}>
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-muted text-[12px] font-semibold text-foreground">{b.name[0]}</span>
                  <span className="flex-1 text-[13px] text-foreground">{b.name}</span>
                  {b.id === activeId && <Check className="h-4 w-4 text-primary" />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Checklist() {
  const done = STEPS.filter(s => s.done).length;
  const pct = Math.round((done / STEPS.length) * 100);
  return (
    <Card>
      <CardHead
        title="Make your page feel like you"
        sub="Four simple steps to help good-fit clients find Zepto Corporation."
        right={<span className="rounded-full bg-primary/10 px-2.5 py-1 text-[12px] font-medium tabular-nums text-primary">{done} of {STEPS.length} · {pct}%</span>}
      />
      <div className="mx-5 mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <ul className="p-2.5">
        {STEPS.map(s => (
          <li key={s.title}>
            <button className={cx(
              "group flex w-full items-center gap-3.5 rounded-xl px-3 py-3 text-left transition-colors",
              s.done ? "hover:bg-muted/50" : "bg-primary/[0.07] ring-1 ring-primary/25 hover:bg-primary/10",
            )}>
              <span className={cx("flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                s.done ? "bg-emerald-500/15 text-emerald-400" : "border-2 border-primary/50")}>
                {s.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cx("block text-[14px] font-medium", s.done ? "text-muted-foreground" : "text-foreground")}>{s.title}</span>
                <span className="block truncate text-[12px] text-muted-foreground">{s.desc}</span>
              </span>
              {s.cta
                ? <span className="rounded-lg bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground">{s.cta}</span>
                : <ArrowRight className="h-4 w-4 text-muted-foreground/40 transition-all group-hover:translate-x-0.5 group-hover:text-foreground" />}
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function YourPage() {
  const [copied, setCopied] = useState(false);
  const url = "zepto-corporation.prooflynk.app";
  return (
    <Card>
      <CardHead title="Your page" sub="One link. All the good stuff."
        right={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400 ring-1 ring-inset ring-emerald-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Published
          </span>} />
      <div className="space-y-3 p-5">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-background/40 py-1.5 pl-3 pr-1.5">
          <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-muted-foreground">https://{url}</span>
          <button onClick={() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }}
            className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:bg-muted/70">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-border">
          <div className="h-14 bg-gradient-to-br from-primary/30 to-primary/5" />
          <div className="bg-background/40 px-3 py-2.5">
            <div className="text-[13px] font-semibold text-foreground">Zepto Corporation</div>
            <div className="text-[11px] text-muted-foreground">Live preview</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted">
            <ExternalLink className="h-3.5 w-3.5" /> Preview
          </button>
          <button className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted">
            <Share2 className="h-3.5 w-3.5" /> Share
          </button>
          <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary py-2 text-[12px] font-medium text-primary-foreground transition-opacity hover:opacity-90">
            <Pencil className="h-3.5 w-3.5" /> Edit page
          </button>
        </div>
      </div>
    </Card>
  );
}

function AiCredits() {
  const total = 1000, used = 340;
  const pct = (used / total) * 100;
  return (
    <Card>
      <CardHead title="AI credits" sub="Shared across all your businesses."
        right={<span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-400"><Crown className="h-3 w-3" /> Pro</span>} />
      <div className="p-5">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[28px] font-semibold leading-none tabular-nums text-foreground">{(total - used).toLocaleString()}</div>
            <div className="mt-1 text-[12px] text-muted-foreground">credits remaining</div>
          </div>
          <div className="text-right text-[12px] text-muted-foreground tabular-nums">{used} of {total.toLocaleString()} used</div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-gradient-to-r from-primary to-violet-400" style={{ width: `${pct}%` }} />
        </div>

        <ul className="mt-4 space-y-2.5">
          {BUSINESSES.map(b => (
            <li key={b.id} className="flex items-center gap-3 text-[12px]">
              <span className="w-32 truncate text-muted-foreground">{b.name}</span>
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-primary/60" style={{ width: `${(b.credits / used) * 100}%` }} />
              </span>
              <span className="w-8 text-right font-medium tabular-nums text-foreground">{b.credits}</span>
            </li>
          ))}
        </ul>

        <button className="mt-4 w-full rounded-lg border border-border py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-muted">
          Manage plan
        </button>
      </div>
    </Card>
  );
}

function Invite() {
  const invited = 0, goal = 5;
  return (
    <Card className="overflow-hidden border-primary/25 bg-gradient-to-br from-primary/15 via-card/60 to-card/60">
      <div className="p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/20 text-primary"><Gift className="h-[18px] w-[18px]" /></span>
          <div>
            <div className="text-[14px] font-semibold text-foreground">Invite &amp; earn Pro</div>
            <div className="text-[12px] text-muted-foreground">{invited} of {goal} invited · {goal - invited} more to unlock</div>
          </div>
        </div>
        <div className="mt-3 flex gap-1">
          {Array.from({ length: goal }).map((_, i) => (
            <span key={i} className={cx("h-1.5 flex-1 rounded-full", i < invited ? "bg-primary" : "bg-muted")} />
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <button className="flex-1 rounded-lg bg-primary py-2 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90">Invite friends</button>
          <button className="rounded-lg px-3 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground">Details</button>
        </div>
      </div>
    </Card>
  );
}

/* ---------- page ---------- */

export default function OverviewPage() {
  const [bizId, setBizId] = useState("zepto");
  const [showFeedback, setShowFeedback] = useState(true);

  return (
    <div className="mx-auto w-full max-w-[1240px] px-8 py-10">
      {/* header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Your workspace</p>
          <h1 className={cx("mt-2 text-[34px] font-semibold leading-none tracking-tight text-foreground", DISPLAY)}>
            Welcome back, Jayasurya.
          </h1>
          <p className="mt-2 text-[14px] text-muted-foreground">
            A little snapshot of Zepto Corporation, and what’s coming your way.
          </p>
        </div>
        <BusinessSwitcher activeId={bizId} onChange={setBizId} />
      </div>

      {/* stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {STATS.map(s => (
          <button key={s.k}
            className={cx(
              "group rounded-2xl border bg-card/60 p-4 text-left transition-all hover:-translate-y-0.5 hover:bg-card",
              s.highlight ? "border-primary/40" : "border-border hover:border-foreground/20",
            )}>
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-muted-foreground">{s.k}</span>
              <span className={cx("flex h-7 w-7 items-center justify-center rounded-lg", s.tone)}>
                <s.icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-3 text-[30px] font-semibold leading-none tabular-nums text-foreground">{s.v}</div>
            <div className={cx("mt-2 flex items-center gap-1 text-[12px]", s.cta ? "text-primary" : "text-muted-foreground")}>
              {s.highlight && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
              {s.sub}
              {s.cta && <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />}
            </div>
          </button>
        ))}
      </div>

      {/* two columns */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Checklist />

          <Card>
            <CardHead title="Recent enquiries" sub="People who reached out through your page."
              right={<a href="#" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">See all <ArrowRight className="h-3.5 w-3.5" /></a>} />
            <ul className="p-2.5">
              {ENQUIRIES.length === 0 && (
                <li className="flex flex-col items-center gap-2 py-10 text-center">
                  <Inbox className="h-6 w-6 text-muted-foreground/50" />
                  <p className="text-[13px] text-muted-foreground">No enquiries yet. Share your link to get started.</p>
                </li>
              )}
              {ENQUIRIES.map(e => (
                <li key={e.email}>
                  <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted/50">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-[12px] font-semibold text-primary">
                      {e.name.split(" ").map(p => p[0]).join("")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-medium text-foreground">{e.name}</span>
                      <span className="block truncate text-[12px] text-muted-foreground">{e.email}</span>
                    </span>
                    <span className="text-[12px] text-muted-foreground">{e.when}</span>
                    {e.fresh && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400 ring-1 ring-inset ring-emerald-500/20">New</span>}
                    <span className="rounded-lg border border-border px-3 py-1.5 text-[12px] font-medium text-foreground">Reply</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          {showFeedback && (
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card/40 px-4 py-3">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="flex-1 text-[13px] text-foreground">How was setup? Your feedback shapes what we build next.</span>
              <button className="rounded-lg bg-primary/10 px-3 py-1.5 text-[12px] font-medium text-primary transition-colors hover:bg-primary/20">Share feedback</button>
              <button aria-label="Dismiss" onClick={() => setShowFeedback(false)} className="rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <YourPage />
          <AiCredits />
          <Invite />
        </div>
      </div>
    </div>
  );
}
