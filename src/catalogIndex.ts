import { expandFrameFamily, expandPartFamily } from './family.js';
import type {
  Bundle,
  CatalogFamiliesIndex,
  CatalogIndex,
  Frame,
  OpenBikeSpecFrameDoc,
  OpenBikeSpecFrameFamilyDoc,
  OpenBikeSpecPartDoc,
  OpenBikeSpecPartFamilyDoc,
  Part,
} from './types.js';

function compareAscii(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function isCatalogFamiliesIndex(
  index: CatalogIndex | CatalogFamiliesIndex,
): index is CatalogFamiliesIndex {
  return 'frameFamilies' in index && 'partFamilies' in index;
}

/**
 * Expands either a flat CatalogIndex or a compact CatalogFamiliesIndex into a flat
 * CatalogIndex sorted deterministically by entity ID.
 */
export function expandCatalogIndex(index: CatalogIndex | CatalogFamiliesIndex): CatalogIndex {
  const frameDocs: OpenBikeSpecFrameDoc[] = [...index.frames];
  const partDocs: OpenBikeSpecPartDoc[] = [...index.parts];

  if (isCatalogFamiliesIndex(index)) {
    for (const family of index.frameFamilies) {
      frameDocs.push(...expandFrameFamily(family));
    }
    for (const family of index.partFamilies) {
      partDocs.push(...expandPartFamily(family));
    }
  }

  frameDocs.sort((a, b) => compareAscii(a.frame.id ?? '', b.frame.id ?? ''));
  partDocs.sort((a, b) => compareAscii(a.part.id ?? '', b.part.id ?? ''));
  const bundles = [...index.bundles].sort((a, b) => compareAscii(a.bundle.id, b.bundle.id));

  return {
    specVersion: index.specVersion,
    indexVersion: 1,
    source: index.source,
    generatedAt: index.generatedAt,
    contentHash: index.contentHash,
    frames: frameDocs,
    parts: partDocs,
    bundles,
  };
}

export interface CatalogLookup {
  readonly frames: readonly Frame[];
  readonly parts: readonly Part[];
  readonly bundles: readonly Bundle[];
  readonly frameFamilies: readonly OpenBikeSpecFrameFamilyDoc[];
  readonly partFamilies: readonly OpenBikeSpecPartFamilyDoc[];
  getFrame(id: string): Frame | undefined;
  getPart(id: string): Part | undefined;
  getBundle(id: string): Bundle | undefined;
  getFrameFamilyForId(id: string): OpenBikeSpecFrameFamilyDoc | undefined;
  getPartFamilyForId(id: string): OpenBikeSpecPartFamilyDoc | undefined;
  resolveStockFork(frame: Frame): Part | undefined;
  resolveStockShock(frame: Frame): Part | undefined;
  expandBundle(bundleOrId: Bundle | string, opts?: { includeOptional?: boolean }): Part[];
}

/**
 * Builds an in-memory lookup helper over either a flat CatalogIndex or a compact
 * CatalogFamiliesIndex with zero runtime dependencies.
 */
export function createCatalogLookup(index: CatalogIndex | CatalogFamiliesIndex): CatalogLookup {
  const expanded = expandCatalogIndex(index);
  const frameFamilies = isCatalogFamiliesIndex(index) ? index.frameFamilies : [];
  const partFamilies = isCatalogFamiliesIndex(index) ? index.partFamilies : [];

  const frames = expanded.frames.map((d) => d.frame);
  const parts = expanded.parts.map((d) => d.part);
  const bundles = expanded.bundles.map((d) => d.bundle);

  const frameMap = new Map<string, Frame>();
  for (const frame of frames) {
    if (frame.id) {
      frameMap.set(frame.id, frame);
    }
  }
  const partMap = new Map<string, Part>();
  for (const part of parts) {
    if (part.id) {
      partMap.set(part.id, part);
    }
  }
  const bundleMap = new Map<string, Bundle>();
  for (const bundle of bundles) {
    bundleMap.set(bundle.id, bundle);
  }

  const frameFamilyById = new Map<string, OpenBikeSpecFrameFamilyDoc>();
  for (const family of frameFamilies) {
    for (const variant of family.frameFamily.variants) {
      frameFamilyById.set(variant.id, family);
    }
  }
  const partFamilyById = new Map<string, OpenBikeSpecPartFamilyDoc>();
  for (const family of partFamilies) {
    for (const variant of family.partFamily.variants) {
      partFamilyById.set(variant.id, family);
    }
  }

  return {
    frames,
    parts,
    bundles,
    frameFamilies,
    partFamilies,
    getFrame: (id) => frameMap.get(id),
    getPart: (id) => partMap.get(id),
    getBundle: (id) => bundleMap.get(id),
    getFrameFamilyForId: (id) => frameFamilyById.get(id),
    getPartFamilyForId: (id) => partFamilyById.get(id),
    resolveStockFork: (frame) => (frame.stockForkId ? partMap.get(frame.stockForkId) : undefined),
    resolveStockShock: (frame) => (frame.stockShockId ? partMap.get(frame.stockShockId) : undefined),
    expandBundle: (bundleOrId, opts) => {
      const bundle = typeof bundleOrId === 'string' ? bundleMap.get(bundleOrId) : bundleOrId;
      if (!bundle) {
        return [];
      }
      const includeOptional = opts?.includeOptional ?? true;
      const out: Part[] = [];
      for (const item of bundle.items) {
        if (!includeOptional && item.optional) {
          continue;
        }
        const part = partMap.get(item.partId);
        if (part) {
          out.push(part);
        }
      }
      return out;
    },
  };
}
