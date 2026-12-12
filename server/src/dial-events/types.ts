export type DialEventKind = "holiday" | "astro" | "news";

export type DialEvent = {
  title: string;
  kind: DialEventKind;
  uuid?: string;
};

export type DialEventsPayload = {
  year: number;
  timeZone: string;
  country: string | null;
  byDate: Record<string, DialEvent[]>;
  /** Recent global headlines for rotation on today’s spoke */
  leadingNews: DialEvent[];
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