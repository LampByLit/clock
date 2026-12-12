export type DialEventKind = "holiday" | "astro" | "news";

export type DialEvent = {
  title: string;
  kind: DialEventKind;
};