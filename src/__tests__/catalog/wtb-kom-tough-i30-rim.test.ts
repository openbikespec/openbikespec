import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type CompatibilityPart,
} from '../../compatibility.js';
import { getFrame, getPart } from './helpers.js';

describe('WTB KOM Tough i30 rim family', () => {
  const kom275Cvx = getPart('openbikespec.org/part/wtb/kom-tough-i30-27-5-cvx-32h');
  const kom275 = getPart('openbikespec.org/part/wtb/kom-tough-i30-27-5-32h');
  const kom29 = getPart('openbikespec.org/part/wtb/kom-tough-i30-29-32h');

  const frame5010M = getFrame('openbikespec.org/frame/santa-cruz/5010-cc/v4/m-high');
  const pike275 = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-27-5-140mm-37mm');

  const frameHightowerM = getFrame('openbikespec.org/frame/santa-cruz/hightower-cc/v4/m-high');
  const lyrik29 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');

  const frameKarateMonkeyM = getFrame('openbikespec.org/frame/surly/karate-monkey/gen3/m');
  const karateMonkeyFork = getPart(frameKarateMonkeyM.stockForkId!);

  const i9Front32h = getPart('openbikespec.org/part/industry-nine/1-1-front-15x110-6-bolt-32h');
  const i9Rear32hMs = getPart(
    'openbikespec.org/part/industry-nine/1-1-rear-12x148-6-bolt-32h-micro-spline',
  );
  const i9Front28h = getPart('openbikespec.org/part/industry-nine/1-1-front-15x110-6-bolt-28h');
  const i9Rear28hXd = getPart('openbikespec.org/part/industry-nine/1-1-rear-12x148-6-bolt-28h-xd');

  const whiteFront32h = getPart(
    'openbikespec.org/part/white-industries/xmr-boost-front-15x110-6-bolt-32h',
  );
  const whiteRear32hMs = getPart(
    'openbikespec.org/part/white-industries/xmr-boost-rear-12x148-6-bolt-32h-micro-spline',
  );

  const maxxisDhr275 = getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr');
  const maxxisDhf275 = getPart('openbikespec.org/part/maxxis/minion-dhf-27-5x2-50-3c-maxxterra-exo-tr');
  const maxxisDhf29 = getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr');
  const wtbRanger29 = getPart('openbikespec.org/part/wtb/ranger-29x2-25-tcs-light-fast-rolling-sg2');
  const wtbVenture650b = getPart(
    'openbikespec.org/part/wtb/venture-650x47-tcs-light-fast-rolling-sg2',
  );

  it('publishes verified 27.5" CVX, 27.5" non-CVX, and 29" 32H specs, SKUs, weights, and hooked 30mm interfaces', () => {
    for (const [rim, sku, weightGrams, bsd, erdLabel] of [
      [kom275Cvx, 'W020-0642', 490, '584', '566mm ERD'],
      [kom275, 'W020-0611', 531, '584', '570mm ERD'],
      [kom29, 'W020-0612', 550, '622', '605mm ERD'],
    ] as const) {
      expect(rim.brand).toBe('WTB');
      expect(rim.model).toBe('KOM Tough i30');
      expect(rim.type).toBe('rim');
      expect(rim.provenance?.originCountries).toEqual([]);
      expect(rim.sku).toBe(sku);
      expect(rim.weightGrams).toBe(weightGrams);
      expect(rim.weightSource).toBe('claimed');
      expect(rim.specs).toContain(erdLabel);
      expect(rim.interfaces).toEqual([
        { role: 'spoke_holes', spec: '32' },
        {
          role: 'wheel_bsd',
          spec: bsd,
          params: {
            internalWidthMm: 30,
            hookless: false,
          },
        },
      ]);
    }
  });

  it('accepts valid 27.5" and 29" 32H wheel builds with matching hubs, tires, and frames', () => {
    // 1. 27.5" CVX 32H on Santa Cruz 5010 CC v4 + RockShox Pike 27.5" + i9 1/1 32H hubs + Maxxis DHR II 27.5x2.40 WT
    const build275Cvx = evaluateBuildCompatibility(
      [pike275, kom275Cvx, i9Front32h, i9Rear32hMs, maxxisDhr275],
      { frame: frame5010M },
    );
    expect(build275Cvx.status).toBe('compatible');
    expect(build275Cvx.mismatches).toEqual([]);
    expect(build275Cvx.warnings).toEqual([]);
    expect(build275Cvx.unknownParts).toBe(0);

    // 2. 27.5" non-CVX 32H on Santa Cruz 5010 CC v4 + RockShox Pike 27.5" + White Industries XMR+ 32H hubs + Maxxis DHF 27.5x2.50
    const build275Standard = evaluateBuildCompatibility(
      [pike275, kom275, whiteFront32h, whiteRear32hMs, maxxisDhf275],
      { frame: frame5010M },
    );
    expect(build275Standard.status).toBe('compatible');
    expect(build275Standard.mismatches).toEqual([]);
    expect(build275Standard.warnings).toEqual([]);
    expect(build275Standard.unknownParts).toBe(0);

    // 3. 29" 32H on Santa Cruz Hightower CC v4 + RockShox Lyrik 29" + i9 1/1 32H hubs + Maxxis DHF 29x2.50 WT
    const build29Hightower = evaluateBuildCompatibility(
      [lyrik29, kom29, i9Front32h, i9Rear32hMs, maxxisDhf29],
      { frame: frameHightowerM },
    );
    expect(build29Hightower.status).toBe('compatible');
    expect(build29Hightower.mismatches).toEqual([]);
    expect(build29Hightower.warnings).toEqual([]);
    expect(build29Hightower.unknownParts).toBe(0);

    // 4. 29" 32H on Surly Karate Monkey gen3 + rigid stock fork + White Industries XMR+ 32H hubs + WTB Ranger 29x2.25
    const build29KarateMonkey = evaluateBuildCompatibility(
      [kom29, whiteFront32h, whiteRear32hMs, wtbRanger29],
      { frame: frameKarateMonkeyM, stockFork: karateMonkeyFork },
    );
    expect(build29KarateMonkey.status).toBe('compatible');
    expect(build29KarateMonkey.mismatches).toEqual([]);
    expect(build29KarateMonkey.warnings).toEqual([]);
    expect(build29KarateMonkey.unknownParts).toBe(0);

    // 5. Hooked rim (hookless: false) permits non-tubeless clincher tires without hookless mismatch or warning
    const tubedClincher275: CompatibilityPart = {
      name: 'Synthetic 27.5x2.35 Non-Tubeless Clincher',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '584' }],
      tire: {
        bsdMm: 584,
        widthMm: 60,
        tubelessReady: false,
        hooklessCompatible: false,
      },
    };
    const hookedClincherResult = evaluateBundleCompatibility([kom275Cvx, tubedClincher275], undefined);
    expect(hookedClincherResult.status).toBe('compatible');
    expect(hookedClincherResult.mismatches).toEqual([]);
    expect(hookedClincherResult.warnings).toEqual([]);

    // 6. Narrower gravel tire (WTB Venture 650x47, recommended 19-25mm) emits TIRE_RIM_WIDTH_RECOMMENDATION warning on 30mm rim
    const narrowRecWarning = evaluateBundleCompatibility([kom275Cvx, wtbVenture650b], undefined);
    expect(narrowRecWarning.status).toBe('compatible');
    expect(narrowRecWarning.mismatches).toEqual([]);
    expect(
      narrowRecWarning.warnings.some((w) => w.code === 'TIRE_RIM_WIDTH_RECOMMENDATION'),
    ).toBe(true);
  });

  it('rejects spoke-hole, wheel BSD, frame wheel-size, and sub-rim-width tire mismatches', () => {
    // Spoke-hole mismatches: 32H rims vs 28H hubs
    const rim275OnHub28 = evaluateBundleCompatibility([kom275Cvx, i9Front28h], undefined);
    expect(rim275OnHub28.status).toBe('mismatch');
    expect(rim275OnHub28.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    const rim29OnHub28 = evaluateBundleCompatibility([kom29, i9Rear28hXd], undefined);
    expect(rim29OnHub28.status).toBe('mismatch');
    expect(rim29OnHub28.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    // Wheel BSD mismatches between rim and tire
    const rim275WithTire29 = evaluateBundleCompatibility([kom275, maxxisDhf29], undefined);
    expect(rim275WithTire29.status).toBe('mismatch');
    expect(rim275WithTire29.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    const rim29WithTire275 = evaluateBundleCompatibility([kom29, maxxisDhr275], undefined);
    expect(rim29WithTire275.status).toBe('mismatch');
    expect(rim29WithTire275.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    // Frame wheel-size mismatch: 29" KOM Tough i30 on 27.5"-only Santa Cruz 5010 CC v4
    const rim29On5010 = evaluateBuildCompatibility([kom29], { frame: frame5010M });
    expect(rim29On5010.status).toBe('mismatch');
    expect(rim29On5010.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd')).toBe(
      true,
    );

    // Tire width not exceeding 30mm internal rim width
    const tooNarrowTire: CompatibilityPart = {
      name: 'Synthetic 700x28c Road Tire',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
      tire: {
        bsdMm: 622,
        widthMm: 28,
        tubelessReady: true,
      },
    };
    const narrowTireMismatch = evaluateBundleCompatibility([kom29, tooNarrowTire], undefined);
    expect(narrowTireMismatch.status).toBe('mismatch');
    expect(
      narrowTireMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);
  });
});
