import { MessageCircle, Phone, Send } from "lucide-react";
import { useEffect, useState } from "react";

/** Mobile-only sticky CTA. Hidden while the contact section is on screen. */
export function FloatingContactButton({
  businessName,
  whatsapp,
  tel,
}: {
  businessName: string;
  whatsapp: string;
  tel: string;
}) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const target = document.getElementById("contact");
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={`pp-fab${hidden ? " is-hidden" : ""}`} aria-hidden={hidden || undefined}>
      {tel ? (
        <a className="pp-fab-btn pp-fab-call" href={tel} aria-label={`Call ${businessName}`} tabIndex={hidden ? -1 : undefined}>
          <Phone size={20} aria-hidden="true" />
        </a>
      ) : null}
      {whatsapp ? (
        <a
          className="pp-fab-btn pp-fab-main"
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={hidden ? -1 : undefined}
        >
          <MessageCircle size={20} aria-hidden="true" /> WhatsApp
        </a>
      ) : (
        <a className="pp-fab-btn pp-fab-main" href="#contact" tabIndex={hidden ? -1 : undefined}>
          <Send size={18} aria-hidden="true" /> Enquire
        </a>
      )}
    </div>
  );
}
