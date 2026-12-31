import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Santa Cruz Chameleon 8 frame family', () => {
  const sizes = [
    { slug: 's', label: 'S', sku: '68-24248-2-808-0199', minHeight: 1520, maxHeight: 1650 },
    { slug: 'm', label: 'M', sku: '68-24248-3-808-0199', minHeight: 1650, maxHeight: 1770 },
    { slug: 'l', label: 'L', sku: '68-24248-4-808-0199', minHeight: 1770, maxHeight: 1850 },
    { slug: 'xl', label: 'XL', sku: '68-24248-5-808-0199', minHeight: 1850, maxHeight: 1980 },
  ] as const;

  const headsetIs41Is52 = getPart('openbikespec.org/part/cane-creek/40-is41-is52-40');
  const headsetZs44Zs56 = getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40');
  const pike130Fork = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm');
  const pike140Fork = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm');
  const pike120Fork = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm');
  const zeb170Fork = getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-170mm-44mm');
  const loamStem35 = getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm');
  const scRiserBar35 = getPart('openbikespec.org/part/santa-cruz/riser-carbon-bar-35mm-20mm');
  const loamGrips = getPart('openbikespec.org/part/pnw-components/loam-grips-regular');
  const silveradoSaddle = getPart('openbikespec.org/part/wtb/silverado-265-medium-cromoly');
  const pedalsM8100 = getPart('openbikespec.org/part/shimano/pd-m8100');
  const loamDropper316 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm');
  const loamDropper309 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-30-9-150mm');
  const loamLever = getPart('openbikespec.org/part/pnw-components/loam-lever-gen2');
  const gxTransmissionParts = getBundleParts(
    'openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t',
  );
  const deoreM6100Parts = getBundleParts('openbikespec.org/bundle/shimano/deore-m6100-1x12-10-51t');
  const bbDubT47 = getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5');
  const wheelsetXmc29 = getPart(
    'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
  );
  const tireRekon29x260 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
  const tireRekon275x260 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');
  const brakeDb8 = getPart('openbikespec.org/part/sram/db-db8-a1');
  const brakeLeverSlx = getPart('openbikespec.org/part/shimano/bl-m7100');
  const brakeCaliperXt = getPart('openbikespec.org/part/shimano/br-m8120');
  const rotorHs2180 = getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-centerlock');
  const rotorRtCl800203 = getPart('openbikespec.org/part/shimano/rt-cl800-203mm');

  it('publishes all 4 size variants with verified SKUs, geometry, clearances, mounts, and standards', () => {
    for (const { slug, label, sku, minHeight, maxHeight } of sizes) {
      const frame = getFrame(`openbikespec.org/frame/santa-cruz/chameleon/v8/${slug}`);
      expect(frame.brand).toBe('Santa Cruz');
      expect(frame.model).toBe('Chameleon');
      expect(frame.revision).toBe('v8');
      expect(frame.sizeLabel).toBe(label);
      expect(frame.sku).toBe(sku);
      expect(frame.discipline).toBe('trail');
      expect(frame.material).toBe('aluminum');
      expect(frame.barStyle).toBe('flat-bar');
      expect(frame.stockForkId).toBeUndefined();
      expect(frame.weightGrams).toBeNull();
      expect(frame.weightSource).toBeUndefined();
      expect(frame.maxSystemWeightKg).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.riderHeightMm).toEqual({ min: minHeight, max: maxHeight });
      expect(frame.forkTravelRangeMm).toEqual({ min: 130, max: 140 });
      expect(frame.geometry?.rearTravelMm).toBe(0);
      expect(frame.geometry?.headTubeAngleDeg).toBe(65);
      expect(frame.geometry?.bbDropMm).toBe(56);
      expect(frame.geometry?.bbHeightMm).toBe(315);
      expect(frame.geometry?.chainstayLengthMm).toBe(425);
      expect(frame.geometry?.chainstayRangeMm).toEqual({ min: 425, max: 437 });
      expect(frame.geometry?.fork).toEqual({ offsetMm: 42, travelMm: 130 });
      expect(frame.clearances).toEqual([
        { bsdMm: 622, position: 'rear', maxTireWidthMm: 66 },
        { bsdMm: 584, position: 'rear', maxTireWidthMm: 71.1 },
      ]);
      expect(frame.drivetrain).toEqual({
        frontDerailleurCompatible: false,
        maxChainring1xTeeth: 34,
        mechanicalShiftingCompatible: true,
      });
      expect(frame.mounts).toHaveLength(2);
      expect(frame.mounts?.[0]).toMatchObject({ location: 'down_tube', kind: 'boss', bolts: 2, count: 1 });
      expect(frame.mounts?.[1]).toMatchObject({
        location: 'down_tube_underside',
        kind: 'boss',
        bolts: 3,
        count: 1,
      });

      const seatpostIface = frame.interfaces?.find((i) => i.role === 'seatpost');
      expect(seatpostIface?.spec).toBe('31.6');
      expect(seatpostIface?.params?.minInsertionMm).toBe(80);
      expect(seatpostIface?.params?.dropperRouting).toBe('internal');

      const rearBrake = frame.interfaces?.find(
        (i) => i.role === 'brake_mount' && i.position === 'rear',
      );
      expect(rearBrake?.spec).toBe('post_mount');
      expect(rearBrake?.params?.nativeRotorMm).toBe(180);
      expect(rearBrake?.params?.maxRotorMm).toBe(203);
    }
  });

  it('accepts valid 29er UDH Transmission, 29er mechanical Shimano 203mm-rotor, and MX mullet builds', () => {
    const frameL = getFrame('openbikespec.org/frame/santa-cruz/chameleon/v8/l');
    const build29UdhCore = evaluateBuildCompatibility(
      [
        headsetIs41Is52,
        pike130Fork,
        loamStem35,
        scRiserBar35,
        loamDropper316,
        loamLever,
        wheelsetXmc29,
        tireRekon29x260,
        brakeDb8,
        rotorHs2180,
        ...gxTransmissionParts,
      ],
      { frame: frameL },
    );
    expect(build29UdhCore.status).toBe('compatible');
    expect(build29UdhCore.mismatches).toEqual([]);
    expect(build29UdhCore.warnings).toEqual([]);
    expect(build29UdhCore.unknownParts).toBe(0);

    const build29UdhComplete = evaluateBuildCompatibility(
      [
        headsetIs41Is52,
        pike130Fork,
        loamStem35,
        scRiserBar35,
        loamGrips,
        silveradoSaddle,
        pedalsM8100,
        loamDropper316,
        loamLever,
        wheelsetXmc29,
        tireRekon29x260,
        brakeDb8,
        rotorHs2180,
        ...gxTransmissionParts,
      ],
      { frame: frameL },
    );
    expect(build29UdhComplete.status).toBe('no_known_conflicts');
    expect(build29UdhComplete.mismatches).toEqual([]);
    expect(build29UdhComplete.warnings).toEqual([]);

    const frameM = getFrame('openbikespec.org/frame/santa-cruz/chameleon/v8/m');
    const wheelset29MicroSpline: CompatibilityPart = {
      name: 'Synthetic 29er Boost Center Lock Micro Spline Wheelset',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'front', spec: '15x110' },
        { role: 'axle', position: 'rear', spec: '12x148' },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'Micro Spline' },
        { role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 30, hookless: false } },
      ],
    };
    const build29Mech = evaluateBuildCompatibility(
      [
        headsetIs41Is52,
        pike140Fork,
        loamStem35,
        scRiserBar35,
        loamDropper316,
        loamLever,
        wheelset29MicroSpline,
        tireRekon29x260,
        brakeLeverSlx,
        brakeCaliperXt,
        rotorRtCl800203,
        ...deoreM6100Parts,
      ],
      { frame: frameM },
    );
    expect(build29Mech.status).toBe('compatible');
    expect(build29Mech.mismatches).toEqual([]);
    expect(build29Mech.warnings).toEqual([]);
    expect(build29Mech.unknownParts).toBe(0);

    const frameS = getFrame('openbikespec.org/frame/santa-cruz/chameleon/v8/s');
    const mxWheelset: CompatibilityPart = {
      name: 'Synthetic MX Boost Wheelset (29 Front, 27.5 Rear, Center Lock, XD)',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'front', spec: '15x110' },
        { role: 'axle', position: 'rear', spec: '12x148' },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'XD' },
        { role: 'wheel_bsd', position: 'front', spec: '622', params: { internalWidthMm: 30, hookless: false } },
        { role: 'wheel_bsd', position: 'rear', spec: '584', params: { internalWidthMm: 30, hookless: false } },
      ],
    };
    const frontTire29x260: CompatibilityPart = {
      ...tireRekon29x260,
      interfaces: [{ role: 'wheel_bsd', position: 'front', spec: '622' }],
    };
    const rearTire275x260: CompatibilityPart = {
      ...tireRekon275x260,
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '584' }],
    };
    const buildMx = evaluateBuildCompatibility(
      [
        headsetIs41Is52,
        pike130Fork,
        loamStem35,
        scRiserBar35,
        loamDropper316,
        loamLever,
        mxWheelset,
        frontTire29x260,
        rearTire275x260,
        brakeDb8,
        rotorHs2180,
        ...gxTransmissionParts,
      ],
      { frame: frameS },
    );
    expect(buildMx.status).toBe('compatible');
    expect(buildMx.mismatches).toEqual([]);
    expect(buildMx.warnings).toEqual([]);
    expect(buildMx.unknownParts).toBe(0);
  });

  it('rejects fork travel, headset, BB, rear axle, seatpost, tire clearance, rotor limit, and 1x drivetrain mismatches', () => {
    const frameXl = getFrame('openbikespec.org/frame/santa-cruz/chameleon/v8/xl');

    const shortFork = evaluateBuildCompatibility([pike120Fork], { frame: frameXl });
    expect(shortFork.status).toBe('compatible');
    expect(shortFork.warnings.some((w) => w.code === 'FORK_TRAVEL_BELOW_MIN')).toBe(true);

    const longFork = evaluateBuildCompatibility([zeb170Fork], { frame: frameXl });
    expect(longFork.status).toBe('mismatch');
    expect(longFork.mismatches.some((m) => m.comparison.key === 'fork::travel_range')).toBe(true);

    const wrongHeadset = evaluateBuildCompatibility([headsetZs44Zs56], { frame: frameXl });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    const wrongBb = evaluateBuildCompatibility([bbDubT47], { frame: frameXl });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const nonBoostRearWheel: CompatibilityPart = {
      name: 'Synthetic 12x142 Non-Boost Rear Wheel',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'rear', spec: '12x142' },
        { role: 'wheel_bsd', position: 'rear', spec: '622' },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'XD' },
      ],
    };
    const wrongAxle = evaluateBuildCompatibility([nonBoostRearWheel], { frame: frameXl });
    expect(wrongAxle.status).toBe('mismatch');
    expect(wrongAxle.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    const wrongSeatpost = evaluateBuildCompatibility([loamDropper309], { frame: frameXl });
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const oversized29RearTire: CompatibilityPart = {
      name: 'Synthetic 29x2.80" Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 71.1 },
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '622' }],
    };
    const tire29Conflict = evaluateBuildCompatibility([oversized29RearTire], { frame: frameXl });
    expect(tire29Conflict.status).toBe('mismatch');
    expect(tire29Conflict.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    const oversized275RearTire: CompatibilityPart = {
      name: 'Synthetic 27.5x3.00" Tire',
      type: 'tire',
      tire: { bsdMm: 584, widthMm: 76.2 },
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '584' }],
    };
    const tire275Conflict = evaluateBuildCompatibility([oversized275RearTire], { frame: frameXl });
    expect(tire275Conflict.status).toBe('mismatch');
    expect(tire275Conflict.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    const oversizedRearRotor: CompatibilityPart = {
      name: 'Synthetic 220mm Rear Rotor',
      type: 'rotor',
      rotor: { diameterMm: 220, thicknessMm: 2 },
      interfaces: [{ role: 'rotor_mount', position: 'rear', spec: '6-bolt' }],
    };
    const rotorConflict = evaluateBuildCompatibility([oversizedRearRotor], { frame: frameXl });
    expect(rotorConflict.status).toBe('mismatch');
    expect(rotorConflict.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit')).toBe(
      true,
    );

    const oversized1xCrank: CompatibilityPart = {
      name: 'Synthetic 36T 1x Boost Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [36], chainlineMm: 52 },
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'mtb' } }],
    };
    const ringConflict = evaluateBuildCompatibility([oversized1xCrank], { frame: frameXl });
    expect(ringConflict.status).toBe('mismatch');
    expect(
      ringConflict.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    const doubleCrank: CompatibilityPart = {
      name: 'Synthetic 36/22T 2x Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [36, 22], chainlineMm: 51.8 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'mtb' } }],
    };
    const fdConflict = evaluateBuildCompatibility([doubleCrank], { frame: frameXl });
    expect(fdConflict.status).toBe('mismatch');
    expect(
      fdConflict.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur'),
    ).toBe(true);
  });
});
