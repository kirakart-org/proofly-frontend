"use client";

import { useNavigate } from "react-router-dom";
import { useProofly } from "../../hooks/use-proofly";
import { saveLandingPrompt } from "../../lib/landing-prompt";
import SummitTeamsTemplate from "./summit-agreement-template";
import type {
  SttAccess,
  SttActivity,
  SttCta,
  SttDeal,
  SttFeatureTab,
  SttFooter,
  SttHero,
  SttLogo,
  SttNavLink,
  SttPlan,
  SttPricing,
  SttSection,
  SttStep,
  SttTestimonial,
  SttUser,
} from "./summit-agreement-template";
import background from "../../assets/background.png";
import demoVideo from "../../assets/video/prooflynk-demo.mp4";

const bg = (focus = "68% 38%") => ({
  src: background,
  alt: "Abstract network waves in blue and gold",
  focus,
});

const brand = {
  name: "Prooflynk",
  tagline: "Build and publish your website in under a minute.",
};

const nav: SttNavLink[] = [
  { label: "Features", to: "features" },
  { label: "How it works", to: "how" },
  { label: "Pricing", to: "pricing" },
];

const hero: SttHero = {
  eyebrow: "AI website builder for freelancers and small businesses",
  eyebrowTag: "LAUNCH IN 60 SECONDS",
  eyebrowFaces: [
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
    "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
  ],
  title: ["Tell AI about your business.", "Get your website ready to publish."],
  text: "Describe what you do. Edit the draft, publish it and share your link.",
  cta: "Create your free page",
  photo: bg("68% 38%"),
};

const logos: SttLogo[] = [
  { name: "Creators", glyph: "burst", style: "bold" },
  { name: "Studios", glyph: "ring", style: "caps" },
  { name: "Freelancers", glyph: "wave", style: "light" },
  { name: "Shops", glyph: "drop", style: "mono" },
  { name: "Agencies", glyph: "bolt", style: "bold" },
  { name: "Makers", glyph: "s", style: "italic" },
];

const how = {
  label: "Simple by design",
  title: "From scattered links to one beautiful page.",
  text: "Set up your page once. Keep it current as your work and the things you share grow.",
  cta: "Make your page",
  photo: bg("55% 45%"),
};

const steps: SttStep[] = [
  {
    title: "Make it yours",
    text: "Add your name, a little about you, and the links you want people to find.",
    card: "invite",
  },
  {
    title: "Bring it all together",
    text: "Showcase your work, services, products, and the ways people can reach you.",
    card: "roles",
  },
  {
    title: "Share one simple link",
    text: "Put your Prooflynk URL in your bio, messages, email signature, or anywhere you show up.",
    card: "metrics",
  },
  {
    title: "Grow with every visit",
    text: "See what people click, refine your page, and turn visitors into customers.",
    card: "access",
  },
];

const features = {
  label: "More than a list of links",
  title: "A little page that can do a lot.",
  text: "Give every part of your online presence one thoughtful place to live.",
  photo: bg("60% 50%"),
};

const tabs: SttFeatureTab[] = [
  { label: "All your links, together", view: "users" },
  { label: "Show what you do", view: "activity" },
  { label: "Make it feel like you", view: "pipeline" },
  { label: "Make the next step simple", view: "access" },
];

const users: SttUser[] = [
  {
    id: "u1",
    name: "Jayasuriya Studio",
    email: "hello@prooflynk.app",
    role: "Admin",
    status: "Active",
    lastLogin: "Today, 10:15",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
    deals: 4,
    projects: 8,
    todos: [
      {
        id: "t1",
        title: "Update wedding portfolio",
        tag: "Shared",
        date: "Nov 28, 2026",
        done: true,
      },
      {
        id: "t2",
        title: "Add brand lookbook prices",
        tag: "Private",
        date: "Nov 29, 2026",
        done: false,
      },
      {
        id: "t3",
        title: "Share Prooflynk in Instagram bio",
        tag: "Shared",
        date: "Nov 30, 2026",
        done: false,
      },
      {
        id: "t4",
        title: "Reply to enquiry from Priya",
        tag: "Private",
        date: "Dec 1, 2026",
        done: false,
      },
    ],
  },
  {
    id: "u2",
    name: "Lena Rodrigues",
    email: "lena@studio.co",
    role: "Manager",
    status: "Active",
    lastLogin: "Today, 09:42",
    avatar:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
    deals: 3,
    projects: 5,
    todos: [
      {
        id: "t1",
        title: "Upload selected work grid",
        tag: "Shared",
        date: "Nov 28, 2026",
        done: true,
      },
      {
        id: "t2",
        title: "Enable WhatsApp button",
        tag: "Private",
        date: "Nov 29, 2026",
        done: false,
      },
      {
        id: "t3",
        title: "Write page bio",
        tag: "Shared",
        date: "Nov 30, 2026",
        done: true,
      },
      {
        id: "t4",
        title: "Connect Instagram",
        tag: "Private",
        date: "Dec 1, 2026",
        done: false,
      },
    ],
  },
  {
    id: "u3",
    name: "Marcus Lee",
    email: "marcus@maker.io",
    role: "Member",
    status: "Active",
    lastLogin: "Yesterday, 18:03",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
    deals: 2,
    projects: 3,
    todos: [
      {
        id: "t1",
        title: "Add product list",
        tag: "Shared",
        date: "Nov 28, 2026",
        done: false,
      },
      {
        id: "t2",
        title: "Set booking link",
        tag: "Private",
        date: "Nov 29, 2026",
        done: false,
      },
      {
        id: "t3",
        title: "Pick premium theme",
        tag: "Shared",
        date: "Nov 30, 2026",
        done: true,
      },
      {
        id: "t4",
        title: "Remove Prooflynk branding",
        tag: "Private",
        date: "Dec 1, 2026",
        done: false,
      },
    ],
  },
  {
    id: "u4",
    name: "Priya Raman",
    email: "priya@design.in",
    role: "Member",
    status: "Invited",
    lastLogin: "—",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
    deals: 1,
    projects: 2,
    todos: [
      {
        id: "t1",
        title: "Accept invite",
        tag: "Shared",
        date: "Nov 28, 2026",
        done: false,
      },
      {
        id: "t2",
        title: "Add services & prices",
        tag: "Private",
        date: "Nov 29, 2026",
        done: false,
      },
      {
        id: "t3",
        title: "Upload cover image",
        tag: "Shared",
        date: "Nov 30, 2026",
        done: false,
      },
      {
        id: "t4",
        title: "Share page with clients",
        tag: "Private",
        date: "Dec 1, 2026",
        done: false,
      },
    ],
  },
];

const activity: SttActivity = {
  ranges: [
    { label: "7D", values: [22, 28, 31, 40, 38, 52, 49, 61, 58, 70, 74, 82] },
    { label: "30D", values: [18, 34, 29, 36, 48, 44, 55, 50, 62, 71, 68, 80] },
    { label: "90D", values: [40, 38, 42, 36, 33, 41, 47, 52, 50, 58, 64, 72] },
  ],
  kpis: [
    { label: "Visitors today", value: "186", delta: "+24" },
    { label: "Link taps", value: "412", delta: "+18%" },
    { label: "Enquiries", value: "27", delta: "+9" },
  ],
  feed: [
    { who: "Visitor", what: "tapped Contact on Jayasuriya Studio", when: "2m" },
    { who: "Visitor", what: "opened Full-day wedding editorial", when: "9m" },
    { who: "Lena Rodrigues", what: "updated portfolio cover", when: "21m" },
    { who: "Marcus Lee", what: "added a new product", when: "1h" },
    { who: "Priya Raman", what: "joined via invite link", when: "2h" },
    { who: "Visitor", what: "scanned QR code for Pro page", when: "3h" },
  ],
};

const stages = ["Enquiry", "Quoted", "Booked", "Delivered"];

const deals: SttDeal[] = [
  {
    id: "d1",
    name: "Wedding editorial",
    company: "Mehta Family",
    value: 85000,
    stage: 2,
    owner: "JS",
  },
  {
    id: "d2",
    name: "Brand lookbook",
    company: "Fernhall Co",
    value: 42000,
    stage: 1,
    owner: "LR",
  },
  {
    id: "d3",
    name: "Product shoot",
    company: "Shoal Labs",
    value: 28000,
    stage: 0,
    owner: "ML",
  },
  {
    id: "d4",
    name: "Portrait session",
    company: "Priya R.",
    value: 12000,
    stage: 3,
    owner: "JS",
  },
  {
    id: "d5",
    name: "Studio day rate",
    company: "Zenith Ads",
    value: 35000,
    stage: 1,
    owner: "LR",
  },
  {
    id: "d6",
    name: "Retainer edit",
    company: "Driftcloud",
    value: 18000,
    stage: 0,
    owner: "PR",
  },
];

const access: SttAccess = {
  roles: ["Owner", "Editor", "Viewer"],
  permissions: [
    { label: "Edit page content", grants: [true, true, false] },
    { label: "Manage products", grants: [true, true, false] },
    { label: "View analytics", grants: [true, true, true] },
    { label: "Remove branding", grants: [true, false, false] },
    { label: "Custom domain", grants: [true, false, false] },
  ],
};

const pricing: SttPricing = {
  label: "Simple, transparent pricing",
  title: "One page. More possibilities.",
  text: "Everything you need to showcase your work, share your services, and turn visitors into customers.",
  ribbon: "Most Popular",
  note: "Billed monthly. Cancel anytime.",
  ribbonPhoto: bg("50% 40%"),
};

const plans: SttPlan[] = [
  {
    id: "free",
    name: "Free",
    blurb: "Start building your professional online presence.",
    price: 0,
    unit: "Per month",
    icon: "bolt",
    cta: "Get started free",
    features: [
      "1 business profile page",
      "Basic profile themes",
      "Up to 5 portfolio projects",
      "Up to 5 products or services",
      "Social media links",
      "WhatsApp contact button",
      "Basic page analytics",
      "Prooflynk branding",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    blurb: "Everything you need to grow your personal brand or business.",
    price: 199,
    unit: "Per month",
    icon: "flag",
    cta: "Upgrade to Pro",
    featured: true,
    features: [
      "Everything in Free",
      "Unlimited portfolio projects",
      "Unlimited products and services",
      "Premium profile themes",
      "Remove Prooflynk branding",
      "Customer testimonials",
      "Inquiry management",
      "QR code for your profile",
      "Advanced page analytics",
    ],
  },
  {
    id: "business",
    name: "Business",
    blurb: "Advanced tools for professionals and growing businesses.",
    price: 499,
    unit: "Per month",
    icon: "spark",
    cta: "Upgrade to Business",
    features: [
      "Everything in Pro",
      "AI-assisted profile content",
      "Custom domain support",
      "Advanced business insights",
      "Priority support",
      "Enhanced profile customization",
      "Booking and security tools",
    ],
  },
];

const testimonialsHeading = {
  label: "Good to know",
  title: "Built for people who share their work",
  text: "Creators, freelancers, and studios use Prooflynk to keep every link, project, and enquiry in one calm place.",
};

const testimonials: SttTestimonial[] = [
  {
    name: "Jayasuriya",
    role: "Photographer, Bengaluru",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
    quote:
      "Clients used to dig through my Instagram for rates. Now they open one Prooflynk page and book from there.",
  },
  {
    name: "Lena Rodrigues",
    role: "Studio lead",
    avatar:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
    quote:
      "Portfolio, services, and WhatsApp in one link. It finally feels like our brand, not a pile of URLs.",
  },
  {
    name: "Marcus Lee",
    role: "Independent maker",
    quote:
      "I set the page up once and keep adding products. No website rebuild every time something changes.",
  },
  {
    name: "Priya Raman",
    role: "Designer",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
    quote:
      "The Pro theme and enquiry flow made my page feel premium without hiring a developer.",
  },
  {
    name: "Ethan Parker",
    role: "Consultant",
    quote:
      "One URL in my email signature replaced a messy list of docs, Calendly, and Notion links.",
  },
  {
    name: "Hannah Cho",
    role: "Creative director",
    avatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&h=160&q=80&crop=faces",
    quote:
      "Analytics showed which projects people actually tap. We reshaped the page around that.",
  },
  {
    name: "Daniel Hoffmann",
    role: "Founder",
    quote:
      "Free to start was enough to prove it. Upgrading to Pro for the custom domain was an easy yes.",
  },
];

const cta: SttCta = {
  title: "Your website is one minute away.",
  text: "Create your Prooflynk page and start sharing your work today. Free to start — no website skills required.",
  primary: "Create your free page",
  secondary: "See how it works",
  photo: bg("70% 55%"),
  videoSrc: demoVideo,
  showCopy: false,
  flags: false,
};

const footer: SttFooter = {
  text: "Build and publish a website in under a minute.",
  columns: [],
  social: [],
  legal: "",
  photo: bg("62% 55%"),
};

export default function LandingPage({
  initialSection,
}: {
  initialSection?: SttSection;
}) {
  const navigate = useNavigate();
  const { isAuthenticated, isAuthLoading, notify } = useProofly();

  function handleSelectPlan(plan: SttPlan) {
    if (isAuthLoading) {
      notify("Please wait while we restore your session, then try again.", "info");
      return;
    }
    if (!isAuthenticated) {
      navigate(plan.id === "free" ? "/register" : "/login");
      return;
    }

    navigate("/app");
  }

  function handleGeneratePrompt(prompt: string) {
    saveLandingPrompt(prompt);
    if (isAuthLoading) {
      notify("Please wait while we restore your session, then try again.", "info");
      return;
    }
    navigate(isAuthenticated ? "/app/builder" : "/register");
  }

  return (
    <SummitTeamsTemplate
      className="prooflynk-landing"
      accent="#7c6cff"
      brand={brand}
      nav={nav}
      login="Log in"
      hero={hero}
      logos={logos}
      how={how}
      steps={steps}
      features={features}
      tabs={tabs}
      users={users}
      activity={activity}
      deals={deals}
      stages={stages}
      access={access}
      pricing={pricing}
      initialSection={initialSection}
      plans={plans}
      testimonialsHeading={testimonialsHeading}
      testimonials={testimonials}
      testimonialsPhoto={bg("50% 55%")}
      cta={cta}
      footer={footer}
      onJoin={(email) => console.log("join", email)}
      onSelectPlan={handleSelectPlan}
      onCta={(which) => console.log("cta", which)}
      onGeneratePrompt={handleGeneratePrompt}
    />
  );
}
