import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { evaluateBundleCompatibility, matchInterfaces, type CompatibilityPart } from '../compatibility.js';
import { expandFrameFamily, expandPartFamily } from '../family.js';
import {
  expectedCatalogRelPath,
  expectedFrameFamilyRelPath,
  isValidPartFamilyRelPath,
} from '../id.js';
import { REQUIRED_PART_INTERFACE_ROLES, type ValidationIssue } from '../specRules.js';
import {
  SPEC_VERSION,
  type CatalogIndex,
  type CatalogKind,
  type OpenBikeSpecBundleDoc,
  type OpenBikeSpecFrameDoc,
  type OpenBikeSpecFrameFamilyDoc,
  type OpenBikeSpecPartDoc,
  type OpenBikeSpecPartFamilyDoc,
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
    frameFamily: CatalogRecordEntry<OpenBikeSpecFrameFamilyDoc>[];
    part: CatalogRecordEntry<OpenBikeSpecPartDoc>[];
    partFamily: CatalogRecordEntry<OpenBikeSpecPartFamilyDoc>[];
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

function listFixtureFilesRecursive(dirPath: string): string[] {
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
      results.push(...listFixtureFilesRecursive(fullPath));
    } else if (
      entry.isFile() &&
      (entry.name.endsWith('.json') || entry.name.endsWith('.bikespec'))
    ) {
      results.push(fullPath);
    }
  }
  return results;
}

export function validateFixtures(rootDir: string): FixtureValidationSummary {
  const specDir = path.join(rootDir, 'spec', 'v0.1');
  const validFiles = listFixtureFilesRecursive(path.join(specDir, 'examples', 'valid'));
  const invalidDir = path.join(specDir, 'examples', 'invalid');
  const invalidFiles = listFixtureFilesRecursive(invalidDir).filter(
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

function checkRequiredPartInterfaces(entity: Record<string, unknown>, basePath: string): ValidationIssue[] {
  const errors: ValidationIssue[] = [];
  const partType = typeof entity.type === 'string' ? entity.type : '';
  const requiredRoles = REQUIRED_PART_INTERFACE_ROLES[partType];
  if (!requiredRoles) {
    return errors;
  }
  const roles = new Set(
    Array.isArray(entity.interfaces)
      ? entity.interfaces
          .filter((i): i is Record<string, unknown> => isRecord(i) && typeof i.role === 'string')
          .map((i) => String(i.role))
      : [],
  );
  for (const role of requiredRoles) {
    if (!roles.has(role)) {
      errors.push({
        layer: 2,
        path: `${basePath}/interfaces`,
        message: `Catalog part of type "${partType}" must declare required interface role "${role}".`,
        code: 'CATALOG_MISSING_REQUIRED_INTERFACE',
      });
    }
  }
  if (
    partType === 'hub' &&
    Array.isArray(entity.interfaces) &&
    entity.interfaces.some((i) => isRecord(i) && i.role === 'axle' && i.position === 'rear') &&
    !roles.has('freehub')
  ) {
    errors.push({
      layer: 2,
      path: `${basePath}/interfaces`,
      message: 'Catalog rear hub must declare required interface role "freehub".',
      code: 'CATALOG_MISSING_REQUIRED_INTERFACE',
    });
  }
  return errors;
}

const EXTRACTION_LEAK_RE =
  /\b(Shopify|WooCommerce|JSON-LD|requires_sh|product JSON|data-variant|not fetched|crawler|scrap(?:e|ed|ing))\b|\bverified via\b/i;

const SENTENCE_ABBREV_RE =
  /(?:^|\s)(?:p|pp|vs|Sec|Rev|No|fig|Figs|Dr|St|Mt|approx|ca|e\.g|i\.e|[A-Z](?:\.[A-Z])+)\.$/i;

function splitSentences(text: string): string[] {
  if (text.trim().length === 0) {
    return [];
  }
  const out: string[] = [];
  let start = 0;
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') {
      depth += 1;
    } else if (ch === ')' && depth > 0) {
      depth -= 1;
    } else if (depth === 0 && (ch === '.' || ch === '!' || ch === '?')) {
      let j = i + 1;
      if (j < text.length && /\s/.test(text[j])) {
        const candidate = text.slice(start, j).trim();
        if (!SENTENCE_ABBREV_RE.test(candidate)) {
          out.push(candidate);
          while (j < text.length && /\s/.test(text[j])) {
            j += 1;
          }
          start = j;
          i = j - 1;
        }
      }
    }
  }
  const tail = text.slice(start).trim();
  if (tail.length > 0) {
    out.push(tail);
  }
  return out;
}

function collectProseLeakErrors(
  value: unknown,
  currentPath: string,
  errors: ValidationIssue[],
): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectProseLeakErrors(item, `${currentPath}/${index}`, errors));
    return;
  }
  if (!isRecord(value)) {
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    const nextPath = `${currentPath}/${key}`;
    if ((key === 'notes' || key === 'variantNote') && typeof entry === 'string') {
      const match = entry.match(EXTRACTION_LEAK_RE);
      if (match) {
        errors.push({
          layer: 2,
          path: nextPath,
          message: `Catalog prose must not contain extraction or audit wording ("${match[0]}").`,
          code: 'CATALOG_PROSE_EXTRACTION_LEAK',
        });
      }
    } else {
      collectProseLeakErrors(entry, nextPath, errors);
    }
  }
}

export function checkCatalogProseHygiene(
  doc: Record<string, unknown>,
  kind: CatalogKind,
): ValidationIssue[] {
  const errors: ValidationIssue[] = [];
  collectProseLeakErrors(doc, '', errors);

  if (kind === 'frame_family' || kind === 'part_family') {
    const rootKey = kind === 'frame_family' ? 'frameFamily' : 'partFamily';
    const root = doc[rootKey];
    if (isRecord(root) && Array.isArray(root.variants) && root.variants.length >= 2) {
      const variants = root.variants.filter((v): v is Record<string, unknown> => isRecord(v));
      if (variants.length >= 2) {
        const variantSentenceSets = variants.map(
          (v) =>
            new Set(
              typeof v.variantNote === 'string'
                ? splitSentences(v.variantNote).filter((s) => s.length >= 40)
                : [],
            ),
        );
        const repeatedSentences = [...variantSentenceSets[0]].filter((sentence) =>
          variantSentenceSets.every((set) => set.has(sentence)),
        );
        if (repeatedSentences.length > 0) {
          errors.push({
            layer: 2,
            path: `/${rootKey}/variants`,
            message: `Family variants repeat shared variantNote prose that belongs in ${rootKey}.base.notes ("${repeatedSentences[0]}").`,
            code: 'CATALOG_FAMILY_REPEATED_PROSE',
          });
        }

        const variantNotes = variants.map((v) =>
          typeof v.notes === 'string' ? v.notes.trim() : '',
        );
        if (
          variantNotes[0].length >= 40 &&
          variantNotes.every((note) => note === variantNotes[0])
        ) {
          errors.push({
            layer: 2,
            path: `/${rootKey}/variants`,
            message: `Family variants repeat identical notes prose that belongs in ${rootKey}.base.notes.`,
            code: 'CATALOG_FAMILY_REPEATED_PROSE',
          });
        }
      }
    }
  }

  return errors;
}

export function validateCatalog(rootDir: string): CatalogValidationResult {
  const catalogDir = path.join(rootDir, 'catalog');
  const groups: ReadonlyArray<{
    dir: string;
    suffixes: ReadonlyArray<{ suffix: string; kind: CatalogKind }>;
  }> = [
    {
      dir: path.join(catalogDir, 'frames'),
      suffixes: [
        { suffix: '.frame.json', kind: 'frame' },
        { suffix: '.frame-family.json', kind: 'frame_family' },
      ],
    },
    {
      dir: path.join(catalogDir, 'parts'),
      suffixes: [
        { suffix: '.part.json', kind: 'part' },
        { suffix: '.part-family.json', kind: 'part_family' },
      ],
    },
    {
      dir: path.join(catalogDir, 'bundles'),
      suffixes: [{ suffix: '.bundle.json', kind: 'bundle' }],
    },
  ];

  const records: CatalogValidationResult['records'] = {
    frame: [],
    frameFamily: [],
    part: [],
    partFamily: [],
    bundle: [],
  };
  const allIds = new Map<string, string>();
  const partsById = new Map<string, Record<string, unknown>>();
  const frameIds = new Set<string>();
  const partSkuModels = new Map<string, { model: string; modelNorm: string; rel: string; id: string }[]>();
  const fileResults: CatalogFileResult[] = [];
  let failures = 0;

  for (const group of groups) {
    const files = listJsonFilesRecursive(group.dir);
    for (const filePath of files) {
      const rel = path.relative(rootDir, filePath).split(path.sep).join('/');
      const errors: ValidationIssue[] = [];
      let warnings: ValidationIssue[] = [];
      let doc: Record<string, unknown> | null = null;
      const matched = group.suffixes.find((entry) => filePath.endsWith(entry.suffix));
      const kind: CatalogKind = matched ? matched.kind : group.suffixes[0].kind;

      if (!matched) {
        errors.push({
          layer: 2,
          path: '/',
          message: `Catalog file in ${path.relative(rootDir, group.dir)} must end with ${group.suffixes.map((s) => `"${s.suffix}"`).join(' or ')}.`,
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
        errors.push(...checkCatalogProseHygiene(doc, kind));
      }

      if (doc && (kind === 'frame' || kind === 'part' || kind === 'bundle')) {
        const res = validateCatalogRecord(doc, kind);
        errors.push(...res.errors);
        warnings = res.warnings;

        const entity = doc[kind];
        const entityId = isRecord(entity) ? entity.id : undefined;
        if (typeof entityId === 'string' && entityId.length > 0) {
          const expectedRel = expectedCatalogRelPath(entityId, kind);
          if (expectedRel && rel !== expectedRel) {
            errors.push({
              layer: 2,
              path: `/${kind}/id`,
              message: `Catalog path "${rel}" must match ID-derived path "${expectedRel}".`,
              code: 'CATALOG_PATH_ID_MISMATCH',
            });
          }

          const existing = allIds.get(entityId);
          if (existing) {
            errors.push({
              layer: 2,
              path: `/${kind}/id`,
              message: `Duplicate catalog ID "${entityId}" (also in ${existing}).`,
              code: 'CATALOG_DUPLICATE_ID',
            });
          } else {
            allIds.set(entityId, rel);
            if (kind === 'part' && isRecord(entity)) {
              partsById.set(entityId, entity);
            } else if (kind === 'frame') {
              frameIds.add(entityId);
            }
          }
        }

        if (errors.length === 0 && warnings.length === 0) {
          if (kind === 'frame') {
            records.frame.push({ filePath, rel, doc: doc as unknown as OpenBikeSpecFrameDoc });
          } else if (kind === 'part') {
            const entityObj = doc.part as Record<string, unknown>;
            errors.push(...checkRequiredPartInterfaces(entityObj, '/part'));
            if (errors.length === 0) {
              records.part.push({ filePath, rel, doc: doc as unknown as OpenBikeSpecPartDoc });
            }
          } else {
            records.bundle.push({ filePath, rel, doc: doc as unknown as OpenBikeSpecBundleDoc });
          }
        }
      } else if (doc && kind === 'frame_family') {
        const res = validateCatalogRecord(doc, 'frame_family');
        errors.push(...res.errors);
        warnings = res.warnings;

        if (isRecord(doc.frameFamily) && Array.isArray(doc.frameFamily.variants) && isRecord(doc.frameFamily.base)) {
          const expandedDocs = expandFrameFamily(doc as unknown as OpenBikeSpecFrameFamilyDoc);
          if (expandedDocs.length > 0) {
            const first = expandedDocs[0].frame;
            if (first.brand && first.model) {
              try {
                const expectedRel = expectedFrameFamilyRelPath({
                  brand: first.brand,
                  model: first.model,
                  modelYear: first.modelYear,
                  revision: first.revision,
                });
                if (rel !== expectedRel) {
                  errors.push({
                    layer: 2,
                    path: '/frameFamily/base',
                    message: `Catalog path "${rel}" must match family path "${expectedRel}".`,
                    code: 'CATALOG_PATH_ID_MISMATCH',
                  });
                }
              } catch {
                // Reported by inner frame hygiene validation.
              }
            }
          }
          expandedDocs.forEach((expandedDoc, idx) => {
            const entityId = expandedDoc.frame.id;
            if (typeof entityId === 'string' && entityId.length > 0) {
              const existing = allIds.get(entityId);
              if (existing) {
                errors.push({
                  layer: 2,
                  path: `/frameFamily/variants/${idx}/id`,
                  message: `Duplicate catalog ID "${entityId}" (also in ${existing}).`,
                  code: 'CATALOG_DUPLICATE_ID',
                });
              } else {
                allIds.set(entityId, rel);
                frameIds.add(entityId);
              }
            }
          });
          if (errors.length === 0 && warnings.length === 0) {
            records.frameFamily.push({
              filePath,
              rel,
              doc: doc as unknown as OpenBikeSpecFrameFamilyDoc,
            });
            for (const expandedDoc of expandedDocs) {
              records.frame.push({ filePath, rel, doc: expandedDoc });
            }
          }
        }
      } else if (doc && kind === 'part_family') {
        const res = validateCatalogRecord(doc, 'part_family');
        errors.push(...res.errors);
        warnings = res.warnings;

        if (isRecord(doc.partFamily) && Array.isArray(doc.partFamily.variants) && isRecord(doc.partFamily.base)) {
          const expandedDocs = expandPartFamily(doc as unknown as OpenBikeSpecPartFamilyDoc);
          if (expandedDocs.length > 0) {
            const brand = expandedDocs[0].part.brand ?? '';
            if (brand && !isValidPartFamilyRelPath(rel, brand)) {
              errors.push({
                layer: 2,
                path: '/partFamily/base/brand',
                message: `Catalog path "${rel}" must match "catalog/parts/<brand-slug>/<slug>.part-family.json".`,
                code: 'CATALOG_PATH_ID_MISMATCH',
              });
            }
          }
          expandedDocs.forEach((expandedDoc, idx) => {
            const entityObj = expandedDoc.part as unknown as Record<string, unknown>;
            errors.push(...checkRequiredPartInterfaces(entityObj, `/partFamily/variants/${idx}`));
            const entityId = expandedDoc.part.id;
            if (typeof entityId === 'string' && entityId.length > 0) {
              const existing = allIds.get(entityId);
              if (existing) {
                errors.push({
                  layer: 2,
                  path: `/partFamily/variants/${idx}/id`,
                  message: `Duplicate catalog ID "${entityId}" (also in ${existing}).`,
                  code: 'CATALOG_DUPLICATE_ID',
                });
              } else {
                allIds.set(entityId, rel);
                partsById.set(entityId, entityObj);
              }
            }
          });
          if (errors.length === 0 && warnings.length === 0) {
            records.partFamily.push({
              filePath,
              rel,
              doc: doc as unknown as OpenBikeSpecPartFamilyDoc,
            });
            for (const expandedDoc of expandedDocs) {
              records.part.push({ filePath, rel, doc: expandedDoc });
            }
          }
        }
      }

      if (errors.length > 0 || warnings.length > 0) {
        failures += 1;
      }
      fileResults.push({ rel, kind, errors, warnings, doc });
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
    } else {
      const resolvedParts = items
        .map((item) => partsById.get(item.partId))
        .filter((part): part is Record<string, unknown> => part !== undefined) as unknown as CompatibilityPart[];
      const compat = evaluateBundleCompatibility(resolvedParts, undefined);
      if (compat.mismatches.length > 0 || compat.unknownParts > 0) {
        failures += 1;
        const resultEntry = fileResults.find((r) => r.rel === entry.rel);
        if (resultEntry) {
          const details: string[] = [];
          if (compat.mismatches.length > 0) {
            details.push(
              `mismatches: ${compat.mismatches.map((m) => `${m.partName} [${m.comparison.key}]`).join(', ')}`,
            );
          }
          if (compat.unknownParts > 0) {
            details.push(`unknownParts: ${compat.unknownParts}`);
          }
          resultEntry.errors.push({
            layer: 2,
            path: '/bundle/items',
            message: `Bundle must be internally compatible with zero unknown parts (${details.join('; ')}).`,
            code: 'CATALOG_BUNDLE_INCOMPATIBLE',
          });
        }
      }
    }
  }

  for (const entry of records.part) {
    const part = entry.doc.part;
    if (
      typeof part.brand === 'string' &&
      typeof part.sku === 'string' &&
      part.brand.trim().length > 0 &&
      part.sku.trim().length > 0
    ) {
      const skuKey = `${part.brand.trim().toLowerCase()}::${part.sku.trim().toLowerCase()}`;
      const model = typeof part.model === 'string' ? part.model : '';
      const modelNorm = model.trim().toLowerCase();
      const existing = partSkuModels.get(skuKey) ?? [];
      const conflict = existing.find((item) => item.modelNorm !== modelNorm);
      if (conflict) {
        failures += 1;
        const resultEntry = fileResults.find((r) => r.rel === entry.rel);
        if (resultEntry) {
          resultEntry.errors.push({
            layer: 2,
            path: '/part/sku',
            message: `Duplicate (${part.brand}, ${part.sku}) across distinct models "${model}" and "${conflict.model}" (also in ${conflict.rel}).`,
            code: 'CATALOG_DUPLICATE_SKU',
          });
        }
      }
      existing.push({ model, modelNorm, rel: entry.rel, id: part.id ?? '' });
      partSkuModels.set(skuKey, existing);
    }

    if (typeof part.supersedes === 'string' && part.supersedes.length > 0) {
      const supersedeErrors: ValidationIssue[] = [];
      if (part.supersedes === part.id) {
        supersedeErrors.push({
          layer: 2,
          path: '/part/supersedes',
          message: `Part "${part.id}" cannot supersede itself.`,
          code: 'CATALOG_SELF_SUPERSEDES',
        });
      } else if (!partsById.has(part.supersedes)) {
        supersedeErrors.push({
          layer: 2,
          path: '/part/supersedes',
          message: `Part supersedes unknown part ID "${part.supersedes}".`,
          code: 'CATALOG_UNKNOWN_SUPERSEDES_REF',
        });
      }
      if (supersedeErrors.length > 0) {
        failures += 1;
        const resultEntry = fileResults.find((r) => r.rel === entry.rel);
        if (resultEntry) {
          resultEntry.errors.push(...supersedeErrors);
        }
      }
    }
  }

  for (const entry of records.frame) {
    const frame = entry.doc.frame;
    if (typeof frame.supersedes === 'string' && frame.supersedes.length > 0) {
      const supersedeErrors: ValidationIssue[] = [];
      if (frame.supersedes === frame.id) {
        supersedeErrors.push({
          layer: 2,
          path: '/frame/supersedes',
          message: `Frame "${frame.id}" cannot supersede itself.`,
          code: 'CATALOG_SELF_SUPERSEDES',
        });
      } else if (!frameIds.has(frame.supersedes)) {
        supersedeErrors.push({
          layer: 2,
          path: '/frame/supersedes',
          message: `Frame supersedes unknown frame ID "${frame.supersedes}".`,
          code: 'CATALOG_UNKNOWN_SUPERSEDES_REF',
        });
      }
      if (supersedeErrors.length > 0) {
        failures += 1;
        const resultEntry = fileResults.find((r) => r.rel === entry.rel);
        if (resultEntry) {
          resultEntry.errors.push(...supersedeErrors);
        }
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
