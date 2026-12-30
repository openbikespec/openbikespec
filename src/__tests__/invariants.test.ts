import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { expandFrameFamily } from '../family.js';
import { mintFrameId } from '../id.js';
import { canonicalJsonStringify, listJsonFilesRecursive } from '../node/catalog.js';
import type { OpenBikeSpecFrameDoc, OpenBikeSpecFrameFamilyDoc } from '../types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

describe('repository architectural and data invariants', () => {
  it('forbids node:* imports inside runtime-agnostic core modules under src/', () => {
    const srcDir = path.join(repoRoot, 'src');
    const coreFiles = fs
      .readdirSync(srcDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
      .map((entry) => path.join(srcDir, entry.name));

    expect(coreFiles.length).toBeGreaterThan(0);
    for (const filePath of coreFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content, `${path.basename(filePath)} must not import node:*`).not.toMatch(
        /from\s+['"]node:/,
      );
    }
  });

  it('declares valid package.json exports and spec files on disk', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as {
      exports?: Record<string, unknown>;
      bin?: Record<string, string>;
    };
    expect(pkg.exports?.['./spec/*']).toBe('./spec/*');
    expect(pkg.bin?.openbikespec).toBe('./dist/src/cli/openbikespec.js');
    expect(pkg.bin?.obs).toBeUndefined();
    expect(fs.existsSync(path.join(repoRoot, 'spec', 'v0.1', 'common.schema.json'))).toBe(true);
    expect(fs.existsSync(path.join(repoRoot, 'spec', 'v0.1', 'catalog-index.schema.json'))).toBe(true);
  });

  it('ensures every catalog frame ID matches mintFrameId(doc.frame)', () => {
    const frameFiles = listJsonFilesRecursive(path.join(repoRoot, 'catalog', 'frames'));
    expect(frameFiles.length).toBeGreaterThan(0);
    for (const filePath of frameFiles) {
      const doc = JSON.parse(fs.readFileSync(filePath, 'utf8')) as
        | OpenBikeSpecFrameDoc
        | OpenBikeSpecFrameFamilyDoc;
      const expanded = doc.kind === 'frame_family' ? expandFrameFamily(doc) : [doc];
      for (const frameDoc of expanded) {
        const f = frameDoc.frame;
        expect(
          mintFrameId({
            brand: f.brand,
            model: f.model ?? f.name,
            modelYear: f.modelYear,
            revision: f.revision,
            sizeLabel: f.sizeLabel ?? '',
            settingLabel: f.geometry?.settingLabel,
          }),
          path.relative(repoRoot, filePath),
        ).toBe(f.id);
      }
    }
  });

  it('serializes canonical JSON deterministically regardless of object key order', () => {
    const a = canonicalJsonStringify({ b: 1, a: { d: 2, c: [3, { y: 4, x: 5 }] } });
    const b = canonicalJsonStringify({ a: { c: [3, { x: 5, y: 4 }], d: 2 }, b: 1 });
    expect(a).toBe(b);
    expect(a).toBe('{"a":{"c":[3,{"x":5,"y":4}],"d":2},"b":1}');
  });
});
