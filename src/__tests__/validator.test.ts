import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BAR_STYLES,
  INTERFACE_REGISTRY,
  INTERFACE_ROLES,
  MOUNT_KINDS,
  MOUNT_LOCATIONS,
  PART_TYPES,
  SPEC_VERSION,
  getInterfaceRoleDefinition,
  getShiftActuationType,
  isCanonicalInterfaceSpec,
  isKnownInterfaceParam,
  validateCatalogRecord,
  validateDocument,
} from '../index.js';
import {
  buildCatalogIndex,
  checkCatalogFormatting,
  validateCatalog,
  validateFixtures,
} from '../node/catalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'obs-validator-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('OpenBikeSpec registries, validator, and catalog hygiene', () => {
  it('loads curated registries with canonical tokens and split headset positions', () => {
    expect(INTERFACE_REGISTRY.roles.length).toBeGreaterThan(0);
    expect(INTERFACE_ROLES.size).toBe(INTERFACE_REGISTRY.roles.length);
    for (const entry of INTERFACE_REGISTRY.roles) {
      expect(entry.standards.length).toBeGreaterThanOrEqual(1);
    }

    expect(getInterfaceRoleDefinition('headset')?.positions).toEqual(['upper', 'lower']);
    expect(isCanonicalInterfaceSpec('headset', 'ZS44/28.6')).toBe(true);
    expect(isCanonicalInterfaceSpec('headset', 'ZS44/28.6 | EC44/40')).toBe(false);
    expect(isCanonicalInterfaceSpec('brake_mount', 'flat_mount')).toBe(true);
    expect(isCanonicalInterfaceSpec('brake_mount', 'flat-mount')).toBe(false);
    expect(INTERFACE_ROLES.has('crown_race')).toBe(true);
    expect(isCanonicalInterfaceSpec('crown_race', '30')).toBe(true);
    expect(isCanonicalInterfaceSpec('crown_race', '40')).toBe(true);
    expect(isCanonicalInterfaceSpec('crown_race', '35')).toBe(false);
    expect(INTERFACE_ROLES.has('handlebar_clamp')).toBe(true);
    expect(isCanonicalInterfaceSpec('handlebar_clamp', '35.0')).toBe(true);
    expect(isCanonicalInterfaceSpec('handlebar_clamp', '35mm')).toBe(false);
    expect(INTERFACE_ROLES.has('rear_shock')).toBe(true);
    expect(isCanonicalInterfaceSpec('rear_shock', '210x50')).toBe(true);
    expect(isCanonicalInterfaceSpec('rear_shock', '185x55-trunnion')).toBe(true);
    expect(isCanonicalInterfaceSpec('rear_shock', '210x50mm')).toBe(false);
    expect(INTERFACE_ROLES.has('spoke_holes')).toBe(true);
    expect(isCanonicalInterfaceSpec('spoke_holes', '32')).toBe(true);
    expect(isCanonicalInterfaceSpec('spoke_holes', '32h')).toBe(false);
    expect(isCanonicalInterfaceSpec('derailleur_hanger', 'UDH')).toBe(true);
    expect(isCanonicalInterfaceSpec('derailleur_hanger', 'standard')).toBe(true);
    expect(INTERFACE_ROLES.has('brake_actuation')).toBe(true);
    expect(isCanonicalInterfaceSpec('brake_actuation', 'hydraulic_mineral_shimano')).toBe(true);
    expect(isCanonicalInterfaceSpec('brake_actuation', 'hydraulic_mineral_shimano_lv')).toBe(true);
    expect(isCanonicalInterfaceSpec('brake_actuation', 'hydraulic_mineral_magura')).toBe(true);
    expect(isCanonicalInterfaceSpec('brake_actuation', 'hydraulic_mineral_trp')).toBe(true);
    expect(isCanonicalInterfaceSpec('brake_actuation', 'hydraulic_dot_sram')).toBe(true);
    expect(isCanonicalInterfaceSpec('brake_actuation', 'hydraulic_dot_hope')).toBe(true);
    expect(isCanonicalInterfaceSpec('brake_actuation', 'hydraulic_dot_hayes')).toBe(true);
    expect(isCanonicalInterfaceSpec('brake_actuation', 'hydraulic_dot')).toBe(false);
    expect(INTERFACE_ROLES.has('shift_actuation')).toBe(true);
    expect(isCanonicalInterfaceSpec('shift_actuation', 'shimano_mtb_12_mech')).toBe(true);
    expect(isCanonicalInterfaceSpec('shift_actuation', 'shimano_linkglide_mech')).toBe(true);
    expect(isCanonicalInterfaceSpec('shift_actuation', 'shimano_linkglide_11_mech')).toBe(false);
    expect(isCanonicalInterfaceSpec('shift_actuation', 'microshift_advent_x')).toBe(true);
    expect(isCanonicalInterfaceSpec('shift_actuation', 'shimano_road_1_4_mech')).toBe(true);
    expect(isCanonicalInterfaceSpec('shift_actuation', 'shimano_road_toggle_front_mech')).toBe(true);
    expect(isCanonicalInterfaceSpec('shift_actuation', 'shimano_cues_flat_mech')).toBe(true);
    expect(isCanonicalInterfaceSpec('shift_actuation', 'sram_t_type_mech')).toBe(true);
    expect(getShiftActuationType('microshift_advent_x')).toBe('mechanical');
    expect(getShiftActuationType('shimano_di2_12')).toBe('electronic');
    expect(getShiftActuationType('sram_axs')).toBe('electronic');
    expect(INTERFACE_ROLES.has('chain_profile')).toBe(true);
    expect(isCanonicalInterfaceSpec('chain_profile', 'sram_t_type_12')).toBe(true);
    expect(isCanonicalInterfaceSpec('chain_profile', 'shimano_hg_plus_12')).toBe(true);
    expect(isCanonicalInterfaceSpec('chain_profile', 'standard_11')).toBe(true);
    expect(INTERFACE_ROLES.has('cassette_indexing')).toBe(true);
    for (const token of [
      'hg',
      'shimano_hg_plus',
      'shimano_linkglide',
      'sram_eagle',
      'sram_flattop',
      'sram_t_type',
    ]) {
      expect(isCanonicalInterfaceSpec('cassette_indexing', token), token).toBe(true);
    }

    expect(BAR_STYLES.has('flat-bar')).toBe(true);
    expect(BAR_STYLES.has('drop-bar')).toBe(true);
    expect(BAR_STYLES.has('alt-bar')).toBe(true);
    expect(BAR_STYLES.has('flat')).toBe(false);

    expect(MOUNT_LOCATIONS.has('down_tube')).toBe(true);
    expect(MOUNT_LOCATIONS.has('down_tube_underside')).toBe(true);
    expect(MOUNT_LOCATIONS.has('under_downtube')).toBe(false);
    expect(MOUNT_KINDS.has('dynamo_routing')).toBe(false);
    expect(PART_TYPES.has('shift_brake_lever')).toBe(true);
    expect(PART_TYPES.has('fork')).toBe(true);
    expect(PART_TYPES.has('rear_shock')).toBe(true);
    expect(PART_TYPES.has('brake')).toBe(true);
    expect(PART_TYPES.has('dropper_lever')).toBe(true);
    expect(PART_TYPES.has('grip')).toBe(true);
    expect(PART_TYPES.has('frame')).toBe(false);
  });

  it('passes all valid fixtures with zero warnings and rejects invalid fixtures with expected codes', () => {
    const summary = validateFixtures(repoRoot);
    expect(summary.validCount).toBeGreaterThan(0);
    expect(summary.invalidCount).toBeGreaterThan(0);
    expect(summary.failures).toBe(0);
    for (const item of summary.results) {
      if (item.expected === 'valid') {
        expect(item.errors, `${item.rel} errors`).toEqual([]);
        expect(item.warnings, `${item.rel} warnings`).toEqual([]);
      } else {
        expect(item.expectedCode, `${item.rel} should declare expectedCode in expected.json`).toBeTruthy();
      }
    }
  });

  it('validates the catalog (frames, parts, bundles), formatting, and compiled index schema', () => {
    const result = validateCatalog(repoRoot);
    expect(result.valid).toBe(true);
    expect(result.failures).toBe(0);
    expect(result.records.frame.length).toBeGreaterThan(0);
    expect(result.records.part.length).toBeGreaterThan(0);
    expect(result.records.bundle.length).toBeGreaterThan(0);
    for (const file of result.fileResults) {
      expect(file.errors, `${file.rel} errors`).toEqual([]);
      expect(file.warnings, `${file.rel} warnings`).toEqual([]);
    }

    expect(checkCatalogFormatting(repoRoot).valid).toBe(true);

    const { index } = buildCatalogIndex(repoRoot);
    expect(index).not.toBeNull();
    expect(index?.indexVersion).toBe(1);
    expect(index?.contentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(index?.frames.length).toBe(result.records.frame.length);
  });

  it('enforces Layer 1/2 rules and keeps extensions opaque', () => {
    const badJsUrl = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: { name: 'Bad URL', sourceUrl: 'javascript:alert(1)' },
    });
    expect(badJsUrl.valid).toBe(false);
    expect(badJsUrl.errors.map((e) => e.code)).toContain('PATTERN');

    const badCountries = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: { name: 'Bad Origin', provenance: { originCountries: ['UK', 'XX'] } },
    });
    expect(badCountries.valid).toBe(false);
    expect(badCountries.errors.filter((e) => e.code === 'INVALID_COUNTRY_CODE')).toHaveLength(2);

    const opaqueExt = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Custom Ext Frame',
        discipline: 'randonneuring',
        material: 'bamboo',
        extensions: {
          profile: { arbitrary: 'opaque' },
        },
      },
    });
    expect(opaqueExt.valid).toBe(true);
    expect(opaqueExt.warnings).toEqual([]);

    const nonCanonicalSpec = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Hyphen Brake',
        type: 'brake_caliper',
        interfaces: [{ role: 'brake_mount', position: 'front', spec: 'flat-mount' }],
      },
    });
    expect(nonCanonicalSpec.valid).toBe(true);
    expect(nonCanonicalSpec.warnings.map((w) => w.code)).toEqual(['NON_CANONICAL_INTERFACE_SPEC']);

    const badSeatTube = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Bad Seat Tube Frame',
        geometry: {
          seatTubeLengthCtMm: 500,
          seatTubeLengthCcMm: 520,
        },
      },
    });
    expect(badSeatTube.valid).toBe(false);
    expect(badSeatTube.errors.map((e) => e.code)).toContain('INVALID_SEAT_TUBE_LENGTH');

    const outlierSeatTube = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Outlier Seat Tube Frame',
        geometry: {
          seatTubeLengthCtMm: 200,
          seatTubeLengthCcMm: 180,
        },
      },
    });
    expect(outlierSeatTube.valid).toBe(true);
    expect(outlierSeatTube.warnings.filter((w) => w.code === 'OUTLIER_GEOMETRY')).toHaveLength(2);

    const frameNullWeight = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Null Weight Frame',
        weightGrams: null,
      },
    });
    expect(frameNullWeight.valid).toBe(true);
    expect(frameNullWeight.errors).toEqual([]);
    expect(frameNullWeight.warnings).toEqual([]);

    const frameClaimedWeight = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Claimed Weight Frame',
        weightGrams: 2569,
        weightSource: 'claimed',
      },
    });
    expect(frameClaimedWeight.valid).toBe(true);
    expect(frameClaimedWeight.errors).toEqual([]);
    expect(frameClaimedWeight.warnings).toEqual([]);

    const frameWeightSourceWithoutWeight = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Weight Source Without Weight Frame',
        weightGrams: null,
        weightSource: 'claimed',
      },
    });
    expect(frameWeightSourceWithoutWeight.valid).toBe(false);
    expect(frameWeightSourceWithoutWeight.errors.map((e) => e.code)).toContain(
      'WEIGHT_SOURCE_WITHOUT_WEIGHT',
    );

    const longtailFrame = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Longtail Cargo Frame',
        geometry: {
          chainstayLengthMm: 614,
          wheelbaseMm: 1600,
        },
      },
    });
    expect(longtailFrame.valid).toBe(true);
    expect(longtailFrame.warnings.filter((w) => w.code === 'OUTLIER_GEOMETRY')).toEqual([]);
  });

  it('enforces schema-derived strictness, required curation fields, and wheelbase bounds', () => {
    const res = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'part',
        extraRootKey: 'nope',
        part: {
          id: 'openbikespec.org/part/test/x',
          name: 'Test Part',
          weightGram: 100,
          quantity: 2,
          sourceUrl: 'http://insecure.example/part',
          asOf: '2026-13-01',
        },
      },
      'part',
    );
    const codes = res.errors.map((e) => e.code);
    expect(codes).toContain('CATALOG_UNKNOWN_PROPERTY');
    expect(res.errors.some((e) => e.path === '/extraRootKey')).toBe(true);
    expect(res.errors.some((e) => e.path === '/part/weightGram')).toBe(true);
    expect(codes).toContain('CATALOG_MISSING_BRAND');
    expect(codes).toContain('CATALOG_MISSING_PART_TYPE');
    expect(codes).toContain('CATALOG_MISSING_PART_MODEL');
    expect(res.errors.some((e) => e.code === 'CATALOG_UNKNOWN_PROPERTY' && e.path === '/part/quantity')).toBe(true);
    expect(codes).toContain('CATALOG_MISSING_SOURCE_URL');
    expect(codes).toContain('CATALOG_MISSING_AS_OF');

    const badFrame = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          id: 'openbikespec.org/frame/test/m/1',
          name: 'Bad Frame',
          geometry: { wheelbaseMm: 1.018, bogusKey: 123 },
          sourceUrl: 'https://example.com/frame',
          asOf: '2026-12-19',
        },
      },
      'frame',
    );
    expect(badFrame.valid).toBe(false);
    expect(badFrame.errors.map((e) => e.code)).toContain('CATALOG_UNKNOWN_PROPERTY');
    expect(badFrame.errors.map((e) => e.code)).toContain('CATALOG_MISSING_BRAND');
    expect(badFrame.errors.map((e) => e.code)).toContain('CATALOG_MISSING_FRAME_MODEL');
    expect(badFrame.errors.map((e) => e.code)).toContain('CATALOG_MISSING_SIZE_LABEL');
    expect(badFrame.warnings.map((w) => w.code)).toContain('OUTLIER_GEOMETRY');
  });

  it('keeps extensions opaque under strict catalog validation', () => {
    const validPart = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/ext-part',
          name: 'Ext Part',
          brand: 'Test',
          model: 'Loam Stem',
          type: 'stem',
          sourceUrl: 'https://example.com/stem',
          asOf: '2026-12-19',
          extensions: {
            bikeBuilder: { priceCents: 9900, nested: { custom: true } },
          },
        },
        extensions: { appMeta: { importedBy: 'test' } },
      },
      'part',
    );
    expect(validPart.valid).toBe(true);
    expect(validPart.errors).toEqual([]);

    const validFrame = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          id: 'openbikespec.org/frame/test/demo/gen1/54',
          name: 'Demo (54)',
          brand: 'Test',
          model: 'Demo',
          revision: 'gen1',
          sizeLabel: '54',
          sourceUrl: 'https://example.com/demo',
          asOf: '2026-12-19',
          extensions: {
            profile: { arbitrary: 'opaque', nested: [1, 2, 3] },
          },
        },
      },
      'frame',
    );
    expect(validFrame.valid).toBe(true);
    expect(validFrame.errors).toEqual([]);
  });

  it('warns on fork-owned properties on Frame and validates fork fields on Part', () => {
    const frameWithForkProps = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Tangled Frame',
        clearances: [{ bsdMm: 622, position: 'front', maxTireWidthMm: 45 }],
        mounts: [{ location: 'fork_blade', kind: 'boss', bolts: 3 }],
        interfaces: [
          { role: 'steerer', spec: '28.6_threadless' },
          { role: 'axle', position: 'front', spec: '12x100' },
          { role: 'brake_mount', position: 'front', spec: 'flat_mount' },
        ],
      },
    });
    expect(frameWithForkProps.valid).toBe(true);
    const forkPropWarnings = frameWithForkProps.warnings.filter(
      (w) => w.code === 'FRAME_FORK_PROPERTY',
    );
    expect(forkPropWarnings).toHaveLength(5);

    const badForkPart = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Bad Fork',
        type: 'fork',
        fork: { offsetMm: 5, axleToCrownMm: 200 },
        clearances: [{ bsdMm: 622, position: 'front', maxTireWidthMm: 40, withFendersMm: 45 }],
        mounts: [{ location: 'magic_blade', kind: 'boss' }],
      },
    });
    expect(badForkPart.valid).toBe(false);
    expect(badForkPart.errors.map((e) => e.code)).toContain('INVALID_FENDER_CLEARANCE');
    expect(badForkPart.warnings.map((w) => w.code)).toContain('OUTLIER_GEOMETRY');
    expect(badForkPart.warnings.map((w) => w.code)).toContain('UNKNOWN_MOUNT_LOCATION');

    const nonForkWithGeo = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Tire With Fork Geo',
        type: 'tire',
        fork: { offsetMm: 50 },
      },
    });
    expect(nonForkWithGeo.valid).toBe(true);
    expect(nonForkWithGeo.warnings.map((w) => w.code)).toContain('NON_FORK_PART_GEOMETRY');

    const buildWithForkId = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'build',
      build: {
        id: 'urn:uuid:6c4d5b20-8e3f-4c21-9b14-3b9b6a8b7d99',
        frameId: 'example.com/frame/example-cycles/outpost-gravel/v3-0/56-mid-dropout',
        forkId: 'example.com/part/example-cycles/outpost-gravel-fork',
        name: 'Custom Fork Build',
      },
    });
    expect(buildWithForkId.valid).toBe(true);
    expect(buildWithForkId.warnings).toEqual([]);
  });

  it('enforces frame ID parity and stockForkId reference checks in catalog hygiene', () => {
    const mismatchedFrame = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          id: 'openbikespec.org/frame/test/demo/gen1/wrong-size',
          name: 'Demo (54)',
          brand: 'Test',
          model: 'Demo',
          revision: 'gen1',
          sizeLabel: '54',
          stockForkId: 'not-a-catalog-id',
          sourceUrl: 'https://example.com/demo',
          asOf: '2026-12-19',
        },
      },
      'frame',
    );
    expect(mismatchedFrame.valid).toBe(false);
    expect(mismatchedFrame.errors.map((e) => e.code)).toContain('CATALOG_FRAME_ID_MISMATCH');
    expect(mismatchedFrame.errors.map((e) => e.code)).toContain('CATALOG_INVALID_STOCK_FORK_ID');

    const root = makeTempDir();
    const frameDir = path.join(root, 'catalog', 'frames', 'test', 'demo', 'gen1');
    const partDir = path.join(root, 'catalog', 'parts', 'test');
    fs.mkdirSync(frameDir, { recursive: true });
    fs.mkdirSync(partDir, { recursive: true });

    fs.writeFileSync(
      path.join(partDir, 'stem-80.part.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/stem-80',
          name: 'Test Stem 80',
          brand: 'Test',
          model: 'Test Stem',
          type: 'stem',
          sourceUrl: 'https://example.com/stem',
          asOf: '2026-12-19',
        },
      }),
    );

    fs.writeFileSync(
      path.join(frameDir, '54.frame.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          id: 'openbikespec.org/frame/test/demo/gen1/54',
          name: 'Demo (54)',
          brand: 'Test',
          model: 'Demo',
          revision: 'gen1',
          sizeLabel: '54',
          stockForkId: 'openbikespec.org/part/test/missing-fork',
          sourceUrl: 'https://example.com/demo',
          asOf: '2026-12-19',
        },
      }),
    );

    const missingRefResult = validateCatalog(root);
    expect(missingRefResult.valid).toBe(false);
    expect(
      missingRefResult.fileResults
        .flatMap((f) => f.errors)
        .map((e) => e.code),
    ).toContain('CATALOG_UNKNOWN_STOCK_FORK_REF');

    fs.writeFileSync(
      path.join(frameDir, '54.frame.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          id: 'openbikespec.org/frame/test/demo/gen1/54',
          name: 'Demo (54)',
          brand: 'Test',
          model: 'Demo',
          revision: 'gen1',
          sizeLabel: '54',
          stockForkId: 'openbikespec.org/part/test/stem-80',
          sourceUrl: 'https://example.com/demo',
          asOf: '2026-12-19',
        },
      }),
    );

    const wrongTypeResult = validateCatalog(root);
    expect(wrongTypeResult.valid).toBe(false);
    expect(
      wrongTypeResult.fileResults
        .flatMap((f) => f.errors)
        .map((e) => e.code),
    ).toContain('CATALOG_STOCK_FORK_NOT_A_FORK');

    fs.writeFileSync(
      path.join(partDir, 'fork-40.part.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/fork-40',
          name: 'Test Fork 40',
          brand: 'Test',
          model: 'Test Fork',
          type: 'fork',
          fork: { offsetMm: 50, axleToCrownMm: 400 },
          interfaces: [{ role: 'crown_race', spec: '40' }],
          sourceUrl: 'https://example.com/fork',
          asOf: '2026-12-19',
        },
      }),
    );

    fs.writeFileSync(
      path.join(frameDir, '54.frame.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          id: 'openbikespec.org/frame/test/demo/gen1/54',
          name: 'Demo (54)',
          brand: 'Test',
          model: 'Demo',
          revision: 'gen1',
          sizeLabel: '54',
          stockForkId: 'openbikespec.org/part/test/fork-40',
          geometry: { fork: { offsetMm: 45, axleToCrownMm: 400 } },
          interfaces: [{ role: 'headset', position: 'lower', spec: 'EC34/30' }],
          sourceUrl: 'https://example.com/demo',
          asOf: '2026-12-19',
        },
      }),
    );

    const mismatchResult = validateCatalog(root);
    expect(mismatchResult.valid).toBe(false);
    const mismatchCodes = mismatchResult.fileResults
      .flatMap((f) => f.errors)
      .map((e) => e.code);
    expect(mismatchCodes).toContain('CATALOG_STOCK_FORK_GEOMETRY_MISMATCH');
    expect(mismatchCodes).toContain('CATALOG_STOCK_FORK_INTERFACE_MISMATCH');

    const warnRoot = makeTempDir();
    const warnPartDir = path.join(warnRoot, 'catalog', 'parts', 'test');
    fs.mkdirSync(warnPartDir, { recursive: true });
    fs.writeFileSync(
      path.join(warnPartDir, 'warn-brake.part.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/warn-brake',
          name: 'Warn Brake',
          brand: 'Test',
          model: 'Warn Brake',
          type: 'brake_caliper',
          interfaces: [{ role: 'brake_mount', spec: 'flat-mount' }],
          sourceUrl: 'https://example.com/brake',
          asOf: '2026-12-19',
        },
      }),
    );
    const warnCatalogResult = validateCatalog(warnRoot);
    expect(warnCatalogResult.valid).toBe(false);
    expect(warnCatalogResult.failures).toBe(1);
    expect(
      warnCatalogResult.fileResults
        .flatMap((f) => f.warnings)
        .map((w) => w.code),
    ).toContain('NON_CANONICAL_INTERFACE_SPEC');
  });

  it('validates barStyle registry warnings, structured part dimensions, and stockShockId', () => {
    const badFrameBarStyle = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: { name: 'Legacy Bar Style', barStyle: 'flat' },
    });
    expect(badFrameBarStyle.valid).toBe(true);
    expect(badFrameBarStyle.warnings.map((w) => w.code)).toContain('UNKNOWN_BAR_STYLE');

    const badBuildBarStyle = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'build',
      build: {
        name: 'Build Bar Style',
        shockId: 'openbikespec.org/part/rockshox/rs-sdlx-ult-b2-210x50',
        setup: { cockpit: { barStyle: 'flat' } },
      },
    });
    expect(badBuildBarStyle.valid).toBe(true);
    expect(badBuildBarStyle.warnings.map((w) => w.code)).toContain('UNKNOWN_BAR_STYLE');

    const dimMismatch = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Mismatched Dim Part',
        type: 'stem',
        handlebar: { barStyle: 'flat', widthMm: 780, minTrimWidthMm: 800 },
        tire: { bsdMm: 584, widthMm: 61 },
        interfaces: [{ role: 'wheel_bsd', spec: '622' }],
      },
    });
    expect(dimMismatch.valid).toBe(false);
    expect(dimMismatch.warnings.map((w) => w.code)).toContain('PART_DIMENSION_TYPE_MISMATCH');
    expect(dimMismatch.warnings.map((w) => w.code)).toContain('UNKNOWN_BAR_STYLE');
    expect(dimMismatch.errors.map((e) => e.code)).toContain('INVALID_HANDLEBAR_WIDTH');
    expect(dimMismatch.errors.map((e) => e.code)).toContain('INVALID_TIRE_BSD');

    const badCassette = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Bad Cassette',
        type: 'cassette',
        cassette: { speeds: 12, minTeeth: 51, maxTeeth: 10, cogs: [10, 12, 12] },
      },
    });
    expect(badCassette.valid).toBe(false);
    expect(badCassette.errors.filter((e) => e.code === 'INVALID_CASSETTE_RANGE').length).toBeGreaterThanOrEqual(3);

    const badSeatpost = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Bad Dropper',
        type: 'seatpost',
        seatpost: { travelMm: 150, minTravelMm: 175, lengthMm: 400, minInsertionMm: 300, fullInsertionMm: 250 },
      },
    });
    expect(badSeatpost.valid).toBe(false);
    expect(badSeatpost.errors.filter((e) => e.code === 'INVALID_SEATPOST_DIMENSIONS').length).toBeGreaterThanOrEqual(2);

    const validStructuredPart = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Valid Structured Crankset',
        type: 'crankset',
        crankset: { armLengthMm: 170, chainrings: [32], chainlineMm: 52, qFactorMm: 172 },
      },
    });
    expect(validStructuredPart.valid).toBe(true);
    expect(validStructuredPart.warnings).toEqual([]);

    const ambiguousWheelset = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/multi-fh',
          name: 'Multi Freehub Wheelset',
          brand: 'Test',
          model: 'Multi',
          type: 'wheelset',
          interfaces: [
            { role: 'freehub', spec: 'XD' },
            { role: 'freehub', spec: 'HG' },
          ],
          sourceUrl: 'https://example.com/wheelset',
          asOf: '2026-12-19',
        },
      },
      'part',
    );
    expect(ambiguousWheelset.valid).toBe(false);
    expect(ambiguousWheelset.errors.map((e) => e.code)).toContain('CATALOG_AMBIGUOUS_PART_INTERFACE');

    const multiShellBb = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/bsa-bb',
          name: 'BSA BB',
          brand: 'Test',
          model: 'BSA',
          type: 'bottom_bracket',
          interfaces: [
            { role: 'bottom_bracket', spec: 'BSA-68' },
            { role: 'bottom_bracket', spec: 'BSA-73' },
          ],
          sourceUrl: 'https://example.com/bb',
          asOf: '2026-12-19',
        },
      },
      'part',
    );
    expect(multiShellBb.valid).toBe(true);

    const invalidShockId = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          id: 'openbikespec.org/frame/test/full/gen1/m',
          name: 'Full Sus (M)',
          brand: 'Test',
          model: 'Full',
          revision: 'gen1',
          sizeLabel: 'M',
          stockShockId: 'not-a-catalog-id',
          sourceUrl: 'https://example.com/full',
          asOf: '2026-12-19',
        },
      },
      'frame',
    );
    expect(invalidShockId.valid).toBe(false);
    expect(invalidShockId.errors.map((e) => e.code)).toContain('CATALOG_INVALID_STOCK_SHOCK_ID');

    const shockRoot = makeTempDir();
    const sFrameDir = path.join(shockRoot, 'catalog', 'frames', 'test', 'full', 'gen1');
    const sPartDir = path.join(shockRoot, 'catalog', 'parts', 'test');
    fs.mkdirSync(sFrameDir, { recursive: true });
    fs.mkdirSync(sPartDir, { recursive: true });

    fs.writeFileSync(
      path.join(sPartDir, 'shock-230.part.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/shock-230',
          name: 'Shock 230x60',
          brand: 'Test',
          model: 'Shock',
          type: 'rear_shock',
          interfaces: [{ role: 'rear_shock', spec: '230x60' }],
          sourceUrl: 'https://example.com/shock',
          asOf: '2026-12-19',
        },
      }),
    );
    fs.writeFileSync(
      path.join(sPartDir, 'stem-50.part.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/stem-50',
          name: 'Stem 50',
          brand: 'Test',
          model: 'Stem',
          type: 'stem',
          sourceUrl: 'https://example.com/stem',
          asOf: '2026-12-19',
        },
      }),
    );

    // Missing shock ref
    fs.writeFileSync(
      path.join(sFrameDir, 'm.frame.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          id: 'openbikespec.org/frame/test/full/gen1/m',
          name: 'Full (M)',
          brand: 'Test',
          model: 'Full',
          revision: 'gen1',
          sizeLabel: 'M',
          stockShockId: 'openbikespec.org/part/test/missing-shock',
          sourceUrl: 'https://example.com/full',
          asOf: '2026-12-19',
        },
      }),
    );
    expect(
      validateCatalog(shockRoot).fileResults.flatMap((f) => f.errors).map((e) => e.code),
    ).toContain('CATALOG_UNKNOWN_STOCK_SHOCK_REF');

    // Wrong type ref
    fs.writeFileSync(
      path.join(sFrameDir, 'm.frame.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          id: 'openbikespec.org/frame/test/full/gen1/m',
          name: 'Full (M)',
          brand: 'Test',
          model: 'Full',
          revision: 'gen1',
          sizeLabel: 'M',
          stockShockId: 'openbikespec.org/part/test/stem-50',
          sourceUrl: 'https://example.com/full',
          asOf: '2026-12-19',
        },
      }),
    );
    expect(
      validateCatalog(shockRoot).fileResults.flatMap((f) => f.errors).map((e) => e.code),
    ).toContain('CATALOG_STOCK_SHOCK_NOT_A_SHOCK');

    // Mismatched interface ref
    fs.writeFileSync(
      path.join(sFrameDir, 'm.frame.json'),
      JSON.stringify({
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          id: 'openbikespec.org/frame/test/full/gen1/m',
          name: 'Full (M)',
          brand: 'Test',
          model: 'Full',
          revision: 'gen1',
          sizeLabel: 'M',
          stockShockId: 'openbikespec.org/part/test/shock-230',
          interfaces: [{ role: 'rear_shock', spec: '210x50' }],
          sourceUrl: 'https://example.com/full',
          asOf: '2026-12-19',
        },
      }),
    );
    expect(
      validateCatalog(shockRoot).fileResults.flatMap((f) => f.errors).map((e) => e.code),
    ).toContain('CATALOG_STOCK_SHOCK_INTERFACE_MISMATCH');
  });

  it('validates brake, derailleur, tire rim-width bounds, new roles, and cassette multi-freehubs', () => {
    expect(INTERFACE_ROLES.has('control_clamp')).toBe(true);
    expect(isCanonicalInterfaceSpec('control_clamp', '22.2')).toBe(true);
    expect(isCanonicalInterfaceSpec('control_clamp', '23.8')).toBe(true);
    expect(isCanonicalInterfaceSpec('control_clamp', '31.8')).toBe(false);
    expect(INTERFACE_ROLES.has('front_derailleur_mount')).toBe(true);
    expect(isCanonicalInterfaceSpec('front_derailleur_mount', 'braze_on')).toBe(true);
    expect(isCanonicalInterfaceSpec('front_derailleur_mount', 'clamp_34.9')).toBe(true);
    expect(isCanonicalInterfaceSpec('seatpost', '34.9')).toBe(true);
    expect(isCanonicalInterfaceSpec('seatpost', '34.9mm')).toBe(false);
    expect(isCanonicalInterfaceSpec('seatpost', '34.90')).toBe(false);
    expect(isKnownInterfaceParam('seatpost', 'diameterMm')).toBe(false);
    expect(isKnownInterfaceParam('seatpost', 'minInsertionMm')).toBe(true);
    expect(isKnownInterfaceParam('seatpost', 'maxInsertionMm')).toBe(true);
    expect(isKnownInterfaceParam('seatpost', 'dropperRouting')).toBe(true);
    expect(isKnownInterfaceParam('rear_shock', 'eyeToEyeMm')).toBe(false);
    expect(isKnownInterfaceParam('rear_shock', 'strokeMm')).toBe(false);
    expect(isKnownInterfaceParam('rear_shock', 'upperHardwareMm')).toBe(true);
    expect(isKnownInterfaceParam('rear_shock', 'lowerHardwareMm')).toBe(true);

    for (const hw of ['8x30', '10x40', '6x22', '8x21.84', '8x15.75', '8x19.05', '8x31.75']) {
      const validShock = validateDocument({
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          name: `Valid Shock Hardware (${hw})`,
          interfaces: [
            { role: 'rear_shock', spec: '210x55', params: { upperHardwareMm: hw, lowerHardwareMm: hw } },
          ],
        },
      });
      expect(validShock.valid, hw).toBe(true);
      expect(validShock.warnings, hw).toEqual([]);
    }

    for (const badHw of ['30x8', '40x10', '12x30', '8x30mm']) {
      const invalidShock = validateDocument({
        specVersion: SPEC_VERSION,
        kind: 'frame',
        frame: {
          name: `Invalid Shock Hardware (${badHw})`,
          interfaces: [{ role: 'rear_shock', spec: '210x55', params: { upperHardwareMm: badHw } }],
        },
      });
      expect(invalidShock.valid, badHw).toBe(true);
      expect(invalidShock.warnings.map((w) => w.code), badHw).toContain(
        'NON_CANONICAL_INTERFACE_PARAM',
      );
    }

    const trunnionUpperHw = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Trunnion Upper Hardware Frame',
        interfaces: [
          {
            role: 'rear_shock',
            spec: '185x55-trunnion',
            params: { upperHardwareMm: '8x30', lowerHardwareMm: '8x30' },
          },
        ],
      },
    });
    expect(trunnionUpperHw.valid).toBe(true);
    expect(trunnionUpperHw.warnings.map((w) => w.code)).toContain('TRUNNION_UPPER_HARDWARE');

    const trunnionLowerOnly = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Trunnion Lower Hardware Frame',
        interfaces: [
          { role: 'rear_shock', spec: '185x55-trunnion', params: { lowerHardwareMm: '8x30' } },
        ],
      },
    });
    expect(trunnionLowerOnly.valid).toBe(true);
    expect(trunnionLowerOnly.warnings).toEqual([]);
    expect(isCanonicalInterfaceSpec('freehub', 'HG-L2')).toBe(true);
    expect(isCanonicalInterfaceSpec('chain_profile', 'sram_flattop_road')).toBe(true);
    expect(isCanonicalInterfaceSpec('chain_profile', 'sram_flattop_road_12')).toBe(false);

    const badSpindleParam = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Bad Spindle Param Crank',
        type: 'crankset',
        interfaces: [
          { role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'road-wide' } },
        ],
      },
    });
    expect(badSpindleParam.valid).toBe(true);
    expect(badSpindleParam.warnings.map((w) => w.code)).toContain('NON_CANONICAL_INTERFACE_PARAM');

    const badSpindleCatalog = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/bad-spindle',
          name: 'Bad Spindle Crank',
          brand: 'Test',
          model: 'Bad Spindle',
          type: 'crankset',
          interfaces: [
            { role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'road-wide' } },
          ],
          sourceUrl: 'https://example.com/crank',
          asOf: '2026-12-20',
        },
      },
      'part',
    );
    expect(badSpindleCatalog.valid).toBe(true);
    expect(badSpindleCatalog.warnings.map((w) => w.code)).toContain('NON_CANONICAL_INTERFACE_PARAM');

    const goodSpindleParam = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Good Spindle Param Crank',
        type: 'crankset',
        interfaces: [
          { role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'road_wide' } },
        ],
      },
    });
    expect(goodSpindleParam.valid).toBe(true);
    expect(goodSpindleParam.warnings).toEqual([]);

    const badBrake = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Bad Brake',
        type: 'brake',
        brake: { pistons: 4, minRotorThicknessMm: 2.2, maxRotorThicknessMm: 1.8 },
      },
    });
    expect(badBrake.valid).toBe(false);
    expect(badBrake.errors.map((e) => e.code)).toContain('INVALID_BRAKE_DIMENSIONS');

    const badDerailleurs = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Bad Front Derailleur',
        type: 'front_derailleur',
        frontDerailleur: { supportedSpeeds: [12], minTopChainringTeeth: 50, maxChainringTeeth: 46 },
        rearDerailleur: { supportedSpeeds: [12], maxCogTeeth: 36, minLowCogTeeth: 40 },
        brake: { pistons: 2 },
      },
    });
    expect(badDerailleurs.valid).toBe(false);
    expect(badDerailleurs.errors.map((e) => e.code)).toContain('INVALID_DERAILLEUR_DIMENSIONS');
    expect(
      badDerailleurs.warnings.filter((w) => w.code === 'PART_DIMENSION_TYPE_MISMATCH'),
    ).toHaveLength(2);

    const badTireRange = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Bad Rim Width Tire',
        type: 'tire',
        tire: { bsdMm: 622, widthMm: 63, recommendedRimWidthMm: { min: 35, max: 30 } },
      },
    });
    expect(badTireRange.valid).toBe(false);
    expect(badTireRange.errors.map((e) => e.code)).toContain('INVALID_NUMBER_RANGE');

    const dualFreehubCassette = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/dual-hg-cassette',
          name: 'Dual HG Cassette',
          brand: 'Test',
          model: 'Dual HG',
          type: 'cassette',
          cassette: { speeds: 12 },
          interfaces: [
            { role: 'freehub', spec: 'HG-11' },
            { role: 'freehub', spec: 'HG-L2' },
            { role: 'cassette_indexing', spec: 'shimano_hg_plus' },
          ],
          sourceUrl: 'https://example.com/cassette',
          asOf: '2026-12-20',
        },
      },
      'part',
    );
    expect(dualFreehubCassette.valid).toBe(true);
    expect(dualFreehubCassette.errors).toEqual([]);

    const hrdShiftBrakeLever = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'HRD Shift-Brake Lever Kit',
        type: 'shift_brake_lever',
        brake: { pistons: 2, recommendedRotorThicknessMm: 1.85 },
      },
    });
    expect(hrdShiftBrakeLever.valid).toBe(true);
    expect(hrdShiftBrakeLever.warnings).toEqual([]);
  });

  it('accepts valid 3-digit ETRTO wheel_bsd values and enforces 200-900mm bounds', () => {
    const validWheel32 = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: '32-inch Wheelset',
        type: 'wheelset',
        interfaces: [
          { role: 'wheel_bsd', position: 'front', spec: '686' },
          { role: 'wheel_bsd', position: 'rear', spec: '349' },
        ],
      },
    });
    expect(validWheel32.valid).toBe(true);
    expect(validWheel32.warnings).toEqual([]);

    for (const badSpec of ['150', '950', '700c']) {
      const badWheel = validateDocument({
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          name: 'Bad Wheel BSD',
          type: 'wheelset',
          interfaces: [{ role: 'wheel_bsd', spec: badSpec }],
        },
      });
      expect(badWheel.warnings.map((w) => w.code)).toContain('NON_CANONICAL_INTERFACE_SPEC');
    }

    const badClearance = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Bad Clearance Frame',
        clearances: [{ bsdMm: 950, position: 'rear', maxTireWidthMm: 50 }],
      },
    });
    expect(badClearance.valid).toBe(false);
    expect(badClearance.errors.map((e) => e.code)).toContain('INVALID_WHEEL_BSD');

    const badTireBsd = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Bad Tire BSD',
        type: 'tire',
        tire: { bsdMm: 150, widthMm: 35 },
      },
    });
    expect(badTireBsd.valid).toBe(false);
    expect(badTireBsd.errors.map((e) => e.code)).toContain('INVALID_TIRE_BSD');
  });

  it('validates withFrontDerailleurMm, Frame.drivetrain, strict interface metadata, and new tokens', () => {
    expect(isCanonicalInterfaceSpec('bottom_bracket', 'BBright-79')).toBe(true);
    expect(isCanonicalInterfaceSpec('bottom_bracket', 'T47A-79')).toBe(true);
    expect(isCanonicalInterfaceSpec('shift_actuation', 'shimano_di2_12')).toBe(true);

    const frontFdClearance = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Front Fork With Bad FD Clearance',
        type: 'fork',
        clearances: [
          { bsdMm: 622, position: 'front', maxTireWidthMm: 50, withFrontDerailleurMm: 45 },
        ],
      },
    });
    expect(frontFdClearance.valid).toBe(false);
    expect(frontFdClearance.errors.map((e) => e.code)).toContain('INVALID_FD_CLEARANCE');

    const rearFdClearanceTooWide = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Frame With Bad FD Clearance',
        clearances: [
          { bsdMm: 622, position: 'rear', maxTireWidthMm: 45, withFrontDerailleurMm: 48 },
        ],
      },
    });
    expect(rearFdClearanceTooWide.valid).toBe(false);
    expect(rearFdClearanceTooWide.errors.map((e) => e.code)).toContain('INVALID_FD_CLEARANCE');

    const validFdClearance = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Frame With Valid FD Clearance',
        clearances: [
          { bsdMm: 622, position: 'rear', maxTireWidthMm: 50, withFrontDerailleurMm: 45 },
        ],
        drivetrain: {
          frontDerailleurCompatible: true,
          maxChainring1xTeeth: 46,
          maxChainring2xTeeth: 52,
        },
      },
    });
    expect(validFdClearance.valid).toBe(true);
    expect(validFdClearance.warnings).toEqual([]);

    const conflictDrivetrainMount = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: '1x Frame With FD Mount',
        drivetrain: { frontDerailleurCompatible: false, maxChainring1xTeeth: 36 },
        interfaces: [{ role: 'front_derailleur_mount', spec: 'braze_on' }],
      },
    });
    expect(conflictDrivetrainMount.valid).toBe(false);
    expect(conflictDrivetrainMount.errors.map((e) => e.code)).toContain('INVALID_FRAME_DRIVETRAIN');

    const conflictDrivetrain2x = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: '1x Frame With 2x Limit',
        drivetrain: { frontDerailleurCompatible: false, maxChainring2xTeeth: 48 },
      },
    });
    expect(conflictDrivetrain2x.valid).toBe(false);
    expect(conflictDrivetrain2x.errors.map((e) => e.code)).toContain('INVALID_FRAME_DRIVETRAIN');

    const strictInterfaceWarnings = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Part With Strict Interface Issues',
        type: 'wheelset',
        interfaces: [
          { role: 'wheel_bsd', position: 'upper', spec: '622', params: { hookless: 'yes', bogusParam: 1 } },
          { role: 'wheel_bsd', position: 'front', spec: '622' },
          { role: 'wheel_bsd', position: 'front', spec: '622' },
          { role: 'freehub', position: 'rear', spec: 'XDR' },
        ],
      },
    });
    expect(strictInterfaceWarnings.valid).toBe(true);
    const codes = strictInterfaceWarnings.warnings.map((w) => w.code);
    expect(codes).toContain('INVALID_INTERFACE_POSITION');
    expect(codes).toContain('NON_CANONICAL_INTERFACE_PARAM');
    expect(codes).toContain('UNKNOWN_INTERFACE_PARAM');
    expect(codes).toContain('DUPLICATE_INTERFACE');

    // Layer 1 & Layer 2 checks for forkTravelRangeMm, maxForkAxleToCrownMm, chainlineRangeMm,
    // mechanicalShiftingCompatible, and rearDerailleur.maxFrontChainrings
    const validFrameLimits = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Valid Trail Frame',
        forkTravelRangeMm: { min: 130, max: 150 },
        maxForkAxleToCrownMm: 561,
        drivetrain: {
          frontDerailleurCompatible: false,
          maxChainring1xTeeth: 36,
          chainlineRangeMm: { min: 52, max: 55 },
          mechanicalShiftingCompatible: false,
        },
      },
    });
    expect(validFrameLimits.valid).toBe(true);
    expect(validFrameLimits.warnings).toEqual([]);

    const outlierFrameLimits = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Outlier Frame Limits',
        forkTravelRangeMm: { min: 0, max: 300 },
        maxForkAxleToCrownMm: 700,
        drivetrain: {
          chainlineRangeMm: { min: 25, max: 90 },
        },
      },
    });
    expect(outlierFrameLimits.valid).toBe(true);
    expect(outlierFrameLimits.warnings.filter((w) => w.code === 'OUTLIER_GEOMETRY')).toHaveLength(
      4,
    );

    const negativeForkTravel = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Negative Fork Travel',
        forkTravelRangeMm: { min: -10, max: 100 },
      },
    });
    expect(negativeForkTravel.valid).toBe(false);

    const validRd1xOnly = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: '1x Rear Derailleur',
        type: 'rear_derailleur',
        rearDerailleur: { supportedSpeeds: [12], maxCogTeeth: 52, maxFrontChainrings: 1 },
      },
    });
    expect(validRd1xOnly.valid).toBe(true);
    expect(validRd1xOnly.warnings).toEqual([]);
  });

  it('validates Build.items (.bikespec) cleanly and warns on cross-field duplicate refs', () => {
    const validBikespec = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'build',
      build: {
        name: 'Trail Build',
        frameId: 'openbikespec.org/frame/surly/karate-monkey/gen3/m',
        items: [
          {
            partId: 'openbikespec.org/part/maxxis/aspen-29x2-40-maxxspeed-120tpi-exo-tr',
            quantity: 1,
            note: 'Front',
            extensions: { demoApp: { psi: 21 } },
          },
          {
            partId: 'openbikespec.org/part/maxxis/aspen-29x2-40-maxxspeed-120tpi-exo-tr',
            quantity: 1,
            note: 'Rear',
            extensions: { demoApp: { psi: 24 } },
          },
        ],
      },
    });
    expect(validBikespec.valid).toBe(true);
    expect(validBikespec.errors).toEqual([]);
    expect(validBikespec.warnings).toEqual([]);

    const missingPartId = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'build',
      build: {
        name: 'Missing Part ID',
        items: [{ quantity: 1 }],
      },
    });
    expect(missingPartId.valid).toBe(false);
    expect(missingPartId.errors[0]?.layer).toBe(1);

    const zeroQuantity = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'build',
      build: {
        name: 'Zero Quantity',
        items: [{ partId: 'openbikespec.org/part/example/tire', quantity: 0 }],
      },
    });
    expect(zeroQuantity.valid).toBe(false);
    expect(zeroQuantity.errors[0]?.layer).toBe(1);

    const dupWarnings = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'build',
      build: {
        name: 'Duplicate Ref Build',
        forkId: 'urn:uuid:11111111-1111-4111-8111-111111111111',
        shockId: 'urn:uuid:22222222-2222-4222-8222-222222222222',
        items: [
          { partId: 'urn:uuid:11111111-1111-4111-8111-111111111111' },
          { partId: 'urn:uuid:33333333-3333-4333-8333-333333333333' },
        ],
        parts: [
          { id: 'urn:uuid:22222222-2222-4222-8222-222222222222', name: 'Shock Inline' },
          { id: 'urn:uuid:33333333-3333-4333-8333-333333333333', name: 'Inline Duplicate' },
        ],
      },
    });
    expect(dupWarnings.valid).toBe(true);
    expect(dupWarnings.warnings.map((w) => w.code)).toEqual([
      'DUPLICATE_BUILD_SUSPENSION_REF',
      'DUPLICATE_BUILD_SUSPENSION_REF',
      'DUPLICATE_BUILD_PART_REF',
    ]);

    const fixtures = validateFixtures(repoRoot);
    expect(
      fixtures.results.some((r) => r.rel.endsWith('karate-monkey-xt.bikespec') && r.passed),
    ).toBe(true);
  });

  it('allows quantity on Build.parts while rejecting quantity on standalone catalog parts', () => {
    const buildWithQuantity = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'build',
      build: {
        name: 'Inline Quantity Build',
        parts: [
          {
            id: 'urn:uuid:44444444-4444-4444-8444-444444444444',
            name: 'Bottle Cage',
            quantity: 2,
          },
        ],
      },
    });
    expect(buildWithQuantity.valid).toBe(true);
    expect(buildWithQuantity.errors).toEqual([]);
    expect(buildWithQuantity.warnings).toEqual([]);

    const partWithQuantity = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/bottle-cage',
          name: 'Bottle Cage',
          brand: 'Test',
          model: 'Bottle Cage',
          type: 'other',
          quantity: 2,
          sourceUrl: 'https://example.com/bottle-cage',
          asOf: '2026-12-19',
        },
      },
      'part',
    );
    expect(partWithQuantity.valid).toBe(false);
    expect(
      partWithQuantity.errors.some(
        (e) => e.code === 'CATALOG_UNKNOWN_PROPERTY' && e.path === '/part/quantity',
      ),
    ).toBe(true);
  });

  it('warns when a single-axle hub omits or conflicts on rotor_mount/spoke_holes position', () => {
    const missingPositions = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Unpositioned Front Hub',
        type: 'hub',
        interfaces: [
          { role: 'axle', position: 'front', spec: '15x110' },
          { role: 'rotor_mount', spec: 'centerlock' },
          { role: 'spoke_holes', spec: '32' },
        ],
      },
    });
    expect(missingPositions.valid).toBe(true);
    expect(missingPositions.warnings.map((w) => w.code)).toEqual([
      'SINGLE_AXLE_HUB_POSITION',
      'SINGLE_AXLE_HUB_POSITION',
    ]);

    const conflictingPosition = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Conflicting Front Hub',
        type: 'hub',
        interfaces: [
          { role: 'axle', position: 'front', spec: '15x110' },
          { role: 'rotor_mount', position: 'rear', spec: '6-bolt' },
          { role: 'spoke_holes', position: 'front', spec: '32' },
        ],
      },
    });
    expect(conflictingPosition.valid).toBe(true);
    expect(conflictingPosition.warnings.map((w) => w.code)).toEqual(['SINGLE_AXLE_HUB_POSITION']);

    const validPositioned = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Positioned Front Hub',
        type: 'hub',
        interfaces: [
          { role: 'axle', position: 'front', spec: '15x110' },
          { role: 'rotor_mount', position: 'front', spec: 'centerlock' },
          { role: 'spoke_holes', position: 'front', spec: '32' },
        ],
      },
    });
    expect(validPositioned.valid).toBe(true);
    expect(validPositioned.warnings).toEqual([]);

    const familyMissing = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part_family',
      partFamily: {
        base: {
          type: 'hub',
          interfaces: [
            { role: 'axle', position: 'rear', spec: '12x148' },
            { role: 'rotor_mount', spec: '6-bolt' },
          ],
        },
        variants: [
          {
            id: 'openbikespec.org/part/test/rear-32h',
            name: 'Rear Hub 32H',
            interfaces: [
              { role: 'freehub', spec: 'XD' },
              { role: 'spoke_holes', position: 'rear', spec: '32' },
            ],
          },
        ],
      },
    });
    expect(familyMissing.valid).toBe(true);
    expect(familyMissing.warnings.map((w) => w.code)).toEqual(['SINGLE_AXLE_HUB_POSITION']);
  });

  it('inlines BuildPart without allOf so strict schema derivation accepts quantity', () => {
    const schema = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'spec/v0.1/common.schema.json'), 'utf8'),
    );
    expect(schema.$defs.BuildPart.allOf).toBeUndefined();
    expect(schema.$defs.BuildPart.properties.quantity).toEqual({
      type: 'integer',
      minimum: 1,
    });
    const buildDoc = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'build',
      build: {
        name: 'Quantity Build Test',
        parts: [{ name: 'Inline Brake', type: 'brake', quantity: 2 }],
      },
    });
    expect(buildDoc.valid).toBe(true);
    expect(buildDoc.errors).toEqual([]);
  });

  it('warns on seatpost part interface params and rejects inverted frame seatpost insertion bounds', () => {
    const partWithSeatpostParams = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Param Seatpost',
        type: 'seatpost',
        interfaces: [
          {
            role: 'seatpost',
            spec: '31.6',
            params: {
              minInsertionMm: 100,
              maxInsertionMm: 260,
              dropperRouting: 'internal',
            },
          },
        ],
      },
    });
    expect(partWithSeatpostParams.valid).toBe(true);
    expect(partWithSeatpostParams.warnings.map((w) => w.code)).toEqual([
      'PART_SEATPOST_INTERFACE_PARAM',
      'PART_SEATPOST_INTERFACE_PARAM',
      'PART_SEATPOST_INTERFACE_PARAM',
    ]);

    const invertedFrameSeatpost = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Inverted Seatpost Frame',
        interfaces: [
          {
            role: 'seatpost',
            spec: '31.6',
            params: { minInsertionMm: 180, maxInsertionMm: 160 },
          },
        ],
      },
    });
    expect(invertedFrameSeatpost.valid).toBe(false);
    expect(invertedFrameSeatpost.errors.map((e) => e.code)).toContain(
      'INVALID_SEATPOST_DIMENSIONS',
    );
  });

  it('validates derailleur supportedSpeeds arrays, catalog cassette.speeds, and shifter.rearSpeeds scoping', () => {
    for (const part of [
      { name: 'Single RD', type: 'rear_derailleur', rearDerailleur: { supportedSpeeds: [11] } },
      { name: 'Multi RD', type: 'rear_derailleur', rearDerailleur: { supportedSpeeds: [10, 11] } },
      { name: 'Single FD', type: 'front_derailleur', frontDerailleur: { supportedSpeeds: [11] } },
      { name: 'Multi FD', type: 'front_derailleur', frontDerailleur: { supportedSpeeds: [10, 11] } },
    ]) {
      const res = validateDocument({ specVersion: SPEC_VERSION, kind: 'part', part });
      expect(res.valid, part.name).toBe(true);
      expect(res.errors, part.name).toEqual([]);
    }

    for (const badRd of [
      { name: 'Empty RD', type: 'rear_derailleur', rearDerailleur: { supportedSpeeds: [] } },
      { name: 'Dup RD', type: 'rear_derailleur', rearDerailleur: { supportedSpeeds: [11, 11] } },
      { name: 'Scalar RD', type: 'rear_derailleur', rearDerailleur: { supportedSpeeds: 11 } },
    ]) {
      const res = validateDocument({ specVersion: SPEC_VERSION, kind: 'part', part: badRd });
      expect(res.valid, badRd.name).toBe(false);
    }

    // Strict catalog rejects legacy scalar rearDerailleur.speeds
    const legacyRd = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/legacy-rd',
          name: 'Legacy RD',
          brand: 'Test',
          model: 'Legacy RD',
          type: 'rear_derailleur',
          rearDerailleur: { speeds: 12 },
          interfaces: [
            { role: 'derailleur_hanger', spec: 'standard' },
            { role: 'shift_actuation', position: 'rear', spec: 'shimano_mtb_12_mech' },
            { role: 'chain_profile', spec: 'shimano_hg_plus_12' },
            { role: 'cassette_indexing', spec: 'shimano_hg_plus' },
          ],
          sourceUrl: 'https://example.com/rd',
          asOf: '2026-12-31',
        },
      },
      'part',
    );
    expect(legacyRd.valid).toBe(false);
    expect(legacyRd.errors.map((e) => e.code)).toContain('CATALOG_UNKNOWN_PROPERTY');

    // Catalog cassettes must declare integer cassette.speeds
    const missingCasSpeeds = validateCatalogRecord(
      {
        specVersion: SPEC_VERSION,
        kind: 'part',
        part: {
          id: 'openbikespec.org/part/test/no-speeds-cas',
          name: 'No Speeds Cassette',
          brand: 'Test',
          model: 'No Speeds',
          type: 'cassette',
          interfaces: [
            { role: 'freehub', spec: 'HG' },
            { role: 'chain_profile', spec: 'standard_11' },
            { role: 'cassette_indexing', spec: 'shimano_linkglide' },
          ],
          sourceUrl: 'https://example.com/cas',
          asOf: '2026-12-31',
        },
      },
      'part',
    );
    expect(missingCasSpeeds.valid).toBe(false);
    expect(missingCasSpeeds.errors.map((e) => e.code)).toContain('CATALOG_MISSING_CASSETTE_SPEEDS');

    for (const shifterPart of [
      {
        name: 'Rear Shifter',
        type: 'shifter',
        shifter: { rearSpeeds: 10 },
        interfaces: [{ role: 'shift_actuation', position: 'rear', spec: 'shimano_linkglide_mech' }],
      },
      {
        name: 'Paired Shifter Kit',
        type: 'shifter',
        shifter: { rearSpeeds: 11 },
        interfaces: [
          { role: 'shift_actuation', position: 'front', spec: 'shimano_road_12_mech' },
          { role: 'shift_actuation', position: 'rear', spec: 'shimano_road_12_mech' },
        ],
      },
      {
        name: 'Unpositioned Shifter',
        type: 'shift_brake_lever',
        shifter: { rearSpeeds: 12 },
        interfaces: [{ role: 'shift_actuation', spec: 'shimano_road_12_mech' }],
      },
    ]) {
      const res = validateDocument({ specVersion: SPEC_VERSION, kind: 'part', part: shifterPart });
      expect(res.valid, shifterPart.name).toBe(true);
      expect(res.errors, shifterPart.name).toEqual([]);
    }

    const frontOnlyShifter = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: {
        name: 'Front-Only Shifter',
        type: 'shifter',
        shifter: { rearSpeeds: 10 },
        interfaces: [{ role: 'shift_actuation', position: 'front', spec: 'shimano_linkglide_mech' }],
      },
    });
    expect(frontOnlyShifter.valid).toBe(false);
    expect(frontOnlyShifter.errors.map((e) => e.code)).toContain('INVALID_SHIFTER_DIMENSIONS');

    const nonShifter = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'part',
      part: { name: 'Cassette With Shifter Field', type: 'cassette', shifter: { rearSpeeds: 11 } },
    });
    expect(nonShifter.valid).toBe(false);
    expect(nonShifter.errors.map((e) => e.code)).toContain('INVALID_SHIFTER_DIMENSIONS');
  });

  it('warns when a UDH frame redundantly declares standard derailleur_hanger', () => {
    const redundant = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'Redundant UDH Frame',
        interfaces: [
          { role: 'derailleur_hanger', spec: 'UDH' },
          { role: 'derailleur_hanger', spec: 'standard' },
        ],
      },
    });
    expect(redundant.valid).toBe(true);
    expect(redundant.warnings.map((w) => w.code)).toEqual(['REDUNDANT_UDH_STANDARD_HANGER']);

    const udhOnly = validateDocument({
      specVersion: SPEC_VERSION,
      kind: 'frame',
      frame: {
        name: 'UDH-Only Frame',
        interfaces: [{ role: 'derailleur_hanger', spec: 'UDH' }],
      },
    });
    expect(udhOnly.valid).toBe(true);
    expect(udhOnly.warnings).toEqual([]);
  });
});
