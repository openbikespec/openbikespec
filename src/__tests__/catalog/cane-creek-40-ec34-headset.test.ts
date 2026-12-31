import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Cane Creek 40-Series EC34/28.6 | EC34/30 headset variant', () => {
  const ec34Headset = getPart('openbikespec.org/part/cane-creek/40-ec34-28-6-30');
  const zs44Zs56Headset = getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40');

  const bridgeClubM = getFrame('openbikespec.org/frame/surly/bridge-club/gen1/m');
  const cocktailFork = getPart(bridgeClubM.stockForkId!);

  const supertrampMedium = getFrame('openbikespec.org/frame/wilde/supertramp/gen2/medium');
  const supertrampFork = getPart(supertrampMedium.stockForkId!);

  const sklarPbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
  const sklarPbjFork = getPart(sklarPbjLarge.stockForkId!);

  const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
  const cutthroatFork = getPart(cutthroat56.stockForkId!);

  const marlinM = getFrame('openbikespec.org/frame/trek/marlin/gen3/m');

  const rebaTaperedFork = getPart('openbikespec.org/part/rockshox/fs-reba-gld-b1-29-120mm-44mm');
  const invertTaperedFork = getPart('openbikespec.org/part/cane-creek/invert-cs-40mm');

  const gxTransmissionParts = getBundleParts(
    'openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t',
  );

  it('expands Cane Creek 40 EC34/28.6 | EC34/30 metadata, SKU, interfaces, and unknown weight/origin', () => {
    expect(ec34Headset.id).toBe('openbikespec.org/part/cane-creek/40-ec34-28-6-30');
    expect(ec34Headset.name).toBe('Cane Creek 40-Series Headset (EC34/28.6 | EC34/30)');
    expect(ec34Headset.brand).toBe('Cane Creek');
    expect(ec34Headset.model).toBe('40-Series');
    expect(ec34Headset.type).toBe('headset');
    expect(ec34Headset.sku).toBe('BAA0068K');
    expect(ec34Headset.tags).toEqual([
      'atb',
      'bikepacking',
      'gravel',
      'mtb',
      'external-cup',
      'straight-steerer',
    ]);
    expect(ec34Headset.specs).toContain('EC34/28.6 upper, EC34/30 lower');
    expect(ec34Headset.specs).toContain('16mm upper / 12mm lower stack');
    expect(ec34Headset.weightGrams).toBeNull();
    expect(ec34Headset.weightSource).toBeUndefined();
    expect(ec34Headset.provenance?.originCountries).toEqual([]);
    expect(ec34Headset.interfaces).toEqual([
      { role: 'headset', position: 'upper', spec: 'EC34/28.6' },
      { role: 'headset', position: 'lower', spec: 'EC34/30' },
      { role: 'crown_race', spec: '30', params: { angleDeg: 36 } },
    ]);
    expect(ec34Headset.sourceUrl).toBe('https://www.canecreek.com/products/40');
    expect(ec34Headset.asOf).toBe('2026-12-31');
  });

  it('accepts valid straight-steerer builds on Wilde Supertramp and Surly Bridge Club', () => {
    const supertrampBuild = evaluateBuildCompatibility(
      [
        ec34Headset,
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/wilde/country-bar-nitto-b804aa'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        ...gxTransmissionParts,
      ],
      { frame: supertrampMedium, stockFork: supertrampFork },
    );
    expect(supertrampBuild.status).toBe('compatible');
    expect(supertrampBuild.mismatches).toEqual([]);
    expect(supertrampBuild.warnings).toEqual([]);
    expect(supertrampBuild.unknownParts).toBe(0);

    const bridgeClubBuild = evaluateBuildCompatibility(
      [
        ec34Headset,
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/sklar/pbj-handlebar'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/son/son-28-qr-100-centerlock-32h'),
        getPart('openbikespec.org/part/velocity/cliffhanger-650b-32h'),
        getPart('openbikespec.org/part/maxxis/rambler-650bx47-dual-exo-tr'),
        getPart('openbikespec.org/part/shimano/bb-mt801'),
        getPart('openbikespec.org/part/shimano/fc-m8100-1-32t-170mm'),
        getPart('openbikespec.org/part/shimano/rd-m8100-sgs'),
        getPart('openbikespec.org/part/shimano/sl-m8100-r'),
        getPart('openbikespec.org/part/shimano/cs-m8100-12-10-51t'),
        getPart('openbikespec.org/part/shimano/cn-m8100'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
      ],
      { frame: bridgeClubM, stockFork: cocktailFork },
    );
    expect(bridgeClubBuild.status).toBe('compatible');
    expect(bridgeClubBuild.mismatches).toEqual([]);
    expect(bridgeClubBuild.warnings).toEqual([]);
    expect(bridgeClubBuild.unknownParts).toBe(0);
  });

  it('rejects non-EC34 head tubes and tapered 40mm crown-race forks', () => {
    // Sklar PBJ has EC34/28.6 upper but EC44/40 lower; lower cup EC34/30 mismatches
    const pbjMismatch = evaluateBuildCompatibility([ec34Headset], {
      frame: sklarPbjLarge,
      stockFork: sklarPbjFork,
    });
    expect(pbjMismatch.status).toBe('mismatch');
    expect(pbjMismatch.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(true);

    // Salsa Cutthroat (IS41/IS52) rejects both upper and lower EC34 cups
    const cutthroatMismatch = evaluateBuildCompatibility([ec34Headset], {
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

    // Trek Marlin Gen 3 (ZS44/ZS56) rejects EC34/28.6 | EC34/30
    const marlinMismatch = evaluateBuildCompatibility([ec34Headset], {
      frame: marlinM,
    });
    expect(marlinMismatch.status).toBe('mismatch');
    expect(marlinMismatch.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // Straight-steerer EC34/30 (30mm crown race) rejects tapered 1-1/2 in (40mm crown race) forks
    for (const taperedFork of [rebaTaperedFork, invertTaperedFork]) {
      const crownRaceMismatch = evaluateBuildCompatibility([ec34Headset, taperedFork], {
        frame: bridgeClubM,
      });
      expect(crownRaceMismatch.status).toBe('mismatch');
      expect(crownRaceMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
        true,
      );
    }

    // Sibling ZS44/ZS56 40-Series variant mismatches Bridge Club EC34 head tube
    const wrongSeriesHeadset = evaluateBuildCompatibility([zs44Zs56Headset], {
      frame: bridgeClubM,
      stockFork: cocktailFork,
    });
    expect(wrongSeriesHeadset.status).toBe('mismatch');
    expect(wrongSeriesHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);
  });
});
