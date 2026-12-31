import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Cannondale CAAD13 Disc Fork (MY20+) part family', () => {
  const fork55 = getPart('openbikespec.org/part/cannondale/caad13-disc-fork-55mm');
  const fork45 = getPart('openbikespec.org/part/cannondale/caad13-disc-fork-45mm');

  // Rigid road frames omitting headset SHIS allow pairing with the 1-1/8 to 1-1/4 in stock forks.
  const allez54 = getFrame('openbikespec.org/frame/specialized/allez/2025/54');
  const caledonia54 = getFrame('openbikespec.org/frame/cervelo/caledonia/gen2/54');

  const shimano105MechParts = getBundleParts('openbikespec.org/bundle/shimano/105-r7100-2x12-11-34t');
  const sramRivalAxsParts = getBundleParts('openbikespec.org/bundle/sram/rival-axs-2x12-10-36t', {
    includeOptional: false,
  });
  const pf86Bb = getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf86-5');
  const enduraceM = getFrame('openbikespec.org/frame/canyon/endurace-cf/r129/m');

  const roadWheelsetHg11 = getPart(
    'openbikespec.org/part/dt-swiss/er-1600-spline-30-700c-centerlock-hg-11',
  );
  const roadWheelsetXdr = getPart(
    'openbikespec.org/part/dt-swiss/er-1600-spline-30-700c-centerlock-xdr',
  );
  const boostWheelset = getPart(
    'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
  );
  const tire700x28 = getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c');
  const tire700x30 = getPart('openbikespec.org/part/vittoria/corsa-n-ext-tlr-700x30c');
  const tire700x32 = getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c');
  const rotor160 = getPart('openbikespec.org/part/shimano/rt-cl800-160mm');
  const rotor180 = getPart('openbikespec.org/part/shimano/rt-cl800-180mm');
  const stem = getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm');
  const handlebar = getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm');
  const seatpost272 = getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm');
  const saddle = getPart('openbikespec.org/part/fizik/tempo-argo-r5-150mm');
  const pedals = getPart('openbikespec.org/part/shimano/pd-r7000');

  const postMountCaliper = getPart('openbikespec.org/part/shimano/br-m8120');
  const headsetIs42Is52 = getPart('openbikespec.org/part/chris-king/dropset-2');

  it('publishes both size-split offset variants with verified specs and honest omissions', () => {
    for (const [fork, offsetMm] of [
      [fork55, 55],
      [fork45, 45],
    ] as const) {
      expect(fork.brand).toBe('Cannondale');
      expect(fork.model).toBe('CAAD13 Disc Fork');
      expect(fork.type).toBe('fork');
      expect(fork.weightGrams).toBeNull();
      expect(fork.weightSource).toBeUndefined();
      expect(fork.provenance?.originCountries).toEqual([]);
      expect(fork.fork).toEqual({ offsetMm, travelMm: 0 });
      expect(fork.clearances).toEqual([
        { bsdMm: 622, position: 'front', maxTireWidthMm: 30 },
      ]);
      expect(fork.mounts).toEqual([{ location: 'fork_blade', kind: 'fender' }]);
      expect(fork.interfaces).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            role: 'axle',
            position: 'front',
            spec: '12x100',
            params: { threadPitchMm: 1 },
          }),
          expect.objectContaining({ role: 'steerer', spec: '28.6_threadless' }),
          expect.objectContaining({ role: 'crown_race', spec: '33' }),
          expect.objectContaining({
            role: 'brake_mount',
            position: 'front',
            spec: 'flat_mount',
            params: { nativeRotorMm: 140, maxRotorMm: 160 },
          }),
        ]),
      );
    }
  });

  it('accepts valid 2x12 road builds using the 55 mm and 45 mm offset forks', () => {
    const mech105Build = evaluateBuildCompatibility(
      [
        ...shimano105MechParts,
        roadWheelsetHg11,
        tire700x28,
        rotor160,
        stem,
        handlebar,
        seatpost272,
        saddle,
        pedals,
      ],
      { frame: allez54, stockFork: fork55 },
    );
    expect(mech105Build.status).toBe('no_known_conflicts');
    expect(mech105Build.mismatches).toEqual([]);
    // Zero-interface saddle and pedal parts account for unknownParts: 2.
    expect(mech105Build.unknownParts).toBe(2);

    const rivalAxsBuild = evaluateBuildCompatibility(
      [
        ...sramRivalAxsParts,
        pf86Bb,
        roadWheelsetXdr,
        tire700x30,
        rotor160,
        stem,
        handlebar,
        seatpost272,
      ],
      { frame: enduraceM, stockFork: fork45 },
    );
    expect(rivalAxsBuild.status).toBe('compatible');
    expect(rivalAxsBuild.mismatches).toEqual([]);
    expect(rivalAxsBuild.unknownParts).toBe(0);

    // Rigid 0 mm fork also clears rigid-only frame travel checks as a standalone fork part.
    const forkSwapCheck = evaluateBuildCompatibility([fork55], { frame: allez54 });
    expect(forkSwapCheck.status).toBe('compatible');
    expect(forkSwapCheck.mismatches).toEqual([]);
  });

  it('rejects tire clearance, rotor size, axle, brake mount, and crown race mismatches', () => {
    // 700x32c exceeds 30 mm front clearance on the CAAD13 Disc fork (warning when rear frame clears 38 mm, mismatch on fork alone).
    const wideTireWithFrame = evaluateBuildCompatibility([tire700x32], {
      frame: enduraceM,
      stockFork: fork55,
    });
    expect(wideTireWithFrame.warnings.some((w) => w.code === 'TIRE_POSITION_CLEARANCE')).toBe(true);

    const wideTire = evaluateBuildCompatibility([tire700x32], { stockFork: fork55 });
    expect(wideTire.status).toBe('mismatch');
    expect(wideTire.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 180 mm rotor exceeds 160 mm front flat-mount max on the CAAD13 Disc fork.
    const oversizedRotor = evaluateBuildCompatibility([rotor180], { stockFork: fork55 });
    expect(oversizedRotor.status).toBe('mismatch');
    expect(
      oversizedRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // 15x110 Boost front hub mismatches 12x100 front fork dropout.
    const wrongAxle = evaluateBuildCompatibility([boostWheelset], {
      frame: enduraceM,
      stockFork: fork45,
    });
    expect(wrongAxle.status).toBe('mismatch');
    expect(wrongAxle.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    // Post-mount caliper mismatches flat_mount front brake mount.
    const wrongBrake = evaluateBuildCompatibility([postMountCaliper], {
      frame: enduraceM,
      stockFork: fork45,
    });
    expect(wrongBrake.status).toBe('mismatch');
    expect(wrongBrake.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    // 1-1/4 in (33 mm) crown race mismatches IS52/40 (1-1/2 in / 40 mm) headset and frame.
    const wrongHeadset = evaluateBuildCompatibility([headsetIs42Is52], {
      frame: enduraceM,
      stockFork: fork55,
    });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    const wrongFrameCrownRace = evaluateBuildCompatibility([fork55], { frame: caledonia54 });
    expect(wrongFrameCrownRace.status).toBe('mismatch');
    expect(wrongFrameCrownRace.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
      true,
    );
  });
});
