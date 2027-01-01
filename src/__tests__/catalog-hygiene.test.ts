import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkCatalogProseHygiene, validateCatalog } from '../node/catalog.js';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'obs-hygiene-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('catalog prose hygiene guards', () => {
  it('rejects extraction and audit wording in notes and variantNote fields', () => {
    const cases: Array<{ doc: Record<string, unknown>; path: string }> = [
      {
        doc: { part: { notes: 'Weight taken from Shopify product JSON.' } },
        path: '/part/notes',
      },
      {
        doc: { part: { provenance: { notes: 'Verified via official product page.' } } },
        path: '/part/provenance/notes',
      },
      {
        doc: { part: { sources: [{ notes: 'Page was not fetched during import.' }] } },
        path: '/part/sources/0/notes',
      },
      {
        doc: {
          partFamily: {
            base: { notes: 'Clean summary.' },
            variants: [{ variantNote: 'WooCommerce data-variant table omitted weight.' }],
          },
        },
        path: '/partFamily/variants/0/variantNote',
      },
    ];

    for (const c of cases) {
      const issues = checkCatalogProseHygiene(c.doc, 'part');
      expect(issues.some((i) => i.code === 'CATALOG_PROSE_EXTRACTION_LEAK')).toBe(true);
      expect(issues.some((i) => i.path === c.path)).toBe(true);
    }
  });

  it('rejects repeated variantNote sentences and identical notes across family variants', () => {
    const sharedSentence =
      'Compatible with standard 1-1/8 in threadless steerers and 31.8 mm handlebars.';
    const repeatedSentenceIssues = checkCatalogProseHygiene(
      {
        partFamily: {
          base: { notes: 'Base note.' },
          variants: [
            { variantNote: `90mm length. ${sharedSentence}` },
            { variantNote: `100mm length. ${sharedSentence}` },
          ],
        },
      },
      'part_family',
    );
    expect(repeatedSentenceIssues.map((i) => i.code)).toContain('CATALOG_FAMILY_REPEATED_PROSE');

    const identicalNotesIssues = checkCatalogProseHygiene(
      {
        frameFamily: {
          base: { notes: 'Base note.' },
          variants: [{ notes: sharedSentence }, { notes: sharedSentence }],
        },
      },
      'frame_family',
    );
    expect(identicalNotesIssues.map((i) => i.code)).toContain('CATALOG_FAMILY_REPEATED_PROSE');
  });

  it('allows clean prose, short repeated strings, and partial-subset variant notes', () => {
    const cleanIssues = checkCatalogProseHygiene(
      {
        frameFamily: {
          base: { notes: 'Official specs from example.com manual (p. 12).' },
          variants: [
            {
              variantNote:
                'Short note. Only sizes 48 and 50 share this longer 40+ character clearance note.',
            },
            {
              variantNote:
                'Short note. Only sizes 48 and 50 share this longer 40+ character clearance note.',
            },
            { variantNote: 'Short note. Size 54 has different rear brake routing.' },
          ],
        },
      },
      'frame_family',
    );
    expect(cleanIssues).toEqual([]);
  });

  it('enforces both prose hygiene errors during validateCatalog', () => {
    const root = makeTempDir();
    const partDir = path.join(root, 'catalog', 'parts', 'acme');
    fs.mkdirSync(partDir, { recursive: true });

    fs.writeFileSync(
      path.join(partDir, 'leak.part.json'),
      JSON.stringify(
        {
          specVersion: 'openbikespec/v0.1',
          kind: 'part',
          part: {
            id: 'openbikespec.org/part/acme/leak',
            name: 'Acme Leak Stem',
            type: 'stem',
            brand: 'Acme',
            model: 'Leak',
            weightGrams: 120,
            weightSource: 'claimed',
            provenance: { originCountries: ['US'] },
            sourceUrl: 'https://example.com/leak',
            asOf: '2026-12-31',
            notes: 'Imported from JSON-LD payload.',
            interfaces: [
              { role: 'steerer', spec: '28.6_threadless' },
              { role: 'handlebar_clamp', spec: '31.8' },
            ],
          },
        },
        null,
        2,
      ),
      'utf8',
    );

    const shared = 'Shared long sentence across every variant that belongs in base notes.';
    fs.writeFileSync(
      path.join(partDir, 'repeat.part-family.json'),
      JSON.stringify(
        {
          specVersion: 'openbikespec/v0.1',
          kind: 'part_family',
          partFamily: {
            base: {
              type: 'stem',
              brand: 'Acme',
              model: 'Repeat',
              weightGrams: null,
              provenance: { originCountries: [] },
              sourceUrl: 'https://example.com/repeat',
              asOf: '2026-12-31',
              interfaces: [
                { role: 'steerer', spec: '28.6_threadless' },
                { role: 'handlebar_clamp', spec: '31.8' },
              ],
            },
            variants: [
              {
                id: 'openbikespec.org/part/acme/repeat-90',
                name: 'Acme Repeat 90',
                variantNote: `90mm. ${shared}`,
              },
              {
                id: 'openbikespec.org/part/acme/repeat-100',
                name: 'Acme Repeat 100',
                variantNote: `100mm. ${shared}`,
              },
            ],
          },
        },
        null,
        2,
      ),
      'utf8',
    );

    const result = validateCatalog(root);
    expect(result.valid).toBe(false);
    const leakFile = result.fileResults.find((r) => r.rel.endsWith('leak.part.json'));
    const repeatFile = result.fileResults.find((r) => r.rel.endsWith('repeat.part-family.json'));
    expect(leakFile?.errors.map((e) => e.code)).toContain('CATALOG_PROSE_EXTRACTION_LEAK');
    expect(repeatFile?.errors.map((e) => e.code)).toContain('CATALOG_FAMILY_REPEATED_PROSE');
  });
});
