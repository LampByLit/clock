import fs from "node:fs/promises";
import path from "node:path";
import { dialEventsCacheDir } from "./cache.js";

const DETAILS_API = "https://api.freenewsapi.io/v1/details";
const CACHE_NAME = "article-urls.json";

type UrlCacheFile = Record<string, string>;

function apiKey(): string | null {
  const k = process.env.FREENEWS_API_KEY?.trim();
  return k || null;
}

function cachePath(): string {
  return path.join(dialEventsCacheDir(), "news", CACHE_NAME);
}

let memory: UrlCacheFile | null = null;

async function loadCache(): Promise<UrlCacheFile> {
  if (memory) return memory;
  try {
    const raw = await fs.readFile(cachePath(), "utf8");
    memory = JSON.parse(raw) as UrlCacheFile;
  } catch {
    memory = {};
  }
  return memory;
}

async function persistCache(data: UrlCacheFile): Promise<void> {
  memory = data;
  const dir = path.dirname(cachePath());
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(cachePath(), JSON.stringify(data), "utf8");
}

async function fetchUrlFromApi(uuid: string): Promise<string | null> {
  const key = apiKey();
  if (!key) return null;

  const url = new URL(DETAILS_API);
  url.searchParams.set("uuid", uuid);

  const r = await fetch(url, { headers: { "x-api-key": key } });
  if (!r.ok) return null;

  const json = (await r.json()) as {
    data?: { url?: string; link?: string; original_url?: string };
  };
  const row = json.data;
  if (!row) return null;
  const href = row.url ?? row.link ?? row.original_url;
  if (!href || !/^https?:\/\//i.test(href)) return null;
  return href;
}

export async function resolveArticleUrl(uuid: string): Promise<string | null> {
  const id = uuid.trim();
  if (!id) return null;

  const cache = await loadCache();
  const hit = cache[id];
  if (hit) return hit;

  const fetched = await fetchUrlFromApi(id);
  if (!fetched) return null;

  cache[id] = fetched;
  await persistCache(cache);
  return fetched;
}