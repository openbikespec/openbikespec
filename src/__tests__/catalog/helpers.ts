import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCatalogIndex } from '../../node/catalog.js';
import type { Bundle, Frame, Part } from '../../types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const repoRoot = path.resolve(__dirname, '..', '..', '..');

export const { catalog, index } = buildCatalogIndex(repoRoot);

if (!catalog.valid || !index) {
  throw new Error('Catalog index failed to build for catalog consumer tests.');
}

export const framesById = new Map<string, Frame>(
  index.frames.map((doc) => [doc.frame.id ?? '', doc.frame]),
);
export const partsById = new Map<string, Part>(
  index.parts.map((doc) => [doc.part.id ?? '', doc.part]),
);
export const bundlesById = new Map<string, Bundle>(
  index.bundles.map((doc) => [doc.bundle.id, doc.bundle]),
);

export function getFrame(id: string): Frame {
  const frame = framesById.get(id);
  if (!frame) {
    throw new Error(`Missing catalog frame: ${id}`);
  }
  return frame;
}

export function getPart(id: string): Part {
  const part = partsById.get(id);
  if (!part) {
    throw new Error(`Missing catalog part: ${id}`);
  }
  return part;
}

export function getBundleParts(id: string, opts?: { includeOptional?: boolean }): Part[] {
  const bundle = bundlesById.get(id);
  if (!bundle) {
    throw new Error(`Missing catalog bundle: ${id}`);
  }
  const includeOptional = opts?.includeOptional ?? true;
  return bundle.items
    .filter((item) => includeOptional || !item.optional)
    .map((item) => getPart(item.partId));
}

export function roleSet(part: Part): Set<string> {
  return new Set((part.interfaces ?? []).map((iface) => iface.role));
}
