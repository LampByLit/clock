import fs from "node:fs/promises";
import path from "node:path";
import { dialEventsCacheDir } from "./cache.js";
import type { NewsCacheFile, NewsHeadline } from "./types.js";

const API = "https://api.freenewsapi.io/v1/news";
const CACHE_NAME = "world-en-headlines.json";
const STALE_MS = 2 * 60 * 60 * 1000;
const TOPICS = ["world", "politics", "business"] as const;
const PAGES_PER_TOPIC = 12;
const LOOKBACK_DAYS = 21;
const MAX_NEWS_ITEMS = 360;

function apiKey(): string | null {
  const k = process.env.FREENEWS_API_KEY?.trim();
  return k || null;
}

function cachePath(): string {
  return path.join(dialEventsCacheDir(), "news", CACHE_NAME);
}

async function readCache(): Promise<NewsCacheFile | null> {
  try {
    const raw = await fs.readFile(cachePath(), "utf8");
    return JSON.parse(raw) as NewsCacheFile;
  } catch {
    return null;
  }
}

/** Drop aged headlines so the on-disk file stays bounded. */
export function trimHeadlineItems(
  items: NewsHeadline[],
  maxAgeDays = LOOKBACK_DAYS,
): NewsHeadline[] {
  const cutoff = Date.now() - maxAgeDays * 86_400_000;
  return items
    .filter((i) => new Date(i.publishedAt).getTime() >= cutoff)
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
    )
    .slice(0, MAX_NEWS_ITEMS);
}

async function writeCache(body: NewsCacheFile): Promise<void> {
  const dir = path.dirname(cachePath());
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(cachePath(), JSON.stringify(body), "utf8");
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchPage(
  topic: string,
  cursor?: string,
): Promise<{
  items: NewsHeadline[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  const key = apiKey();
  if (!key) return { items: [], nextCursor: null, hasMore: false };

  const after = new Date(Date.now() - LOOKBACK_DAYS * 86_400_000).toISOString();
  const url = new URL(API);
  url.searchParams.set("language", "en");
  url.searchParams.set("topic", topic);
  url.searchParams.set("order_by", "recent");
  url.searchParams.set("published_after", after);
  if (cursor) url.searchParams.set("cursor", cursor);

  const r = await fetch(url, { headers: { "x-api-key": key } });
  if (!r.ok) return { items: [], nextCursor: null, hasMore: false };
  const json = (await r.json()) as {
    data?: { uuid: string; title: string; published_at: string }[];
    meta?: { has_more?: boolean; next_cursor?: string | null };
  };

  const items: NewsHeadline[] = [];
  for (const row of json.data ?? []) {
    if (!row.uuid || !row.title || !row.published_at) continue;
    items.push({
      uuid: row.uuid,
      title: row.title.trim(),
      publishedAt: row.published_at,
    });
  }

  return {
    items,
    nextCursor: json.meta?.next_cursor ?? null,
    hasMore: Boolean(json.meta?.has_more && json.meta?.next_cursor),
  };
}

export async function ingestWorldHeadlines(force = false): Promise<NewsCacheFile> {
  const existing = await readCache();
  if (
    !force &&
    existing &&
    Date.now() - new Date(existing.fetchedAt).getTime() < STALE_MS
  ) {
    const trimmed = trimHeadlineItems(existing.items);
    if (trimmed.length !== existing.items.length) {
      const next = { ...existing, items: trimmed };
      await writeCache(next);
      return next;
    }
    return existing;
  }

  if (!apiKey()) {
    return existing ?? { fetchedAt: new Date().toISOString(), items: [] };
  }

  const seen = new Set<string>();
  const merged: NewsHeadline[] = [];

  for (const topic of TOPICS) {
    let cursor: string | undefined;
    for (let page = 0; page < PAGES_PER_TOPIC; page++) {
      const batch = await fetchPage(topic, cursor);
      for (const item of batch.items) {
        if (seen.has(item.uuid)) continue;
        seen.add(item.uuid);
        merged.push(item);
      }
      if (!batch.hasMore || !batch.nextCursor) break;
      cursor = batch.nextCursor;
      await sleep(520);
    }
    await sleep(520);
  }

  merged.sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );

  const body: NewsCacheFile = {
    fetchedAt: new Date().toISOString(),
    items: trimHeadlineItems(merged),
  };
  await writeCache(body);
  return body;
}

export async function getWorldHeadlines(): Promise<NewsCacheFile> {
  return ingestWorldHeadlines(false);
}