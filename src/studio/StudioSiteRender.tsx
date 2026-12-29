import { Render } from "@puckeditor/core";
import "@puckeditor/core/no-external.css";
import { useEffect } from "react";
import { STUDIO_FONT_HREF } from "./design/theme";
import { studioConfig, type StudioData } from "./library/config";
import { StudioPublicContext } from "./public-context";
import "./design/site.css";

export function StudioSiteRender({
  data,
  businessId,
  live = false,
}: {
  data: StudioData;
  businessId?: number;
  live?: boolean;
}) {
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = STUDIO_FONT_HREF;
    document.head.appendChild(link);
    return () => link.remove();
  }, []);

  const site = live && businessId ? { businessId } : null;
  return (
    <StudioPublicContext.Provider value={site}>
      <Render config={studioConfig} data={data} />
    </StudioPublicContext.Provider>
  );
}
