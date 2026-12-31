import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createCatalogLookup,
  expandFrameFamily,
  expandPartFamily,
  mergeInterfacesByRole,
} from '../index.js';
import { runCatalogAudit } from '../node/audit.js';
import { buildCatalogIndex, validateCatalog } from '../node/catalog.js';
import { runCompatCheck } from '../node/compatCli.js';
import type {
  OpenBikeSpecFrameFamilyDoc,
  OpenBikeSpecPartFamilyDoc,
} from '../types.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');
const VECTORS_PATH = path.join(ROOT_DIR, 'spec', 'v0.1', 'conformance', 'family-expansion-vectors.json');

interface VectorFile {
  vectors: Array<{
    name: string;
    kind: 'frame_family' | 'part_family';
    input: OpenBikeSpecFrameFamilyDoc | OpenBikeSpecPartFamilyDoc;
    expected: unknown[];
  }>;
}

const tempDirs: string[] = [];

function makeTempRoot(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openbikespec-family-'));
  tempDirs.push(dir);
  return dir;
}

function writeJson(root: string, rel: string, data: unknown): void {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('family expansion conformance vectors', () => {
  const file = JSON.parse(fs.readFileSync(VECTORS_PATH, 'utf8')) as VectorFile;

  for (const vector of file.vectors) {
    it(vector.name, () => {
      const actual =
        vector.kind === 'frame_family'
          ? expandFrameFamily(vector.input as OpenBikeSpecFrameFamilyDoc)
          : expandPartFamily(vector.input as OpenBikeSpecPartFamilyDoc);
      expect(actual).toEqual(vector.expected);
    });
  }
});

describe('mergeInterfacesByRole', () => {
  it('replaces only the matching (role, position) and preserves sibling positions', () => {
    const merged = mergeInterfacesByRole(
      [
        { role: 'axle', position: 'front', spec: '15x110' },
        { role: 'axle', position: 'rear', spec: '12x148' },
      ],
      [{ role: 'axle', position: 'rear', spec: '12x157' }],
    );
    expect(merged).toEqual([
      { role: 'axle', position: 'front', spec: '15x110' },
      { role: 'axle', position: 'rear', spec: '12x157' },
    ]);
  });

  it('replaces all base entries for a role when the variant entry is unpositioned', () => {
    const merged = mergeInterfacesByRole(
      [
        { role: 'axle', position: 'front', spec: '15x110' },
        { role: 'axle', position: 'rear', spec: '12x148' },
      ],
      [{ role: 'axle', spec: '12x142' }],
    );
    expect(merged).toEqual([{ role: 'axle', spec: '12x142' }]);
  });

  it('drops unpositioned base entries for a role when the variant entry is positioned', () => {
    const merged = mergeInterfacesByRole(
      [{ role: 'wheel_bsd', spec: '622' }],
      [{ role: 'wheel_bsd', position: 'rear', spec: '584' }],
    );
    expect(merged).toEqual([{ role: 'wheel_bsd', position: 'rear', spec: '584' }]);
  });

  it('replaces multiple base entries at the same (role, position) while preserving other positions', () => {
    const merged = mergeInterfacesByRole(
      [
        { role: 'bottom_bracket', spec: 'BSA-73' },
        { role: 'headset', position: 'upper', spec: 'IS42/28.6' },
        { role: 'headset', position: 'lower', spec: 'IS52/40' },
        { role: 'headset', position: 'lower', spec: 'EC44/40' },
      ],
      [{ role: 'headset', position: 'lower', spec: 'ZS56/40' }],
    );
    expect(merged).toEqual([
      { role: 'bottom_bracket', spec: 'BSA-73' },
      { role: 'headset', position: 'upper', spec: 'IS42/28.6' },
      { role: 'headset', position: 'lower', spec: 'ZS56/40' },
    ]);
  });
});

describe('catalog families validation, flat index compilation, audit, and compat', () => {
  function seedValidMiniCatalog(root: string): void {
    writeJson(root, 'catalog/parts/acme/fork-1.part.json', {
      specVersion: 'openbikespec/v0.1',
      kind: 'part',
      part: {
        id: 'openbikespec.org/part/acme/fork-1',
        name: 'Acme Rigid Fork',
        brand: 'Acme',
        model: 'Rigid Fork',
        type: 'fork',
        weightGrams: 500,
        weightSource: 'claimed',
        fork: { offsetMm: 45, axleToCrownMm: 400, travelMm: 0 },
        interfaces: [
          { role: 'steerer', spec: '28.6_threadless' },
          { role: 'crown_race', spec: '40' },
          { role: 'axle', position: 'front', spec: '12x100' },
          { role: 'brake_mount', position: 'front', spec: 'flat_mount' },
        ],
        provenance: { originCountries: [] },
        sourceUrl: 'https://example.com/acme-fork',
        asOf: '2026-12-30',
      },
    });

    writeJson(root, 'catalog/parts/acme/front-hub.part-family.json', {
      specVersion: 'openbikespec/v0.1',
      kind: 'part_family',
      partFamily: {
        base: {
          brand: 'Acme',
          model: 'Tour Hub',
          type: 'hub',
          specs: 'Sealed bearings',
          interfaces: [{ role: 'spoke_holes', position: 'front', spec: '32' }],
          provenance: { originCountries: [] },
          sourceUrl: 'https://example.com/acme-hub',
          asOf: '2026-12-30',
        },
        variants: [
          {
            id: 'openbikespec.org/part/acme/tour-hub-12x100-cl-32h',
            name: 'Acme Tour Hub (12x100 CL 32H)',
            variantSpecs: '12x100 Center Lock',
            weightGrams: 150,
            weightSource: 'claimed',
            interfaces: [
              { role: 'axle', position: 'front', spec: '12x100' },
              { role: 'rotor_mount', position: 'front', spec: 'centerlock' },
            ],
          },
          {
            id: 'openbikespec.org/part/acme/tour-hub-15x100-6b-32h',
            name: 'Acme Tour Hub (15x100 6-bolt 32H)',
            variantSpecs: '15x100 6-bolt',
            weightGrams: null,
            interfaces: [
              { role: 'axle', position: 'front', spec: '15x100' },
              { role: 'rotor_mount', position: 'front', spec: '6-bolt' },
            ],
          },
        ],
      },
    });

    writeJson(root, 'catalog/frames/acme/allroad/v1.frame-family.json', {
      specVersion: 'openbikespec/v0.1',
      kind: 'frame_family',
      frameFamily: {
        base: {
          brand: 'Acme',
          model: 'Allroad',
          revision: 'v1',
          discipline: 'gravel',
          material: 'steel',
          stockForkId: 'openbikespec.org/part/acme/fork-1',
          geometry: {
            headTubeAngleDeg: 71,
            chainstayLengthMm: 425,
            fork: { offsetMm: 45, axleToCrownMm: 400, travelMm: 0 },
          },
          interfaces: [
            { role: 'axle', position: 'rear', spec: '12x142' },
            { role: 'bottom_bracket', spec: 'BSA-68' },
            { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
            { role: 'headset', position: 'lower', spec: 'EC44/40' },
            { role: 'seatpost', spec: '27.2', params: { maxInsertionMm: 200 } },
          ],
          provenance: { originCountries: [] },
          sourceUrl: 'https://example.com/acme-allroad',
          asOf: '2026-12-30',
        },
        variants: [
          {
            id: 'openbikespec.org/frame/acme/allroad/v1/s',
            name: 'Acme Allroad v1 (S)',
            sizeLabel: 'S',
            geometry: { stackMm: 550, reachMm: 375 },
            interfaces: [
              { role: 'seatpost', spec: '27.2', params: { maxInsertionMm: 170 } },
            ],
          },
          {
            id: 'openbikespec.org/frame/acme/allroad/v1/m',
            name: 'Acme Allroad v1 (M)',
            sizeLabel: 'M',
            weightGrams: 2100,
            weightSource: 'claimed',
            geometry: { stackMm: 575, reachMm: 390 },
          },
        ],
      },
    });

    writeJson(root, 'catalog/parts/acme/rim-1.part.json', {
      specVersion: 'openbikespec/v0.1',
      kind: 'part',
      part: {
        id: 'openbikespec.org/part/acme/rim-1',
        name: 'Acme Gravel Rim 700c 32H',
        brand: 'Acme',
        model: 'Gravel Rim',
        type: 'rim',
        weightGrams: 460,
        weightSource: 'claimed',
        interfaces: [
          { role: 'spoke_holes', spec: '32' },
          { role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 24, hookless: false } },
        ],
        provenance: { originCountries: [] },
        sourceUrl: 'https://example.com/acme-rim',
        asOf: '2026-12-30',
      },
    });

    writeJson(root, 'catalog/bundles/acme/hub-set.bundle.json', {
      specVersion: 'openbikespec/v0.1',
      kind: 'bundle',
      bundle: {
        id: 'openbikespec.org/bundle/acme/hub-set',
        name: 'Acme Front Wheel Build Bundle',
        brand: 'Acme',
        items: [
          { partId: 'openbikespec.org/part/acme/rim-1' },
          { partId: 'openbikespec.org/part/acme/tour-hub-12x100-cl-32h' },
        ],
        sourceUrl: 'https://example.com/acme-bundle',
        asOf: '2026-12-30',
      },
    });
  }

  it('validates families, builds flat index, and checks compat', () => {
    const root = makeTempRoot();
    seedValidMiniCatalog(root);

    const { catalog, index } = buildCatalogIndex(root);
    expect(catalog.valid).toBe(true);
    expect(catalog.records.frameFamily).toHaveLength(1);
    expect(catalog.records.frame).toHaveLength(2);
    expect(catalog.records.partFamily).toHaveLength(1);
    expect(catalog.records.part).toHaveLength(4);
    expect(index).not.toBeNull();
    expect(index!.frames).toHaveLength(2);
    expect(index!.parts).toHaveLength(4);
    expect(index!.bundles).toHaveLength(1);

    const lookup = createCatalogLookup(index!);
    expect(lookup.getFrame('openbikespec.org/frame/acme/allroad/v1/s')?.interfaces).toContainEqual({
      role: 'seatpost',
      spec: '27.2',
      params: { maxInsertionMm: 170 },
    });
    expect(lookup.getPart('openbikespec.org/part/acme/tour-hub-15x100-6b-32h')?.weightGrams).toBeNull();
    expect(lookup.getPart('openbikespec.org/part/acme/tour-hub-15x100-6b-32h')?.weightSource).toBeUndefined();
    expect(lookup.resolveStockFork(lookup.getFrame('openbikespec.org/frame/acme/allroad/v1/m')!)?.id).toBe(
      'openbikespec.org/part/acme/fork-1',
    );
    expect(lookup.expandBundle('openbikespec.org/bundle/acme/hub-set')).toHaveLength(2);

    // compatCli resolves variants compiled from families and rejects bare family file paths
    fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(root, 'dist', 'catalog-v0.1.json'), `${JSON.stringify(index, null, 2)}\n`);
    const report = runCompatCheck({
      rootDir: root,
      frameRef: 'openbikespec.org/frame/acme/allroad/v1/m',
      itemRefs: ['openbikespec.org/part/acme/tour-hub-12x100-cl-32h'],
    });
    expect(report.result.status).toBe('compatible');
    expect(() =>
      runCompatCheck({
        rootDir: root,
        frameRef: path.join(root, 'catalog/frames/acme/allroad/v1.frame-family.json'),
        itemRefs: ['openbikespec.org/part/acme/tour-hub-12x100-cl-32h'],
      }),
    ).toThrow(/multiple variants/i);
  });

  it('catches duplicate IDs across standalone and family files and audits blocked family base sourceUrl', () => {
    const root = makeTempRoot();
    seedValidMiniCatalog(root);

    // Add duplicate standalone part colliding with a part inside front-hub.part-family.json
    writeJson(root, 'catalog/parts/acme/tour-hub-12x100-cl-32h.part.json', {
      specVersion: 'openbikespec/v0.1',
      kind: 'part',
      part: {
        id: 'openbikespec.org/part/acme/tour-hub-12x100-cl-32h',
        name: 'Duplicate',
        brand: 'Acme',
        model: 'Tour Hub',
        type: 'hub',
        interfaces: [
          { role: 'axle', position: 'front', spec: '12x100' },
          { role: 'rotor_mount', position: 'front', spec: 'centerlock' },
          { role: 'spoke_holes', position: 'front', spec: '32' },
        ],
        sourceUrl: 'https://example.com/dup',
        asOf: '2026-12-30',
      },
    });

    const dupResult = validateCatalog(root);
    expect(dupResult.valid).toBe(false);
    expect(dupResult.fileResults.some((r) => r.errors.some((e) => e.code === 'CATALOG_DUPLICATE_ID'))).toBe(true);

    // Remove duplicate and set blocked aggregator host on family base sourceUrl
    fs.rmSync(path.join(root, 'catalog/parts/acme/tour-hub-12x100-cl-32h.part.json'));
    const ffPath = path.join(root, 'catalog/frames/acme/allroad/v1.frame-family.json');
    const ff = JSON.parse(fs.readFileSync(ffPath, 'utf8'));
    ff.frameFamily.base.sourceUrl = 'https://99spokes.com/bikes/acme-allroad';
    fs.writeFileSync(ffPath, `${JSON.stringify(ff, null, 2)}\n`);

    const audit = runCatalogAudit({ rootDir: root });
    expect(audit.summary.frameFamilies).toBe(1);
    expect(audit.summary.partFamilies).toBe(1);
    expect(audit.blockedSourceHosts.some((f) => f.kind === 'frame_family' && f.host === '99spokes.com')).toBe(true);
  });

  it('enforces slugify(brand) on parts and part families and strips apostrophes', () => {
    const root = makeTempRoot();
    seedValidMiniCatalog(root);

    // Reject shortened brand slug on standalone part
    writeJson(root, 'catalog/parts/pnw/loam-dropper.part.json', {
      specVersion: 'openbikespec/v0.1',
      kind: 'part',
      part: {
        id: 'openbikespec.org/part/pnw/loam-dropper',
        name: 'PNW Loam Dropper',
        brand: 'PNW Components',
        model: 'Loam Dropper',
        type: 'seatpost',
        interfaces: [{ role: 'seatpost', spec: '30.9' }],
        sourceUrl: 'https://example.com/pnw',
        asOf: '2026-12-30',
      },
    });
    const badPart = validateCatalog(root);
    expect(badPart.valid).toBe(false);
    expect(
      badPart.fileResults.some((r) => r.errors.some((e) => e.code === 'CATALOG_ID_NAMESPACE')),
    ).toBe(true);

    // Accept full slugify(brand) on standalone part
    fs.rmSync(path.join(root, 'catalog/parts/pnw/loam-dropper.part.json'));
    writeJson(root, 'catalog/parts/pnw-components/loam-dropper.part.json', {
      specVersion: 'openbikespec/v0.1',
      kind: 'part',
      part: {
        id: 'openbikespec.org/part/pnw-components/loam-dropper',
        name: 'PNW Loam Dropper',
        brand: 'PNW Components',
        model: 'Loam Dropper',
        type: 'seatpost',
        interfaces: [{ role: 'seatpost', spec: '30.9' }],
        sourceUrl: 'https://example.com/pnw',
        asOf: '2026-12-30',
      },
    });
    expect(validateCatalog(root).valid).toBe(true);

    // Reject shortened brand slug on part_family
    const badFamRel = 'catalog/parts/pnw/loam-dropper-family.part-family.json';
    writeJson(root, badFamRel, {
      specVersion: 'openbikespec/v0.1',
      kind: 'part_family',
      partFamily: {
        base: {
          brand: 'PNW Components',
          model: 'Loam Dropper Post Gen 2',
          type: 'seatpost',
          sourceUrl: 'https://example.com/pnw',
          asOf: '2026-12-30',
        },
        variants: [
          {
            id: 'openbikespec.org/part/pnw/loam-dropper-30-9',
            name: 'PNW Loam Dropper 30.9',
            interfaces: [{ role: 'seatpost', spec: '30.9' }],
          },
          {
            id: 'openbikespec.org/part/pnw/loam-dropper-31-6',
            name: 'PNW Loam Dropper 31.6',
            interfaces: [{ role: 'seatpost', spec: '31.6' }],
          },
        ],
      },
    });
    const badFam = validateCatalog(root);
    expect(badFam.valid).toBe(false);
    expect(
      badFam.fileResults.some((r) => r.errors.some((e) => e.code === 'CATALOG_ID_NAMESPACE')),
    ).toBe(true);

    // Accept slugify("Stan's") === "stans" on both part and part_family
    fs.rmSync(path.join(root, badFamRel));
    writeJson(root, 'catalog/parts/stans/crest-mk4.part-family.json', {
      specVersion: 'openbikespec/v0.1',
      kind: 'part_family',
      partFamily: {
        base: {
          brand: "Stan's",
          model: 'Crest MK4',
          type: 'rim',
          sourceUrl: 'https://example.com/stans',
          asOf: '2026-12-30',
        },
        variants: [
          {
            id: 'openbikespec.org/part/stans/crest-mk4-29-28h',
            name: "Stan's Crest MK4 29 28H",
            interfaces: [
              { role: 'spoke_holes', spec: '28' },
              { role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 25, hookless: false } },
            ],
          },
          {
            id: 'openbikespec.org/part/stans/crest-mk4-29-32h',
            name: "Stan's Crest MK4 29 32H",
            interfaces: [
              { role: 'spoke_holes', spec: '32' },
              { role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 25, hookless: false } },
            ],
          },
        ],
      },
    });
    expect(validateCatalog(root).valid).toBe(true);
  });

  it('merges shifter dimensions when expanding a part family', () => {
    const expanded = expandPartFamily({
      specVersion: 'openbikespec/v0.1',
      kind: 'part_family',
      partFamily: {
        base: {
          brand: 'Acme',
          type: 'shifter',
          shifter: { rearSpeeds: 11 },
        },
        variants: [
          { id: 'openbikespec.org/part/acme/shifter-11s', name: 'Acme 11s Shifter' },
          {
            id: 'openbikespec.org/part/acme/shifter-10s',
            name: 'Acme 10s Shifter',
            shifter: { rearSpeeds: 10 },
          },
        ],
      },
    });
    expect(expanded.map((doc) => doc.part.shifter)).toEqual([
      { rearSpeeds: 11 },
      { rearSpeeds: 10 },
    ]);
  });
});
