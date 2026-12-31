import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type CompatibilityPart,
} from '../../compatibility.js';
import { getFrame, getPart } from './helpers.js';

describe('DT Swiss XM 481 rim family', () => {
  const xm481_275_28h = getPart('openbikespec.org/part/dt-swiss/xm-481-27-5-28h');
  const xm481_275_32h = getPart('openbikespec.org/part/dt-swiss/xm-481-27-5-32h');
  const xm481_29_28h = getPart('openbikespec.org/part/dt-swiss/xm-481-29-28h');
  const xm481_29_32h = getPart('openbikespec.org/part/dt-swiss/xm-481-29-32h');

  const frame5010M = getFrame('openbikespec.org/frame/santa-cruz/5010-cc/v4/m-high');
  const pike275 = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-27-5-140mm-37mm');

  const frameHightowerM = getFrame('openbikespec.org/frame/santa-cruz/hightower-cc/v4/m-high');
  const lyrik29 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');

  const frameKarateMonkeyM = getFrame('openbikespec.org/frame/surly/karate-monkey/gen3/m');
  const karateMonkeyFork = getPart(frameKarateMonkeyM.stockForkId!);

  const i9Front28h = getPart('openbikespec.org/part/industry-nine/1-1-front-15x110-6-bolt-28h');
  const i9Rear28hXd = getPart('openbikespec.org/part/industry-nine/1-1-rear-12x148-6-bolt-28h-xd');
  const i9Front32h = getPart('openbikespec.org/part/industry-nine/1-1-front-15x110-6-bolt-32h');
  const i9Rear32hMs = getPart(
    'openbikespec.org/part/industry-nine/1-1-rear-12x148-6-bolt-32h-micro-spline',
  );

  const maxxisDhr275 = getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr');
  const maxxisRekon275 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');
  const maxxisDissector29 = getPart(
    'openbikespec.org/part/maxxis/dissector-29x2-40-wt-3c-maxxterra-exo-tr',
  );
  const contiTerraSpeed650b40 = getPart(
    'openbikespec.org/part/continental/terra-speed-protection-650bx40',
  );
  const maxxisRambler700x40 = getPart('openbikespec.org/part/maxxis/rambler-700x40c-dual-exo-tr');

  it('publishes verified 27.5" and 29" 28H/32H weights, SKUs, and hooked 30mm interface bounds', () => {
    expect(xm481_275_28h.brand).toBe('DT Swiss');
    expect(xm481_275_28h.model).toBe('XM 481');
    expect(xm481_275_28h.type).toBe('rim');
    expect(xm481_275_28h.maxSystemWeightKg).toBe(120);
    expect(xm481_275_28h.provenance?.originCountries).toEqual([]);

    expect(xm481_275_28h.sku).toBe('RDXM4865028S011430');
    expect(xm481_275_28h.weightGrams).toBe(510);
    expect(xm481_275_28h.weightSource).toBe('claimed');
    expect(xm481_275_28h.interfaces).toEqual([
      {
        role: 'wheel_bsd',
        spec: '584',
        params: {
          internalWidthMm: 30,
          hookless: false,
          minTireWidthMm: 47,
          maxTireWidthMm: 71,
        },
      },
      { role: 'spoke_holes', spec: '28' },
    ]);

    expect(xm481_275_32h.sku).toBe('RDXM4865032S011431');
    expect(xm481_275_32h.weightGrams).toBe(510);
    expect(xm481_275_32h.interfaces).toEqual([
      {
        role: 'wheel_bsd',
        spec: '584',
        params: {
          internalWidthMm: 30,
          hookless: false,
          minTireWidthMm: 47,
          maxTireWidthMm: 71,
        },
      },
      { role: 'spoke_holes', spec: '32' },
    ]);

    expect(xm481_29_28h.sku).toBe('RDXM4829P28S011432');
    expect(xm481_29_28h.weightGrams).toBe(550);
    expect(xm481_29_28h.interfaces).toEqual([
      {
        role: 'wheel_bsd',
        spec: '622',
        params: {
          internalWidthMm: 30,
          hookless: false,
          minTireWidthMm: 47,
          maxTireWidthMm: 71,
        },
      },
      { role: 'spoke_holes', spec: '28' },
    ]);

    expect(xm481_29_32h.sku).toBe('RDXM4829P32S011433');
    expect(xm481_29_32h.weightGrams).toBe(550);
    expect(xm481_29_32h.interfaces).toEqual([
      {
        role: 'wheel_bsd',
        spec: '622',
        params: {
          internalWidthMm: 30,
          hookless: false,
          minTireWidthMm: 47,
          maxTireWidthMm: 71,
        },
      },
      { role: 'spoke_holes', spec: '32' },
    ]);
  });

  it('accepts valid 27.5" and 29" 28H/32H wheel builds with matching hubs, tires, and frames', () => {
    // 1. 27.5" 28H on Santa Cruz 5010 CC v4 + RockShox Pike 27.5" + i9 1/1 28H hubs + Maxxis DHR II 27.5x2.40 WT
    const build275_28h = evaluateBuildCompatibility(
      [pike275, xm481_275_28h, i9Front28h, i9Rear28hXd, maxxisDhr275],
      { frame: frame5010M },
    );
    expect(build275_28h.status).toBe('compatible');
    expect(build275_28h.mismatches).toEqual([]);
    expect(build275_28h.warnings).toEqual([]);
    expect(build275_28h.unknownParts).toBe(0);

    // 2. 27.5" 32H on Santa Cruz 5010 CC v4 + RockShox Pike 27.5" + i9 1/1 32H hubs + Maxxis Rekon 27.5x2.60 (66mm)
    const build275_32h = evaluateBuildCompatibility(
      [pike275, xm481_275_32h, i9Front32h, i9Rear32hMs, maxxisRekon275],
      { frame: frame5010M },
    );
    expect(build275_32h.status).toBe('compatible');
    expect(build275_32h.mismatches).toEqual([]);
    expect(build275_32h.warnings).toEqual([]);
    expect(build275_32h.unknownParts).toBe(0);

    // 3. 29" 28H on Santa Cruz Hightower CC v4 + RockShox Lyrik 29" + i9 1/1 28H hubs + Maxxis Dissector 29x2.40 WT
    const build29_28h = evaluateBuildCompatibility(
      [lyrik29, xm481_29_28h, i9Front28h, i9Rear28hXd, maxxisDissector29],
      { frame: frameHightowerM },
    );
    expect(build29_28h.status).toBe('compatible');
    expect(build29_28h.mismatches).toEqual([]);
    expect(build29_28h.warnings).toEqual([]);
    expect(build29_28h.unknownParts).toBe(0);

    // 4. 29" 32H on Surly Karate Monkey gen3 + rigid stock fork + i9 1/1 32H hubs + Maxxis Dissector 29x2.40 WT
    const build29_32h = evaluateBuildCompatibility(
      [xm481_29_32h, i9Front32h, i9Rear32hMs, maxxisDissector29],
      { frame: frameKarateMonkeyM, stockFork: karateMonkeyFork },
    );
    expect(build29_32h.status).toBe('compatible');
    expect(build29_32h.mismatches).toEqual([]);
    expect(build29_32h.warnings).toEqual([]);
    expect(build29_32h.unknownParts).toBe(0);

    // 5. Hooked rim (hookless: false) permits non-hookless/tubed tires without hookless mismatch
    const tubedClincher29: CompatibilityPart = {
      name: 'Synthetic 29x2.25 Non-Tubeless Clincher',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
      tire: {
        bsdMm: 622,
        widthMm: 57,
        tubelessReady: false,
        hooklessCompatible: false,
      },
    };
    const hookedWithClincher = evaluateBundleCompatibility(
      [xm481_29_32h, tubedClincher29],
      undefined,
    );
    expect(hookedWithClincher.status).toBe('compatible');
    expect(hookedWithClincher.mismatches).toEqual([]);
  });

  it('rejects spoke-hole, wheel BSD, frame wheel-size, and tire-width mismatches', () => {
    // Spoke-hole mismatches: 28H rim vs 32H hub, and 32H rim vs 28H hub
    const rim28OnHub32 = evaluateBundleCompatibility([xm481_275_28h, i9Front32h], undefined);
    expect(rim28OnHub32.status).toBe('mismatch');
    expect(rim28OnHub32.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    const rim32OnHub28 = evaluateBundleCompatibility([xm481_29_32h, i9Rear28hXd], undefined);
    expect(rim32OnHub28.status).toBe('mismatch');
    expect(rim32OnHub28.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    // Wheel BSD mismatches between rim and tire
    const rim275WithTire29 = evaluateBundleCompatibility(
      [xm481_275_32h, maxxisDissector29],
      undefined,
    );
    expect(rim275WithTire29.status).toBe('mismatch');
    expect(rim275WithTire29.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    const rim29WithTire275 = evaluateBundleCompatibility([xm481_29_28h, maxxisDhr275], undefined);
    expect(rim29WithTire275.status).toBe('mismatch');
    expect(rim29WithTire275.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    // Frame wheel-size mismatch: 29" XM 481 on 27.5"-only Santa Cruz 5010 CC v4
    const rim29On5010 = evaluateBuildCompatibility([xm481_29_32h], { frame: frame5010M });
    expect(rim29On5010.status).toBe('mismatch');
    expect(rim29On5010.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd')).toBe(
      true,
    );

    // Tire width below 47mm rim minimum (40mm gravel tires on 30mm XM 481)
    const narrow650bMismatch = evaluateBundleCompatibility(
      [xm481_275_28h, contiTerraSpeed650b40],
      undefined,
    );
    expect(narrow650bMismatch.status).toBe('mismatch');
    expect(
      narrow650bMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    const narrow700cMismatch = evaluateBundleCompatibility(
      [xm481_29_32h, maxxisRambler700x40],
      undefined,
    );
    expect(narrow700cMismatch.status).toBe('mismatch');
    expect(
      narrow700cMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    // Tire width above 71mm rim maximum
    const oversizedPlusTire: CompatibilityPart = {
      name: 'Synthetic 27.5x3.0 Plus Tire',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '584' }],
      tire: {
        bsdMm: 584,
        widthMm: 76,
        tubelessReady: true,
      },
    };
    const wideTireMismatch = evaluateBundleCompatibility(
      [xm481_275_32h, oversizedPlusTire],
      undefined,
    );
    expect(wideTireMismatch.status).toBe('mismatch');
    expect(
      wideTireMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);
  });
});
