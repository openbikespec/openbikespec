import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Wolf Tooth Performance ZS Headset (ZS44/28.6 | ZS56/40)', () => {
  const performanceZs = getPart(
    'openbikespec.org/part/wolf-tooth-components/performance-zs-zs44-zs56-40',
  );

  const rootdownL = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/l');
  const waheelaL = getFrame('openbikespec.org/frame/otso/waheela-c/gen1/l');
  const hiiliFork = getPart(waheelaL.stockForkId!);

  const marlinM = getFrame('openbikespec.org/frame/trek/marlin/gen3/m');
  const offeringSLow = getFrame('openbikespec.org/frame/evil/offering/ls/s-low');
  const bridgeClubM = getFrame('openbikespec.org/frame/surly/bridge-club/gen1/m');
  const cocktailFork = getPart(bridgeClubM.stockForkId!);
  const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
  const cutthroatFork = getPart(cutthroat56.stockForkId!);

  it('publishes verified SHIS interfaces, 6mm upper stack, bearing specs, US origin, and null weight', () => {
    expect(performanceZs.id).toBe(
      'openbikespec.org/part/wolf-tooth-components/performance-zs-zs44-zs56-40',
    );
    expect(performanceZs.name).toBe('Wolf Tooth Performance ZS Headset (ZS44/28.6 | ZS56/40)');
    expect(performanceZs.type).toBe('headset');
    expect(performanceZs.brand).toBe('Wolf Tooth Components');
    expect(performanceZs.model).toBe('Performance ZS');
    expect(performanceZs.sku).toBeUndefined();
    expect(performanceZs.tags).toEqual(['mtb', 'gravel', 'zero-stack', 'tapered']);
    expect(performanceZs.specs).toContain('ZS44/28.6 upper (6mm stack)');
    expect(performanceZs.specs).toContain('ZS56/40 lower');
    expect(performanceZs.specs).toContain('30.2x41x6.50mm upper, 40x52x6.50mm lower');
    expect(performanceZs.weightGrams).toBeNull();
    expect(performanceZs.weightSource).toBeUndefined();
    expect(performanceZs.provenance?.originCountries).toEqual(['US']);
    expect(performanceZs.interfaces).toEqual([
      { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
      { role: 'headset', position: 'lower', spec: 'ZS56/40' },
      { role: 'crown_race', spec: '40', params: { angleDeg: 36 } },
    ]);
    expect(performanceZs.sourceUrl).toBe(
      'https://www.wolftoothcomponents.com/products/wolf-tooth-performance-zs-headsets-zero-stack',
    );
    expect(performanceZs.asOf).toBe('2026-12-31');
  });

  it('accepts valid tapered ZS44/ZS56 MTB and gravel builds', () => {
    const rootdownBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        performanceZs,
        getPart('openbikespec.org/part/race-face/turbine-stem-35mm-40mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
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
    expect(rootdownBuild.status).toBe('compatible');
    expect(rootdownBuild.mismatches).toEqual([]);
    expect(rootdownBuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(rootdownBuild.unknownParts).toBe(0);

    const waheelaBuild = evaluateBuildCompatibility(
      [
        performanceZs,
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-30-9-160mm'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-90mm'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-440mm'),
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t'),
        getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable'),
      ],
      { frame: waheelaL, stockFork: hiiliFork },
    );
    expect(waheelaBuild.status).toBe('compatible');
    expect(waheelaBuild.mismatches).toEqual([]);
    expect(waheelaBuild.warnings).toEqual([]);
    expect(waheelaBuild.unknownParts).toBe(0);
  });

  it('rejects non-ZS44/ZS56 head tubes and straight 30mm crown-race forks', () => {
    // Trek Marlin Gen 3 accepts ZS44/28.6 upper but only ZS44/30 or EC44/40 lower
    const marlinMismatch = evaluateBuildCompatibility([performanceZs], { frame: marlinM });
    expect(marlinMismatch.status).toBe('mismatch');
    expect(marlinMismatch.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(true);
    expect(marlinMismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(
      false,
    );

    // Evil Offering LS uses ZS44/28.6 upper with oversized ZS62/40 lower
    const offeringMismatch = evaluateBuildCompatibility([performanceZs], { frame: offeringSLow });
    expect(offeringMismatch.status).toBe('mismatch');
    expect(offeringMismatch.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(
      true,
    );

    // Salsa Cutthroat (IS41/28.6 | IS52/40) mismatches both upper and lower cups
    const cutthroatMismatch = evaluateBuildCompatibility([performanceZs], {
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
    const bridgeClubMismatch = evaluateBuildCompatibility([performanceZs], {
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
    expect(bridgeClubMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
      true,
    );

    // Straight 1-1/8 in fork (30mm crown race) mismatches Performance ZS 40mm crown race even on a ZS44/ZS56 frame
    const straightForkOnWaheela = evaluateBuildCompatibility([performanceZs, cocktailFork], {
      frame: waheelaL,
    });
    expect(straightForkOnWaheela.status).toBe('mismatch');
    expect(
      straightForkOnWaheela.mismatches.some((m) => m.comparison.role === 'crown_race'),
    ).toBe(true);
  });
});
