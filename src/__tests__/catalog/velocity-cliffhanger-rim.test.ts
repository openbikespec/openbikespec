import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type CompatibilityPart,
} from '../../compatibility.js';
import { getFrame, getPart } from './helpers.js';

describe('Velocity Cliffhanger rim family', () => {
  const ch700c28 = getPart('openbikespec.org/part/velocity/cliffhanger-700c-28h');
  const ch700c32 = getPart('openbikespec.org/part/velocity/cliffhanger-700c-32h');
  const ch700c36 = getPart('openbikespec.org/part/velocity/cliffhanger-700c-36h');

  const ch650b28 = getPart('openbikespec.org/part/velocity/cliffhanger-650b-28h');
  const ch650b32 = getPart('openbikespec.org/part/velocity/cliffhanger-650b-32h');
  const ch650b36 = getPart('openbikespec.org/part/velocity/cliffhanger-650b-36h');

  const ch26_20 = getPart('openbikespec.org/part/velocity/cliffhanger-26-20h');
  const ch26_24 = getPart('openbikespec.org/part/velocity/cliffhanger-26-24h');
  const ch26_28 = getPart('openbikespec.org/part/velocity/cliffhanger-26-28h');
  const ch26_32 = getPart('openbikespec.org/part/velocity/cliffhanger-26-32h');
  const ch26_36 = getPart('openbikespec.org/part/velocity/cliffhanger-26-36h');

  const ch24_32 = getPart('openbikespec.org/part/velocity/cliffhanger-24-32h');
  const ch24_36 = getPart('openbikespec.org/part/velocity/cliffhanger-24-36h');

  const ch20_24 = getPart('openbikespec.org/part/velocity/cliffhanger-20-24h');
  const ch20_28 = getPart('openbikespec.org/part/velocity/cliffhanger-20-28h');
  const ch20_32 = getPart('openbikespec.org/part/velocity/cliffhanger-20-32h');
  const ch20_36 = getPart('openbikespec.org/part/velocity/cliffhanger-20-36h');

  const bridgeClubM = getFrame('openbikespec.org/frame/surly/bridge-club/gen1/m');
  const bridgeClubFork = getPart(bridgeClubM.stockForkId!);

  const stargazerM = getFrame('openbikespec.org/frame/tumbleweed/stargazer/gen2/m');
  const stargazerFork = getPart(stargazerM.stockForkId!);

  const santaCruz5010M = getFrame('openbikespec.org/frame/santa-cruz/5010-cc/v4/m-high');

  const son28Qr100_32h = getPart('openbikespec.org/part/son/son-28-qr-100-centerlock-32h');
  const son28BoostCl32h = getPart('openbikespec.org/part/son/son-28-15-110-centerlock-32h');
  const i9Rear32hMs = getPart(
    'openbikespec.org/part/industry-nine/1-1-rear-12x148-6-bolt-32h-micro-spline',
  );
  const i9Front28h = getPart('openbikespec.org/part/industry-nine/1-1-front-15x110-6-bolt-28h');
  const i9Rear28hXd = getPart('openbikespec.org/part/industry-nine/1-1-rear-12x148-6-bolt-28h-xd');

  const cannonball700x45 = getPart(
    'openbikespec.org/part/teravail/cannonball-gen-2-700x45c-durable',
  );
  const fleecer700x55 = getPart(
    'openbikespec.org/part/rene-herse/fleecer-ridge-tc-700x55-standard',
  );
  const rambler650x47 = getPart('openbikespec.org/part/maxxis/rambler-650bx47-dual-exo-tr');
  const minionDhr275x24 = getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr');
  const rambler700x40 = getPart('openbikespec.org/part/maxxis/rambler-700x40c-dual-exo-tr');
  const terraSpeed650x40 = getPart(
    'openbikespec.org/part/continental/terra-speed-protection-650bx40',
  );
  const rekon29x26 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
  const rekon275x26 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');

  it('publishes verified 700c, 650b, 26", 24", and 20" weights, ERDs, US origin, and 25mm interfaces', () => {
    const expectedEntries = [
      [ch700c28, '622', '28', 675, '598.0mm ERD'],
      [ch700c32, '622', '32', 675, '598.0mm ERD'],
      [ch700c36, '622', '36', 675, '598.0mm ERD'],
      [ch650b28, '584', '28', 625, '560.0mm ERD'],
      [ch650b32, '584', '32', 625, '560.0mm ERD'],
      [ch650b36, '584', '36', 625, '560.0mm ERD'],
      [ch26_20, '559', '20', 600, '535.0mm ERD'],
      [ch26_24, '559', '24', 600, '535.0mm ERD'],
      [ch26_28, '559', '28', 600, '535.0mm ERD'],
      [ch26_32, '559', '32', 600, '535.0mm ERD'],
      [ch26_36, '559', '36', 600, '535.0mm ERD'],
      [ch24_32, '507', '32', 530, '484.0mm ERD'],
      [ch24_36, '507', '36', 530, '484.0mm ERD'],
      [ch20_24, '406', '24', 430, '381.0mm ERD'],
      [ch20_28, '406', '28', 430, '381.0mm ERD'],
      [ch20_32, '406', '32', 430, '381.0mm ERD'],
      [ch20_36, '406', '36', 430, '381.0mm ERD'],
    ] as const;

    for (const [rim, bsd, holes, weightGrams, erdLabel] of expectedEntries) {
      expect(rim.brand).toBe('Velocity');
      expect(rim.model).toBe('Cliffhanger');
      expect(rim.type).toBe('rim');
      expect(rim.sku).toBeUndefined();
      expect(rim.provenance?.originCountries).toEqual(['US']);
      expect(rim.weightGrams).toBe(weightGrams);
      expect(rim.weightSource).toBe('claimed');
      expect(rim.specs).toContain(erdLabel);
      expect(rim.interfaces).toEqual([
        {
          role: 'wheel_bsd',
          spec: bsd,
          params: {
            internalWidthMm: 25,
            minTireWidthMm: 45,
            maxTireWidthMm: 65,
          },
        },
        { role: 'spoke_holes', spec: holes },
      ]);
    }

    expect(ch24_32.notes).toContain('Shopify variant JSON lists 600 g');
    expect(ch24_36.notes).toContain('Shopify variant JSON lists 600 g');
  });

  it('accepts valid 700c, 650b, 26", 24", and 20" builds across matching hubs, tires, and frames', () => {
    // 1. 700c 32H touring build on Surly Bridge Club + SON 28 QR-100 + Teravail Cannonball 700x45c
    const qrRear32hHg: CompatibilityPart = {
      name: 'Synthetic QR-135 32H Touring Rear Hub',
      type: 'hub',
      interfaces: [
        { role: 'axle', position: 'rear', spec: 'QR-135' },
        { role: 'rotor_mount', spec: '6-bolt' },
        { role: 'freehub', spec: 'HG' },
        { role: 'spoke_holes', spec: '32' },
      ],
    };
    const bridgeClub700cBuild = evaluateBuildCompatibility(
      [ch700c32, son28Qr100_32h, qrRear32hHg, cannonball700x45],
      { frame: bridgeClubM, stockFork: bridgeClubFork },
    );
    expect(bridgeClub700cBuild.status).toBe('compatible');
    expect(bridgeClub700cBuild.mismatches).toEqual([]);
    expect(bridgeClub700cBuild.warnings).toEqual([]);
    expect(bridgeClub700cBuild.unknownParts).toBe(0);

    // 2. 700c 32H bikepacking build on Tumbleweed Stargazer + SON 28 Boost + i9 1/1 rear + Rene Herse Fleecer Ridge 700x55
    const stargazer700cBuild = evaluateBuildCompatibility(
      [ch700c32, son28BoostCl32h, i9Rear32hMs, fleecer700x55],
      { frame: stargazerM, stockFork: stargazerFork },
    );
    expect(stargazer700cBuild.status).toBe('compatible');
    expect(stargazer700cBuild.mismatches).toEqual([]);
    expect(stargazer700cBuild.warnings).toEqual([]);
    expect(stargazer700cBuild.unknownParts).toBe(0);

    // 3. 650b 28H build on Tumbleweed Stargazer + i9 1/1 28H Boost hubs + Maxxis Rambler 650x47
    const stargazer650b28Build = evaluateBuildCompatibility(
      [ch650b28, i9Front28h, i9Rear28hXd, rambler650x47],
      { frame: stargazerM, stockFork: stargazerFork },
    );
    expect(stargazer650b28Build.status).toBe('compatible');
    expect(stargazer650b28Build.mismatches).toEqual([]);
    expect(stargazer650b28Build.warnings).toEqual([]);
    expect(stargazer650b28Build.unknownParts).toBe(0);

    // 4. 650b 32H build on Surly Bridge Club + SON 28 QR-100 + Maxxis Rambler 650x47
    const bridgeClub650bBuild = evaluateBuildCompatibility(
      [ch650b32, son28Qr100_32h, qrRear32hHg, rambler650x47],
      { frame: bridgeClubM, stockFork: bridgeClubFork },
    );
    expect(bridgeClub650bBuild.status).toBe('compatible');
    expect(bridgeClub650bBuild.mismatches).toEqual([]);
    expect(bridgeClub650bBuild.warnings).toEqual([]);
    expect(bridgeClub650bBuild.unknownParts).toBe(0);

    // Wide-Trail 27.5x2.40" tire fits the 650b Cliffhanger width bounds (45-65mm) with TIRE_RIM_WIDTH_RECOMMENDATION warning
    const wideTrailWarning = evaluateBundleCompatibility([ch650b32, minionDhr275x24], undefined);
    expect(wideTrailWarning.status).toBe('compatible');
    expect(wideTrailWarning.mismatches).toEqual([]);
    expect(wideTrailWarning.warnings.some((w) => w.code === 'TIRE_RIM_WIDTH_RECOMMENDATION')).toBe(
      true,
    );

    // 5. 26" (559mm) 32H build on Surly Bridge Club with 54mm clincher tire
    const clincher26x21: CompatibilityPart = {
      name: 'Synthetic 26x2.1" Touring Clincher Tire',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '559' }],
      tire: {
        bsdMm: 559,
        widthMm: 54,
        tubelessReady: false,
      },
    };
    const bridgeClub26Build = evaluateBuildCompatibility(
      [ch26_32, son28Qr100_32h, qrRear32hHg, clincher26x21],
      { frame: bridgeClubM, stockFork: bridgeClubFork },
    );
    expect(bridgeClub26Build.status).toBe('compatible');
    expect(bridgeClub26Build.mismatches).toEqual([]);
    expect(bridgeClub26Build.warnings).toEqual([]);
    expect(bridgeClub26Build.unknownParts).toBe(0);

    // 6. 26" (20H/24H/28H/36H), 24" (507mm, 32H/36H), and 20" (406mm, 24H/28H/32H/36H) wheelset pairings
    for (const [rim, bsd, holes] of [
      [ch700c28, 622, '28'],
      [ch700c36, 622, '36'],
      [ch650b36, 584, '36'],
      [ch26_20, 559, '20'],
      [ch26_24, 559, '24'],
      [ch26_28, 559, '28'],
      [ch26_36, 559, '36'],
      [ch24_32, 507, '32'],
      [ch24_36, 507, '36'],
      [ch20_24, 406, '24'],
      [ch20_28, 406, '28'],
      [ch20_32, 406, '32'],
      [ch20_36, 406, '36'],
    ] as const) {
      const hub: CompatibilityPart = {
        name: `Synthetic ${holes}H Hub`,
        type: 'hub',
        interfaces: [
          { role: 'axle', position: 'front', spec: 'QR-100' },
          { role: 'rotor_mount', spec: '6-bolt' },
          { role: 'spoke_holes', spec: holes },
        ],
      };
      const tire: CompatibilityPart = {
        name: `Synthetic ${bsd}x50 Tire`,
        type: 'tire',
        interfaces: [{ role: 'wheel_bsd', spec: String(bsd) }],
        tire: {
          bsdMm: bsd,
          widthMm: 50,
          tubelessReady: true,
        },
      };
      const result = evaluateBundleCompatibility([rim, hub, tire], undefined);
      expect(result.status).toBe('compatible');
      expect(result.mismatches).toEqual([]);
      expect(result.warnings).toEqual([]);
    }
  });

  it('rejects spoke-hole, wheel BSD, frame wheel-size, frame clearance, and tire-width mismatches', () => {
    // Spoke-hole mismatches: 28H/36H/24H/20H rims vs mismatched hubs
    const rim700c28OnHub32 = evaluateBundleCompatibility([ch700c28, son28Qr100_32h], undefined);
    expect(rim700c28OnHub32.status).toBe('mismatch');
    expect(rim700c28OnHub32.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    const rim24_36OnHub32 = evaluateBundleCompatibility([ch24_36, son28Qr100_32h], undefined);
    expect(rim24_36OnHub32.status).toBe('mismatch');
    expect(rim24_36OnHub32.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    const rim26_20OnHub28 = evaluateBundleCompatibility([ch26_20, i9Front28h], undefined);
    expect(rim26_20OnHub28.status).toBe('mismatch');
    expect(rim26_20OnHub28.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    const rim20_24OnHub28 = evaluateBundleCompatibility([ch20_24, i9Rear28hXd], undefined);
    expect(rim20_24OnHub28.status).toBe('mismatch');
    expect(rim20_24OnHub28.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    // Wheel BSD mismatches between rim and tire
    const bsd700cWith650b = evaluateBundleCompatibility([ch700c32, rambler650x47], undefined);
    expect(bsd700cWith650b.status).toBe('mismatch');
    expect(bsd700cWith650b.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    const bsd24With700c = evaluateBundleCompatibility([ch24_32, fleecer700x55], undefined);
    expect(bsd24With700c.status).toBe('mismatch');
    expect(bsd24With700c.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    // Frame wheel-size mismatch: 700c (622mm) exceeds 27.5"-only Santa Cruz 5010 CC v4;
    // smaller undeclared wheel sizes (26"/24"/20") emit UNDECLARED_WHEEL_SIZE warnings.
    const frameBsdMismatch = evaluateBuildCompatibility([ch700c32], { frame: santaCruz5010M });
    expect(frameBsdMismatch.status).toBe('mismatch');
    expect(frameBsdMismatch.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd')).toBe(
      true,
    );

    for (const smallerRim of [ch26_32, ch24_32, ch20_32]) {
      const smallerWarn = evaluateBuildCompatibility([smallerRim], { frame: santaCruz5010M });
      expect(smallerWarn.status).toBe('compatible');
      expect(smallerWarn.mismatches).toEqual([]);
      expect(smallerWarn.warnings.some((w) => w.code === 'UNDECLARED_WHEEL_SIZE')).toBe(true);
    }

    // Frame tire-clearance mismatch: 55mm Fleecer Ridge fits 700c Cliffhanger (45-65mm) but exceeds Bridge Club 47mm 700c max
    const bridgeClubClearanceMismatch = evaluateBuildCompatibility(
      [ch700c32, son28Qr100_32h, fleecer700x55],
      { frame: bridgeClubM, stockFork: bridgeClubFork },
    );
    expect(bridgeClubClearanceMismatch.status).toBe('mismatch');
    expect(
      bridgeClubClearanceMismatch.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    // Tire width below 45mm rim minimum (40mm gravel tires on 25mm internal width Cliffhanger)
    const narrow700cMismatch = evaluateBundleCompatibility([ch700c32, rambler700x40], undefined);
    expect(narrow700cMismatch.status).toBe('mismatch');
    expect(
      narrow700cMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    const narrow650bMismatch = evaluateBundleCompatibility([ch650b32, terraSpeed650x40], undefined);
    expect(narrow650bMismatch.status).toBe('mismatch');
    expect(
      narrow650bMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    // Tire width above 65mm rim maximum (66mm Rekon 2.6" tires on 700c/650b Cliffhanger)
    const wide700cMismatch = evaluateBundleCompatibility([ch700c32, rekon29x26], undefined);
    expect(wide700cMismatch.status).toBe('mismatch');
    expect(
      wide700cMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    const wide650bMismatch = evaluateBundleCompatibility([ch650b32, rekon275x26], undefined);
    expect(wide650bMismatch.status).toBe('mismatch');
    expect(
      wide650bMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);
  });
});
