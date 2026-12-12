export type DialEventKind = "holiday" | "astro" | "news";

export type DialEvent = {
  title: string;
  kind: DialEventKind;
  /** FreeNews article id — used for headline links */
  uuid?: string;
};