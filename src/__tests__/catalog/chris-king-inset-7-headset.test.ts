import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Chris King InSet 7 Headset (ZS44/28.6 | EC44/40)', () => {
  const inset7 = getPart('openbikespec.org/part/chris-king/inset-7');

  const secan56r = getFrame('openbikespec.org/frame/fairlight/secan/3-0/56r');
  const cempaFork = getPart(secan56r.stockForkId!);

  const fargoM = getFrame('openbikespec.org/frame/salsa/fargo/2026/m');
  const cutthroatFork = getPart(fargoM.stockForkId!);

  const japhyLg = getFrame('openbikespec.org/frame/esker/japhy/2026/lg');
  const stargazerM = getFrame('openbikespec.org/frame/tumbleweed/stargazer/gen2/m');
  const stargazerFork = getPart(stargazerM.stockForkId!);

  const rootdownL = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/l');
  const sklarPbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
  const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
  const bridgeClubM = getFrame('openbikespec.org/frame/surly/bridge-club/gen1/m');
  const cocktailFork = getPart(bridgeClubM.stockForkId!);

  it('publishes verified SHIS interfaces, stack heights, US origin, and null weight', () => {
    expect(inset7.id).toBe('openbikespec.org/part/chris-king/inset-7');
    expect(inset7.name).toBe('Chris King InSet 7 Headset (ZS44/28.6 | EC44/40)');
    expect(inset7.type).toBe('headset');
    expect(inset7.brand).toBe('Chris King');
    expect(inset7.model).toBe('InSet 7');
    expect(inset7.sku).toBeUndefined();
    expect(inset7.tags).toEqual([
      'gravel',
      'mtb',
      'bmx',
      'road',
      'zero-stack',
      'external-cup',
      'tapered',
    ]);
    expect(inset7.specs).toContain('ZS44/28.6 upper');
    expect(inset7.specs).toContain('EC44/40 lower');
    expect(inset7.specs).toContain('22.2mm total stack');
    expect(inset7.weightGrams).toBeNull();
    expect(inset7.weightSource).toBeUndefined();
    expect(inset7.provenance?.originCountries).toEqual(['US']);
    expect(inset7.interfaces).toEqual([
      { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
      { role: 'headset', position: 'lower', spec: 'EC44/40' },
      { role: 'crown_race', spec: '40' },
    ]);
    expect(inset7.sourceUrl).toBe('https://chrisking.com/products/headset-inset-7');
    expect(inset7.asOf).toBe('2026-12-31');
  });

  it('accepts valid tapered ZS44/EC44 gravel, bikepacking, and MTB builds', () => {
    const secanBuild = evaluateBuildCompatibility(
      [
        inset7,
        getPart('openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-micro-spline'),
        getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx822-1x12-10-45t'),
      ],
      { frame: secan56r, stockFork: cempaFork },
    );
    expect(secanBuild.status).toBe('compatible');
    expect(secanBuild.mismatches).toEqual([]);
    expect(secanBuild.warnings).toEqual([]);
    expect(secanBuild.unknownParts).toBe(0);

    const fargoBuild = evaluateBuildCompatibility(
      [
        inset7,
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/salsa/cowchipper-31-8mm-440mm'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/sram/fc-gx-d1-32t-170mm'),
        getPart('openbikespec.org/part/sram/rd-gx-e-b1'),
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-ttyp-gx-a1'),
        getPart('openbikespec.org/part/sram/ed-apx-d1'),
        getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
      ],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(fargoBuild.status).toBe('compatible');
    expect(fargoBuild.mismatches).toEqual([]);
    expect(fargoBuild.warnings).toEqual([]);
    expect(fargoBuild.unknownParts).toBe(0);

    const japhyBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-reba-gld-b1-29-120mm-44mm'),
        inset7,
        getPart('openbikespec.org/part/race-face/turbine-stem-35mm-40mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/wolf-tooth-components/remote-pro-22-2mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/maxxis/dissector-29x2-40-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: japhyLg },
    );
    expect(japhyBuild.status).toBe('compatible');
    expect(japhyBuild.mismatches).toEqual([]);
    expect(japhyBuild.warnings).toEqual([]);
    expect(japhyBuild.unknownParts).toBe(0);
  });

  it('rejects non-ZS44/EC44 head tubes and straight 30mm crown-race forks', () => {
    // Chromag Rootdown uses ZS44/28.6 upper with ZS56/40 lower
    const rootdownMismatch = evaluateBuildCompatibility([inset7], { frame: rootdownL });
    expect(rootdownMismatch.status).toBe('mismatch');
    expect(rootdownMismatch.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(
      true,
    );
    expect(rootdownMismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(
      false,
    );

    // Sklar PBJ uses EC34/28.6 upper with EC44/40 lower
    const pbjMismatch = evaluateBuildCompatibility([inset7], { frame: sklarPbjLarge });
    expect(pbjMismatch.status).toBe('mismatch');
    expect(pbjMismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(true);
    expect(pbjMismatch.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(false);

    // Salsa Cutthroat (IS41/28.6 | IS52/40) mismatches both upper and lower cups
    const cutthroatMismatch = evaluateBuildCompatibility([inset7], {
      frame: cutthroat56,
      stockFork: cutthroatFork,
    });
    expect(cutthroatMismatch.status).toBe('mismatch');
    expect(cutthroatMismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(
      true,
    );
    expect(cutthroatMismatch.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(
      true,
    );

    // Surly Bridge Club (EC34/28.6 | EC34/30) and straight 30mm Cocktail fork mismatch upper, lower, and crown_race
    const bridgeClubMismatch = evaluateBuildCompatibility([inset7], {
      frame: bridgeClubM,
      stockFork: cocktailFork,
    });
    expect(bridgeClubMismatch.status).toBe('mismatch');
    expect(bridgeClubMismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(
      true,
    );
    expect(bridgeClubMismatch.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(
      true,
    );
    expect(bridgeClubMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    // Tumbleweed Stargazer (ZS44/28.6 | EC44/30-40) matches headset cups, but stock 30mm straight-steerer fork mismatches InSet 7 40mm crown race
    const stargazerMismatch = evaluateBuildCompatibility([inset7], {
      frame: stargazerM,
      stockFork: stargazerFork,
    });
    expect(stargazerMismatch.status).toBe('mismatch');
    expect(stargazerMismatch.mismatches.some((m) => m.comparison.role === 'headset')).toBe(false);
    expect(stargazerMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);
  });
});
