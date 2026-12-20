import fs from 'node:fs';
import path from 'node:path';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type BikeCompatibilityTarget,
  type BundleCompatibilityResult,
} from '../compatibility.js';
import type { ValidationIssue } from '../specRules.js';
import type {
  Bundle,
  CatalogIndex,
  Frame,
  OpenBikeSpecBundleDoc,
  OpenBikeSpecFrameDoc,
  OpenBikeSpecPartDoc,
  Part,
} from '../types.js';
import { validateCatalogIndex, validateDocument } from '../validator.js';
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

export function loadCompatIndex(rootDir: string, indexPath?: string): CatalogIndex {
  if (indexPath) {
    const resolved = path.resolve(indexPath);
    const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8')) as unknown;
    const validation = validateCatalogIndex(parsed);
    if (!validation.valid) {
      const details = validation.errors.map((e) => `${e.path} [${e.code}]: ${e.message}`).join('; ');
      throw new Error(`Invalid catalog index "${indexPath}": ${details}`);
    }
    return parsed as CatalogIndex;
  }

  const defaultIndexPath = path.join(rootDir, 'dist', 'catalog-v0.1.json');
  if (fs.existsSync(defaultIndexPath)) {
    const parsed = JSON.parse(fs.readFileSync(defaultIndexPath, 'utf8')) as unknown;
    const validation = validateCatalogIndex(parsed);
    if (validation.valid) {
      return parsed as CatalogIndex;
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
  const framesById = new Map<string, Frame>(
    index.frames.map((doc) => [doc.frame.id ?? '', doc.frame]),
  );
  const partsById = new Map<string, Part>(
    index.parts.map((doc) => [doc.part.id ?? '', doc.part]),
  );
  const bundlesById = new Map<string, Bundle>(
    index.bundles.map((doc) => [doc.bundle.id, doc.bundle]),
  );
  const validationWarnings: Array<{ source: string; warning: ValidationIssue }> = [];

  let frame: Frame | undefined;
  let stockFork: Part | undefined;
  let stockShock: Part | undefined;

  if (options.frameRef) {
    const candidatePath = path.resolve(options.frameRef);
    if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
      const doc = readValidatedDoc(candidatePath, validationWarnings);
      if (doc.kind !== 'frame') {
        throw new Error(`Expected kind "frame" in "${options.frameRef}", got "${doc.kind}".`);
      }
      frame = doc.frame;
    } else {
      frame = framesById.get(options.frameRef);
      if (!frame) {
        throw new Error(`Unknown frame ID or file: "${options.frameRef}".`);
      }
    }
    stockFork = frame.stockForkId ? partsById.get(frame.stockForkId) : undefined;
    stockShock = frame.stockShockId ? partsById.get(frame.stockShockId) : undefined;
  }

  const parts: Part[] = [];
  for (const ref of options.itemRefs) {
    const candidatePath = path.resolve(ref);
    if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
      const doc = readValidatedDoc(candidatePath, validationWarnings);
      if (doc.kind === 'part') {
        parts.push(doc.part);
      } else if (doc.kind === 'bundle') {
        parts.push(...expandBundle(doc.bundle, partsById, ref));
      } else {
        throw new Error(`Expected kind "part" or "bundle" in "${ref}", got "${doc.kind}".`);
      }
      continue;
    }

    const part = partsById.get(ref);
    if (part) {
      parts.push(part);
      continue;
    }
    const bundle = bundlesById.get(ref);
    if (bundle) {
      parts.push(...expandBundle(bundle, partsById, ref));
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
