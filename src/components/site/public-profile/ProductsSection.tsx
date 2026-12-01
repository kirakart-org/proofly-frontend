import { ArrowRight, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import { DEFAULT_CURRENCY, formatCurrencyPrice } from "../../../lib/currency";
import type { Offering } from "../../../types";
import { Reveal, SafeImage, SectionHeader } from "./shared";
import { safeExternalUrl } from "./utils";

export function ProductCard({ item, onEnquire }: { item: Offering; onEnquire: (title: string) => void }) {
  const external = safeExternalUrl(item.contactUrl);
  const hasPrice = item.price.trim() !== "";
  return (
    <article className="pp-card pp-product">
      <SafeImage src={item.image} alt={item.title} className="pp-product-img" />
      <div className="pp-product-body">
        <p className="pp-product-meta">
          <span className="pp-badge">{item.type}</span>
          {item.category ? <span>{item.category}</span> : null}
        </p>
        <h3>{item.title}</h3>
        {item.description ? <p className="pp-product-desc">{item.description}</p> : null}
        <div className="pp-product-foot">
          <p className="pp-price">
            {hasPrice ? formatCurrencyPrice(item.price, item.currency ?? DEFAULT_CURRENCY) : <span className="pp-price-muted">Contact for price</span>}
          </p>
          <div className="pp-product-actions">
            {external ? (
              <a className="pp-link-icon" href={external} target="_blank" rel="noopener noreferrer" aria-label={`Learn more about ${item.title} (opens in a new tab)`}>
                <ExternalLink size={16} aria-hidden="true" />
              </a>
            ) : null}
            <button type="button" className="pp-btn pp-btn-primary pp-btn-sm" onClick={() => onEnquire(item.title)} aria-label={`Enquire about ${item.title}`}>
              Enquire <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductsSection({
  businessName,
  items,
  onEnquire,
}: {
  businessName: string;
  items: Offering[];
  onEnquire: (title: string) => void;
}) {
  const [filter, setFilter] = useState("All");
  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      if (item.category?.trim()) set.add(item.category.trim());
    });
    return Array.from(set);
  }, [items]);
  const showChips = categories.length >= 2;
  const visible = showChips && filter !== "All" ? items.filter((item) => item.category?.trim() === filter) : items;

  return (
    <section className="pp-section" id="products" aria-labelledby="pp-products-title">
      <div className="pp-container">
        <Reveal>
          <SectionHeader
            id="pp-products-title"
            eyebrow="Products & services"
            title="What we offer"
            description={`Explore what ${businessName} has available.`}
          />
        </Reveal>
        {showChips ? (
          <div className="pp-filter" role="group" aria-label="Filter by category">
            {["All", ...categories].map((category) => (
              <button
                key={category}
                type="button"
                className={`pp-filter-chip${filter === category ? " is-active" : ""}`}
                aria-pressed={filter === category}
                onClick={() => setFilter(category)}
              >
                {category}
              </button>
            ))}
          </div>
        ) : null}
        <div className="pp-product-grid">
          {visible.map((item, index) => (
            <Reveal key={item.id} delay={Math.min(index, 5) * 60} className="pp-grid-item">
              <ProductCard item={item} onEnquire={onEnquire} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
