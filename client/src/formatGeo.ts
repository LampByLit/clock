/** Human label for geoip-lite city / region / country (IP-based, approximate). */
export function formatIpLocation(
  city: string | null,
  region: string | null,
  country: string | null,
): string | null {
  const cityTrim = city?.trim() || null;
  const regionTrim = region?.trim() || null;
  const countryTrim = country?.trim() || null;

  const countryName = countryTrim ? regionDisplayName(countryTrim) : null;

  if (cityTrim && regionTrim) return `${cityTrim}, ${regionTrim}`;
  if (cityTrim) {
    return countryName ? `${cityTrim} · ${countryName}` : cityTrim;
  }
  if (regionTrim && countryName) return `${regionTrim} · ${countryName}`;
  if (countryName) return countryName;
  if (countryTrim) return countryTrim;
  return null;
}

function regionDisplayName(code: string): string {
  if (code.length !== 2) return code;
  try {
    return new Intl.DisplayNames("en", { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export function formatHeroSubline(
  timeZoneAbbrev: string,
  city: string | null,
  region: string | null,
  country: string | null,
): string {
  const loc = formatIpLocation(city, region, country);
  if (loc) return `${timeZoneAbbrev}  ·  ${loc}`;
  return timeZoneAbbrev;
}