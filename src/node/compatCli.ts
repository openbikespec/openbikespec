import fs from 'node:fs';
import path from 'node:path';
import { createCatalogLookup, isCatalogFamiliesIndex } from '../catalogIndex.js';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type BikeCompatibilityTarget,
  type BundleCompatibilityResult,
} from '../compatibility.js';
import type { ValidationIssue } from '../specRules.js';
import type {
  Bundle,
  CatalogFamiliesIndex,
  CatalogIndex,
  Frame,
  OpenBikeSpecBundleDoc,
  OpenBikeSpecFrameDoc,
  OpenBikeSpecPartDoc,
  Part,
} from '../types.js';
import {
  validateCatalogFamiliesIndex,
  validateCatalogIndex,
  validateDocument,
} from '../validator.js';
import { buildCatalogIndex } from './catalog.js';

export interface CompatReport {
  frameId: string | null;
  stockForkId: string | null;
  stockShockId: string | null;
  parts: string[];
  validationWarnings: Array<{ source: string; warning: ValidationIssue }>;
  result: BundleCompatibilityResult;
}

export interface RunCompatOptions {
  rootDir: string;
  indexPath?: string;
  frameRef?: string;
  itemRefs: readonly string[];
}

function validateLoadedIndex(parsed: unknown): { valid: boolean; errors: ValidationIssue[] } {
  if (
    typeof parsed === 'object' &&
    parsed !== null &&
    isCatalogFamiliesIndex(parsed as CatalogIndex | CatalogFamiliesIndex)
  ) {
    return validateCatalogFamiliesIndex(parsed);
  }
  return validateCatalogIndex(parsed);
}

export function loadCompatIndex(
  rootDir: string,
  indexPath?: string,
): CatalogIndex | CatalogFamiliesIndex {
  if (indexPath) {
    const resolved = path.resolve(indexPath);
    const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8')) as unknown;
    const validation = validateLoadedIndex(parsed);
    if (!validation.valid) {
      const details = validation.errors.map((e) => `${e.path} [${e.code}]: ${e.message}`).join('; ');
      throw new Error(`Invalid catalog index "${indexPath}": ${details}`);
    }
    return parsed as CatalogIndex | CatalogFamiliesIndex;
  }

  for (const filename of ['catalog-families-v0.1.json', 'catalog-v0.1.json']) {
    const candidatePath = path.join(rootDir, 'dist', filename);
    if (fs.existsSync(candidatePath)) {
      const parsed = JSON.parse(fs.readFileSync(candidatePath, 'utf8')) as unknown;
      const validation = validateLoadedIndex(parsed);
      if (validation.valid) {
        return parsed as CatalogIndex | CatalogFamiliesIndex;
      }
    }
  }

  const { catalog, index } = buildCatalogIndex(rootDir);
  if (!catalog.valid || !index) {
    throw new Error(`Catalog index failed to build from "${rootDir}".`);
  }
  return index;
}

function readValidatedDoc(
  filePath: string,
  validationWarnings: Array<{ source: string; warning: ValidationIssue }>,
): OpenBikeSpecFrameDoc | OpenBikeSpecPartDoc | OpenBikeSpecBundleDoc {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
  const validation = validateDocument(raw);
  if (!validation.valid) {
    const details = validation.errors
      .map((e) => `[L${e.layer}] ${e.path} [${e.code}]: ${e.message}`)
      .join('; ');
    throw new Error(`Validation failed for "${filePath}": ${details}`);
  }
  for (const warning of validation.warnings) {
    validationWarnings.push({ source: filePath, warning });
  }
  return raw as OpenBikeSpecFrameDoc | OpenBikeSpecPartDoc | OpenBikeSpecBundleDoc;
}

function expandBundle(
  bundle: Bundle,
  partsById: ReadonlyMap<string, Part>,
  source: string,
): Part[] {
  const expanded: Part[] = [];
  for (const item of bundle.items) {
    const part = partsById.get(item.partId);
    if (!part) {
      throw new Error(`Bundle "${source}" references unknown partId "${item.partId}".`);
    }
    expanded.push(part);
  }
  return expanded;
}

export function runCompatCheck(options: RunCompatOptions): CompatReport {
  if (options.itemRefs.length === 0) {
    throw new Error('Specify at least one part or bundle ID or file path.');
  }

  const index = loadCompatIndex(options.rootDir, options.indexPath);
  const lookup = createCatalogLookup(index);
  const validationWarnings: Array<{ source: string; warning: ValidationIssue }> = [];

  let frame: Frame | undefined;
  let stockFork: Part | undefined;
  let stockShock: Part | undefined;

  if (options.frameRef) {
    const candidatePath = path.resolve(options.frameRef);
    if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
      const doc = readValidatedDoc(candidatePath, validationWarnings);
      if ((doc.kind as string) === 'frame_family') {
        throw new Error(
          `Family file "${options.frameRef}" contains multiple variants; pass a concrete frame ID from the catalog index instead.`,
        );
      }
      if (doc.kind !== 'frame') {
        throw new Error(`Expected kind "frame" in "${options.frameRef}", got "${doc.kind}".`);
      }
      frame = doc.frame;
    } else {
      frame = lookup.getFrame(options.frameRef);
      if (!frame) {
        throw new Error(`Unknown frame ID or file: "${options.frameRef}".`);
      }
    }
    stockFork = lookup.resolveStockFork(frame);
    stockShock = lookup.resolveStockShock(frame);
  }

  const parts: Part[] = [];
  for (const ref of options.itemRefs) {
    const candidatePath = path.resolve(ref);
    if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
      const doc = readValidatedDoc(candidatePath, validationWarnings);
      if ((doc.kind as string) === 'part_family') {
        throw new Error(
          `Family file "${ref}" contains multiple variants; pass a concrete part ID from the catalog index instead.`,
        );
      }
      if (doc.kind === 'part') {
        parts.push(doc.part);
      } else if (doc.kind === 'bundle') {
        parts.push(
          ...expandBundle(
            doc.bundle,
            new Map(lookup.parts.map((p) => [p.id ?? '', p])),
            ref,
          ),
        );
      } else {
        throw new Error(`Expected kind "part" or "bundle" in "${ref}", got "${doc.kind}".`);
      }
      continue;
    }

    const part = lookup.getPart(ref);
    if (part) {
      parts.push(part);
      continue;
    }
    const bundle = lookup.getBundle(ref);
    if (bundle) {
      parts.push(
        ...expandBundle(
          bundle,
          new Map(lookup.parts.map((p) => [p.id ?? '', p])),
          ref,
        ),
      );
      continue;
    }
    throw new Error(`Unknown part/bundle ID or file: "${ref}".`);
  }

  const target: BikeCompatibilityTarget | undefined = frame
    ? { frame, stockFork, stockShock }
    : undefined;
  const result = target
    ? evaluateBuildCompatibility(parts, target)
    : evaluateBundleCompatibility(parts, undefined);

  return {
    frameId: frame?.id ?? null,
    stockForkId: stockFork?.id ?? null,
    stockShockId: stockShock?.id ?? null,
    parts: parts.map((p) => p.id ?? p.name),
    validationWarnings,
    result,
  };
}
