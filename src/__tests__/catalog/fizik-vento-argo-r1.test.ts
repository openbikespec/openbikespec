import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Fizik Vento Argo R1 Saddle PartFamily', () => {
  const expectedVariants = [
    {
      id: 'openbikespec.org/part/fizik/vento-argo-r1-140mm',
      name: 'Fizik Vento Argo R1 Saddle (140mm)',
      sku: '70D7S00A03A23',
      weightGrams: 179,
      expectedWidthSpec: '140mm width',
      expectedGtin: '8021890486486',
    },
    {
      id: 'openbikespec.org/part/fizik/vento-argo-r1-150mm',
      name: 'Fizik Vento Argo R1 Saddle (150mm)',
      sku: '70D8S00A03A23',
      weightGrams: 186,
      expectedWidthSpec: '150mm width',
      expectedGtin: '8021890486516',
    },
  ];

  it('expands both Vento Argo R1 width variants with verified SKUs, weights, provenance, and omitted interfaces', () => {
    for (const expected of expectedVariants) {
      const part = getPart(expected.id);
      expect(part.id).toBe(expected.id);
      expect(part.name).toBe(expected.name);
      expect(part.type).toBe('saddle');
      expect(part.brand).toBe('Fizik');
      expect(part.model).toBe('Vento Argo R1');
      expect(part.tags).toEqual(['road', 'racing']);
      expect(part.sku).toBe(expected.sku);
      expect(part.weightGrams).toBe(expected.weightGrams);
      expect(part.weightSource).toBe('claimed');
      expect(part.maxSystemWeightKg).toBeUndefined();
      expect(part.interfaces).toBeUndefined();
      expect(part.specs).toContain('41mm height at 75mm width');
      expect(part.specs).toContain('114mm length from nose at 75mm width');
      expect(part.specs).toContain('7x9mm oval carbon rails');
      expect(part.specs).not.toContain('42 +/- 1mm');
      expect(part.specs).toContain(expected.expectedWidthSpec);
      expect(part.notes).toContain(expected.expectedGtin);
      expect(part.notes).toContain('120 kg max rider/supported weight');
      expect(part.notes).toContain('Product Info FAQ states 18 Nm max');
      expect(part.notes).toContain('Tighten the clamp to a torque of 18Nm');
      expect(part.notes).toContain('12 N/m max for carbon rails');
      expect(part.notes).toContain('saddles-vento-argo-r1-adaptive-black-vargor1aa0');
      expect(part.provenance?.originCountries).toEqual([]);
      expect(part.sourceUrl).toBe(
        'https://www.fizik.com/en-us/products/saddles-vento-argo-r1-black-vargor1fa0',
      );
      expect(part.asOf).toBe('2026-12-31');
    }
  });

  it('evaluates standalone as honest unknown and cleanly joins valid road racing builds', () => {
    const argo140 = getPart('openbikespec.org/part/fizik/vento-argo-r1-140mm');
    const argo150 = getPart('openbikespec.org/part/fizik/vento-argo-r1-150mm');

    for (const saddle of [argo140, argo150]) {
      const standalone = evaluateBuildCompatibility([saddle], undefined);
      expect(standalone.status).toBe('unknown');
      expect(standalone.checkedParts).toBe(0);
      expect(standalone.unknownParts).toBe(1);
      expect(standalone.mismatches).toEqual([]);
      expect(standalone.warnings).toEqual([]);
    }

    // Valid road build 1: Cervélo Caledonia Gen2 (54) + Force AXS 2x12 + Vento Argo R1 140mm
    const caledonia54 = getFrame('openbikespec.org/frame/cervelo/caledonia/gen2/54');
    const caledoniaFork = caledonia54.stockForkId ? getPart(caledonia54.stockForkId) : undefined;
    const caledoniaBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-axs-2x12-10-33t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-t47a-79'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-rs-700x28c'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/shimano/pd-r7000'),
        argo140,
      ],
      { frame: caledonia54, stockFork: caledoniaFork },
    );
    expect(caledoniaBuild.status).toBe('no_known_conflicts');
    expect(caledoniaBuild.mismatches).toEqual([]);
    expect(caledoniaBuild.warnings).toEqual([]);
    expect(caledoniaBuild.checkedParts).toBe(14);
    // Zero-interface pedals and saddle account for unknownParts: 2.
    expect(caledoniaBuild.unknownParts).toBe(2);

    // Valid road build 2: Trek Domane SL Gen 4 (56) + Ultegra Di2 R8170 + Vento Argo R1 150mm
    const domane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const domaneFork = domane56.stockForkId ? getPart(domane56.stockForkId) : undefined;
    const domaneBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/ultegra-di2-r8170-2x12-11-34t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-rs-700x30c'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
        getPart('openbikespec.org/part/shimano/pd-r7000'),
        argo150,
      ],
      { frame: domane56, stockFork: domaneFork },
    );
    expect(domaneBuild.status).toBe('no_known_conflicts');
    expect(domaneBuild.mismatches).toEqual([]);
    expect(domaneBuild.warnings).toEqual([]);
    expect(domaneBuild.checkedParts).toBe(14);
    expect(domaneBuild.unknownParts).toBe(2);
  });

  it('catches drivetrain, bottom bracket, seatpost, and tire clearance mismatches in builds with Vento Argo R1 saddles', () => {
    const soloist54 = getFrame('openbikespec.org/frame/cervelo/soloist/2027/54');
    const enduraceM = getFrame('openbikespec.org/frame/canyon/endurace-cf/r129/m');
    const enduraceFork = enduraceM.stockForkId ? getPart(enduraceM.stockForkId) : undefined;

    // Mechanical Shimano 105 R7100 shifting mismatches electronic-only Cervélo Soloist
    const mechOnSoloist = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/st-r7120-r'),
        getPart('openbikespec.org/part/fizik/vento-argo-r1-140mm'),
      ],
      { frame: soloist54 },
    );
    expect(mechOnSoloist.status).toBe('mismatch');
    expect(
      mechOnSoloist.mismatches.some((m) => m.comparison.key === 'drivetrain::mechanical_shifting'),
    ).toBe(true);

    // BSA-68 bottom bracket mismatches T47A-79 Cervélo Soloist shell
    const wrongBbOnSoloist = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/sm-bbr60-bsa'),
        getPart('openbikespec.org/part/fizik/vento-argo-r1-140mm'),
      ],
      { frame: soloist54 },
    );
    expect(wrongBbOnSoloist.status).toBe('mismatch');
    expect(wrongBbOnSoloist.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(
      true,
    );

    // 31.6mm seatpost mismatches 27.2mm Canyon Endurace CF seat tube
    const wrongPostOnEndurace = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/fizik/vento-argo-r1-150mm'),
      ],
      { frame: enduraceM, stockFork: enduraceFork },
    );
    expect(wrongPostOnEndurace.status).toBe('mismatch');
    expect(wrongPostOnEndurace.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // 700x40c gravel tire exceeds 36mm max rear tire clearance on Cervélo Soloist
    const oversizedTireOnSoloist = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/pirelli/cinturato-gravel-h-high-performance-700x40c'),
        getPart('openbikespec.org/part/fizik/vento-argo-r1-140mm'),
      ],
      { frame: soloist54 },
    );
    expect(oversizedTireOnSoloist.status).toBe('mismatch');
    expect(
      oversizedTireOnSoloist.mismatches.some((m) => m.comparison.role === 'tire_clearance'),
    ).toBe(true);
  });
});
