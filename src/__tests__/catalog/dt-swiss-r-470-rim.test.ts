import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type CompatibilityPart,
} from '../../compatibility.js';
import { getFrame, getPart } from './helpers.js';

describe('DT Swiss R 470 rim family', () => {
  const r470_24h = getPart('openbikespec.org/part/dt-swiss/r-470-700c-24h');
  const r470_28h = getPart('openbikespec.org/part/dt-swiss/r-470-700c-28h');
  const r470_32h = getPart('openbikespec.org/part/dt-swiss/r-470-700c-32h');

  const enduraceM = getFrame('openbikespec.org/frame/canyon/endurace-cf/r129/m');
  const enduraceFork = getPart(enduraceM.stockForkId!);

  const secan54r = getFrame('openbikespec.org/frame/fairlight/secan/3-0/54r');
  const secanFork = getPart(secan54r.stockForkId!);

  const santaCruz5010M = getFrame('openbikespec.org/frame/santa-cruz/5010-cc/v4/m-high');

  const cldFront32h = getPart('openbikespec.org/part/white-industries/cld-front-12x100-centerlock-32h');
  const cldRear32hHg = getPart(
    'openbikespec.org/part/white-industries/cld-rear-12x142-centerlock-32h-hg-11',
  );
  const cldRear32hXdr = getPart(
    'openbikespec.org/part/white-industries/cld-rear-12x142-centerlock-32h-xdr',
  );
  const son28Front32h = getPart('openbikespec.org/part/son/son-28-12-12x100-centerlock-32h');
  const i9Rear28hXd = getPart('openbikespec.org/part/industry-nine/1-1-rear-12x148-6-bolt-28h-xd');

  const gp5000_28 = getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c');
  const gp5000_32 = getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c');
  const corsaNext28 = getPart('openbikespec.org/part/vittoria/corsa-n-ext-tlr-700x28c');
  const cinturatoGravel45 = getPart(
    'openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x45c',
  );
  const rickXc57 = getPart('openbikespec.org/part/schwalbe/rick-xc-pro-29x2-25');
  const venture650b47 = getPart(
    'openbikespec.org/part/wtb/venture-650x47-tcs-light-fast-rolling-sg2',
  );

  it('publishes verified 24H/28H/32H weights, SKUs, and hooked 20mm 700C interface bounds', () => {
    const expectedWheelBsd = {
      role: 'wheel_bsd',
      spec: '622',
      params: {
        internalWidthMm: 20,
        hookless: false,
        minTireWidthMm: 23,
        maxTireWidthMm: 56,
      },
    };

    for (const [rim, holes, sku] of [
      [r470_24h, '24', 'RDR047DPN24S011543'],
      [r470_28h, '28', 'RDR047DPN28S011544'],
      [r470_32h, '32', 'RDR047DPN32S011545'],
    ] as const) {
      expect(rim.brand).toBe('DT Swiss');
      expect(rim.model).toBe('R 470');
      expect(rim.type).toBe('rim');
      expect(rim.maxSystemWeightKg).toBe(120);
      expect(rim.provenance?.originCountries).toEqual([]);
      expect(rim.weightGrams).toBe(450);
      expect(rim.weightSource).toBe('claimed');
      expect(rim.sku).toBe(sku);
      expect(rim.specs).toContain('596mm ERD');
      expect(rim.notes).toContain('Model designation R 470 700C 23 mm DB VI.');
      expect(rim.interfaces).toEqual([
        expectedWheelBsd,
        { role: 'spoke_holes', spec: holes },
      ]);
    }
  });

  it('accepts valid 24H, 28H, and 32H road and all-road builds with matching hubs, tires, and frames', () => {
    // 1. 32H road build on Canyon Endurace CF R129 + White Industries CLD 32H hubs + GP5000 S TR 700x28c
    const endurace32hBuild = evaluateBuildCompatibility(
      [r470_32h, cldFront32h, cldRear32hHg, gp5000_28],
      { frame: enduraceM, stockFork: enduraceFork },
    );
    expect(endurace32hBuild.status).toBe('compatible');
    expect(endurace32hBuild.mismatches).toEqual([]);
    expect(endurace32hBuild.warnings).toEqual([]);
    expect(endurace32hBuild.unknownParts).toBe(0);

    // 2. 32H endurance/gravel dynamo build on Fairlight Secan 3.0 + SON 28 + CLD XDR + Cinturato 700x45c
    const secanDynamoBuild = evaluateBuildCompatibility(
      [r470_32h, son28Front32h, cldRear32hXdr, cinturatoGravel45],
      { frame: secan54r, stockFork: secanFork },
    );
    expect(secanDynamoBuild.status).toBe('compatible');
    expect(secanDynamoBuild.mismatches).toEqual([]);
    expect(secanDynamoBuild.warnings).toEqual([]);
    expect(secanDynamoBuild.unknownParts).toBe(0);

    // 3. 24H and 28H builds on Canyon Endurace CF R129 with matching 12x100/12x142 road hubs and Vittoria Corsa N.EXT 700x28c
    for (const [rim, holes] of [
      [r470_24h, '24'],
      [r470_28h, '28'],
    ] as const) {
      const roadFrontHub: CompatibilityPart = {
        name: `Synthetic ${holes}H Road Front Hub`,
        type: 'hub',
        interfaces: [
          { role: 'axle', position: 'front', spec: '12x100' },
          { role: 'rotor_mount', spec: 'centerlock' },
          { role: 'spoke_holes', spec: holes },
        ],
      };
      const roadRearHub: CompatibilityPart = {
        name: `Synthetic ${holes}H Road Rear Hub`,
        type: 'hub',
        interfaces: [
          { role: 'axle', position: 'rear', spec: '12x142' },
          { role: 'rotor_mount', spec: 'centerlock' },
          { role: 'freehub', spec: 'XDR' },
          { role: 'spoke_holes', spec: holes },
        ],
      };
      const build = evaluateBuildCompatibility(
        [rim, roadFrontHub, roadRearHub, corsaNext28],
        { frame: enduraceM, stockFork: enduraceFork },
      );
      expect(build.status).toBe('compatible');
      expect(build.mismatches).toEqual([]);
      expect(build.warnings).toEqual([]);
      expect(build.unknownParts).toBe(0);
    }

    // 4. 32mm all-road tire on Canyon Endurace CF R129
    const endurace32cBuild = evaluateBuildCompatibility(
      [r470_32h, cldFront32h, cldRear32hHg, gp5000_32],
      { frame: enduraceM, stockFork: enduraceFork },
    );
    expect(endurace32cBuild.status).toBe('compatible');
    expect(endurace32cBuild.mismatches).toEqual([]);
    expect(endurace32cBuild.warnings).toEqual([]);

    // 5. Hooked rim (hookless: false) permits non-tubeless road clinchers and 23-56mm boundary tires
    const tubedClincher25: CompatibilityPart = {
      name: 'Synthetic 700x25c Non-Tubeless Clincher',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
      tire: {
        bsdMm: 622,
        widthMm: 25,
        tubelessReady: false,
        hooklessCompatible: false,
      },
    };
    const minBoundary23: CompatibilityPart = {
      name: 'Synthetic 700x23c Boundary Tire',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
      tire: {
        bsdMm: 622,
        widthMm: 23,
        tubelessReady: true,
      },
    };
    const maxBoundary56: CompatibilityPart = {
      name: 'Synthetic 700x56c Boundary Tire',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
      tire: {
        bsdMm: 622,
        widthMm: 56,
        tubelessReady: true,
      },
    };
    for (const tire of [tubedClincher25, minBoundary23, maxBoundary56]) {
      const result = evaluateBundleCompatibility([r470_28h, tire], undefined);
      expect(result.status).toBe('compatible');
      expect(result.mismatches).toEqual([]);
    }
  });

  it('rejects spoke-hole, wheel BSD, frame wheel-size, frame clearance, and tire-width mismatches', () => {
    // Spoke-hole mismatches across 24H, 28H, and 32H
    const rim24OnHub32 = evaluateBundleCompatibility([r470_24h, cldFront32h], undefined);
    expect(rim24OnHub32.status).toBe('mismatch');
    expect(rim24OnHub32.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    const rim28OnHub32 = evaluateBundleCompatibility([r470_28h, cldRear32hHg], undefined);
    expect(rim28OnHub32.status).toBe('mismatch');
    expect(rim28OnHub32.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    const rim32OnHub28 = evaluateBundleCompatibility([r470_32h, i9Rear28hXd], undefined);
    expect(rim32OnHub28.status).toBe('mismatch');
    expect(rim32OnHub28.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    // Wheel BSD mismatch: 700C (622) rim with 650B (584) tire
    const bsdMismatch = evaluateBundleCompatibility([r470_32h, venture650b47], undefined);
    expect(bsdMismatch.status).toBe('mismatch');
    expect(bsdMismatch.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    // Frame wheel-size mismatch: 700C R 470 on 27.5"-only Santa Cruz 5010 CC v4
    const frameBsdMismatch = evaluateBuildCompatibility([r470_28h], { frame: santaCruz5010M });
    expect(frameBsdMismatch.status).toBe('mismatch');
    expect(frameBsdMismatch.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd')).toBe(
      true,
    );

    // Frame tire-clearance mismatch: 45mm tire fits 56mm-max R 470 rim, exceeds 38mm-max Endurace CF
    const frameClearanceMismatch = evaluateBuildCompatibility(
      [r470_32h, cldFront32h, cldRear32hHg, cinturatoGravel45],
      { frame: enduraceM, stockFork: enduraceFork },
    );
    expect(frameClearanceMismatch.status).toBe('mismatch');
    expect(
      frameClearanceMismatch.mismatches.some(
        (m) => m.comparison.key === 'tire_clearance',
      ),
    ).toBe(true);

    // Tire width above 56mm rim maximum (57mm Schwalbe Rick XC Pro 29x2.25)
    const wideTireMismatch = evaluateBundleCompatibility([r470_32h, rickXc57], undefined);
    expect(wideTireMismatch.status).toBe('mismatch');
    expect(
      wideTireMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    // Tire width below 23mm rim minimum (20mm tire)
    const narrowTire: CompatibilityPart = {
      name: 'Synthetic 700x20c Narrow Tire',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
      tire: {
        bsdMm: 622,
        widthMm: 20,
        tubelessReady: false,
      },
    };
    const narrowTireMismatch = evaluateBundleCompatibility([r470_24h, narrowTire], undefined);
    expect(narrowTireMismatch.status).toBe('mismatch');
    expect(
      narrowTireMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);
  });
});
