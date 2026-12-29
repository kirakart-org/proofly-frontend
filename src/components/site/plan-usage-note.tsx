import { useEffect, useState } from "react";
import { api } from "../../api";

type UsageResource = "businesses" | "products" | "portfolio" | "testimonials";

type UsageResponse = {
  usage?: Partial<Record<UsageResource, number>>;
  limits?: Partial<Record<UsageResource, number | null>>;
};

export function PlanUsageNote({ resource }: { resource: UsageResource }) {
  const [note, setNote] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/subscription/usage").then((value) => {
      if (!active || !value || typeof value !== "object") return;
      const payload = value as UsageResponse;
      const limit = payload.limits?.[resource];
      const current = payload.usage?.[resource];
      if (typeof current !== "number" || limit == null) {
        setNote("");
        return;
      }
      setNote(`${current} of ${limit} ${resource} used on your current plan.`);
    }).catch(() => {
      if (active) setNote("");
    });
    return () => {
      active = false;
    };
  }, [resource]);

  if (!note) return null;
  return <p className="plan-usage-note">{note}</p>;
}
