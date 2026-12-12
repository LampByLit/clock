import { getAstroEvents } from "./astro.js";
import { getHolidays } from "./holidays.js";
import { localDateKeyFromIso, yearInZone } from "./localDate.js";
import { cleanNewsHeadline } from "./cleanTitle.js";
import { getWorldHeadlines } from "./news.js";
import type { DialEvent, DialEventsPayload } from "./types.js";

const KIND_RANK: Record<DialEvent["kind"], number> = {
  holiday: 0,
  astro: 1,
  news: 2,
};

/** Headlines older than this are not shown on today's rotating rim band. */
const LEADING_NEWS_MAX_AGE_DAYS = 14;

function pushEvent(
  byDate: Record<string, DialEvent[]>,
  dateKey: string,
  event: DialEvent,
) {
  if (!byDate[dateKey]) byDate[dateKey] = [];
  byDate[dateKey].push(event);
}

function sortDay(events: DialEvent[]): DialEvent[] {
  return [...events].sort((a, b) => KIND_RANK[a.kind] - KIND_RANK[b.kind]);
}

export async function getDialEvents(
  timeZone: string,
  country: string | null,
): Promise<DialEventsPayload> {
  const year = yearInZone(timeZone);
  const byDate: Record<string, DialEvent[]> = {};

  const cc = country?.toUpperCase() || "US";
  const holidays = await getHolidays(cc, year);
  for (const h of holidays) {
    pushEvent(byDate, h.date, { title: h.name, kind: "holiday" });
  }

  const astro = await getAstroEvents(year);
  for (const a of astro) {
    const key = localDateKeyFromIso(a.at, timeZone);
    pushEvent(byDate, key, { title: a.title, kind: "astro" });
  }

  const news = await getWorldHeadlines();
  for (const n of news.items) {
    const key = localDateKeyFromIso(n.publishedAt, timeZone);
    pushEvent(byDate, key, {
      title: cleanNewsHeadline(n.title),
      kind: "news",
      uuid: n.uuid,
    });
  }

  const MAX_NEWS_PER_DAY = 24;
  for (const key of Object.keys(byDate)) {
    const sorted = sortDay(byDate[key]!);
    const keep: DialEvent[] = [];
    let newsOnDay = 0;
    for (const ev of sorted) {
      if (ev.kind === "news") {
        if (newsOnDay >= MAX_NEWS_PER_DAY) continue;
        newsOnDay += 1;
      }
      keep.push(ev);
    }
    byDate[key] = keep;
  }

  const leadingCutoff =
    Date.now() - LEADING_NEWS_MAX_AGE_DAYS * 86_400_000;
  const freshHeadlines = news.items.filter(
    (n) => new Date(n.publishedAt).getTime() >= leadingCutoff,
  );

  const leadingNews: DialEvent[] = freshHeadlines.slice(0, 48).map((n) => ({
    title: cleanNewsHeadline(n.title),
    kind: "news" as const,
    uuid: n.uuid,
  }));

  return {
    year,
    timeZone,
    country: country ?? null,
    byDate,
    leadingNews,
    fetchedAt: new Date().toISOString(),
  };
}