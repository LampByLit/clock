export type DialEventKind = "holiday" | "astro" | "news";

export type DialEvent = {
  title: string;
  kind: DialEventKind;
};

export type DialEventsPayload = {
  year: number;
  timeZone: string;
  country: string | null;
  byDate: Record<string, DialEvent[]>;
  fetchedAt: string;
};

export type NewsHeadline = {
  uuid: string;
  title: string;
  publishedAt: string;
};

export type NewsCacheFile = {
  fetchedAt: string;
  items: NewsHeadline[];
};