import type { StudioDataInput } from "../data/document";
import type { SectionType, StudioComponents } from "../library/config";
import type { SiteRootProps } from "../library/root";
import { agencyImages as agency, bakeryImages as bakery, photoImages as photo, portraitImages as people } from "./images";

/**
 * Complete sample websites expressed as plain JSON-serialisable configs.
 * They use the same shape a LangGraph generator would return.
 */

type SiteSection = {
  [T in SectionType]: { type: T; props: Omit<StudioComponents[T], "anchor"> & { anchor?: string } };
}[SectionType];

export type SiteConfig = { root: { props: SiteRootProps }; content: SiteSection[] } & StudioDataInput;

const l = (label: string, href: string) => ({ label, href });

const bakeryLinks = [l("Our craft", "#story"), l("The bread", "#menu"), l("Journal", "#gallery"), l("Visit", "#contact")];

export const artisanBakerySite: SiteConfig = {
  root: {
    props: {
      title: "Hearth & Grain",
      description: "A slow, wood-fired artisan bakery in the old quarter.",
      palette: "hearth",
      accent: "",
      typography: "editorial",
      corners: "soft",
      density: "regular",
      layoutWidth: "narrow",
      imageStyle: "warm",
    },
  },
  content: [
    {
      type: "Navbar",
      props: {
        variant: "centered",
        tone: "base",
        spacing: "regular",
        sticky: false,
        brand: "Hearth & Grain",
        announcement: "",
        links: bakeryLinks,
        cta: l("Reserve", "#contact"),
      },
    },
    {
      type: "Hero",
      props: {
        variant: "asymmetric",
        tone: "base",
        spacing: "regular",
        eyebrow: "Issue No. 12 · Autumn",
        title: "Bread made",
        emphasis: "the slow way.",
        description: "Stone-milled heritage grains, a forty-year-old starter and a wood-fired oven. We bake a little less so every loaf can be a little better.",
        primaryCta: l("See today's bake", "#menu"),
        secondaryCta: l("Read our story", "#story"),
        image: bakery.ryeLoaves,
        imageAlt: "Rustic rye loaves",
        badge: "Baked by hand since 1986",
        highlights: [
          { value: "48h", label: "Cold ferment" },
          { value: "3", label: "Heritage grains" },
          { value: "60", label: "Loaves a day" },
        ],
      },
    },
    {
      type: "BrandStory",
      props: {
        variant: "reversed",
        tone: "muted",
        spacing: "spacious",
        eyebrow: "Chapter one",
        title: "A family oven, kept warm for decades",
        body: "My grandmother lit this oven in 1986 with a handful of oak and a jar of starter from her own mother.\n\nWe still mill nearby, still shape by hand, and still write each day's bake in chalk. Some things are worth doing slowly.",
        quote: "Good bread is mostly patience, and a little fire.",
        signature: "Elena Marlow, third-generation baker",
        image: bakery.baker,
        secondaryImage: bakery.slicedLoaf,
        values: [
          { title: "Since 1986", description: "The same oven, lit every morning." },
          { title: "Old starter", description: "Fed daily for forty years." },
          { title: "Wood-fired", description: "Seasoned oak from nearby farms." },
        ],
        cta: l("Visit the bakehouse", "#contact"),
      },
    },
    {
      type: "ProductGrid",
      props: {
        variant: "horizontal",
        tone: "base",
        spacing: "spacious",
        eyebrow: "From the oven",
        title: "A short list of honest loaves",
        description: "Four bakes, made every morning and gone by noon.",
        columns: "2",
        products: [
          { name: "Country sourdough", description: "Open crumb, blistered crust and a gentle tang from our long cold ferment.", price: "$11", tag: "Signature", image: bakery.sourdough },
          { name: "Seeded rye", description: "Dark rye with toasted sunflower and flax. Dense, nutty and made for butter.", price: "$12", tag: "", image: bakery.slicedLoaf },
          { name: "Cultured butter croissant", description: "Laminated over three days with butter from the valley dairy.", price: "$5", tag: "Morning only", image: bakery.croissantDark },
          { name: "Seasonal fruit tart", description: "Whatever the orchard sends us, set in almond cream on a crisp shell.", price: "$9", tag: "Seasonal", image: bakery.fruitTarts },
        ],
        cta: l("Reserve your loaf", "#contact"),
      },
    },
    {
      type: "Testimonials",
      props: {
        variant: "quote",
        tone: "inverse",
        spacing: "spacious",
        eyebrow: "Kind words",
        title: "From our neighbours",
        testimonials: [
          { quote: "The sourdough tastes like the bread my grandfather used to bring home. I plan my Saturdays around it.", name: "Amelia Hart", role: "Neighbour for twelve years", rating: 5, avatar: people.one },
          { quote: "Every loaf feels considered. It is the only bread we serve.", name: "James Whitaker", role: "Chef, The Linden Room", rating: 5, avatar: people.two },
          { quote: "Warm, unhurried and quietly perfect.", name: "Priya Nair", role: "Food writer", rating: 5, avatar: people.three },
          { quote: "The croissants are worth the queue, every single time.", name: "Daniel Okafor", role: "Weekend regular", rating: 5, avatar: people.four },
        ],
      },
    },
    {
      type: "ImageGallery",
      props: {
        variant: "collage",
        tone: "base",
        spacing: "spacious",
        eyebrow: "Journal",
        title: "Notes from the bakehouse",
        description: "Flour on the bench, smoke from the oven and the first light through the shop window.",
        showCaptions: true,
        images: [
          { image: bakery.shop, caption: "The display case" },
          { image: bakery.brioche, caption: "Brioche" },
          { image: bakery.basket, caption: "The bread basket" },
          { image: bakery.counter, caption: "Morning counter" },
          { image: bakery.cafeCroissants, caption: "The corner table" },
          { image: bakery.tray, caption: "Weekend pastry" },
        ],
      },
    },
    {
      type: "ContactSection",
      props: {
        variant: "centered",
        tone: "muted",
        spacing: "spacious",
        eyebrow: "Visit",
        title: "Save a loaf for tomorrow",
        description: "Tell us what you would like and we will set it aside under your name.",
        address: "4 Mill Lane, Old Quarter",
        phone: "(555) 018-1986",
        email: "hello@hearthandgrain.example",
        hours: "Wed – Sun, 7am – noon",
        image: bakery.display,
        showForm: true,
        submitLabel: "Send reservation",
      },
    },
    {
      type: "Footer",
      props: {
        variant: "wordmark",
        tone: "inverse",
        spacing: "regular",
        brand: "Hearth & Grain",
        tagline: "Letters from the oven: seasonal bakes and stories from the bakehouse, once a month.",
        linksTitle: "Bakery",
        links: bakeryLinks,
        socials: [l("Instagram", "https://instagram.com"), l("Pinterest", "https://pinterest.com")],
        showNewsletter: true,
        copyright: "© 2026 Hearth & Grain",
      },
    },
  ],
};

const photoLinks = [l("Portfolio", "#gallery"), l("About", "#story"), l("Commissions", "#menu"), l("Contact", "#contact")];

export const photographerSite: SiteConfig = {
  root: {
    props: {
      title: "Noa Varga Photography",
      description: "Cinematic landscape and portrait photography.",
      palette: "noir",
      accent: "",
      typography: "cinematic",
      corners: "sharp",
      density: "airy",
      layoutWidth: "wide",
      imageStyle: "cinematic",
    },
  },
  content: [
    {
      type: "Navbar",
      props: {
        variant: "transparent",
        tone: "base",
        spacing: "regular",
        sticky: true,
        brand: "Noa Varga",
        announcement: "",
        links: photoLinks,
        cta: l("Book a session", "#contact"),
      },
    },
    {
      type: "Hero",
      props: {
        variant: "fullscreen",
        tone: "base",
        spacing: "regular",
        eyebrow: "Landscape & portrait photographer",
        title: "Light, held",
        emphasis: "for a moment",
        description: "Quiet, cinematic photographs of wild places and the people who move through them.",
        primaryCta: l("View portfolio", "#gallery"),
        secondaryCta: l("Commission a shoot", "#contact"),
        image: photo.canyonRoad,
        imageAlt: "A winding road through a canyon at dusk",
        badge: "Selected work 2019 – 2026",
        highlights: [
          { value: "14", label: "Countries" },
          { value: "220+", label: "Commissions" },
          { value: "9", label: "Exhibitions" },
        ],
      },
    },
    {
      type: "ImageGallery",
      props: {
        variant: "masonry",
        tone: "base",
        spacing: "regular",
        eyebrow: "Portfolio",
        title: "Selected frames",
        description: "Landscapes, portraits and the in-between hours.",
        showCaptions: true,
        images: [
          { image: photo.portrait, caption: "Mara, late afternoon" },
          { image: photo.mistyPeaks, caption: "Above the clouds" },
          { image: photo.portraitBlue, caption: "Studio study" },
          { image: photo.forest, caption: "Through the pines" },
          { image: photo.waves, caption: "North Atlantic" },
          { image: photo.wedding, caption: "The promise" },
          { image: photo.portraitPink, caption: "Ines" },
          { image: photo.dusk, caption: "Last light" },
          { image: photo.portraitTeal, caption: "Clara" },
        ],
      },
    },
    {
      type: "BrandStory",
      props: {
        variant: "centered",
        tone: "muted",
        spacing: "regular",
        eyebrow: "About",
        title: "I wait for the light to say something",
        body: "For twelve years I have travelled with one camera and a lot of patience. My work lives between documentary and fine art, and has appeared in magazines, galleries and private collections.\n\nI take on a small number of commissions each year so every project gets my full attention.",
        quote: "The best photographs happen after everyone else has gone home.",
        signature: "Noa Varga",
        image: photo.photographer,
        secondaryImage: photo.summit,
        values: [
          { title: "Patience", description: "Unhurried sessions that let real moments surface." },
          { title: "Restraint", description: "Natural colour and a quiet, timeless grade." },
          { title: "Permanence", description: "Archival files and prints made to last." },
        ],
        cta: l("Work with me", "#contact"),
      },
    },
    {
      type: "ProductGrid",
      props: {
        variant: "two-column",
        tone: "base",
        spacing: "regular",
        eyebrow: "Commissions",
        title: "Ways to work together",
        description: "A limited number of sessions are available each season.",
        columns: "2",
        products: [
          { name: "Portrait sessions", description: "An unhurried half day on location or in the studio, with twenty retouched frames.", price: "from $900", tag: "Most booked", image: photo.studio },
          { name: "Editorial & brand", description: "Campaign and magazine work with a cinematic, documentary sensibility.", price: "from $3,200", tag: "", image: photo.lenses },
          { name: "Intimate weddings", description: "Full-day coverage for small celebrations, delivered as a curated gallery.", price: "from $4,800", tag: "2027 dates", image: photo.wedding },
          { name: "Fine art prints", description: "Signed, limited-edition archival prints from the landscape series.", price: "from $350", tag: "", image: photo.prints },
        ],
        cta: l("Check availability", "#contact"),
      },
    },
    {
      type: "Testimonials",
      props: {
        variant: "carousel",
        tone: "muted",
        spacing: "regular",
        eyebrow: "Clients",
        title: "In their words",
        testimonials: [
          { quote: "Noa has a way of disappearing into the background and returning with the most honest images I have ever seen of myself.", name: "Amelia Hart", role: "Portrait client", rating: 5, avatar: people.one },
          { quote: "The campaign images felt like stills from a film. Our whole team was speechless.", name: "James Whitaker", role: "Creative director", rating: 5, avatar: people.two },
          { quote: "We relive our wedding every time we look at these photographs.", name: "Priya Nair", role: "Wedding client", rating: 5, avatar: people.three },
          { quote: "Calm, precise and deeply talented. A joy to collaborate with.", name: "Daniel Okafor", role: "Magazine editor", rating: 5, avatar: people.four },
        ],
      },
    },
    {
      type: "ContactSection",
      props: {
        variant: "split",
        tone: "base",
        spacing: "regular",
        eyebrow: "Contact",
        title: "Let's make something lasting",
        description: "Share a little about your project and I will reply within two days.",
        address: "Studio 7, Harbour Works",
        phone: "(555) 014-2290",
        email: "studio@noavarga.example",
        hours: "By appointment",
        image: photo.valley,
        showForm: true,
        submitLabel: "Send enquiry",
      },
    },
    {
      type: "Footer",
      props: {
        variant: "centered",
        tone: "muted",
        spacing: "compact",
        brand: "Noa Varga",
        tagline: "Landscape and portrait photography, available worldwide.",
        linksTitle: "Explore",
        links: photoLinks,
        socials: [l("Instagram", "https://instagram.com"), l("Behance", "https://behance.net")],
        showNewsletter: false,
        copyright: "© 2026 Noa Varga Photography",
      },
    },
  ],
};

const agencyLinks = [l("Services", "#menu"), l("Work", "#gallery"), l("Studio", "#story"), l("Reviews", "#reviews")];

export const digitalAgencySite: SiteConfig = {
  root: {
    props: {
      title: "Volt Studio",
      description: "A digital agency building bold brands and products.",
      palette: "volt",
      accent: "",
      typography: "bold",
      corners: "round",
      density: "compact",
      layoutWidth: "standard",
      imageStyle: "vivid",
    },
  },
  content: [
    {
      type: "Navbar",
      props: {
        variant: "announcement",
        tone: "base",
        spacing: "regular",
        sticky: true,
        brand: "volt.",
        announcement: "Two project slots open for Q1 · Book your discovery call",
        links: agencyLinks,
        cta: l("Start a project", "#contact"),
      },
    },
    {
      type: "Hero",
      props: {
        variant: "centered",
        tone: "base",
        spacing: "spacious",
        eyebrow: "Strategy · Design · Engineering",
        title: "Digital products that",
        emphasis: "move markets",
        description: "We partner with ambitious teams to design, build and launch brands and products people actually love using.",
        primaryCta: l("Start a project", "#contact"),
        secondaryCta: l("See our work", "#gallery"),
        image: agency.gradient,
        imageAlt: "Vivid abstract gradient artwork",
        badge: "Top-rated agency 2026",
        highlights: [
          { value: "120+", label: "Launches" },
          { value: "3.4x", label: "Avg. conversion lift" },
          { value: "18", label: "Design awards" },
          { value: "96%", label: "Client retention" },
        ],
      },
    },
    {
      type: "ProductGrid",
      props: {
        variant: "three-column",
        tone: "muted",
        spacing: "spacious",
        eyebrow: "Services",
        title: "Everything you need to ship faster",
        description: "Senior teams across strategy, design and code. Pick one sprint or bring us in end to end.",
        columns: "3",
        products: [
          { name: "Brand identity", description: "Positioning, naming and visual systems built to scale.", price: "$12k+", tag: "Popular", image: agency.branding },
          { name: "Product design", description: "Research-led UX and UI for web and mobile products.", price: "$18k+", tag: "", image: agency.uiDesign },
          { name: "Web engineering", description: "Fast, accessible websites and web apps on modern stacks.", price: "$24k+", tag: "", image: agency.code },
          { name: "Mobile apps", description: "Cross-platform apps from prototype to app store.", price: "$30k+", tag: "New", image: agency.mobile },
          { name: "Design systems", description: "Component libraries that keep every team consistent.", price: "$15k+", tag: "", image: agency.wireframes },
          { name: "Growth & analytics", description: "Experiments, dashboards and conversion optimisation.", price: "$8k/mo", tag: "", image: agency.dashboard },
        ],
        cta: l("Get a proposal", "#contact"),
      },
    },
    {
      type: "Testimonials",
      props: {
        variant: "cards",
        tone: "accent",
        spacing: "spacious",
        eyebrow: "Reviews",
        title: "Founders love working with us",
        testimonials: [
          { quote: "Volt rebuilt our product in ten weeks and doubled activation. They felt like part of our team from day one.", name: "Daniel Okafor", role: "CEO, Northbeam", rating: 5, avatar: people.four },
          { quote: "Bold ideas, tight execution and zero fluff. The best agency we have worked with.", name: "Priya Nair", role: "CMO, Lumen", rating: 5, avatar: people.three },
          { quote: "Our new site converts three times better and the team can update it themselves.", name: "James Whitaker", role: "Founder, Parcelly", rating: 5, avatar: people.two },
        ],
      },
    },
    {
      type: "ImageGallery",
      props: {
        variant: "grid",
        tone: "base",
        spacing: "spacious",
        eyebrow: "Work",
        title: "Recent launches",
        description: "A few of the brands and products we have shipped this year.",
        showCaptions: true,
        images: [
          { image: agency.neon, caption: "Lumen rebrand" },
          { image: agency.wave, caption: "Northbeam app" },
          { image: agency.lines, caption: "Parcelly platform" },
          { image: agency.swirl, caption: "Orbit campaign" },
          { image: agency.blueprint, caption: "Kite design system" },
          { image: agency.planning, caption: "Metric dashboard" },
        ],
      },
    },
    {
      type: "BrandStory",
      props: {
        variant: "split",
        tone: "inverse",
        spacing: "spacious",
        eyebrow: "Studio",
        title: "Small team. Big output.",
        body: "Volt is a crew of twenty designers, engineers and strategists who got tired of slow agencies.\n\nWe work in two-week sprints, share progress every Friday and measure success by the numbers that matter to you.",
        quote: "Ship early, learn fast, make it beautiful.",
        signature: "Maya Chen, Founder & CEO",
        image: agency.team,
        secondaryImage: agency.workshop,
        values: [
          { title: "20 specialists", description: "Senior people on every project." },
          { title: "2-week sprints", description: "Visible progress every Friday." },
          { title: "8 years", description: "Building for ambitious teams." },
        ],
        cta: l("Meet the team", "#contact"),
      },
    },
    {
      type: "ContactSection",
      props: {
        variant: "cards",
        tone: "base",
        spacing: "spacious",
        eyebrow: "Contact",
        title: "Ready to build?",
        description: "Tell us about your project and we will come back with a plan within 24 hours.",
        address: "88 Market Street, Floor 5",
        phone: "(555) 010-7788",
        email: "hello@voltstudio.example",
        hours: "Mon – Fri, 9am – 6pm",
        image: agency.office,
        showForm: true,
        submitLabel: "Send brief",
      },
    },
    {
      type: "Footer",
      props: {
        variant: "columns",
        tone: "inverse",
        spacing: "regular",
        brand: "volt.",
        tagline: "A digital agency for teams that want to move fast and look great doing it.",
        linksTitle: "Studio",
        links: [...agencyLinks, l("Start a project", "#contact")],
        socials: [l("LinkedIn", "https://linkedin.com"), l("Dribbble", "https://dribbble.com"), l("X", "https://x.com")],
        showNewsletter: true,
        copyright: "© 2026 Volt Studio",
      },
    },
  ],
};
