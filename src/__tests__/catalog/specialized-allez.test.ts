import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Specialized Allez (2025) frame family', () => {
  const sizes = [
    { size: '44', stackMm: 519, reachMm: 356, maxInsertionMm: 185, chainstayLengthMm: 420 },
    { size: '49', stackMm: 536, reachMm: 359, maxInsertionMm: 205, chainstayLengthMm: 420 },
    { size: '52', stackMm: 552, reachMm: 364, maxInsertionMm: 235, chainstayLengthMm: 425 },
    { size: '54', stackMm: 569, reachMm: 370, maxInsertionMm: 255, chainstayLengthMm: 425 },
    { size: '56', stackMm: 590, reachMm: 378, maxInsertionMm: 275, chainstayLengthMm: 425 },
    { size: '58', stackMm: 610, reachMm: 386, maxInsertionMm: 295, chainstayLengthMm: 425 },
    { size: '61', stackMm: 643, reachMm: 392, maxInsertionMm: 325, chainstayLengthMm: 425 },
  ] as const;

  const shimano105MechParts = getBundleParts('openbikespec.org/bundle/shimano/105-r7100-2x12-11-34t');
  const sramRivalAxsParts = getBundleParts('openbikespec.org/bundle/sram/rival-axs-2x12-10-36t');
  const forceXplrParts = getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t');

  const roadWheelsetHg11 = getPart(
    'openbikespec.org/part/dt-swiss/er-1600-spline-30-700c-centerlock-hg-11',
  );
  const roadWheelsetXdr = getPart(
    'openbikespec.org/part/dt-swiss/er-1600-spline-30-700c-centerlock-xdr',
  );
  const boostWheelset = getPart(
    'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
  );
  const tire700x30 = getPart('openbikespec.org/part/vittoria/corsa-n-ext-tlr-700x30c');
  const tire700x32 = getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c');
  const tire700x37 = getPart('openbikespec.org/part/vittoria/terreno-t30-gravel-endurance-700x37c');
  const rotor160 = getPart('openbikespec.org/part/shimano/rt-cl700-160mm');
  const stem = getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm');
  const handlebar = getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm');
  const seatpost272 = getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm');
  const saddle = getPart('openbikespec.org/part/fizik/tempo-argo-r5-150mm');
  const pedals = getPart('openbikespec.org/part/shimano/pd-r7000');

  const bbT47 = getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5');
  const dropper309 = getPart('openbikespec.org/part/bikeyoke/revive-3-0-30-9-160mm');
  const postMountCaliper = getPart('openbikespec.org/part/shimano/br-m8120');
  const suspensionFork40 = getPart('openbikespec.org/part/cane-creek/invert-cs-40mm');
  const headsetIs42Is52 = getPart('openbikespec.org/part/chris-king/dropset-2');

  it('publishes all 7 sizes with verified geometry, clearances, mounts, and honest omissions', () => {
    for (const { size, stackMm, reachMm, maxInsertionMm, chainstayLengthMm } of sizes) {
      const frame = getFrame(`openbikespec.org/frame/specialized/allez/2025/${size}`);
      expect(frame.brand).toBe('Specialized');
      expect(frame.model).toBe('Allez');
      expect(frame.modelYear).toBe(2025);
      expect(frame.discipline).toBe('road');
      expect(frame.material).toBe('aluminum');
      expect(frame.barStyle).toBe('drop-bar');
      expect(frame.weightGrams).toBeNull();
      expect(frame.weightSource).toBeUndefined();
      expect(frame.maxSystemWeightKg).toBe(125);
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.stockForkId).toBeUndefined();
      expect(frame.forkTravelRangeMm).toEqual({ min: 0, max: 0 });
      expect(frame.geometry?.stackMm).toBe(stackMm);
      expect(frame.geometry?.reachMm).toBe(reachMm);
      expect(frame.geometry?.chainstayLengthMm).toBe(chainstayLengthMm);
      expect(frame.geometry?.fork).toEqual({ offsetMm: 47, axleToCrownMm: 378, travelMm: 0 });
      expect(frame.clearances).toEqual([
        { bsdMm: 622, position: 'rear', maxTireWidthMm: 35, withFendersMm: 32 },
      ]);
      expect(frame.drivetrain).toEqual({
        frontDerailleurCompatible: true,
        mechanicalShiftingCompatible: true,
      });

      expect(frame.interfaces?.some((i) => i.role === 'headset')).toBe(false);
      const seatpostIface = frame.interfaces?.find((i) => i.role === 'seatpost');
      expect(seatpostIface?.spec).toBe('27.2');
      expect(seatpostIface?.params).toEqual({
        minInsertionMm: 100,
        maxInsertionMm,
      });

      expect(
        frame.mounts?.some((m) => m.location === 'rear_dropout' && m.kind === 'rack' && m.maxLoadKg === 25),
      ).toBe(true);
      expect(
        frame.mounts?.some((m) => m.location === 'seatstay' && m.kind === 'fender'),
      ).toBe(true);
      expect(
        frame.mounts?.some((m) => m.location === 'chainstay' && m.kind === 'fender'),
      ).toBe(true);
      expect(
        frame.mounts?.some((m) => m.location === 'rear_dropout' && m.kind === 'fender'),
      ).toBe(true);
    }
  });

  it('accepts valid 2x12 mechanical and wireless road builds', () => {
    const frame54 = getFrame('openbikespec.org/frame/specialized/allez/2025/54');
    const mech105Build = evaluateBuildCompatibility(
      [
        ...shimano105MechParts,
        roadWheelsetHg11,
        tire700x30,
        rotor160,
        stem,
        handlebar,
        seatpost272,
        saddle,
        pedals,
      ],
      { frame: frame54 },
    );
    expect(mech105Build.status).toBe('no_known_conflicts');
    expect(mech105Build.mismatches).toEqual([]);
    // Zero-interface saddle and pedal parts account for unknownParts: 2;
    // front/steerer interfaces emit UNCHECKED_FRONT_WITHOUT_FORK because stockForkId is omitted.
    expect(mech105Build.unknownParts).toBe(2);
    expect(
      mech105Build.warnings.every(
        (w) =>
          w.code === 'UNCHECKED_FRONT_WITHOUT_FORK' || w.code === 'FRAME_MIN_SEATPOST_INSERTION',
      ),
    ).toBe(true);
    expect(mech105Build.warnings.some((w) => w.code === 'FRAME_MIN_SEATPOST_INSERTION')).toBe(true);
    expect(mech105Build.warnings.length).toBeGreaterThan(0);

    const frame56 = getFrame('openbikespec.org/frame/specialized/allez/2025/56');
    const rivalAxsBuild = evaluateBuildCompatibility(
      [
        ...sramRivalAxsParts,
        roadWheelsetXdr,
        tire700x32,
        rotor160,
        stem,
        handlebar,
        seatpost272,
      ],
      { frame: frame56 },
    );
    expect(rivalAxsBuild.status).toBe('compatible');
    expect(rivalAxsBuild.mismatches).toEqual([]);
    expect(rivalAxsBuild.unknownParts).toBe(0);
    expect(
      rivalAxsBuild.warnings.every(
        (w) =>
          w.code === 'UNCHECKED_FRONT_WITHOUT_FORK' || w.code === 'FRAME_MIN_SEATPOST_INSERTION',
      ),
    ).toBe(true);
    expect(rivalAxsBuild.warnings.some((w) => w.code === 'FRAME_MIN_SEATPOST_INSERTION')).toBe(true);
  });

  it('rejects tire clearance, BB shell, seatpost, axle, hanger, brake mount, and fork travel mismatches', () => {
    const frame54 = getFrame('openbikespec.org/frame/specialized/allez/2025/54');

    // 700x37c exceeds 35 mm rear clearance
    const wideTire = evaluateBuildCompatibility([tire700x37], { frame: frame54 });
    expect(wideTire.status).toBe('mismatch');
    expect(wideTire.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // T47-85.5 bottom bracket mismatches BSA-68 shell
    const wrongBb = evaluateBuildCompatibility([bbT47], { frame: frame54 });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // 30.9 mm seatpost mismatches 27.2 mm seat tube
    const wrongPost = evaluateBuildCompatibility([dropper309], { frame: frame54 });
    expect(wrongPost.status).toBe('mismatch');
    expect(wrongPost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // 12x148 Boost rear wheelset mismatches 12x142 rear dropout
    const wrongAxle = evaluateBuildCompatibility([boostWheelset], { frame: frame54 });
    expect(wrongAxle.status).toBe('mismatch');
    expect(wrongAxle.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    // UDH Full Mount rear derailleur mismatches standard hanger
    const udhRd = evaluateBuildCompatibility(forceXplrParts, { frame: frame54 });
    expect(udhRd.status).toBe('mismatch');
    expect(udhRd.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(true);

    // Post-mount caliper mismatches rear flat_mount
    const wrongBrake = evaluateBuildCompatibility([postMountCaliper], { frame: frame54 });
    expect(wrongBrake.status).toBe('mismatch');
    expect(wrongBrake.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    // 40 mm suspension fork mismatches rigid-only forkTravelRangeMm { min: 0, max: 0 }
    const suspensionSwap = evaluateBuildCompatibility([suspensionFork40], { frame: frame54 });
    expect(suspensionSwap.status).toBe('mismatch');
    expect(suspensionSwap.mismatches.some((m) => m.comparison.key === 'fork::travel_range')).toBe(true);

    // Proprietary 1-3/8" lower headset bearing: frame omits headset so aftermarket IS42/IS52 headset stays unknown
    const unknownHeadset = evaluateBuildCompatibility([headsetIs42Is52], { frame: frame54 });
    expect(unknownHeadset.status).toBe('unknown');
    expect(unknownHeadset.unknownParts).toBe(1);
  });
});
