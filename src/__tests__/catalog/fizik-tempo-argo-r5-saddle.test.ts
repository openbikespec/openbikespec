import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Fizik Tempo Argo R5 Saddle PartFamily', () => {
  const expectedVariants = [
    {
      id: 'openbikespec.org/part/fizik/tempo-argo-r5-150mm',
      name: 'Fizik Tempo Argo R5 Saddle (150mm)',
      sku: '70D9S00A23A22',
      weightGrams: 241,
      expectedWidthSpec: '150mm width',
      expectedGtin: '8021890486561',
    },
    {
      id: 'openbikespec.org/part/fizik/tempo-argo-r5-160mm',
      name: 'Fizik Tempo Argo R5 Saddle (160mm)',
      sku: '70E0S00A23A22',
      weightGrams: 247,
      expectedWidthSpec: '160mm width',
      expectedGtin: '8021890486592',
    },
  ];

  it('expands both Tempo Argo R5 width variants with verified SKUs, weights, provenance, and omitted interfaces', () => {
    for (const expected of expectedVariants) {
      const part = getPart(expected.id);
      expect(part.id).toBe(expected.id);
      expect(part.name).toBe(expected.name);
      expect(part.type).toBe('saddle');
      expect(part.brand).toBe('Fizik');
      expect(part.model).toBe('Tempo Argo R5');
      expect(part.tags).toEqual(['road', 'endurance']);
      expect(part.sku).toBe(expected.sku);
      expect(part.weightGrams).toBe(expected.weightGrams);
      expect(part.weightSource).toBe('claimed');
      expect(part.maxSystemWeightKg).toBeUndefined();
      expect(part.interfaces).toBeUndefined();
      expect(part.specs).toContain('260mm length');
      expect(part.specs).toContain('45mm height at 75mm width');
      expect(part.specs).toContain('103mm length from nose at 75mm width');
      expect(part.specs).toContain('7x7mm round rails');
      expect(part.specs).toContain(expected.expectedWidthSpec);
      expect(part.notes).toContain(expected.expectedGtin);
      expect(part.provenance?.originCountries).toEqual([]);
      expect(part.sourceUrl).toBe(
        'https://www.fizik.com/en-us/products/saddles-tempo-argo-r5-black-targor5fa2',
      );
      expect(part.asOf).toBe('2026-12-31');
    }
  });

  it('evaluates standalone as honest unknown and cleanly joins valid endurance road builds', () => {
    const argo150 = getPart('openbikespec.org/part/fizik/tempo-argo-r5-150mm');
    const argo160 = getPart('openbikespec.org/part/fizik/tempo-argo-r5-160mm');

    for (const saddle of [argo150, argo160]) {
      const standalone = evaluateBuildCompatibility([saddle], undefined);
      expect(standalone.status).toBe('unknown');
      expect(standalone.checkedParts).toBe(0);
      expect(standalone.unknownParts).toBe(1);
      expect(standalone.mismatches).toEqual([]);
      expect(standalone.warnings).toEqual([]);
    }

    // Valid endurance road build 1: Cervélo Caledonia Gen2 (54) + 105 Di2 R7170 + Tempo Argo R5 150mm
    const caledonia54 = getFrame('openbikespec.org/frame/cervelo/caledonia/gen2/54');
    const caledoniaFork = caledonia54.stockForkId ? getPart(caledonia54.stockForkId) : undefined;
    const caledoniaBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/105-di2-r7170-2x12-11-34t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/wheels-manufacturing/bb-t47a-24mm'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c'),
        getPart('openbikespec.org/part/shimano/rt-cl700-160mm'),
        argo150,
      ],
      { frame: caledonia54, stockFork: caledoniaFork },
    );
    expect(caledoniaBuild.status).toBe('no_known_conflicts');
    expect(caledoniaBuild.mismatches).toEqual([]);
    expect(caledoniaBuild.warnings).toEqual([]);
    expect(caledoniaBuild.checkedParts).toBe(17);
    expect(caledoniaBuild.unknownParts).toBe(1);

    // Valid endurance road build 2: Trek Domane SL Gen 4 (56) + Ultegra Di2 R8170 + Tempo Argo R5 160mm
    const domane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const domaneFork = domane56.stockForkId ? getPart(domane56.stockForkId) : undefined;
    const domaneBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/ultegra-di2-r8170-2x12-11-34t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
        argo160,
      ],
      { frame: domane56, stockFork: domaneFork },
    );
    expect(domaneBuild.status).toBe('no_known_conflicts');
    expect(domaneBuild.mismatches).toEqual([]);
    expect(domaneBuild.warnings).toEqual([]);
    expect(domaneBuild.checkedParts).toBe(14);
    expect(domaneBuild.unknownParts).toBe(1);
  });

  it('catches seatpost, bottom bracket, and hanger mismatches in builds with Tempo Argo R5 saddles', () => {
    const caledonia54 = getFrame('openbikespec.org/frame/cervelo/caledonia/gen2/54');
    const caledoniaFork = caledonia54.stockForkId ? getPart(caledonia54.stockForkId) : undefined;
    const domane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const domaneFork = domane56.stockForkId ? getPart(domane56.stockForkId) : undefined;

    // 31.6mm seatpost mismatches 27.2mm Cervélo Caledonia seat tube
    const wrongPostOnCaledonia = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/fizik/tempo-argo-r5-150mm'),
      ],
      { frame: caledonia54, stockFork: caledoniaFork },
    );
    expect(wrongPostOnCaledonia.status).toBe('mismatch');
    expect(wrongPostOnCaledonia.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(
      true,
    );

    // BSA-68 bottom bracket mismatches T47A-79 Cervélo Caledonia shell
    const wrongBbOnCaledonia = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/sm-bbr60-bsa'),
        getPart('openbikespec.org/part/fizik/tempo-argo-r5-160mm'),
      ],
      { frame: caledonia54, stockFork: caledoniaFork },
    );
    expect(wrongBbOnCaledonia.status).toBe('mismatch');
    expect(wrongBbOnCaledonia.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(
      true,
    );

    // UDH-only Full Mount rear derailleur mismatches Trek Domane SL Gen 4 standard hanger
    const wrongRdOnDomane = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/rd-frc-1e-e1'),
        getPart('openbikespec.org/part/fizik/tempo-argo-r5-160mm'),
      ],
      { frame: domane56, stockFork: domaneFork },
    );
    expect(wrongRdOnDomane.status).toBe('mismatch');
    expect(wrongRdOnDomane.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(
      true,
    );
  });
});
