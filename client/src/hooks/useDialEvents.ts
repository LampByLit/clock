import { useEffect, useState } from "react";
import type { DialEvent } from "../dial/types";

function dropQuarterMoonEvents(
  byDate: Record<string, DialEvent[]>,
): Record<string, DialEvent[]> {
  const out: Record<string, DialEvent[]> = {};
  for (const [key, list] of Object.entries(byDate)) {
    const kept = list.filter(
      (e) =>
        !(
          e.kind === "astro" &&
          /\b(first|last)\s+quarter\b/i.test(e.title)
        ),
    );
    if (kept.length) out[key] = kept;
  }
  return out;
}

export type DialEventsState = {
  byDate: Record<string, DialEvent[]>;
  leadingNews: DialEvent[];
  loading: boolean;
};

export function useDialEvents(
  timeZone: string,
  country: string | null,
  pollMs = 15 * 60_000,
): DialEventsState {
  const [byDate, setByDate] = useState<Record<string, DialEvent[]>>({});
  const [leadingNews, setLeadingNews] = useState<DialEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams({ tz: timeZone });
    if (country) qs.set("country", country);

    const load = () => {
      fetch(`/api/dial-events?${qs}`)
        .then((r) => {
          if (!r.ok) throw new Error("dial-events");
          return r.json() as Promise<{
            byDate: Record<string, DialEvent[]>;
            leadingNews?: DialEvent[];
          }>;
        })
        .then((payload) => {
          if (cancelled) return;
          setByDate(dropQuarterMoonEvents(payload.byDate ?? {}));
          setLeadingNews(payload.leadingNews ?? []);
          setLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setLoading(false);
        });
    };

    load();
    const id = window.setInterval(load, pollMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [timeZone, country, pollMs]);

  return { byDate, leadingNews, loading };
}