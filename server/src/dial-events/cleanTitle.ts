/** Remove FreeNews-style program prefix only (keep the rest of the headline). */
export function cleanNewsHeadline(title: string): string {
  return title.replace(/^\s*newshour\s*\|\s*/i, "").trim() || title.trim();
}