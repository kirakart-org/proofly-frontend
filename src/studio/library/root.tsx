import type { MouseEvent, ReactNode } from "react";
import type { RootConfig } from "@puckeditor/core";
import {
  corners,
  defaultTheme,
  densities,
  imageStyles,
  layoutWidths,
  pick,
  themeStyle,
  typographies,
  type SiteTheme,
} from "../design/theme";
import { colorField, paletteField, select, text, textarea, type Option } from "./fields";

export type SiteRootProps = SiteTheme & {
  title: string;
  description: string;
};

export const defaultRootProps: SiteRootProps = {
  title: "Untitled website",
  description: "",
  ...defaultTheme,
};

export const optionsOf = <T extends string>(map: Record<T, { label: string }>): Option<T>[] =>
  (Object.keys(map) as T[]).map((value) => ({ value, label: map[value].label }));

function handleSiteClick(event: MouseEvent<HTMLDivElement>) {
  const target = event.target as Element;
  const anchor = target.closest?.("a");
  if (!anchor) return;
  const doc = event.currentTarget.ownerDocument;
  // Only take over navigation inside the editor preview iframe.
  if (doc === document) return;
  const href = anchor.getAttribute("href") ?? "";
  event.preventDefault();
  if (href.startsWith("#")) {
    const id = href.slice(1);
    if (!id) return;
    // Defer so a collapsing menu doesn't shift the target mid-scroll.
    window.setTimeout(() => doc.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
    return;
  }
  if (/^(mailto:|tel:)/i.test(href)) {
    window.location.href = href;
    return;
  }
  if (/^https?:/i.test(href)) window.open(href, "_blank", "noopener,noreferrer");
}

function SiteRoot({ children, isEditing, ...props }: SiteRootProps & { children: ReactNode; isEditing: boolean }) {
  return (
    <div
      className="pl-site"
      style={themeStyle(props)}
      data-type={pick(typographies, props.typography, defaultTheme.typography)}
      data-corners={pick(corners, props.corners, defaultTheme.corners)}
      data-image={pick(imageStyles, props.imageStyle, defaultTheme.imageStyle)}
      onClick={isEditing ? undefined : handleSiteClick}
    >
      {children}
    </div>
  );
}

export const siteRoot: RootConfig<SiteRootProps> = {
  label: "Website",
  defaultProps: defaultRootProps,
  fields: {
    title: text("Website name"),
    description: textarea("SEO description"),
    palette: paletteField(),
    accent: colorField("Accent color"),
    typography: select("Typography", optionsOf(typographies)),
    corners: select("Corners", optionsOf(corners)),
    density: select("Density", optionsOf(densities)),
    layoutWidth: select("Layout width", optionsOf(layoutWidths)),
    imageStyle: select("Image treatment", optionsOf(imageStyles)),
  },
  render: ({ children, puck, ...props }) => (
    <SiteRoot {...defaultRootProps} {...props} isEditing={Boolean(puck?.isEditing)}>
      {children}
    </SiteRoot>
  ),
};
