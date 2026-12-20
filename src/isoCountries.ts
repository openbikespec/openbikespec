// CLDR region codes accepted by Intl.DisplayNames that are NOT assigned ISO 3166-1 alpha-2 codes.
const NON_ISO_CLDR_REGIONS: ReadonlySet<string> = new Set([
  'UK', // Reserved alias for GB
  'ZZ', // Unknown region
  'EU', // European Union (exceptionally reserved, not a country code)
  'EZ', // Eurozone
  'UN', // United Nations
  'QO', // Outlying Oceania
  'XA', // Pseudo-accents
  'XB', // Pseudo-bidi
  'XK', // User-assigned Kosovo code
]);

let cachedRegionDisplay: Intl.DisplayNames | null | undefined;

function getRegionDisplay(): Intl.DisplayNames | null {
  if (cachedRegionDisplay !== undefined) {
    return cachedRegionDisplay;
  }
  try {
    cachedRegionDisplay = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
  } catch {
    cachedRegionDisplay = null;
  }
  return cachedRegionDisplay;
}

/**
 * Validates uppercase ISO 3166-1 alpha-2 country codes without shipping a static table dependency.
 * Rejects malformed codes, unassigned codes (e.g., XX), and non-ISO CLDR aliases (e.g., UK, ZZ).
 */
export function isValidIsoCountryCode(code: string): boolean {
  if (!/^[A-Z]{2}$/.test(code)) {
    return false;
  }
  if (NON_ISO_CLDR_REGIONS.has(code)) {
    return false;
  }
  const display = getRegionDisplay();
  if (!display) {
    return true;
  }
  const name = display.of(code);
  return typeof name === 'string' && name.length > 0 && name !== code;
}
