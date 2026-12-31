import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Specialized Power Comp Saddle PartFamily', () => {
  const expectedVariants = [
    {
      id: 'openbikespec.org/part/specialized/power-comp-143mm',
      name: 'Specialized Power Comp Saddle (143mm)',
      sku: '27116-1803',
      weightGrams: 242,
      expectedWidthSpec: '143mm width',
      expectedUpc: '888818016594',
      expectedSkuCode: '781186',
    },
    {
      id: 'openbikespec.org/part/specialized/power-comp-155mm',
      name: 'Specialized Power Comp Saddle (155mm)',
      sku: '27116-1805',
      weightGrams: 249,
      expectedWidthSpec: '155mm width',
      expectedUpc: '888818016464',
      expectedSkuCode: '781185',
    },
    {
      id: 'openbikespec.org/part/specialized/power-comp-168mm',
      name: 'Specialized Power Comp Saddle (168mm)',
      sku: '27116-1808',
      weightGrams: 256,
      expectedWidthSpec: '168mm width',
      expectedUpc: '888818016471',
      expectedSkuCode: '781184',
    },
  ];

  it('expands all 3 width variants with verified SKUs, claimed weights, provenance, and omitted interfaces', () => {
    for (const expected of expectedVariants) {
      const part = getPart(expected.id);
      expect(part.id).toBe(expected.id);
      expect(part.name).toBe(expected.name);
      expect(part.type).toBe('saddle');
      expect(part.brand).toBe('Specialized');
      expect(part.model).toBe('Power Comp');
      expect(part.tags).toEqual(['road', 'gravel', 'mtb', 'swat']);
      expect(part.sku).toBe(expected.sku);
      expect(part.weightGrams).toBe(expected.weightGrams);
      expect(part.weightSource).toBe('claimed');
      expect(part.maxSystemWeightKg).toBeUndefined();
      expect(part.interfaces).toBeUndefined();
      expect(part.specs).toContain('extra wide and elongated Body Geometry channel');
      expect(part.specs).toContain('hollow Cr-Mo rails');
      expect(part.specs).toContain('SWAT-compatible mounts molded into the saddle base');
      expect(part.specs).toContain(expected.expectedWidthSpec);
      expect(part.notes).toContain(expected.expectedUpc);
      expect(part.notes).toContain(expected.expectedSkuCode);
      expect(part.provenance?.originCountries).toEqual([]);
      expect(part.sourceUrl).toBe('https://www.specialized.com/us/en/power-comp/p/155836');
      expect(part.asOf).toBe('2026-12-31');
    }
  });

  it('evaluates standalone as honest unknown and cleanly joins valid road, gravel, and MTB builds', () => {
    const power143 = getPart('openbikespec.org/part/specialized/power-comp-143mm');
    const power155 = getPart('openbikespec.org/part/specialized/power-comp-155mm');
    const power168 = getPart('openbikespec.org/part/specialized/power-comp-168mm');

    for (const saddle of [power143, power155, power168]) {
      const standalone = evaluateBuildCompatibility([saddle], undefined);
      expect(standalone.status).toBe('unknown');
      expect(standalone.checkedParts).toBe(0);
      expect(standalone.unknownParts).toBe(1);
      expect(standalone.mismatches).toEqual([]);
      expect(standalone.warnings).toEqual([]);
    }

    // Valid road build: Cervélo Caledonia Gen2 (54) + 105 Di2 R7170 + Power Comp 143mm
    const caledonia54 = getFrame('openbikespec.org/frame/cervelo/caledonia/gen2/54');
    const caledoniaFork = caledonia54.stockForkId ? getPart(caledonia54.stockForkId) : undefined;
    const roadBuild = evaluateBuildCompatibility(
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
        power143,
      ],
      { frame: caledonia54, stockFork: caledoniaFork },
    );
    expect(roadBuild.status).toBe('no_known_conflicts');
    expect(roadBuild.mismatches).toEqual([]);
    expect(roadBuild.warnings).toEqual([]);
    expect(roadBuild.checkedParts).toBe(17);
    expect(roadBuild.unknownParts).toBe(1);

    // Valid gravel build: Specialized S-Works Crux (54) + Rival XPLR AXS 1x12 + Power Comp 155mm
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
        power155,
      ],
      { frame: crux54, stockFork: cruxFork },
    );
    expect(gravelBuild.status).toBe('no_known_conflicts');
    expect(gravelBuild.mismatches).toEqual([]);
    expect(gravelBuild.warnings).toEqual([]);
    expect(gravelBuild.unknownParts).toBe(1);

    // Valid trail MTB build: Santa Cruz Tallboy CC v5 (L, Low) + Shimano XT M8100 + Power Comp 168mm
    const tallboyL = getFrame('openbikespec.org/frame/santa-cruz/tallboy-cc/v5/l-low');
    const tallboyShock = tallboyL.stockShockId ? getPart(tallboyL.stockShockId) : undefined;
    const mtbBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/ergon/ga3-small'),
        power168,
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/wolf-tooth-components/remote-pro-22-2mm'),
        ...getBundleParts('openbikespec.org/bundle/shimano/deore-xt-m8100-1x12-10-51t'),
        getPart('openbikespec.org/part/shimano/bl-m8100'),
        getPart('openbikespec.org/part/shimano/br-m8120'),
        getPart('openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-micro-spline'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
        getPart('openbikespec.org/part/vittoria/syerra-trail-29x2-4'),
      ],
      { frame: tallboyL, stockShock: tallboyShock },
    );
    expect(mtbBuild.status).toBe('no_known_conflicts');
    expect(mtbBuild.mismatches).toEqual([]);
    expect(mtbBuild.warnings).toEqual([]);
    expect(mtbBuild.unknownParts).toBe(2);
  });

  it('catches seatpost, bottom bracket, and axle mismatches in builds with Power Comp saddles', () => {
    const crux54 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/54');
    const cruxFork = crux54.stockForkId ? getPart(crux54.stockForkId) : undefined;

    // 31.6mm dropper mismatches 27.2mm Specialized S-Works Crux seat tube
    const wrongPostOnCrux = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/specialized/power-comp-143mm'),
      ],
      { frame: crux54, stockFork: cruxFork },
    );
    expect(wrongPostOnCrux.status).toBe('mismatch');
    expect(wrongPostOnCrux.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // T47-85.5 bottom bracket mismatches BSA-68 Specialized S-Works Crux shell
    const wrongBbOnCrux = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'),
        getPart('openbikespec.org/part/specialized/power-comp-155mm'),
      ],
      { frame: crux54, stockFork: cruxFork },
    );
    expect(wrongBbOnCrux.status).toBe('mismatch');
    expect(wrongBbOnCrux.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // 12x148 Boost wheelset mismatches 12x142 Specialized S-Works Crux rear dropout
    const wrongAxleOnCrux = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/specialized/power-comp-168mm'),
      ],
      { frame: crux54, stockFork: cruxFork },
    );
    expect(wrongAxleOnCrux.status).toBe('mismatch');
    expect(wrongAxleOnCrux.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);
  });
});
