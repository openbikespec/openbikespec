import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type CompatibilityPart,
} from '../../compatibility.js';
import { getFrame, getPart } from './helpers.js';

describe('DT Swiss GR 531 rim family', () => {
  const gr531_650b_24h = getPart('openbikespec.org/part/dt-swiss/gr-531-650b-24h');
  const gr531_650b_28h = getPart('openbikespec.org/part/dt-swiss/gr-531-650b-28h');
  const gr531_650b_32h = getPart('openbikespec.org/part/dt-swiss/gr-531-650b-32h');
  const gr531_700c_24h = getPart('openbikespec.org/part/dt-swiss/gr-531-700c-24h');
  const gr531_700c_28h = getPart('openbikespec.org/part/dt-swiss/gr-531-700c-28h');
  const gr531_700c_32h = getPart('openbikespec.org/part/dt-swiss/gr-531-700c-32h');

  const secan54r = getFrame('openbikespec.org/frame/fairlight/secan/3-0/54r');
  const secanFork = getPart(secan54r.stockForkId!);

  const outbackM = getFrame('openbikespec.org/frame/ritchey/outback/2025/m');
  const outbackFork = getPart(outbackM.stockForkId!);

  const seiglaM = getFrame('openbikespec.org/frame/lauf/seigla/gen1/medium');
  const seiglaFork = getPart(seiglaM.stockForkId!);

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

  const terraSpeed650b40 = getPart(
    'openbikespec.org/part/continental/terra-speed-protection-650bx40',
  );
  const rambler650b47 = getPart('openbikespec.org/part/maxxis/rambler-650bx47-dual-exo-tr');
  const venture650b47 = getPart(
    'openbikespec.org/part/wtb/venture-650x47-tcs-light-fast-rolling-sg2',
  );
  const gp5000_28 = getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c');
  const gp5000_32 = getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c');
  const rambler700x40 = getPart('openbikespec.org/part/maxxis/rambler-700x40c-dual-exo-tr');
  const oracleRidge48 = getPart(
    'openbikespec.org/part/rene-herse/oracle-ridge-tc-700x48-standard',
  );
  const fleecerRidge55 = getPart(
    'openbikespec.org/part/rene-herse/fleecer-ridge-tc-700x55-standard',
  );
  const rekon275x260 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');
  const rekon29x260 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');

  it('publishes verified 650B and 700C 24H/28H/32H weights, SKUs, and hooked 24mm interface bounds', () => {
    const cases = [
      {
        rim: gr531_650b_24h,
        bsd: '584',
        holes: '24',
        sku: 'RDGR53BDPW24SA0772',
        weightGrams: 500,
        erdText: '556mm ERD',
      },
      {
        rim: gr531_650b_28h,
        bsd: '584',
        holes: '28',
        sku: 'RDGR53BDPW28SA0773',
        weightGrams: 500,
        erdText: '556mm ERD',
      },
      {
        rim: gr531_650b_32h,
        bsd: '584',
        holes: '32',
        sku: 'RDGR53BDPW32SA0774',
        weightGrams: 500,
        erdText: '556mm ERD',
      },
      {
        rim: gr531_700c_24h,
        bsd: '622',
        holes: '24',
        sku: 'RDGR53CDPW24SA0775',
        weightGrams: 535,
        erdText: '594mm ERD',
      },
      {
        rim: gr531_700c_28h,
        bsd: '622',
        holes: '28',
        sku: 'RDGR53CDPW28SA0776',
        weightGrams: 535,
        erdText: '594mm ERD',
      },
      {
        rim: gr531_700c_32h,
        bsd: '622',
        holes: '32',
        sku: 'RDGR53CDPW32SA0777',
        weightGrams: 535,
        erdText: '594mm ERD',
      },
    ] as const;

    for (const entry of cases) {
      expect(entry.rim.brand).toBe('DT Swiss');
      expect(entry.rim.model).toBe('GR 531');
      expect(entry.rim.type).toBe('rim');
      expect(entry.rim.maxSystemWeightKg).toBe(130);
      expect(entry.rim.provenance?.originCountries).toEqual([]);
      expect(entry.rim.weightGrams).toBe(entry.weightGrams);
      expect(entry.rim.weightSource).toBe('claimed');
      expect(entry.rim.sku).toBe(entry.sku);
      expect(entry.rim.specs).toContain(entry.erdText);
      expect(entry.rim.notes).toContain('27 mm');
      expect(entry.rim.notes).toContain('1200 N');
      expect(entry.rim.interfaces).toEqual([
        {
          role: 'wheel_bsd',
          spec: entry.bsd,
          params: {
            internalWidthMm: 24,
            hookless: false,
            minTireWidthMm: 29,
            maxTireWidthMm: 66,
          },
        },
        { role: 'spoke_holes', spec: entry.holes },
      ]);
    }
  });

  it('accepts valid 650B and 700C 24H/28H/32H gravel builds with matching hubs, tires, and frames', () => {
    // 1. 650B 32H on Fairlight Secan 3.0 + White Industries CLD 32H hubs + Terra Speed 650bx40
    const secan650bBuild = evaluateBuildCompatibility(
      [gr531_650b_32h, cldFront32h, cldRear32hXdr, terraSpeed650b40],
      { frame: secan54r, stockFork: secanFork },
    );
    expect(secan650bBuild.status).toBe('compatible');
    expect(secan650bBuild.mismatches).toEqual([]);
    expect(secan650bBuild.warnings).toEqual([]);
    expect(secan650bBuild.unknownParts).toBe(0);

    // 2. 650B 32H dynamo build on Ritchey Outback + SON 28 + CLD HG-11 + Maxxis Rambler 650bx47
    const outbackDynamo650bBuild = evaluateBuildCompatibility(
      [gr531_650b_32h, son28Front32h, cldRear32hHg, rambler650b47],
      { frame: outbackM, stockFork: outbackFork },
    );
    expect(outbackDynamo650bBuild.status).toBe('compatible');
    expect(outbackDynamo650bBuild.mismatches).toEqual([]);
    expect(outbackDynamo650bBuild.warnings).toEqual([]);
    expect(outbackDynamo650bBuild.unknownParts).toBe(0);

    // 3. 700C 32H on Lauf Seigla + White Industries CLD 32H hubs + Rene Herse Fleecer Ridge 700x55
    const seigla700cBuild = evaluateBuildCompatibility(
      [gr531_700c_32h, cldFront32h, cldRear32hXdr, fleecerRidge55],
      { frame: seiglaM, stockFork: seiglaFork },
    );
    expect(seigla700cBuild.status).toBe('compatible');
    expect(seigla700cBuild.mismatches).toEqual([]);
    expect(seigla700cBuild.warnings).toEqual([]);
    expect(seigla700cBuild.unknownParts).toBe(0);

    // 4. 700C 32H dynamo build on Fairlight Secan 3.0 + SON 28 + CLD XDR + Oracle Ridge 700x48
    const secan700cDynamoBuild = evaluateBuildCompatibility(
      [gr531_700c_32h, son28Front32h, cldRear32hXdr, oracleRidge48],
      { frame: secan54r, stockFork: secanFork },
    );
    expect(secan700cDynamoBuild.status).toBe('compatible');
    expect(secan700cDynamoBuild.mismatches).toEqual([]);
    expect(secan700cDynamoBuild.warnings).toEqual([]);
    expect(secan700cDynamoBuild.unknownParts).toBe(0);

    // 5. 24H and 28H builds across 650B (Fairlight Secan) and 700C (Lauf Seigla) with matching hubs
    for (const [holes, rim650b, rim700c] of [
      ['24', gr531_650b_24h, gr531_700c_24h],
      ['28', gr531_650b_28h, gr531_700c_28h],
    ] as const) {
      const gravelFrontHub: CompatibilityPart = {
        name: `Synthetic ${holes}H Gravel Front Hub`,
        type: 'hub',
        interfaces: [
          { role: 'axle', position: 'front', spec: '12x100' },
          { role: 'rotor_mount', spec: 'centerlock' },
          { role: 'spoke_holes', spec: holes },
        ],
      };
      const gravelRearHub: CompatibilityPart = {
        name: `Synthetic ${holes}H Gravel Rear Hub`,
        type: 'hub',
        interfaces: [
          { role: 'axle', position: 'rear', spec: '12x142' },
          { role: 'rotor_mount', spec: 'centerlock' },
          { role: 'freehub', spec: 'XDR' },
          { role: 'spoke_holes', spec: holes },
        ],
      };

      const build650b = evaluateBuildCompatibility(
        [rim650b, gravelFrontHub, gravelRearHub, venture650b47],
        { frame: secan54r, stockFork: secanFork },
      );
      expect(build650b.status).toBe('compatible');
      expect(build650b.mismatches).toEqual([]);
      expect(build650b.warnings).toEqual([]);

      const build700c = evaluateBuildCompatibility(
        [rim700c, gravelFrontHub, gravelRearHub, gp5000_32],
        { frame: seiglaM, stockFork: seiglaFork },
      );
      expect(build700c.status).toBe('compatible');
      expect(build700c.mismatches).toEqual([]);
      expect(build700c.warnings).toEqual([]);
    }

    // 6. Hooked rim (hookless: false) permits non-tubeless clinchers and 29-66mm boundary tires (including 66mm Maxxis Rekon 2.60")
    const tubedClincher35: CompatibilityPart = {
      name: 'Synthetic 700x35c Non-Tubeless Clincher',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
      tire: {
        bsdMm: 622,
        widthMm: 35,
        tubelessReady: false,
        hooklessCompatible: false,
      },
    };
    const minBoundary29: CompatibilityPart = {
      name: 'Synthetic 650bx29 Boundary Tire',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '584' }],
      tire: {
        bsdMm: 584,
        widthMm: 29,
        tubelessReady: true,
      },
    };
    expect(evaluateBundleCompatibility([gr531_700c_28h, tubedClincher35], undefined).status).toBe(
      'compatible',
    );
    expect(evaluateBundleCompatibility([gr531_650b_24h, minBoundary29], undefined).status).toBe(
      'compatible',
    );
    expect(evaluateBundleCompatibility([gr531_650b_32h, rekon275x260], undefined).status).toBe(
      'compatible',
    );
    expect(evaluateBundleCompatibility([gr531_700c_32h, rekon29x260], undefined).status).toBe(
      'compatible',
    );
  });

  it('rejects spoke-hole, wheel BSD, frame wheel-size, frame clearance, and tire-width mismatches', () => {
    // Spoke-hole mismatches across 24H, 28H, and 32H
    const rim24OnHub32 = evaluateBundleCompatibility([gr531_650b_24h, cldFront32h], undefined);
    expect(rim24OnHub32.status).toBe('mismatch');
    expect(rim24OnHub32.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    const rim28OnHub32 = evaluateBundleCompatibility([gr531_700c_28h, cldRear32hXdr], undefined);
    expect(rim28OnHub32.status).toBe('mismatch');
    expect(rim28OnHub32.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    const rim32OnHub28 = evaluateBundleCompatibility([gr531_650b_32h, i9Rear28hXd], undefined);
    expect(rim32OnHub28.status).toBe('mismatch');
    expect(rim32OnHub28.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    // Wheel BSD mismatches between rim and tire
    const rim650bWithTire700c = evaluateBundleCompatibility(
      [gr531_650b_32h, rambler700x40],
      undefined,
    );
    expect(rim650bWithTire700c.status).toBe('mismatch');
    expect(rim650bWithTire700c.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    const rim700cWithTire650b = evaluateBundleCompatibility(
      [gr531_700c_32h, venture650b47],
      undefined,
    );
    expect(rim700cWithTire650b.status).toBe('mismatch');
    expect(rim700cWithTire650b.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    // Frame wheel-size checks: 650B GR 531 on 700C-only Lauf Seigla warns UNDECLARED_WHEEL_SIZE; 700C GR 531 on 27.5"-only Santa Cruz 5010 mismatches
    const rim650bOnSeigla = evaluateBuildCompatibility([gr531_650b_32h], { frame: seiglaM });
    expect(rim650bOnSeigla.status).toBe('compatible');
    expect(rim650bOnSeigla.warnings.some((w) => w.code === 'UNDECLARED_WHEEL_SIZE')).toBe(true);

    const rim700cOn5010 = evaluateBuildCompatibility([gr531_700c_28h], { frame: santaCruz5010M });
    expect(rim700cOn5010.status).toBe('mismatch');
    expect(rim700cOn5010.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd')).toBe(
      true,
    );

    // Frame tire-clearance mismatch: 55mm tire fits 66mm-max GR 531, exceeds 48mm-max Ritchey Outback 700C clearance
    const frameClearanceMismatch = evaluateBuildCompatibility(
      [gr531_700c_32h, cldFront32h, cldRear32hHg, fleecerRidge55],
      { frame: outbackM, stockFork: outbackFork },
    );
    expect(frameClearanceMismatch.status).toBe('mismatch');
    expect(
      frameClearanceMismatch.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    // Tire width below 29mm rim minimum (28mm Continental GP5000 S TR 700x28c)
    const narrow700cMismatch = evaluateBundleCompatibility([gr531_700c_24h, gp5000_28], undefined);
    expect(narrow700cMismatch.status).toBe('mismatch');
    expect(
      narrow700cMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    // Tire width above 66mm rim maximum (68mm synthetic tires in 650B and 700C)
    const wide650bTire: CompatibilityPart = {
      name: 'Synthetic 27.5x2.70 Wide Tire',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '584' }],
      tire: {
        bsdMm: 584,
        widthMm: 68,
        tubelessReady: true,
      },
    };
    const wide650bMismatch = evaluateBundleCompatibility([gr531_650b_32h, wide650bTire], undefined);
    expect(wide650bMismatch.status).toBe('mismatch');
    expect(
      wide650bMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    const wide700cTire: CompatibilityPart = {
      name: 'Synthetic 29x2.70 Wide Tire',
      type: 'tire',
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
      tire: {
        bsdMm: 622,
        widthMm: 68,
        tubelessReady: true,
      },
    };
    const wide700cMismatch = evaluateBundleCompatibility([gr531_700c_32h, wide700cTire], undefined);
    expect(wide700cMismatch.status).toBe('mismatch');
    expect(
      wide700cMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);
  });
});
