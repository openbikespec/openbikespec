import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Specialized S-Works Power Saddle PartFamily', () => {
  const expectedVariants = [
    {
      id: 'openbikespec.org/part/specialized/s-works-power-130mm',
      name: 'Specialized S-Works Power Saddle (130mm)',
      sku: '27121-1700',
      weightGrams: 157,
      expectedWidthSpec: '130mm width',
      expectedUpc: '888818736706',
    },
    {
      id: 'openbikespec.org/part/specialized/s-works-power-143mm',
      name: 'Specialized S-Works Power Saddle (143mm)',
      sku: '27116-1703',
      weightGrams: 159,
      expectedWidthSpec: '143mm width',
      expectedUpc: '888818012626',
    },
    {
      id: 'openbikespec.org/part/specialized/s-works-power-155mm',
      name: 'Specialized S-Works Power Saddle (155mm)',
      sku: '27116-1705',
      weightGrams: 161,
      expectedWidthSpec: '155mm width',
      expectedUpc: '888818012640',
    },
  ];

  it('expands all 3 width variants with verified SKUs, claimed weights, provenance, and omitted interfaces', () => {
    for (const expected of expectedVariants) {
      const part = getPart(expected.id);
      expect(part.id).toBe(expected.id);
      expect(part.name).toBe(expected.name);
      expect(part.type).toBe('saddle');
      expect(part.brand).toBe('Specialized');
      expect(part.model).toBe('S-Works Power');
      expect(part.tags).toEqual(['road', 'gravel', 'mtb', 'swat']);
      expect(part.sku).toBe(expected.sku);
      expect(part.weightGrams).toBe(expected.weightGrams);
      expect(part.weightSource).toBe('claimed');
      expect(part.maxSystemWeightKg).toBeUndefined();
      expect(part.interfaces).toBeUndefined();
      expect(part.specs).toContain('7x9mm FACT carbon rails');
      expect(part.specs).toContain('SWAT-compatible mounts molded into the saddle base');
      expect(part.specs).toContain(expected.expectedWidthSpec);
      expect(part.notes).toContain(expected.expectedUpc);
      expect(part.notes).toContain('240 lb (109 kg)');
      expect(part.notes).toContain('80 in-lbf (9.0 N*m)');
      expect(part.provenance?.originCountries).toEqual([]);
      expect(part.sourceUrl).toBe('https://www.specialized.com/us/en/s-works-power/p/156019');
      expect(part.asOf).toBe('2026-12-31');
    }
  });

  it('evaluates standalone as honest unknown and cleanly joins valid road and gravel builds', () => {
    const power130 = getPart('openbikespec.org/part/specialized/s-works-power-130mm');
    const power143 = getPart('openbikespec.org/part/specialized/s-works-power-143mm');
    const power155 = getPart('openbikespec.org/part/specialized/s-works-power-155mm');

    for (const saddle of [power130, power143, power155]) {
      const standalone = evaluateBuildCompatibility([saddle], undefined);
      expect(standalone.status).toBe('unknown');
      expect(standalone.checkedParts).toBe(0);
      expect(standalone.unknownParts).toBe(1);
      expect(standalone.mismatches).toEqual([]);
      expect(standalone.warnings).toEqual([]);
    }

    // Valid road build: Cervélo Caledonia Gen2 (54) + Force AXS 2x12 + S-Works Power 130mm
    const caledonia54 = getFrame('openbikespec.org/frame/cervelo/caledonia/gen2/54');
    const caledoniaFork = caledonia54.stockForkId ? getPart(caledonia54.stockForkId) : undefined;
    const roadBuild = evaluateBuildCompatibility(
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
        power130,
      ],
      { frame: caledonia54, stockFork: caledoniaFork },
    );
    expect(roadBuild.status).toBe('no_known_conflicts');
    expect(roadBuild.mismatches).toEqual([]);
    expect(roadBuild.warnings).toEqual([]);
    expect(roadBuild.checkedParts).toBe(14);
    expect(roadBuild.unknownParts).toBe(2);

    // Valid gravel build: Specialized S-Works Crux (54) + Rival XPLR AXS 1x12 + S-Works Power 143mm
    const crux54 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/54');
    const cruxFork = crux54.stockForkId ? getPart(crux54.stockForkId) : undefined;
    const gravelBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/continental/terra-speed-protection-700x40c'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        power143,
      ],
      { frame: crux54, stockFork: cruxFork },
    );
    expect(gravelBuild.status).toBe('no_known_conflicts');
    expect(gravelBuild.mismatches).toEqual([]);
    expect(gravelBuild.warnings).toEqual([]);
    expect(gravelBuild.unknownParts).toBe(1);

    // Valid road build 2: Trek Domane SL Gen 4 (56) + Ultegra Di2 R8170 + S-Works Power 155mm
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
        power155,
      ],
      { frame: domane56, stockFork: domaneFork },
    );
    expect(domaneBuild.status).toBe('no_known_conflicts');
    expect(domaneBuild.mismatches).toEqual([]);
    expect(domaneBuild.warnings).toEqual([]);
    expect(domaneBuild.checkedParts).toBe(14);
    expect(domaneBuild.unknownParts).toBe(2);
  });

  it('catches seatpost, bottom bracket, and axle mismatches in builds with S-Works Power saddles', () => {
    const crux54 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/54');
    const cruxFork = crux54.stockForkId ? getPart(crux54.stockForkId) : undefined;

    // 31.6mm dropper mismatches 27.2mm Specialized S-Works Crux seat tube
    const wrongPostOnCrux = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/specialized/s-works-power-130mm'),
      ],
      { frame: crux54, stockFork: cruxFork },
    );
    expect(wrongPostOnCrux.status).toBe('mismatch');
    expect(wrongPostOnCrux.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // T47-85.5 bottom bracket mismatches BSA-68 Specialized S-Works Crux shell
    const wrongBbOnCrux = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'),
        getPart('openbikespec.org/part/specialized/s-works-power-143mm'),
      ],
      { frame: crux54, stockFork: cruxFork },
    );
    expect(wrongBbOnCrux.status).toBe('mismatch');
    expect(wrongBbOnCrux.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // 12x148 Boost wheelset mismatches 12x142 Specialized S-Works Crux rear dropout
    const wrongAxleOnCrux = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/specialized/s-works-power-155mm'),
      ],
      { frame: crux54, stockFork: cruxFork },
    );
    expect(wrongAxleOnCrux.status).toBe('mismatch');
    expect(wrongAxleOnCrux.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);
  });
});
