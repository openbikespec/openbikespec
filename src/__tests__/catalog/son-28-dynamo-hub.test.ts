import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type CompatibilityPart,
} from '../../compatibility.js';
import { getFrame, getPart } from './helpers.js';

describe('SON 28 front dynamo hub family', () => {
  const son12_6Bolt = getPart('openbikespec.org/part/son/son-28-12-12x100-6-bolt-32h');
  const son15_6Bolt = getPart('openbikespec.org/part/son/son-28-15-15x100-6-bolt-32h');
  const sonQr_Cl = getPart('openbikespec.org/part/son/son-28-qr-100-centerlock-32h');

  const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
  const stigmataFork = getPart(stigmataM.stockForkId!);
  const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
  const cutthroatFork = getPart(cutthroat56.stockForkId!);
  const bridgeClubM = getFrame('openbikespec.org/frame/surly/bridge-club/gen1/m');
  const cocktailFork = getPart(bridgeClubM.stockForkId!);

  const rotor160_6Bolt = getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt');
  const rotor160_Cl = getPart('openbikespec.org/part/shimano/rt-cl800-160mm');
  const crest32hRim = getPart('openbikespec.org/part/stans/crest-mk4-29-32h');
  const arOffset32hRim = getPart('openbikespec.org/part/race-face/ar-offset-30-27-5-32h');

  it('accepts valid builds across 12x100 6-bolt, 15x100 6-bolt, and QR-100 Center Lock variants', () => {
    // 1. SON 28 12 (12x100, 6-bolt, 32H) on Santa Cruz Stigmata CC v4 gravel fork + 6-bolt rotor + 32H 700c rim
    const stigmata6BoltBuild = evaluateBuildCompatibility(
      [son12_6Bolt, rotor160_6Bolt, crest32hRim],
      { frame: stigmataM, stockFork: stigmataFork },
    );
    expect(stigmata6BoltBuild.status).toBe('compatible');
    expect(stigmata6BoltBuild.mismatches).toEqual([]);
    expect(stigmata6BoltBuild.warnings).toEqual([]);
    expect(stigmata6BoltBuild.unknownParts).toBe(0);

    // 2. SON 28 QR-100 Center Lock (32H) on Surly Bridge Club + Cocktail Fork + Center Lock rotor + 32H 27.5" rim
    const bridgeClubQrBuild = evaluateBuildCompatibility(
      [sonQr_Cl, rotor160_Cl, arOffset32hRim],
      { frame: bridgeClubM, stockFork: cocktailFork },
    );
    expect(bridgeClubQrBuild.status).toBe('compatible');
    expect(bridgeClubQrBuild.mismatches).toEqual([]);
    expect(bridgeClubQrBuild.warnings).toEqual([]);
    expect(bridgeClubQrBuild.unknownParts).toBe(0);

    // 3. SON 28 15 (15x100, 6-bolt, 32H) on a 15x100 touring/bikepacking fork + 6-bolt rotor + 32H 29er rim
    const synthetic15x100Fork: CompatibilityPart = {
      name: 'Synthetic 15x100 Bikepacking Fork',
      type: 'fork',
      interfaces: [
        { role: 'axle', position: 'front', spec: '15x100' },
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'crown_race', spec: '40' },
        { role: 'brake_mount', position: 'front', spec: 'post_mount', params: { maxRotorMm: 180 } },
      ],
    };
    const son15x100Build = evaluateBuildCompatibility(
      [son15_6Bolt, rotor160_6Bolt, crest32hRim],
      { frame: stigmataM, stockFork: synthetic15x100Fork },
    );
    expect(son15x100Build.status).toBe('compatible');
    expect(son15x100Build.mismatches).toEqual([]);
    expect(son15x100Build.warnings).toEqual([]);
    expect(son15x100Build.unknownParts).toBe(0);
  });

  it('rejects axle, rotor_mount, and spoke_holes mismatches on the new SON 28 variants', () => {
    // Axle mismatches against real catalog frames/forks
    const son12OnQrFork = evaluateBuildCompatibility([son12_6Bolt], {
      frame: bridgeClubM,
      stockFork: cocktailFork,
    });
    expect(son12OnQrFork.status).toBe('mismatch');
    expect(son12OnQrFork.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);

    const son15On12x100Fork = evaluateBuildCompatibility([son15_6Bolt], {
      frame: stigmataM,
      stockFork: stigmataFork,
    });
    expect(son15On12x100Fork.status).toBe('mismatch');
    expect(son15On12x100Fork.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);

    const son15OnBoostFork = evaluateBuildCompatibility([son15_6Bolt], {
      frame: cutthroat56,
      stockFork: cutthroatFork,
    });
    expect(son15OnBoostFork.status).toBe('mismatch');
    expect(son15OnBoostFork.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);

    const sonQrOn12x100Fork = evaluateBuildCompatibility([sonQr_Cl], {
      frame: stigmataM,
      stockFork: stigmataFork,
    });
    expect(sonQrOn12x100Fork.status).toBe('mismatch');
    expect(sonQrOn12x100Fork.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);

    // Rotor-mount mismatches: 6-bolt hubs reject Center Lock rotor; QR-100 Center Lock hub rejects 6-bolt rotor
    for (const sixBoltHub of [son12_6Bolt, son15_6Bolt]) {
      const hubWithClRotor = evaluateBundleCompatibility([sixBoltHub, rotor160_Cl], undefined);
      expect(hubWithClRotor.status).toBe('mismatch');
      expect(hubWithClRotor.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(
        true,
      );
    }

    const qrClWith6BoltRotor = evaluateBundleCompatibility([sonQr_Cl, rotor160_6Bolt], undefined);
    expect(qrClWith6BoltRotor.status).toBe('mismatch');
    expect(qrClWith6BoltRotor.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(
      true,
    );

    // Spoke-hole mismatch: 32H hub rejects 28H rim
    const synthetic28hRim: CompatibilityPart = {
      name: 'Synthetic 28H 700c Rim',
      type: 'rim',
      interfaces: [
        { role: 'wheel_bsd', spec: '622' },
        { role: 'spoke_holes', spec: '28' },
      ],
    };
    const son32hOn28hRim = evaluateBundleCompatibility([son12_6Bolt, synthetic28hRim], undefined);
    expect(son32hOn28hRim.status).toBe('mismatch');
    expect(son32hOn28hRim.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    // Position scoping: front-positioned rotor_mount and spoke_holes do not falsely conflict
    // with rear-positioned 6-bolt rotor or 28H rear rim in a mixed build
    const rear6BoltRotor: CompatibilityPart = {
      name: 'Synthetic Rear 160mm 6-Bolt Rotor',
      type: 'rotor',
      rotor: { diameterMm: 160, thicknessMm: 1.85 },
      interfaces: [{ role: 'rotor_mount', position: 'rear', spec: '6-bolt' }],
    };
    const rear28hRim: CompatibilityPart = {
      name: 'Synthetic Rear 28H 700c Rim',
      type: 'rim',
      interfaces: [
        { role: 'wheel_bsd', position: 'rear', spec: '622' },
        { role: 'spoke_holes', position: 'rear', spec: '28' },
      ],
    };
    const mixedFrontRearBuild = evaluateBuildCompatibility(
      [sonQr_Cl, rotor160_Cl, arOffset32hRim, rear6BoltRotor, rear28hRim],
      { frame: bridgeClubM, stockFork: cocktailFork },
    );
    expect(mixedFrontRearBuild.status).toBe('compatible');
    expect(mixedFrontRearBuild.mismatches).toEqual([]);
  });
});
