import { useState, type CSSProperties } from "react";
import { ArrowUpRight, Check, ChevronDown, Monitor, RefreshCw, Smartphone, Tablet, Wifi, WifiOff } from "lucide-react";
import type { BuilderProject, PreviewElement } from "../../../lib/builder/types";
import { Button } from "../../ui/button";

type Device = "desktop" | "tablet" | "mobile";

function PreviewNode({
  element,
  selected,
  selectable,
  onSelect,
}: {
  element: PreviewElement;
  selected?: boolean;
  selectable?: boolean;
  onSelect?: (element: PreviewElement) => void;
}) {
  const style = { ...element.styles } as CSSProperties;
  const className = `builder-preview-node${selected ? " is-selected" : ""}${selectable ? " is-selectable" : ""}`;
  const onClick = selectable ? (event: React.MouseEvent) => { event.stopPropagation(); onSelect?.(element); } : undefined;
  const content = element.text;
  if (element.tag === "img") {
    return element.imageUrl
      ? <img className={className} style={style} onClick={onClick} src={element.imageUrl} alt={element.name} />
      : <div className={`${className} builder-image-placeholder`} style={style} onClick={onClick}><span>{element.name}</span><small>Set an image URL in the visual editor</small></div>;
  }
  if (element.tag === "header") {
    const [brand, ...links] = content.split("/").map((label) => label.trim());
    return <header className={className} style={style} onClick={onClick}><span>{brand}</span><nav>{links.map((label) => <span key={label}>{label}</span>)}</nav></header>;
  }
  if (element.tag === "h1") return <h1 className={className} style={style} onClick={onClick}>{content}</h1>;
  if (element.tag === "h2") return <h2 className={className} style={style} onClick={onClick}>{content}</h2>;
  if (element.tag === "button") return <button className={className} style={style} onClick={(event) => { onClick?.(event); }}>{content}</button>;
  return <p className={className} style={style} onClick={onClick}>{content}</p>;
}

function GeneratedPreview({
  project,
  route,
  selectable,
  selectedId,
  onSelect,
}: {
  project: BuilderProject;
  route: string;
  selectable?: boolean;
  selectedId?: string;
  onSelect?: (element: PreviewElement) => void;
}) {
  const [selectedDate, setSelectedDate] = useState(project.preview.calendarDays[2] ?? project.preview.calendarDays[0] ?? "");
  if (route === "/calendar") return (
    <div className="builder-generated-page builder-generated-calendar">
      <span className="builder-preview-eyebrow">{project.name}</span><h1>{project.preview.calendarHeading}</h1><p>{project.preview.calendarDescription}</p>
      <div className="builder-calendar-grid">{project.preview.calendarDays.map((day) => <button className={day === selectedDate ? "is-picked" : ""} type="button" key={day} onClick={() => setSelectedDate(day)}>{day}</button>)}</div>
      <button type="button" className="builder-calendar-confirm" onClick={() => window.alert(`Mock booking requested for the ${selectedDate}th.`)}>Request this time</button>
    </div>
  );
  if (route === "/dashboard") return (
    <div className="builder-generated-page builder-generated-admin"><aside><strong>{project.name}</strong>{project.preview.routes.map((item) => <span key={item}>{item === "/" ? "Overview" : item.slice(1)}</span>)}</aside><main><span className="builder-preview-eyebrow">{project.preview.dashboardEyebrow}</span><h1>{project.preview.dashboardGreeting}</h1><p>{project.preview.dashboardDescription}</p><div className="builder-preview-metric-row">{project.preview.dashboardStats.map((stat) => <span key={stat.id}><small>{stat.label}</small><b>{stat.value}</b></span>)}</div></main></div>
  );
  const elements = project.preview.elements;
  return (
    <main className="builder-generated-page">
      {elements.map((element) => <PreviewNode key={element.id} element={element} selected={selectedId === element.id} selectable={selectable} onSelect={onSelect} />)}
      <div className="builder-preview-feature-row">
        {project.preview.features.map((feature, index) => <article key={feature.id}><span>{String(index + 1).padStart(2, "0")}</span><strong>{feature.title}</strong><small>{feature.description}</small></article>)}
      </div>
      <footer>© {new Date().getFullYear()} {project.name} <span>{project.preview.footerLinks.join(" · ")}</span></footer>
    </main>
  );
}

export function BuilderPreviewPanel({
  project,
  onRefresh,
  onWake,
  onRouteChange,
  selectable = false,
  selectedId,
  onSelect,
  standalone = false,
}: {
  project: BuilderProject;
  onRefresh: () => void;
  onWake: () => void;
  onRouteChange: (route: string) => void;
  selectable?: boolean;
  selectedId?: string;
  onSelect?: (element: PreviewElement) => void;
  standalone?: boolean;
}) {
  const [device, setDevice] = useState<Device>("desktop");
  const [routeOpen, setRouteOpen] = useState(false);
  const sleeping = project.preview.status === "sleeping";
  const openNewTab = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("preview", "1");
    window.open(url.toString(), "_blank", "noopener,noreferrer");
  };
  return (
    <section className={`builder-preview-panel${standalone ? " is-standalone" : ""}`}>
      {!standalone && <header className="builder-preview-toolbar">
        <div className="builder-preview-location">
          <span className={`builder-preview-dot ${sleeping ? "is-sleeping" : ""}`} />
          <span className="builder-preview-url">preview.local/{project.id}{project.preview.route}</span>
          <div className="builder-route-select">
            <button type="button" onClick={() => setRouteOpen((open) => !open)} aria-expanded={routeOpen}>Route <ChevronDown size={12} /></button>
            {routeOpen && <div className="builder-route-menu">{project.preview.routes.map((route) => <button type="button" key={route} onClick={() => { onRouteChange(route); setRouteOpen(false); }}>{route}</button>)}</div>}
          </div>
        </div>
        <div className="builder-preview-actions">
          <button type="button" onClick={() => setDevice("desktop")} className={device === "desktop" ? "is-active" : ""} aria-label="Desktop preview"><Monitor size={15} /></button>
          <button type="button" onClick={() => setDevice("tablet")} className={device === "tablet" ? "is-active" : ""} aria-label="Tablet preview"><Tablet size={15} /></button>
          <button type="button" onClick={() => setDevice("mobile")} className={device === "mobile" ? "is-active" : ""} aria-label="Mobile preview"><Smartphone size={15} /></button>
          <i />
          <button type="button" onClick={onRefresh} aria-label="Refresh preview" title="Refresh preview"><RefreshCw size={15} /></button>
          <button type="button" onClick={openNewTab} aria-label="Open preview in a new tab" title="Open preview in a new tab"><ArrowUpRight size={15} /></button>
        </div>
      </header>}
      {sleeping && !standalone ? (
        <div className="builder-sleeping-state"><WifiOff size={25} /><h3>Preview server is sleeping</h3><p>Wake the mock preview server to continue.</p><Button variant="accent" size="sm" onClick={onWake}><Wifi size={14} /> Wake preview</Button></div>
      ) : (
        <div className={`builder-preview-canvas device-${device}${standalone ? " is-standalone" : ""}`}>
          <div className="builder-preview-paper">
            <GeneratedPreview project={project} route={project.preview.route} selectable={selectable} selectedId={selectedId} onSelect={onSelect} />
          </div>
        </div>
      )}
      {!standalone && <div className="builder-preview-footer"><span><Check size={12} /> Preview server {sleeping ? "sleeping" : "running"}</span><span>Updated {new Date(project.preview.refreshedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div>}
    </section>
  );
}
