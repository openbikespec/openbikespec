import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('ODI Elite Pro v2.1 Lock-On Grips (130mm)', () => {
  const odiElitePro = getPart('openbikespec.org/part/odi/elite-pro-lock-on-grips-130mm');

  it('publishes verified 130mm lock-on grip specs, US origin, null weight, and omitted interfaces', () => {
    expect(odiElitePro.id).toBe('openbikespec.org/part/odi/elite-pro-lock-on-grips-130mm');
    expect(odiElitePro.name).toBe('ODI Elite Pro v2.1 Lock-On Grips (130mm)');
    expect(odiElitePro.type).toBe('grip');
    expect(odiElitePro.brand).toBe('ODI');
    expect(odiElitePro.model).toBe('Elite Pro Lock-On Grips');
    expect(odiElitePro.tags).toEqual(['mtb', 'lock-on']);
    expect(odiElitePro.sku).toBeUndefined();
    expect(odiElitePro.weightGrams).toBeNull();
    expect(odiElitePro.weightSource).toBeUndefined();
    expect(odiElitePro.interfaces).toBeUndefined();
    expect(odiElitePro.provenance?.originCountries).toEqual(['US']);
    expect(odiElitePro.sourceUrl).toBe('https://www.odigrips.com/products/elitelock-ongrips-2622');
    expect(odiElitePro.asOf).toBe('2026-12-31');
  });

  it('evaluates as honest unknown standalone and no_known_conflicts inside valid complete ATB and MTB builds', () => {
    const standalone = evaluateBuildCompatibility([odiElitePro], undefined);
    expect(standalone.status).toBe('unknown');
    expect(standalone.checkedParts).toBe(0);
    expect(standalone.unknownParts).toBe(1);
    expect(standalone.mismatches).toEqual([]);
    expect(standalone.warnings).toEqual([]);

    // Valid rigid ATB build: Sklar PBJ Large + stock PBJ fork + PBJ 22.2mm bar + ODI Elite Pro grips
    const pbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
    const pbjFork = getPart('openbikespec.org/part/sklar/pbj-fork');
    const pbjBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sklar/sklar-headset'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/sklar/pbj-handlebar'),
        odiElitePro,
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
    expect(pbjBuild.unknownParts).toBe(1);

    // Valid trail hardtail build: Chromag Rootdown Series VI Large + PNW Loam Carbon 35mm bar + ODI Elite Pro grips
    const rootdownL = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/l');
    const rootdownBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        odiElitePro,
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
    expect(rootdownBuild.unknownParts).toBe(1);
  });

  it('catches cockpit clamp, control clamp, and frame mismatches when ODI Elite Pro grips are included', () => {
    const pbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
    const pbjFork = getPart('openbikespec.org/part/sklar/pbj-fork');

    // 35.0mm stem mismatches 31.8mm PBJ handlebar
    const wrongStemClamp = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/sklar/pbj-handlebar'),
        odiElitePro,
      ],
      { frame: pbjLarge, stockFork: pbjFork },
    );
    expect(wrongStemClamp.status).toBe('mismatch');
    expect(wrongStemClamp.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
      true,
    );

    // 23.8mm drop-bar dropper lever mismatches 22.2mm MTB flat handlebar
    const rootdownL = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/l');
    const wrongControlClamp = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/pnw-components/drop-bar-lever-kit-24mm'),
        odiElitePro,
      ],
      { frame: rootdownL },
    );
    expect(wrongControlClamp.status).toBe('mismatch');
    expect(wrongControlClamp.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(
      true,
    );

    // T47 bottom bracket mismatches BSA-73 Sklar PBJ shell
    const wrongBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'), odiElitePro],
      { frame: pbjLarge, stockFork: pbjFork },
    );
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);
  });
});
