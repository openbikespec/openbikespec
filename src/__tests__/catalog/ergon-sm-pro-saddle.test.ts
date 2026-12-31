import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Ergon SM Pro Men Saddle PartFamily', () => {
  const sm = getPart('openbikespec.org/part/ergon/sm-pro-men-sm');
  const ml = getPart('openbikespec.org/part/ergon/sm-pro-men-ml');

  it('expands both S/M and M/L variants with verified SKUs, claimed weights, provenance, and omitted interfaces', () => {
    expect(sm.id).toBe('openbikespec.org/part/ergon/sm-pro-men-sm');
    expect(sm.name).toBe('Ergon SM Pro Men Saddle (S/M 144mm)');
    expect(sm.type).toBe('saddle');
    expect(sm.brand).toBe('Ergon');
    expect(sm.model).toBe('SM Pro Men');
    expect(sm.tags).toEqual(['mtb', 'trail', 'xc', 'marathon', 'touring']);
    expect(sm.sku).toBe('44001002');
    expect(sm.weightGrams).toBe(235);
    expect(sm.weightSource).toBe('claimed');
    expect(sm.maxSystemWeightKg).toBeUndefined();
    expect(sm.interfaces).toBeUndefined();
    expect(sm.specs).toContain('269mm length');
    expect(sm.specs).toContain('TiNox 7x7mm round rails');
    expect(sm.specs).toContain('Size S/M (9-12cm sit-bone width), 144mm width');
    expect(sm.notes).toContain('4260477067715');
    expect(sm.provenance?.originCountries).toEqual([]);
    expect(sm.sourceUrl).toBe('https://www.ergonbike.com/en/product-overview/saddles/sm-pro-men/44001002');
    expect(sm.asOf).toBe('2026-12-31');

    expect(ml.id).toBe('openbikespec.org/part/ergon/sm-pro-men-ml');
    expect(ml.name).toBe('Ergon SM Pro Men Saddle (M/L 160mm)');
    expect(ml.type).toBe('saddle');
    expect(ml.brand).toBe('Ergon');
    expect(ml.model).toBe('SM Pro Men');
    expect(ml.tags).toEqual(['mtb', 'trail', 'xc', 'marathon', 'touring']);
    expect(ml.sku).toBe('44001007');
    expect(ml.weightGrams).toBe(245);
    expect(ml.weightSource).toBe('claimed');
    expect(ml.maxSystemWeightKg).toBeUndefined();
    expect(ml.interfaces).toBeUndefined();
    expect(ml.specs).toContain('269mm length');
    expect(ml.specs).toContain('TiNox 7x7mm round rails');
    expect(ml.specs).toContain('Size M/L (12-16cm sit-bone width), 160mm width');
    expect(ml.notes).toContain('4260477067746');
    expect(ml.notes).toContain('156 mm');
    expect(ml.provenance?.originCountries).toEqual([]);
    expect(ml.sourceUrl).toBe('https://www.ergonbike.com/en/product-overview/saddles/sm-pro-men/44001007');
    expect(ml.asOf).toBe('2026-12-31');
  });

  it('evaluates standalone as honest unknown and cleanly joins valid trail and XC/bikepacking MTB builds', () => {
    for (const saddle of [sm, ml]) {
      const standalone = evaluateBuildCompatibility([saddle], undefined);
      expect(standalone.status).toBe('unknown');
      expect(standalone.checkedParts).toBe(0);
      expect(standalone.unknownParts).toBe(1);
      expect(standalone.mismatches).toEqual([]);
      expect(standalone.warnings).toEqual([]);
    }

    // Valid trail full-suspension build: Santa Cruz Tallboy CC v5 (L, Low) + Shimano XT M8100 + SM Pro Men S/M
    const tallboyL = getFrame('openbikespec.org/frame/santa-cruz/tallboy-cc/v5/l-low');
    const tallboyShock = tallboyL.stockShockId ? getPart(tallboyL.stockShockId) : undefined;
    const tallboyBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/ergon/ga3-small'),
        sm,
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
    expect(tallboyBuild.status).toBe('no_known_conflicts');
    expect(tallboyBuild.mismatches).toEqual([]);
    expect(tallboyBuild.warnings).toEqual([]);
    expect(tallboyBuild.unknownParts).toBe(2);

    // Valid bikepacking/trail hardtail build: Esker Hayduke LVS Ti (LG) + GX Transmission + SM Pro Men M/L
    const haydukeLg = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');
    const haydukeBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/ergon/ga3-large'),
        ml,
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
        getPart('openbikespec.org/part/wolf-tooth-components/remote-pro-22-2mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
      ],
      { frame: haydukeLg },
    );
    expect(haydukeBuild.status).toBe('no_known_conflicts');
    expect(haydukeBuild.mismatches).toEqual([]);
    expect(haydukeBuild.warnings).toEqual([]);
    expect(haydukeBuild.unknownParts).toBe(2);
  });

  it('catches seatpost, bottom bracket, and headset mismatches in builds with SM Pro Men saddles', () => {
    const tallboyL = getFrame('openbikespec.org/frame/santa-cruz/tallboy-cc/v5/l-low');
    const tallboyShock = tallboyL.stockShockId ? getPart(tallboyL.stockShockId) : undefined;
    const haydukeLg = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');

    // 27.2mm Thomson Elite mismatches 31.6mm Santa Cruz Tallboy CC v5 seat tube
    const wrongPostOnTallboy = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        sm,
      ],
      { frame: tallboyL, stockShock: tallboyShock },
    );
    expect(wrongPostOnTallboy.status).toBe('mismatch');
    expect(wrongPostOnTallboy.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // T47-85.5 bottom bracket mismatches BSA-73 Esker Hayduke LVS Ti shell
    const wrongBbOnHayduke = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'),
        ml,
      ],
      { frame: haydukeLg },
    );
    expect(wrongBbOnHayduke.status).toBe('mismatch');
    expect(wrongBbOnHayduke.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(
      true,
    );

    // IS42 upper headset mismatches IS41 upper head tube on Santa Cruz Tallboy CC v5
    const wrongHeadsetOnTallboy = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        sm,
      ],
      { frame: tallboyL, stockShock: tallboyShock },
    );
    expect(wrongHeadsetOnTallboy.status).toBe('mismatch');
    expect(wrongHeadsetOnTallboy.mismatches.some((m) => m.comparison.role === 'headset')).toBe(
      true,
    );
  });
});
