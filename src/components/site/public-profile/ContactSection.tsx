import { ArrowUpRight, Check, Mail, MapPin, MessageCircle, Phone, Send, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../../../api.js";
import type { Business } from "../../../types";
import { Reveal, SectionHeader, Spinner } from "./shared";
import type { EnquiryPayload } from "./types";
import { cleanContact, getSocialItems, telHref, whatsappHref } from "./utils";

export function ContactDetails({ business }: { business: Business }) {
  const email = cleanContact(business.email);
  const phone = cleanContact(business.phone);
  const address = cleanContact(business.location);
  const whatsapp = phone ? whatsappHref(phone) : "";
  const socials = getSocialItems(business.socialLinks);

  if (!email && !phone && !address && socials.length === 0) return null;

  return (
    <div className="pp-contact-details">
      <ul>
        {email ? (
          <li>
            <a href={`mailto:${email}`}>
              <span className="pp-contact-icon"><Mail size={18} aria-hidden="true" /></span>
              <span><span className="pp-contact-label">Email</span><span className="pp-contact-value">{email}</span></span>
            </a>
          </li>
        ) : null}
        {phone ? (
          <li>
            <a href={telHref(phone)}>
              <span className="pp-contact-icon"><Phone size={18} aria-hidden="true" /></span>
              <span><span className="pp-contact-label">Phone</span><span className="pp-contact-value">{phone}</span></span>
            </a>
          </li>
        ) : null}
        {whatsapp ? (
          <li>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer">
              <span className="pp-contact-icon"><MessageCircle size={18} aria-hidden="true" /></span>
              <span><span className="pp-contact-label">WhatsApp</span><span className="pp-contact-value">Chat with us</span></span>
            </a>
          </li>
        ) : null}
        {address ? (
          <li>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="pp-contact-icon"><MapPin size={18} aria-hidden="true" /></span>
              <span><span className="pp-contact-label">Location</span><span className="pp-contact-value">{address}</span></span>
            </a>
          </li>
        ) : null}
      </ul>
      {socials.length > 0 ? (
        <div className="pp-socials" aria-label="Social links">
          {socials.map(({ label, url, Icon }) => (
            <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="pp-social">
              <Icon size={16} aria-hidden="true" />
              {label}
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}

type FieldName = "name" | "email" | "phone" | "message";
type Values = Record<FieldName, string>;
type Errors = Partial<Record<FieldName, string>>;

const EMPTY: Values = { name: "", email: "", phone: "", message: "" };

function validate(values: Values): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = "Please enter your name.";
  if (!values.email.trim()) errors.email = "Please enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) errors.email = "Enter a valid email address, like name@example.com.";
  if (values.phone.trim() && !/^[+\d\s().-]{7,20}$/.test(values.phone.trim())) errors.phone = "Enter a valid phone number or leave it blank.";
  if (!values.message.trim()) errors.message = "Please write a short message.";
  return errors;
}

export function EnquiryForm({
  business,
  aboutProduct,
  onClearAbout,
}: {
  business: Business;
  aboutProduct: string | null;
  onClearAbout: () => void;
}) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success">("idle");
  const [submitError, setSubmitError] = useState("");
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (aboutProduct) messageRef.current?.focus({ preventScroll: true });
  }, [aboutProduct]);

  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  function update(field: FieldName, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    if (touched[field]) setErrors((current) => ({ ...current, [field]: validate(next)[field] }));
  }

  function blur(field: FieldName) {
    setTouched((current) => ({ ...current, [field]: true }));
    setErrors((current) => ({ ...current, [field]: validate(values)[field] }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const found = validate(values);
    setErrors(found);
    setTouched({ name: true, email: true, phone: true, message: true });
    setSubmitError("");
    const firstInvalid = (["name", "email", "phone", "message"] as FieldName[]).find((field) => found[field]);
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    // Honeypot: bots fill hidden fields. Pretend success without sending anything.
    if (honeypot.trim()) {
      setStatus("success");
      return;
    }

    const message = values.message.trim();
    const payload: EnquiryPayload = {
      business_id: business.id ?? 0,
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || null,
      message: aboutProduct ? `Enquiring about: ${aboutProduct}\n\n${message}` : message,
    };

    setStatus("sending");
    try {
      await api.post("/enquiries", payload);
      setValues(EMPTY);
      setTouched({});
      setErrors({});
      onClearAbout();
      setStatus("success");
    } catch (error) {
      setStatus("idle");
      setSubmitError(error instanceof Error && error.message ? error.message : "We couldn't send your enquiry. Please try again.");
    }
  }

  if (status === "success") {
    return (
      <div className="pp-card pp-form-card pp-success" role="status" tabIndex={-1} ref={successRef}>
        <span className="pp-success-icon"><Check size={24} aria-hidden="true" /></span>
        <h3>Thanks, {business.name} will get back to you</h3>
        <p>Your message has been sent. You'll hear back at the email you provided.</p>
        <button type="button" className="pp-btn pp-btn-ghost" onClick={() => setStatus("idle")}>
          Send another message
        </button>
      </div>
    );
  }

  const sending = status === "sending";
  const fieldProps = (field: FieldName) => ({
    id: `pp-enquiry-${field}`,
    name: field,
    value: values[field],
    disabled: sending,
    "aria-invalid": errors[field] ? (true as const) : undefined,
    "aria-describedby": errors[field] ? `pp-enquiry-${field}-error` : undefined,
    onBlur: () => blur(field),
  });

  return (
    <form className="pp-card pp-form-card" onSubmit={onSubmit} noValidate aria-labelledby="pp-form-title">
      <h3 id="pp-form-title">Send an enquiry</h3>

      {aboutProduct ? (
        <p className="pp-about-chip">
          <span>Enquiring about: <strong>{aboutProduct}</strong></span>
          <button type="button" onClick={onClearAbout} aria-label="Remove product from enquiry">
            <X size={14} aria-hidden="true" />
          </button>
        </p>
      ) : null}

      {submitError ? <p className="pp-form-error" role="alert">{submitError}</p> : null}

      <div className="pp-field-row">
        <div className="pp-field">
          <label htmlFor="pp-enquiry-name">Your name</label>
          <input {...fieldProps("name")} type="text" autoComplete="name" required onChange={(e) => update("name", e.target.value)} />
          {errors.name ? <p className="pp-field-error" id="pp-enquiry-name-error">{errors.name}</p> : null}
        </div>
        <div className="pp-field">
          <label htmlFor="pp-enquiry-email">Email address</label>
          <input {...fieldProps("email")} type="email" autoComplete="email" inputMode="email" required onChange={(e) => update("email", e.target.value)} />
          {errors.email ? <p className="pp-field-error" id="pp-enquiry-email-error">{errors.email}</p> : null}
        </div>
      </div>

      <div className="pp-field">
        <label htmlFor="pp-enquiry-phone">Phone <span className="pp-optional">(optional)</span></label>
        <input {...fieldProps("phone")} type="tel" autoComplete="tel" inputMode="tel" onChange={(e) => update("phone", e.target.value)} />
        {errors.phone ? <p className="pp-field-error" id="pp-enquiry-phone-error">{errors.phone}</p> : null}
      </div>

      <div className="pp-field">
        <label htmlFor="pp-enquiry-message">Message</label>
        <textarea {...fieldProps("message")} ref={messageRef} rows={5} required onChange={(e) => update("message", e.target.value)} />
        {errors.message ? <p className="pp-field-error" id="pp-enquiry-message-error">{errors.message}</p> : null}
      </div>

      {/* Honeypot: hidden from people and assistive tech, visible to naive bots. */}
      <div className="pp-hp" aria-hidden="true">
        <label htmlFor="pp-enquiry-company">Company website</label>
        <input id="pp-enquiry-company" name="company_website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      <button type="submit" className="pp-btn pp-btn-primary pp-btn-lg pp-btn-block" disabled={sending} aria-busy={sending}>
        {sending ? <><Spinner /> Sending…</> : <>Send enquiry <Send size={17} aria-hidden="true" /></>}
      </button>
    </form>
  );
}

export function ContactSection({
  business,
  aboutProduct,
  onClearAbout,
}: {
  business: Business;
  aboutProduct: string | null;
  onClearAbout: () => void;
}) {
  const hasDetails =
    Boolean(cleanContact(business.email)) ||
    Boolean(cleanContact(business.phone)) ||
    Boolean(cleanContact(business.location)) ||
    getSocialItems(business.socialLinks).length > 0;

  return (
    <section className="pp-section pp-section-alt" id="contact" aria-labelledby="pp-contact-title">
      <div className="pp-container">
        <div className={`pp-contact-grid${hasDetails ? "" : " no-details"}`}>
          <Reveal className="pp-contact-intro">
            <SectionHeader
              id="pp-contact-title"
              eyebrow="Contact"
              title="Let's talk"
              description={`Questions, quotes or bookings? Send ${business.name} a message and expect a reply soon.`}
            />
            <ContactDetails business={business} />
          </Reveal>
          <Reveal delay={80}>
            <EnquiryForm business={business} aboutProduct={aboutProduct} onClearAbout={onClearAbout} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
