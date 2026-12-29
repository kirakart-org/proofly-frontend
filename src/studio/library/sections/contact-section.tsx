import { useState, type FormEvent } from "react";
import { CheckCircle2, Clock, Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { api } from "../../../api.js";
import { cn } from "../../../lib/utils";
import { Container, Eyebrow, Media, Section, SectionHeading } from "../../design/primitives";
import { useStudioPublicSite } from "../../public-context";
import { buildStudioEnquiry, validateStudioEnquiry, type StudioEnquiryValues } from "../../public/enquiry";
import { bakeryImages } from "../../templates/images";
import { defineSection, type SectionBase, type SectionViewProps } from "../define-section";
import { image, text, textarea, toggle } from "../fields";

export type ContactSectionProps = SectionBase<"split" | "centered" | "cards"> & {
  eyebrow: string;
  title: string;
  description: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  image: string;
  showForm: boolean;
  submitLabel: string;
};

const EMPTY: StudioEnquiryValues = { name: "", email: "", subject: "", message: "" };

function ContactForm({ submitLabel, isEditing }: { submitLabel: string; isEditing: boolean }) {
  const publicSite = useStudioPublicSite();
  const [values, setValues] = useState<StudioEnquiryValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof StudioEnquiryValues, string>>>({});
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success">("idle");
  const [submitError, setSubmitError] = useState("");
  const live = Boolean(publicSite?.businessId) && !isEditing;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isEditing || status === "sending") return;
    if (!live || !publicSite) {
      setSubmitError("This preview does not send enquiries.");
      return;
    }
    const found = validateStudioEnquiry(values);
    setErrors(found);
    setSubmitError("");
    if (Object.keys(found).length) return;
    if (honeypot.trim()) {
      setStatus("success");
      return;
    }
    setStatus("sending");
    try {
      await api.post("/enquiries", buildStudioEnquiry(publicSite.businessId, values));
      setValues(EMPTY);
      setStatus("success");
    } catch (error) {
      setStatus("idle");
      setSubmitError(error instanceof Error && error.message ? error.message : "We couldn't send your enquiry. Please try again.");
    }
  };

  if (status === "success") {
    return (
      <div className="pl-card flex flex-col items-center justify-center gap-3 p-10 text-center" role="status">
        <CheckCircle2 className="pl-accent" size={32} />
        <p className="pl-display pl-h3">Thank you</p>
        <p className="pl-muted text-[15px]">Your message has been received. We'll be in touch soon.</p>
      </div>
    );
  }

  const sending = status === "sending";
  return (
    <form className="pl-card grid gap-4 p-6 text-left @xl:grid-cols-2 @2xl:p-9" onSubmit={onSubmit} noValidate>
      <label className="sr-only" htmlFor="studio-enquiry-name">Your name</label>
      <input
        id="studio-enquiry-name"
        className="pl-input"
        name="name"
        placeholder="Your name"
        aria-label="Your name"
        autoComplete="name"
        value={values.name}
        disabled={sending || isEditing}
        aria-invalid={errors.name ? true : undefined}
        onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
      />
      <label className="sr-only" htmlFor="studio-enquiry-email">Email address</label>
      <input
        id="studio-enquiry-email"
        className="pl-input"
        name="email"
        type="email"
        placeholder="Email address"
        aria-label="Email address"
        autoComplete="email"
        value={values.email}
        disabled={sending || isEditing}
        aria-invalid={errors.email ? true : undefined}
        onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))}
      />
      <input
        className="pl-input @xl:col-span-2"
        name="subject"
        placeholder="What can we help with?"
        aria-label="Subject"
        value={values.subject}
        disabled={sending || isEditing}
        onChange={(event) => setValues((current) => ({ ...current, subject: event.target.value }))}
      />
      <textarea
        className="pl-input @xl:col-span-2"
        name="message"
        rows={4}
        placeholder="Tell us a little more"
        aria-label="Message"
        value={values.message}
        disabled={sending || isEditing}
        aria-invalid={errors.message ? true : undefined}
        onChange={(event) => setValues((current) => ({ ...current, message: event.target.value }))}
      />
      <input
        className="pl-enquiry-trap"
        name="company_website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={honeypot}
        onChange={(event) => setHoneypot(event.target.value)}
      />
      {errors.name || errors.email || errors.message ? (
        <p className="pl-enquiry-error @xl:col-span-2" role="alert">{errors.name || errors.email || errors.message}</p>
      ) : null}
      {submitError ? <p className="pl-enquiry-error @xl:col-span-2" role="alert">{submitError}</p> : null}
      <button type="submit" className="pl-btn @xl:col-span-2" disabled={sending || isEditing}>
        {sending ? "Sending..." : submitLabel || "Send message"}
      </button>
    </form>
  );
}

function details(p: ContactSectionProps) {
  return [
    { icon: MapPin, label: "Visit us", value: p.address, href: "" },
    { icon: Clock, label: "Opening hours", value: p.hours, href: "" },
    { icon: Phone, label: "Call", value: p.phone, href: p.phone ? `tel:${p.phone.replace(/[^\d+]/g, "")}` : "" },
    { icon: Mail, label: "Email", value: p.email, href: p.email ? `mailto:${p.email}` : "" },
  ].filter((d) => d.value);
}

function Detail({ d, card }: { d: ReturnType<typeof details>[number]; card?: boolean }) {
  const Icon = d.icon;
  return (
    <div className={cn("flex gap-4", card && "pl-card flex-col p-6")}>
      <span className="pl-accent grid size-10 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--s-accent)_12%,transparent)]">
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-[14px] font-semibold">{d.label}</p>
        {d.href ? (
          <a href={d.href} className="pl-link break-words">{d.value}</a>
        ) : (
          <p className="pl-muted text-[14px] whitespace-pre-line">{d.value}</p>
        )}
      </div>
    </div>
  );
}

function ContactSectionView(p: SectionViewProps<ContactSectionProps>) {
  const items = details(p);
  const form = p.showForm && <ContactForm submitLabel={p.submitLabel} isEditing={p.isEditing} />;

  if (p.variant === "split") {
    return (
      <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
        <Container className="grid gap-12 @4xl:grid-cols-[0.9fr_1.1fr] @4xl:gap-16">
          <div>
            <Eyebrow className="mb-4">{p.eyebrow}</Eyebrow>
            <h2 className="pl-display pl-h2">{p.title}</h2>
            <p className="pl-lead mt-5">{p.description}</p>
            <div className="mt-10 grid gap-7 @xl:grid-cols-[repeat(auto-fit,minmax(230px,1fr))]">
              {items.map((d) => <Detail key={d.label} d={d} />)}
            </div>
          </div>
          <div className="flex flex-col justify-center">
            {form || <Media src={p.image} alt={p.title} className="aspect-[4/3]" />}
          </div>
        </Container>
      </Section>
    );
  }

  return (
    <Section anchor={p.anchor} tone={p.tone} spacing={p.spacing}>
      <Container>
        <SectionHeading eyebrow={p.eyebrow} title={p.title} description={p.description} align="center" />
        {p.variant === "cards" ? (
          <>
            <div className="grid gap-4 @xl:grid-cols-2 @5xl:grid-cols-4">
              {items.map((d) => <Detail key={d.label} d={d} card />)}
            </div>
            <div className={cn("mt-6 grid gap-6", p.showForm && "@4xl:grid-cols-2")}>
              <Media src={p.image} alt={p.title} className="min-h-[300px]" />
              {form}
            </div>
          </>
        ) : (
          <div className="mx-auto max-w-2xl">
            {form}
            <div className="mt-10 grid gap-6 @xl:grid-cols-2">
              {items.map((d) => <Detail key={d.label} d={d} />)}
            </div>
          </div>
        )}
      </Container>
    </Section>
  );
}

export const contactSection = defineSection<ContactSectionProps>({
  label: "Contact Section",
  description: "Details, hours and enquiry form",
  icon: MessageSquare,
  variants: [
    { value: "split", label: "Split", description: "Details beside the form", thumb: [[4, 6, 16, 3, "text"], [4, 13, 12, 1.5, "box"], [4, 17, 12, 1.5, "box"], [24, 5, 20, 22, "box"], [27, 21, 14, 3, "accent"]] },
    { value: "centered", label: "Centered", description: "Focused enquiry form", thumb: [[14, 3, 20, 3, "text"], [12, 9, 24, 16, "box"], [15, 20, 18, 3, "accent"]] },
    { value: "cards", label: "Cards", description: "Detail cards and photo", thumb: [[4, 4, 9, 7, "box"], [14.3, 4, 9, 7, "box"], [24.6, 4, 9, 7, "box"], [35, 4, 9, 7, "box"], [4, 14, 19, 14, "img"], [25, 14, 19, 14, "box"], [28, 23, 13, 3, "accent"]] },
  ],
  defaults: {
    variant: "split",
    tone: "base",
    spacing: "regular",
    anchor: "contact",
    eyebrow: "Come say hello",
    title: "Reserve a loaf or plan a celebration",
    description: "Pre-orders, custom cakes and wholesale enquiries are always welcome. We reply within one day.",
    address: "24 Mill Lane\nBrookhaven, NY 11201",
    phone: "(555) 014-2290",
    email: "hello@dailycrumb.co",
    hours: "Tue – Sun · 7am – 3pm\nClosed Mondays",
    image: bakeryImages.display,
    showForm: true,
    submitLabel: "Send enquiry",
  },
  content: {
    eyebrow: text("Eyebrow"),
    title: text("Title"),
    description: textarea("Description"),
    address: textarea("Address"),
    hours: textarea("Opening hours"),
    phone: text("Phone"),
    email: text("Email"),
    image: image(),
    submitLabel: text("Submit label"),
    showForm: toggle("Show enquiry form"),
  },
  style: ["showForm"],
  View: ContactSectionView,
});
