import type { CatalogEntityKind } from './types.js';

export const DEFAULT_AUTHORITY = 'openbikespec.org';

const ASCII_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * ASCII catalog slug helper:
 * NFKD decompose, strip combining diacritics (U+0300..U+036F), strip apostrophes (' and ’),
 * trim, lowercase ASCII, collapse runs outside [a-z0-9] into single hyphens, and trim
 * leading/trailing hyphens.
 */
export function slugify(value: string): string {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['\u2019]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Returns a non-empty ASCII slug or throws an Error (for example, on non-Latin text without romanization).
 */
export function requireSlug(value: string, label: string): string {
  const slug = slugify(value);
  if (!slug) {
    throw new Error(`Cannot derive a non-empty ASCII slug for ${label}: "${value}".`);
  }
  return slug;
}

function appendVariants(base: string, variants?: readonly string[]): string {
  if (!variants || variants.length === 0) {
    return base;
  }
  const tokens = variants.map((v, i) => requireSlug(v, `variant[${i}]`));
  return `${base}-${tokens.join('-')}`;
}

export function mintPartId(opts: {
  authority?: string;
  brand?: string;
  sku?: string;
  name: string;
  variants?: readonly string[];
}): string {
  const authority = (opts.authority ?? DEFAULT_AUTHORITY).replace(/\/+$/, '');
  const brandSlug = requireSlug(opts.brand || 'generic', 'brand');
  const baseSlug = requireSlug(opts.sku || opts.name, opts.sku ? 'sku' : 'name');
  return `${authority}/part/${brandSlug}/${appendVariants(baseSlug, opts.variants)}`;
}

export function mintBundleId(opts: {
  authority?: string;
  brand?: string;
  name: string;
  variants?: readonly string[];
}): string {
  const authority = (opts.authority ?? DEFAULT_AUTHORITY).replace(/\/+$/, '');
  const brandSlug = requireSlug(opts.brand || 'generic', 'brand');
  const baseSlug = requireSlug(opts.name, 'name');
  return `${authority}/bundle/${brandSlug}/${appendVariants(baseSlug, opts.variants)}`;
}

export function mintFrameModelId(opts: {
  authority?: string;
  brand?: string;
  model: string;
  modelYear?: number;
  revision?: string;
}): string {
  const authority = (opts.authority ?? DEFAULT_AUTHORITY).replace(/\/+$/, '');
  const brandSlug = requireSlug(opts.brand || 'generic', 'brand');
  const modelSlug = requireSlug(opts.model, 'model');
  const revOrYear = opts.revision
    ? requireSlug(opts.revision, 'revision')
    : opts.modelYear !== undefined
      ? String(opts.modelYear)
      : '';
  return revOrYear
    ? `${authority}/frame/${brandSlug}/${modelSlug}/${revOrYear}`
    : `${authority}/frame/${brandSlug}/${modelSlug}`;
}

export function mintFrameId(opts: {
  authority?: string;
  brand?: string;
  model: string;
  modelYear?: number;
  revision?: string;
  sizeLabel: string;
  settingLabel?: string;
}): string {
  const modelId = mintFrameModelId({
    authority: opts.authority,
    brand: opts.brand,
    model: opts.model,
    modelYear: opts.modelYear,
    revision: opts.revision,
  });
  const sizeSlug = requireSlug(opts.sizeLabel || 'default', 'sizeLabel');
  const settingSlug = opts.settingLabel ? requireSlug(opts.settingLabel, 'settingLabel') : '';
  return settingSlug ? `${modelId}/${sizeSlug}-${settingSlug}` : `${modelId}/${sizeSlug}`;
}

/**
 * Verifies a catalog ID follows the openbikespec.org/<kind>/... ASCII path grammar.
 */
export function isValidCatalogId(id: string, kind: CatalogEntityKind): boolean {
  const prefix = `${DEFAULT_AUTHORITY}/${kind}/`;
  if (!id.startsWith(prefix)) {
    return false;
  }
  const rest = id.slice(prefix.length).split('/');
  if (rest.some((segment) => !ASCII_SLUG_RE.test(segment))) {
    return false;
  }
  if (kind === 'part' || kind === 'bundle') {
    return rest.length === 2;
  }
  return rest.length === 3 || rest.length === 4;
}

/**
 * Derives the exact repo-relative catalog file path from a valid openbikespec.org/<kind>/... ID.
 * Returns null if the ID does not match the catalog ID grammar.
 */
export function expectedCatalogRelPath(id: string, kind: CatalogEntityKind): string | null {
  if (!isValidCatalogId(id, kind)) {
    return null;
  }
  const prefix = `${DEFAULT_AUTHORITY}/${kind}/`;
  const segments = id.slice(prefix.length).split('/');
  const dirKind = kind === 'frame' ? 'frames' : kind === 'part' ? 'parts' : 'bundles';
  const last = segments.pop();
  if (!last) {
    return null;
  }
  return ['catalog', dirKind, ...segments, `${last}.${kind}.json`].join('/');
}

/**
 * Derives the exact repo-relative catalog file path for a multi-size FrameFamily document.
 */
export function expectedFrameFamilyRelPath(opts: {
  brand?: string;
  model: string;
  modelYear?: number;
  revision?: string;
}): string {
  const brandSlug = requireSlug(opts.brand || 'generic', 'brand');
  const modelSlug = requireSlug(opts.model, 'model');
  const revOrYear = opts.revision
    ? requireSlug(opts.revision, 'revision')
    : opts.modelYear !== undefined
      ? String(opts.modelYear)
      : '';
  if (revOrYear) {
    return `catalog/frames/${brandSlug}/${modelSlug}/${revOrYear}.frame-family.json`;
  }
  return `catalog/frames/${brandSlug}/${modelSlug}.frame-family.json`;
}

/**
 * Verifies a PartFamily repo-relative path matches catalog/parts/<brandSlug>/<slug>.part-family.json.
 */
export function isValidPartFamilyRelPath(rel: string, brand: string): boolean {
  const brandSlug = slugify(brand);
  if (!brandSlug) {
    return false;
  }
  const prefix = `catalog/parts/${brandSlug}/`;
  const suffix = '.part-family.json';
  if (!rel.startsWith(prefix) || !rel.endsWith(suffix)) {
    return false;
  }
  const slug = rel.slice(prefix.length, -suffix.length);
  return ASCII_SLUG_RE.test(slug);
}
