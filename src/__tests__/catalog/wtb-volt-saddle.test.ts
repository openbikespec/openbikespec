import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('WTB Volt Saddle PartFamily', () => {
  const expectedVariants = [
    {
      id: 'openbikespec.org/part/wtb/volt-narrow-steel',
      name: 'WTB Volt Saddle (Narrow 135mm, Steel)',
      sku: 'W065-0584',
      weightGrams: 292,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-narrow-cromoly',
      name: 'WTB Volt Saddle (Narrow 135mm, Cromoly)',
      sku: 'W065-0583',
      weightGrams: 290,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-narrow-titanium',
      name: 'WTB Volt Saddle (Narrow 135mm, Titanium)',
      sku: 'W065-0582',
      weightGrams: 208,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-narrow-carbon',
      name: 'WTB Volt Saddle (Narrow 135mm, Carbon)',
      sku: 'W065-0581',
      weightGrams: 165,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-medium-steel',
      name: 'WTB Volt Saddle (Medium 142mm, Steel)',
      sku: 'W065-0587',
      weightGrams: 315,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-medium-cromoly',
      name: 'WTB Volt Saddle (Medium 142mm, Cromoly)',
      sku: 'W065-0586',
      weightGrams: 310,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-medium-titanium',
      name: 'WTB Volt Saddle (Medium 142mm, Titanium)',
      sku: 'W065-0585',
      weightGrams: 225,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-medium-fusion-form-stainless',
      name: 'WTB Volt Saddle (Medium 142mm, Fusion Form, Stainless)',
      sku: 'W065-0672',
      weightGrams: 270,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-medium-fusion-form-titanium',
      name: 'WTB Volt Saddle (Medium 142mm, Fusion Form, Titanium)',
      sku: 'W065-0671',
      weightGrams: 225,
      supersedes: 'openbikespec.org/part/wtb/volt-medium-titanium',
    },
    {
      id: 'openbikespec.org/part/wtb/volt-medium-fusion-form-carbon',
      name: 'WTB Volt Saddle (Medium 142mm, Fusion Form, Carbon)',
      sku: 'W065-0670',
      weightGrams: 174,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-wide-steel',
      name: 'WTB Volt Saddle (Wide 150mm, Steel)',
      sku: 'W065-0590',
      weightGrams: 320,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-wide-cromoly',
      name: 'WTB Volt Saddle (Wide 150mm, Cromoly)',
      sku: 'W065-0589',
      weightGrams: 315,
    },
    {
      id: 'openbikespec.org/part/wtb/volt-wide-titanium',
      name: 'WTB Volt Saddle (Wide 150mm, Titanium)',
      sku: 'W065-0588',
      weightGrams: 230,
    },
  ];

  it('expands all 13 WTB Volt variants with verified SKUs, claimed weights, provenance, and omitted interfaces', () => {
    for (const expected of expectedVariants) {
      const part = getPart(expected.id);
      expect(part.id).toBe(expected.id);
      expect(part.name).toBe(expected.name);
      expect(part.type).toBe('saddle');
      expect(part.brand).toBe('WTB');
      expect(part.model).toBe('Volt');
      expect(part.tags).toEqual(['gravel', 'cross-country', 'trail', 'enduro', 'bikepacking']);
      expect(part.sku).toBe(expected.sku);
      expect(part.weightGrams).toBe(expected.weightGrams);
      expect(part.weightSource).toBe('claimed');
      expect(part.interfaces).toBeUndefined();
      expect(part.provenance?.originCountries).toEqual([]);
      expect(part.sourceUrl).toBe('https://www.wtb.com/products/volt');
      expect(part.asOf).toBe('2026-12-31');
      if (expected.supersedes) {
        expect(part.supersedes).toBe(expected.supersedes);
      }
    }
  });

  it('evaluates as honest unknown standalone and no_known_conflicts inside valid bikepacking, ATB, and trail builds', () => {
    const narrowCromoly = getPart('openbikespec.org/part/wtb/volt-narrow-cromoly');
    const mediumFusionCarbon = getPart('openbikespec.org/part/wtb/volt-medium-fusion-form-carbon');
    const wideTitanium = getPart('openbikespec.org/part/wtb/volt-wide-titanium');

    for (const saddle of [narrowCromoly, mediumFusionCarbon, wideTitanium]) {
      const standalone = evaluateBuildCompatibility([saddle], undefined);
      expect(standalone.status).toBe('unknown');
      expect(standalone.checkedParts).toBe(0);
      expect(standalone.unknownParts).toBe(1);
      expect(standalone.mismatches).toEqual([]);
      expect(standalone.warnings).toEqual([]);
    }

    // Valid gravel/bikepacking build: Salsa Cutthroat C 56 (27.2mm seatpost) + WTB Volt Medium Fusion Form Carbon
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    const cutthroatBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/sram/fc-gx-d1-32t-170mm'),
        getPart('openbikespec.org/part/sram/rd-gx-e-b1'),
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-ttyp-gx-a1'),
        getPart('openbikespec.org/part/sram/ed-riv-d1'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
        mediumFusionCarbon,
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(cutthroatBuild.status).toBe('no_known_conflicts');
    expect(cutthroatBuild.mismatches).toEqual([]);
    expect(cutthroatBuild.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);
    expect(cutthroatBuild.checkedParts).toBe(13);
    expect(cutthroatBuild.unknownParts).toBe(1);

    // Valid rigid ATB / XC build: Sklar PBJ Large (31.6mm dropper) + WTB Volt Narrow Cromoly
    const pbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
    const pbjFork = getPart('openbikespec.org/part/sklar/pbj-fork');
    const pbjBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sklar/sklar-headset'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/sklar/pbj-handlebar'),
        getPart('openbikespec.org/part/esi-grips/chunky'),
        narrowCromoly,
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/sram/fc-gx-1-c1-32t-170mm'),
        getPart('openbikespec.org/part/sram/ec-axs-pod-b1'),
        getPart('openbikespec.org/part/sram/rd-gx-1e-a1'),
        getPart('openbikespec.org/part/sram/cs-xg-1275-c1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-eagl-gx-a1'),
        getPart('openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
        getPart('openbikespec.org/part/sram/db-db8-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-centerlock'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm'),
      ],
      { frame: pbjLarge, stockFork: pbjFork },
    );
    expect(pbjBuild.status).toBe('no_known_conflicts');
    expect(pbjBuild.mismatches).toEqual([]);
    expect(pbjBuild.warnings).toEqual([]);
    expect(pbjBuild.checkedParts).toBe(14);
    expect(pbjBuild.unknownParts).toBe(2);

    // Valid trail/enduro hardtail build: Chromag Rootdown Series VI Large + WTB Volt Wide Titanium
    const rootdownL = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/l');
    const rootdownBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/esi-grips/chunky'),
        wideTitanium,
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
        getPart('openbikespec.org/part/wolf-tooth-components/remote-pro-22-2mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: rootdownL },
    );
    expect(rootdownBuild.status).toBe('no_known_conflicts');
    expect(rootdownBuild.mismatches).toEqual([]);
    expect(rootdownBuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(rootdownBuild.unknownParts).toBe(2);
  });

  it('catches seatpost diameter and bottom bracket mismatches when WTB Volt saddles are included', () => {
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    const stargazerM = getFrame('openbikespec.org/frame/tumbleweed/stargazer/gen2/m');
    const stargazerFork = stargazerM.stockForkId ? getPart(stargazerM.stockForkId) : undefined;
    const pbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
    const pbjFork = getPart('openbikespec.org/part/sklar/pbj-fork');

    // 31.6mm dropper mismatches 27.2mm Salsa Cutthroat C seat tube
    const wrongPostOnCutthroat = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/wtb/volt-medium-fusion-form-carbon'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(wrongPostOnCutthroat.status).toBe('mismatch');
    expect(wrongPostOnCutthroat.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(
      true,
    );

    // 27.2mm Thomson Elite mismatches 31.6mm Tumbleweed Stargazer seat tube
    const wrongPostOnStargazer = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/wtb/volt-wide-steel'),
      ],
      { frame: stargazerM, stockFork: stargazerFork },
    );
    expect(wrongPostOnStargazer.status).toBe('mismatch');
    expect(wrongPostOnStargazer.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(
      true,
    );

    // T47 bottom bracket mismatches BSA-73 Sklar PBJ shell
    const wrongBbOnPbj = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'),
        getPart('openbikespec.org/part/wtb/volt-narrow-carbon'),
      ],
      { frame: pbjLarge, stockFork: pbjFork },
    );
    expect(wrongBbOnPbj.status).toBe('mismatch');
    expect(wrongBbOnPbj.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);
  });
});
