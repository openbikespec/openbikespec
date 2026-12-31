import type { Bundle, CatalogIndex, Frame, Part } from './types.js';

function compareAscii(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export interface CatalogLookup {
  readonly frames: readonly Frame[];
  readonly parts: readonly Part[];
  readonly bundles: readonly Bundle[];
  getFrame(id: string): Frame | undefined;
  getPart(id: string): Part | undefined;
  getBundle(id: string): Bundle | undefined;
  resolveStockFork(frame: Frame): Part | undefined;
  resolveStockShock(frame: Frame): Part | undefined;
  expandBundle(bundleOrId: Bundle | string, opts?: { includeOptional?: boolean }): Part[];
}

/**
 * Builds an in-memory lookup helper over a compiled flat CatalogIndex with zero runtime
 * dependencies.
 */
export function createCatalogLookup(index: CatalogIndex): CatalogLookup {
  const frames = index.frames
    .slice()
    .sort((a, b) => compareAscii(a.frame.id ?? '', b.frame.id ?? ''))
    .map((d) => d.frame);
  const parts = index.parts
    .slice()
    .sort((a, b) => compareAscii(a.part.id ?? '', b.part.id ?? ''))
    .map((d) => d.part);
  const bundles = index.bundles
    .slice()
    .sort((a, b) => compareAscii(a.bundle.id, b.bundle.id))
    .map((d) => d.bundle);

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

  return {
    frames,
    parts,
    bundles,
    getFrame: (id) => frameMap.get(id),
    getPart: (id) => partMap.get(id),
    getBundle: (id) => bundleMap.get(id),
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
