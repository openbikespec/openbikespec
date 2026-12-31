import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Ergon GA3 Grips PartFamily', () => {
  const ga3Small = getPart('openbikespec.org/part/ergon/ga3-small');
  const ga3Large = getPart('openbikespec.org/part/ergon/ga3-large');
  const ga3SingleTwist = getPart('openbikespec.org/part/ergon/ga3-single-twist-shift');

  it('expands all three GA3 variants with verified specs, weights, SKUs, and omitted interfaces', () => {
    expect(ga3Small.id).toBe('openbikespec.org/part/ergon/ga3-small');
    expect(ga3Small.name).toBe('Ergon GA3 Grips (Small 31mm, Pair)');
    expect(ga3Small.type).toBe('grip');
    expect(ga3Small.brand).toBe('Ergon');
    expect(ga3Small.model).toBe('GA3');
    expect(ga3Small.tags).toEqual(['mtb', 'touring', 'ergonomic', 'lock-on']);
    expect(ga3Small.sku).toBeUndefined();
    expect(ga3Small.weightGrams).toBeNull();
    expect(ga3Small.weightSource).toBeUndefined();
    expect(ga3Small.interfaces).toBeUndefined();
    expect(ga3Small.provenance?.originCountries).toEqual([]);
    expect(ga3Small.sourceUrl).toBe(
      'https://ergonbike.shop/collections/grips/products/ergon-ga3-1',
    );
    expect(ga3Small.asOf).toBe('2026-12-31');

    expect(ga3Large.id).toBe('openbikespec.org/part/ergon/ga3-large');
    expect(ga3Large.name).toBe('Ergon GA3 Grips (Large 33mm, Pair)');
    expect(ga3Large.type).toBe('grip');
    expect(ga3Large.brand).toBe('Ergon');
    expect(ga3Large.model).toBe('GA3');
    expect(ga3Large.sku).toBeUndefined();
    expect(ga3Large.weightGrams).toBeNull();
    expect(ga3Large.weightSource).toBeUndefined();
    expect(ga3Large.interfaces).toBeUndefined();
    expect(ga3Large.provenance?.originCountries).toEqual([]);
    expect(ga3Large.sourceUrl).toBe(
      'https://www.ergonbike.com/en/product-overview/grips/ga3/42411188',
    );

    expect(ga3SingleTwist.id).toBe('openbikespec.org/part/ergon/ga3-single-twist-shift');
    expect(ga3SingleTwist.name).toBe('Ergon GA3 Single Twist Shift Grips (One Size, Pair)');
    expect(ga3SingleTwist.type).toBe('grip');
    expect(ga3SingleTwist.brand).toBe('Ergon');
    expect(ga3SingleTwist.model).toBe('GA3 Single Twist Shift');
    expect(ga3SingleTwist.sku).toBe('42410288');
    expect(ga3SingleTwist.weightGrams).toBe(110);
    expect(ga3SingleTwist.weightSource).toBe('claimed');
    expect(ga3SingleTwist.interfaces).toBeUndefined();
    expect(ga3SingleTwist.provenance?.originCountries).toEqual([]);
    expect(ga3SingleTwist.sourceUrl).toBe(
      'https://www.ergonbike.com/en/product-overview/grips/ga3/42410288',
    );
  });

  it('evaluates as honest unknown standalone and no_known_conflicts inside valid complete MTB and ATB builds', () => {
    const standalone = evaluateBuildCompatibility([ga3Small], undefined);
    expect(standalone.status).toBe('unknown');
    expect(standalone.checkedParts).toBe(0);
    expect(standalone.unknownParts).toBe(1);
    expect(standalone.mismatches).toEqual([]);
    expect(standalone.warnings).toEqual([]);

    // Valid rigid ATB build: Sklar PBJ Large + stock PBJ fork + PBJ 22.2mm bar + Ergon GA3 Small + Ergon SMC saddle
    const pbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
    const pbjFork = getPart('openbikespec.org/part/sklar/pbj-fork');
    const ergonSaddle = getPart('openbikespec.org/part/ergon/smc-sport-gel-men-ml');
    const pbjBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sklar/sklar-headset'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/sklar/pbj-handlebar'),
        ga3Small,
        ergonSaddle,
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

    // Valid trail hardtail build: Chromag Rootdown Series VI Large + Santa Cruz carbon riser 35mm bar + Ergon GA3 Large
    const rootdownL = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/l');
    const rootdownBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/santa-cruz/riser-carbon-bar-35mm-20mm'),
        ga3Large,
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

    // Valid trail/touring build with Single Twist Shift variant
    const hayduke = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');
    const haydukeBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/wilde/country-bar-nitto-b804aa'),
        ga3SingleTwist,
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: hayduke },
    );
    expect(haydukeBuild.status).toBe('no_known_conflicts');
    expect(haydukeBuild.mismatches).toEqual([]);
    expect(haydukeBuild.warnings).toEqual([]);
    expect(haydukeBuild.unknownParts).toBe(1);
  });

  it('catches cockpit clamp, control clamp, and frame mismatches when Ergon GA3 grips are included', () => {
    const pbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
    const pbjFork = getPart('openbikespec.org/part/sklar/pbj-fork');

    // 35.0mm stem mismatches 31.8mm PBJ handlebar
    const wrongStemClamp = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/sklar/pbj-handlebar'),
        ga3Small,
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
        getPart('openbikespec.org/part/santa-cruz/riser-carbon-bar-35mm-20mm'),
        getPart('openbikespec.org/part/pnw-components/drop-bar-lever-kit-24mm'),
        ga3Large,
      ],
      { frame: rootdownL },
    );
    expect(wrongControlClamp.status).toBe('mismatch');
    expect(wrongControlClamp.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(
      true,
    );

    // T47 bottom bracket mismatches BSA-73 Sklar PBJ shell
    const wrongBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'), ga3SingleTwist],
      { frame: pbjLarge, stockFork: pbjFork },
    );
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);
  });
});
