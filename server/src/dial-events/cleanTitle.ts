/** Drop leading `Publisher | headline` style prefixes from listing titles. */
export function cleanNewsHeadline(title: string): string {
  const trimmed = title.trim();
  const pipe = trimmed.match(/^.{1,48}\s*\|\s*(.+)$/);
  if (pipe?.[1]) return pipe[1].trim();
  const dot = trimmed.match(/^.{1,48}\s*·\s*(.+)$/);
  if (dot?.[1]) return dot[1].trim();
  return trimmed;
}