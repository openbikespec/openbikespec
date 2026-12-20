import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { matchInterfaces } from '../compatibility.js';
import { expectedCatalogRelPath } from '../id.js';
import { type ValidationIssue } from '../specRules.js';
import {
  SPEC_VERSION,
  type CatalogIndex,
  type CatalogKind,
  type OpenBikeSpecBundleDoc,
  type OpenBikeSpecFrameDoc,
  type OpenBikeSpecPartDoc,
} from '../types.js';
import { validateCatalogIndex, validateCatalogRecord, validateDocument } from '../validator.js';

export interface FixtureResult {
  rel: string;
  expected: 'valid' | 'invalid';
  expectedCode?: string;
  passed: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export interface FixtureValidationSummary {
  validCount: number;
  invalidCount: number;
  failures: number;
  results: FixtureResult[];
}

export interface CatalogRecordEntry<TDoc> {
  filePath: string;
  rel: string;
  doc: TDoc;
}

export interface CatalogFileResult {
  rel: string;
  kind: CatalogKind;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  doc: Record<string, unknown> | null;
}

export interface CatalogValidationResult {
  valid: boolean;
  failures: number;
  fileResults: CatalogFileResult[];
  records: {
    frame: CatalogRecordEntry<OpenBikeSpecFrameDoc>[];
    part: CatalogRecordEntry<OpenBikeSpecPartDoc>[];
    bundle: CatalogRecordEntry<OpenBikeSpecBundleDoc>[];
  };
}

export interface FormatCheckResult {
  valid: boolean;
  unformatted: string[];
}

function readJson(filePath: string): unknown {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Deterministic locale-independent ASCII code-unit comparison.
 */
export function compareAscii(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Serializes JSON with recursively ASCII-sorted object keys and no whitespace
 * so SHA-256 content hashes are reproducible across runtimes and languages.
 */
export function canonicalJsonStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJsonStringify).join(',')}]`;
  }
  if (isRecord(value)) {
    const keys = Object.keys(value)
      .filter((k) => value[k] !== undefined)
      .sort(compareAscii);
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJsonStringify(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function listJsonFilesRecursive(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) {
    return [];
  }
  const results: string[] = [];
  const entries = fs
    .readdirSync(dirPath, { withFileTypes: true })
    .sort((a, b) => compareAscii(a.name, b.name));
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...listJsonFilesRecursive(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      results.push(fullPath);
    }
  }
  return results;
}

export function validateFixtures(rootDir: string): FixtureValidationSummary {
  const specDir = path.join(rootDir, 'spec', 'v0.1');
  const validFiles = listJsonFilesRecursive(path.join(specDir, 'examples', 'valid'));
  const invalidDir = path.join(specDir, 'examples', 'invalid');
  const invalidFiles = listJsonFilesRecursive(invalidDir).filter(
    (filePath) => path.basename(filePath) !== 'expected.json',
  );

  const expectedPath = path.join(invalidDir, 'expected.json');
  const expectedMap: Record<string, string> = fs.existsSync(expectedPath)
    ? (readJson(expectedPath) as Record<string, string>)
    : {};

  const results: FixtureResult[] = [];
  let failures = 0;

  for (const filePath of validFiles) {
    const rel = path.relative(rootDir, filePath).split(path.sep).join('/');
    const res = validateDocument(readJson(filePath));
    const passed = res.valid && res.warnings.length === 0;
    if (!passed) {
      failures += 1;
    }
    results.push({
      rel,
      expected: 'valid',
      passed,
      errors: res.errors,
      warnings: res.warnings,
    });
  }

  const invalidNames = new Set(invalidFiles.map((filePath) => path.basename(filePath)));

  for (const filePath of invalidFiles) {
    const rel = path.relative(rootDir, filePath).split(path.sep).join('/');
    const name = path.basename(filePath);
    const expectedCode = expectedMap[name];
    const res = validateDocument(readJson(filePath));
    const errors = [...res.errors];
    let passed = false;

    if (!expectedCode) {
      errors.push({
        layer: 2,
        path: '/',
        message: `Missing expected error code entry for "${name}" in expected.json.`,
        code: 'MISSING_EXPECTED_CODE',
      });
    } else if (res.valid) {
      passed = false;
    } else if (!res.errors.some((e) => e.code === expectedCode)) {
      errors.push({
        layer: 2,
        path: '/',
        message: `Expected error code "${expectedCode}", got [${res.errors.map((e) => e.code).join(', ')}].`,
        code: 'UNEXPECTED_ERROR_CODE',
      });
    } else {
      passed = true;
    }

    if (!passed) {
      failures += 1;
    }
    results.push({
      rel,
      expected: 'invalid',
      ...(expectedCode ? { expectedCode } : {}),
      passed,
      errors,
      warnings: res.warnings,
    });
  }

  for (const key of Object.keys(expectedMap)) {
    if (!invalidNames.has(key)) {
      failures += 1;
      results.push({
        rel: `spec/v0.1/examples/invalid/${key}`,
        expected: 'invalid',
        expectedCode: expectedMap[key],
        passed: false,
        errors: [
          {
            layer: 2,
            path: '/',
            message: `expected.json lists "${key}", which does not exist in examples/invalid/.`,
            code: 'ORPHANED_EXPECTED_ENTRY',
          },
        ],
        warnings: [],
      });
    }
  }

  if (validFiles.length === 0 || invalidFiles.length === 0) {
    failures += 1;
  }

  return {
    validCount: validFiles.length,
    invalidCount: invalidFiles.length,
    failures,
    results,
  };
}

export function validateCatalog(rootDir: string): CatalogValidationResult {
  const catalogDir = path.join(rootDir, 'catalog');
  const groups: ReadonlyArray<{ kind: CatalogKind; dir: string; suffix: string }> = [
    { kind: 'frame', dir: path.join(catalogDir, 'frames'), suffix: '.frame.json' },
    { kind: 'part', dir: path.join(catalogDir, 'parts'), suffix: '.part.json' },
    { kind: 'bundle', dir: path.join(catalogDir, 'bundles'), suffix: '.bundle.json' },
  ];

  const records: CatalogValidationResult['records'] = {
    frame: [],
    part: [],
    bundle: [],
  };
  const allIds = new Map<string, string>();
  const partsById = new Map<string, Record<string, unknown>>();
  const fileResults: CatalogFileResult[] = [];
  let failures = 0;

  for (const group of groups) {
    const files = listJsonFilesRecursive(group.dir);
    for (const filePath of files) {
      const rel = path.relative(rootDir, filePath).split(path.sep).join('/');
      const errors: ValidationIssue[] = [];
      let warnings: ValidationIssue[] = [];
      let doc: Record<string, unknown> | null = null;

      if (!filePath.endsWith(group.suffix)) {
        errors.push({
          layer: 2,
          path: '/',
          message: `Catalog file in ${path.relative(rootDir, group.dir)} must end with "${group.suffix}".`,
          code: 'CATALOG_FILENAME_SUFFIX',
        });
      }

      try {
        const parsed = readJson(filePath);
        if (isRecord(parsed)) {
          doc = parsed;
        } else {
          errors.push({
            layer: 1,
            path: '/',
            message: 'Catalog document must be a JSON object.',
            code: 'TYPE',
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        errors.push({
          layer: 1,
          path: '/',
          message: `Invalid JSON: ${message}`,
          code: 'JSON_PARSE',
        });
      }

      if (doc) {
        const res = validateCatalogRecord(doc, group.kind);
        errors.push(...res.errors);
        warnings = res.warnings;

        const entity = doc[group.kind];
        const entityId = isRecord(entity) ? entity.id : undefined;
        if (typeof entityId === 'string' && entityId.length > 0) {
          const expectedRel = expectedCatalogRelPath(entityId, group.kind);
          if (expectedRel && rel !== expectedRel) {
            errors.push({
              layer: 2,
              path: `/${group.kind}/id`,
              message: `Catalog path "${rel}" must match ID-derived path "${expectedRel}".`,
              code: 'CATALOG_PATH_ID_MISMATCH',
            });
          }

          const existing = allIds.get(entityId);
          if (existing) {
            errors.push({
              layer: 2,
              path: `/${group.kind}/id`,
              message: `Duplicate catalog ID "${entityId}" (also in ${existing}).`,
              code: 'CATALOG_DUPLICATE_ID',
            });
          } else {
            allIds.set(entityId, rel);
            if (group.kind === 'part' && isRecord(entity)) {
              partsById.set(entityId, entity);
            }
          }
        }
      }

      if (doc && errors.length === 0 && warnings.length === 0) {
        if (group.kind === 'frame') {
          records.frame.push({ filePath, rel, doc: doc as unknown as OpenBikeSpecFrameDoc });
        } else if (group.kind === 'part') {
          records.part.push({ filePath, rel, doc: doc as unknown as OpenBikeSpecPartDoc });
        } else {
          records.bundle.push({ filePath, rel, doc: doc as unknown as OpenBikeSpecBundleDoc });
        }
      }

      if (errors.length > 0 || warnings.length > 0) {
        failures += 1;
      }
      fileResults.push({ rel, kind: group.kind, errors, warnings, doc });
    }
  }

  for (const entry of records.bundle) {
    const items = entry.doc.bundle.items;
    if (!Array.isArray(items)) {
      continue;
    }
    const missingErrors: ValidationIssue[] = [];
    items.forEach((item, index) => {
      if (typeof item.partId === 'string' && !partsById.has(item.partId)) {
        missingErrors.push({
          layer: 2,
          path: `/bundle/items/${index}/partId`,
          message: `Bundle references unknown partId "${item.partId}".`,
          code: 'CATALOG_UNKNOWN_PART_REF',
        });
      }
    });
    if (missingErrors.length > 0) {
      failures += 1;
      const resultEntry = fileResults.find((r) => r.rel === entry.rel);
      if (resultEntry) {
        resultEntry.errors.push(...missingErrors);
      }
    }
  }

  for (const entry of records.frame) {
    const stockForkId = entry.doc.frame.stockForkId;
    if (typeof stockForkId !== 'string') {
      continue;
    }
    const forkErrors: ValidationIssue[] = [];
    const forkPart = partsById.get(stockForkId);
    if (!forkPart) {
      forkErrors.push({
        layer: 2,
        path: '/frame/stockForkId',
        message: `Frame references unknown stockForkId "${stockForkId}".`,
        code: 'CATALOG_UNKNOWN_STOCK_FORK_REF',
      });
    } else if (forkPart.type !== 'fork') {
      forkErrors.push({
        layer: 2,
        path: '/frame/stockForkId',
        message: `Frame stockForkId "${stockForkId}" must reference a part with type "fork".`,
        code: 'CATALOG_STOCK_FORK_NOT_A_FORK',
      });
    } else {
      const frameGeoFork = entry.doc.frame.geometry?.fork;
      const partFork = isRecord(forkPart.fork) ? forkPart.fork : undefined;
      if (frameGeoFork && partFork) {
        for (const field of ['offsetMm', 'axleToCrownMm', 'travelMm'] as const) {
          const frameVal = frameGeoFork[field];
          const partVal = partFork[field];
          if (typeof frameVal === 'number' && typeof partVal === 'number' && frameVal !== partVal) {
            forkErrors.push({
              layer: 2,
              path: `/frame/geometry/fork/${field}`,
              message: `Frame geometry.fork.${field} (${frameVal}) disagrees with stockForkId "${stockForkId}" fork.${field} (${partVal}).`,
              code: 'CATALOG_STOCK_FORK_GEOMETRY_MISMATCH',
            });
          }
        }
      }
      const forkIfaces = Array.isArray(forkPart.interfaces)
        ? (forkPart.interfaces as Parameters<typeof matchInterfaces>[0])
        : undefined;
      const compat = matchInterfaces(forkIfaces, entry.doc.frame.interfaces);
      if (compat.status === 'mismatch') {
        const detail = compat.mismatched.map((m) => m.key).join(', ');
        forkErrors.push({
          layer: 2,
          path: '/frame/stockForkId',
          message: `Frame interfaces conflict with stockForkId "${stockForkId}" (${detail}).`,
          code: 'CATALOG_STOCK_FORK_INTERFACE_MISMATCH',
        });
      }
    }
    if (forkErrors.length > 0) {
      failures += 1;
      const resultEntry = fileResults.find((r) => r.rel === entry.rel);
      if (resultEntry) {
        resultEntry.errors.push(...forkErrors);
      }
    }
  }

  for (const entry of records.frame) {
    const stockShockId = entry.doc.frame.stockShockId;
    if (typeof stockShockId !== 'string') {
      continue;
    }
    const shockErrors: ValidationIssue[] = [];
    const shockPart = partsById.get(stockShockId);
    if (!shockPart) {
      shockErrors.push({
        layer: 2,
        path: '/frame/stockShockId',
        message: `Frame references unknown stockShockId "${stockShockId}".`,
        code: 'CATALOG_UNKNOWN_STOCK_SHOCK_REF',
      });
    } else if (shockPart.type !== 'rear_shock') {
      shockErrors.push({
        layer: 2,
        path: '/frame/stockShockId',
        message: `Frame stockShockId "${stockShockId}" must reference a part with type "rear_shock".`,
        code: 'CATALOG_STOCK_SHOCK_NOT_A_SHOCK',
      });
    } else {
      const shockIfaces = Array.isArray(shockPart.interfaces)
        ? (shockPart.interfaces as Parameters<typeof matchInterfaces>[0])
        : undefined;
      const compat = matchInterfaces(shockIfaces, entry.doc.frame.interfaces);
      if (compat.status === 'mismatch') {
        const detail = compat.mismatched.map((m) => m.key).join(', ');
        shockErrors.push({
          layer: 2,
          path: '/frame/stockShockId',
          message: `Frame interfaces conflict with stockShockId "${stockShockId}" (${detail}).`,
          code: 'CATALOG_STOCK_SHOCK_INTERFACE_MISMATCH',
        });
      }
    }
    if (shockErrors.length > 0) {
      failures += 1;
      const resultEntry = fileResults.find((r) => r.rel === entry.rel);
      if (resultEntry) {
        resultEntry.errors.push(...shockErrors);
      }
    }
  }

  return {
    valid: failures === 0,
    failures,
    fileResults,
    records,
  };
}

export function checkCatalogFormatting(rootDir: string): FormatCheckResult {
  const catalogDir = path.join(rootDir, 'catalog');
  const files = listJsonFilesRecursive(catalogDir);
  const unformatted: string[] = [];

  for (const filePath of files) {
    const rel = path.relative(rootDir, filePath).split(path.sep).join('/');
    const raw = fs.readFileSync(filePath, 'utf8');
    try {
      const formatted = `${JSON.stringify(JSON.parse(raw), null, 2)}\n`;
      if (raw !== formatted) {
        unformatted.push(rel);
      }
    } catch {
      unformatted.push(rel);
    }
  }

  return {
    valid: unformatted.length === 0,
    unformatted,
  };
}

export function buildCatalogIndex(rootDir: string): {
  catalog: CatalogValidationResult;
  index: CatalogIndex | null;
} {
  const catalog = validateCatalog(rootDir);
  if (!catalog.valid) {
    return { catalog, index: null };
  }

  const allDates = [
    ...catalog.records.frame.map(({ doc }) => doc.frame.asOf),
    ...catalog.records.part.map(({ doc }) => doc.part.asOf),
    ...catalog.records.bundle.map(({ doc }) => doc.bundle.asOf),
  ]
    .filter((d): d is string => typeof d === 'string' && d.length === 10)
    .sort(compareAscii);

  const generatedAt =
    allDates.length > 0 ? allDates[allDates.length - 1] : new Date().toISOString().slice(0, 10);

  const frames = catalog.records.frame
    .map(({ doc }) => doc)
    .sort((a, b) => compareAscii(a.frame.id ?? '', b.frame.id ?? ''));
  const parts = catalog.records.part
    .map(({ doc }) => doc)
    .sort((a, b) => compareAscii(a.part.id ?? '', b.part.id ?? ''));
  const bundles = catalog.records.bundle
    .map(({ doc }) => doc)
    .sort((a, b) => compareAscii(a.bundle.id ?? '', b.bundle.id ?? ''));

  const contentHash = crypto
    .createHash('sha256')
    .update(canonicalJsonStringify({ frames, parts, bundles }))
    .digest('hex');

  const index: CatalogIndex = {
    specVersion: SPEC_VERSION,
    indexVersion: 1,
    source: 'openbikespec.org',
    generatedAt,
    contentHash,
    frames,
    parts,
    bundles,
  };

  const indexCheck = validateCatalogIndex(index);
  if (!indexCheck.valid) {
    throw new Error(
      `Generated catalog index failed schema validation: ${indexCheck.errors.map((e) => `${e.path} ${e.message}`).join('; ')}`,
    );
  }

  return { catalog, index };
}

export function writeCatalogIndex(rootDir: string): {
  catalog: CatalogValidationResult;
  outPath: string | null;
  index: CatalogIndex | null;
} {
  const { catalog, index } = buildCatalogIndex(rootDir);
  if (!index) {
    return { catalog, outPath: null, index: null };
  }
  const distDir = path.join(rootDir, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const outPath = path.join(distDir, 'catalog-v0.1.json');
  fs.writeFileSync(outPath, `${JSON.stringify(index, null, 2)}\n`, 'utf8');
  return { catalog, outPath, index };
}
