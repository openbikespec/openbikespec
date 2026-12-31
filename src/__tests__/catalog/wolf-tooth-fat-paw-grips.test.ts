import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Wolf Tooth Fat Paw Grips (V1 & V2)', () => {
  const fatPawV1 = getPart('openbikespec.org/part/wolf-tooth-components/fat-paw-grips');
  const fatPawV2 = getPart('openbikespec.org/part/wolf-tooth-components/fat-paw-grips-v2');

  it('publishes verified V1 and V2 silicone grip specs, weights, origins, supersedes lineage, and omitted interfaces', () => {
    expect(fatPawV1.id).toBe('openbikespec.org/part/wolf-tooth-components/fat-paw-grips');
    expect(fatPawV1.name).toBe('Wolf Tooth Fat Paw Grips (36mm)');
    expect(fatPawV1.type).toBe('grip');
    expect(fatPawV1.brand).toBe('Wolf Tooth Components');
    expect(fatPawV1.model).toBe('Fat Paw Grips');
    expect(fatPawV1.revision).toBe('v1');
    expect(fatPawV1.tags).toEqual(['mtb', 'slip-on', 'silicone']);
    expect(fatPawV1.sku).toBeUndefined();
    expect(fatPawV1.weightGrams).toBe(110);
    expect(fatPawV1.weightSource).toBe('claimed');
    expect(fatPawV1.interfaces).toBeUndefined();
    expect(fatPawV1.provenance?.originCountries).toEqual(['US']);
    expect(fatPawV1.sourceUrl).toBe('https://www.wolftoothcomponents.com/products/fatpawgrips');
    expect(fatPawV1.asOf).toBe('2026-12-31');

    expect(fatPawV2.id).toBe('openbikespec.org/part/wolf-tooth-components/fat-paw-grips-v2');
    expect(fatPawV2.name).toBe('Wolf Tooth Fat Paw Grips V2 (36mm, Pair)');
    expect(fatPawV2.type).toBe('grip');
    expect(fatPawV2.brand).toBe('Wolf Tooth Components');
    expect(fatPawV2.model).toBe('Fat Paw Grips V2');
    expect(fatPawV2.revision).toBe('v2');
    expect(fatPawV2.supersedes).toBe('openbikespec.org/part/wolf-tooth-components/fat-paw-grips');
    expect(fatPawV2.tags).toEqual(['mtb', 'slip-on', 'silicone']);
    expect(fatPawV2.sku).toBeUndefined();
    expect(fatPawV2.weightGrams).toBe(103);
    expect(fatPawV2.weightSource).toBe('claimed');
    expect(fatPawV2.interfaces).toBeUndefined();
    expect(fatPawV2.provenance?.originCountries).toEqual([]);
    expect(fatPawV2.sourceUrl).toBe('https://www.wolftoothcomponents.com/products/fat-paw-grips-v2');
    expect(fatPawV2.asOf).toBe('2026-12-31');
  });

  it('evaluates as honest unknown standalone and no_known_conflicts inside valid complete MTB and ATB builds', () => {
    const standaloneV2 = evaluateBuildCompatibility([fatPawV2], undefined);
    expect(standaloneV2.status).toBe('unknown');
    expect(standaloneV2.checkedParts).toBe(0);
    expect(standaloneV2.unknownParts).toBe(1);
    expect(standaloneV2.mismatches).toEqual([]);
    expect(standaloneV2.warnings).toEqual([]);

    // Valid rigid ATB build: Sklar PBJ Large + stock PBJ fork + PBJ 22.2mm bar + Fat Paw V2 + Waveform pedals
    const pbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
    const pbjFork = getPart('openbikespec.org/part/sklar/pbj-fork');
    const pbjBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sklar/sklar-headset'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/sklar/pbj-handlebar'),
        fatPawV2,
        getPart('openbikespec.org/part/wolf-tooth-components/waveform-aluminum-pedals-large'),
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

    // Valid trail hardtail build: Chromag Rootdown Series VI Large + PNW Loam Carbon 35mm bar + Fat Paw V1
    const rootdownL = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/l');
    const rootdownBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        fatPawV1,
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

  it('catches cockpit clamp, control clamp, and frame mismatches when Fat Paw grips are included', () => {
    const pbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
    const pbjFork = getPart('openbikespec.org/part/sklar/pbj-fork');

    // 35.0mm stem mismatches 31.8mm PBJ handlebar
    const wrongStemClamp = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/sklar/pbj-handlebar'),
        fatPawV2,
      ],
      { frame: pbjLarge, stockFork: pbjFork },
    );
    expect(wrongStemClamp.status).toBe('mismatch');
    expect(wrongStemClamp.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
      true,
    );

    // 23.8mm drop-bar dropper lever mismatches 22.2mm MTB handlebar
    const rootdownL = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/l');
    const wrongControlClamp = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/pnw-components/drop-bar-lever-kit-24mm'),
        fatPawV1,
      ],
      { frame: rootdownL },
    );
    expect(wrongControlClamp.status).toBe('mismatch');
    expect(wrongControlClamp.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(
      true,
    );

    // T47 bottom bracket mismatches BSA-73 Sklar PBJ shell
    const wrongBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'), fatPawV2],
      { frame: pbjLarge, stockFork: pbjFork },
    );
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);
  });
});
