import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Yeti SB120 (MY27) frame family', () => {
  const sizes = [
    { slug: 'xs', label: 'XS', minHeight: 1450, maxHeight: 1600, bbHeight: 335, maxInsertion: 232.2 },
    { slug: 'sm', label: 'SM', minHeight: 1550, maxHeight: 1700, bbHeight: 337, maxInsertion: 242.8 },
    { slug: 'md', label: 'MD', minHeight: 1650, maxHeight: 1800, bbHeight: 337, maxInsertion: 277.4 },
    { slug: 'lg', label: 'LG', minHeight: 1780, maxHeight: 1910, bbHeight: 337, maxInsertion: 316.8 },
    { slug: 'xl', label: 'XL', minHeight: 1850, maxHeight: 2010, bbHeight: 337, maxInsertion: 331 },
    { slug: 'xxl', label: 'XXL', minHeight: 1950, maxHeight: 2100, bbHeight: 337, maxInsertion: 331 },
  ] as const;

  const stockShock = getPart('openbikespec.org/part/fox/float-factory-190x45');
  const floatSlShock = getPart('openbikespec.org/part/fox/float-sl-factory-190x45');
  const wrongShock210x55 = getPart('openbikespec.org/part/fox/float-x-factory-210x55');

  const pike140Fork = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm');
  const pike120Fork = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm');
  const lyrik150Fork = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-150mm-44mm');
  const lyrik160Fork = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');

  const headsetIs41Is52 = getPart('openbikespec.org/part/cane-creek/40-is41-is52-40');
  const headsetIs42Is52 = getPart('openbikespec.org/part/cane-creek/40-is42-is52-40');

  const loamStem35 = getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm');
  const loamBar35 = getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm');
  const loamGrips = getPart('openbikespec.org/part/pnw-components/loam-grips-regular');
  const silveradoSaddle = getPart('openbikespec.org/part/wtb/silverado-265-medium-cromoly');
  const pedalsM8100 = getPart('openbikespec.org/part/shimano/pd-m8100');

  const revive160Post = getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm');
  const revive185Post = getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm');
  const reviveMax349 = getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm');
  const triggyLong = getPart('openbikespec.org/part/bikeyoke/triggy-alpha-long');

  const x0TransmissionParts = getBundleParts(
    'openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t',
  );
  const eagle90Parts = getBundleParts(
    'openbikespec.org/bundle/sram/eagle-90-transmission-1x12-10-52t',
  );
  const xtM8200Parts = getBundleParts('openbikespec.org/bundle/shimano/deore-xt-m8200-1x12-10-51t');
  const bbMt801 = getPart('openbikespec.org/part/shimano/bb-mt801');
  const bbDubPf92 = getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92');
  const apex40tCrank = getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm');
  const gx52mmCrank = getPart('openbikespec.org/part/sram/fc-gx-1-c1-32t-170mm');

  const reserve30SlXd = getPart('openbikespec.org/part/reserve/30-sl-carbon-29-boost-dt350-6-bolt-xd');
  const rekon29x260 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
  const minionDhf29x250 = getPart(
    'openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr',
  );

  const brakeMaven = getPart('openbikespec.org/part/sram/db-mvn-slv-a1');
  const rotorHs2180 = getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt');
  const rotorHs2200 = getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-6-bolt');
  const rotorCln160 = getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt');

  it('publishes all 6 sizes (XS-XXL) with verified geometry, clearances, mounts, and standards', () => {
    for (const { slug, label, minHeight, maxHeight, bbHeight, maxInsertion } of sizes) {
      const frame = getFrame(`openbikespec.org/frame/yeti/sb120/2027/${slug}`);
      expect(frame.brand).toBe('Yeti');
      expect(frame.model).toBe('SB120');
      expect(frame.modelYear).toBe(2027);
      expect(frame.sizeLabel).toBe(label);
      expect(frame.discipline).toBe('trail');
      expect(frame.material).toBe('carbon');
      expect(frame.barStyle).toBe('flat-bar');
      expect(frame.stockForkId).toBeUndefined();
      expect(frame.stockShockId).toBe(stockShock.id);
      expect(frame.weightGrams).toBeNull();
      expect(frame.weightSource).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.riderHeightMm).toEqual({ min: minHeight, max: maxHeight });
      expect(frame.forkTravelRangeMm).toEqual({ min: 130, max: 150 });
      expect(frame.maxForkAxleToCrownMm).toBe(564);
      expect(frame.geometry?.headTubeAngleDeg).toBe(66.1);
      expect(frame.geometry?.seatTubeAngleDeg).toBe(76);
      expect(frame.geometry?.bbHeightMm).toBe(bbHeight);
      expect(frame.geometry?.rearTravelMm).toBe(120);
      expect(frame.geometry?.fork).toEqual({
        travelMm: 140,
        offsetMm: 44,
        axleToCrownMm: 556,
      });
      expect(frame.clearances).toEqual([
        { bsdMm: 622, position: 'rear', maxTireWidthMm: 66 },
      ]);
      expect(frame.drivetrain).toEqual({
        frontDerailleurCompatible: false,
        maxChainring1xTeeth: 34,
        chainlineRangeMm: { min: 55, max: 55 },
        mechanicalShiftingCompatible: true,
      });
      expect(frame.mounts).toEqual([
        { location: 'down_tube', kind: 'boss', bolts: 2, count: 1 },
      ]);

      const seatpostIface = frame.interfaces?.find((i) => i.role === 'seatpost');
      expect(seatpostIface?.spec).toBe('31.6');
      expect(seatpostIface?.params).toEqual({
        diameterMm: 31.6,
        maxInsertionMm: maxInsertion,
        dropperRouting: 'internal',
      });

      const rearBrake = frame.interfaces?.find(
        (i) => i.role === 'brake_mount' && i.position === 'rear',
      );
      expect(rearBrake?.spec).toBe('post_mount');
      expect(rearBrake?.params).toEqual({ nativeRotorMm: 180, maxRotorMm: 203 });

      const shockIface = frame.interfaces?.find((i) => i.role === 'rear_shock');
      expect(shockIface?.spec).toBe('190x45');
      expect(shockIface?.params).toEqual({
        eyeToEyeMm: 190,
        strokeMm: 45,
        upperHardwareMm: '36x8',
      });
    }
  });

  it('accepts valid 29er X0 AXS, Eagle 90 + 150mm Lyrik, and XT M8200 complete builds', () => {
    const frameMd = getFrame('openbikespec.org/frame/yeti/sb120/2027/md');
    const buildMdX0Core = evaluateBuildCompatibility(
      [
        headsetIs41Is52,
        pike140Fork,
        loamStem35,
        loamBar35,
        revive160Post,
        triggyLong,
        reserve30SlXd,
        rekon29x260,
        brakeMaven,
        rotorHs2180,
        ...x0TransmissionParts,
      ],
      { frame: frameMd, stockShock },
    );
    expect(buildMdX0Core.status).toBe('compatible');
    expect(buildMdX0Core.mismatches).toEqual([]);
    expect(buildMdX0Core.warnings).toEqual([]);
    expect(buildMdX0Core.unknownParts).toBe(0);

    const buildMdComplete = evaluateBuildCompatibility(
      [
        headsetIs41Is52,
        pike140Fork,
        loamStem35,
        loamBar35,
        loamGrips,
        silveradoSaddle,
        pedalsM8100,
        revive160Post,
        triggyLong,
        reserve30SlXd,
        minionDhf29x250,
        brakeMaven,
        rotorHs2180,
        ...eagle90Parts,
      ],
      { frame: frameMd, stockShock },
    );
    expect(buildMdComplete.status).toBe('no_known_conflicts');
    expect(buildMdComplete.mismatches).toEqual([]);
    expect(buildMdComplete.warnings).toEqual([]);

    const frameLg = getFrame('openbikespec.org/frame/yeti/sb120/2027/lg');
    const wheelset29MicroSpline: CompatibilityPart = {
      name: 'Synthetic 29er Boost 6-Bolt Micro Spline Wheelset',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'front', spec: '15x110' },
        { role: 'axle', position: 'rear', spec: '12x148' },
        { role: 'rotor_mount', spec: '6-bolt' },
        { role: 'freehub', spec: 'Micro Spline' },
        { role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 30, hookless: false } },
      ],
    };
    const buildLgXt150 = evaluateBuildCompatibility(
      [
        floatSlShock,
        headsetIs41Is52,
        lyrik150Fork,
        loamStem35,
        loamBar35,
        revive185Post,
        triggyLong,
        wheelset29MicroSpline,
        minionDhf29x250,
        brakeMaven,
        rotorHs2200,
        bbMt801,
        ...xtM8200Parts,
      ],
      { frame: frameLg },
    );
    expect(buildLgXt150.status).toBe('compatible');
    expect(buildLgXt150.mismatches).toEqual([]);
    expect(buildLgXt150.warnings).toEqual([]);
    expect(buildLgXt150.unknownParts).toBe(0);
  });

  it('rejects shock, fork travel/A2C, headset, BB, axle, dropper, tire, rotor, and drivetrain mismatches', () => {
    const frameMd = getFrame('openbikespec.org/frame/yeti/sb120/2027/md');
    const frameSm = getFrame('openbikespec.org/frame/yeti/sb120/2027/sm');

    const wrongShock = evaluateBuildCompatibility([wrongShock210x55], { frame: frameMd });
    expect(wrongShock.status).toBe('mismatch');
    expect(wrongShock.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);

    const shortFork = evaluateBuildCompatibility([pike120Fork], { frame: frameMd, stockShock });
    expect(shortFork.status).toBe('compatible');
    expect(shortFork.warnings.some((w) => w.code === 'FORK_TRAVEL_BELOW_MIN')).toBe(true);

    const longFork = evaluateBuildCompatibility([lyrik160Fork], { frame: frameMd, stockShock });
    expect(longFork.status).toBe('mismatch');
    expect(longFork.mismatches.some((m) => m.comparison.key === 'fork::travel_range')).toBe(true);
    expect(longFork.mismatches.some((m) => m.comparison.key === 'fork::max_axle_to_crown')).toBe(
      true,
    );

    const wrongHeadset = evaluateBuildCompatibility([headsetIs42Is52], {
      frame: frameMd,
      stockShock,
    });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    const wrongBb = evaluateBuildCompatibility([bbDubPf92], { frame: frameMd, stockShock });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const nonBoostWheel: CompatibilityPart = {
      name: 'Synthetic 12x142 Non-Boost Rear Wheel',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'rear', spec: '12x142' },
        { role: 'wheel_bsd', position: 'rear', spec: '622' },
        { role: 'rotor_mount', spec: '6-bolt' },
        { role: 'freehub', spec: 'XD' },
      ],
    };
    const wrongAxle = evaluateBuildCompatibility([nonBoostWheel], { frame: frameMd, stockShock });
    expect(wrongAxle.status).toBe('mismatch');
    expect(wrongAxle.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    const wrongSeatpost = evaluateBuildCompatibility([reviveMax349], {
      frame: frameMd,
      stockShock,
    });
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const smDropperWarn = evaluateBuildCompatibility([revive160Post], {
      frame: frameSm,
      stockShock,
    });
    expect(smDropperWarn.status).toBe('compatible');
    expect(smDropperWarn.mismatches).toEqual([]);
    expect(smDropperWarn.warnings.some((w) => w.code === 'SEATPOST_FULL_INSERTION')).toBe(true);

    const oversizedRearTire: CompatibilityPart = {
      name: 'Synthetic 29x2.80" Rear Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 71 },
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '622' }],
    };
    const tireConflict = evaluateBuildCompatibility([oversizedRearTire], {
      frame: frameMd,
      stockShock,
    });
    expect(tireConflict.status).toBe('mismatch');
    expect(tireConflict.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    const rotor160Conflict = evaluateBuildCompatibility([rotorCln160], {
      frame: frameMd,
      stockShock,
    });
    expect(rotor160Conflict.status).toBe('mismatch');
    expect(rotor160Conflict.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit')).toBe(
      true,
    );

    const oversizedRotor220: CompatibilityPart = {
      name: 'Synthetic 220mm Rear Rotor',
      type: 'rotor',
      rotor: { diameterMm: 220, thicknessMm: 2 },
      interfaces: [{ role: 'rotor_mount', position: 'rear', spec: '6-bolt' }],
    };
    const rotor220Conflict = evaluateBuildCompatibility([oversizedRotor220], {
      frame: frameMd,
      stockShock,
    });
    expect(rotor220Conflict.status).toBe('mismatch');
    expect(rotor220Conflict.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit')).toBe(
      true,
    );

    const overMaxRing = evaluateBuildCompatibility([apex40tCrank], {
      frame: frameMd,
      stockShock,
    });
    expect(overMaxRing.status).toBe('mismatch');
    expect(
      overMaxRing.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    const narrowChainlineWarn = evaluateBuildCompatibility([gx52mmCrank], {
      frame: frameMd,
      stockShock,
    });
    expect(narrowChainlineWarn.status).toBe('compatible');
    expect(narrowChainlineWarn.mismatches).toEqual([]);
    expect(narrowChainlineWarn.warnings.some((w) => w.code === 'FRAME_CHAINLINE_RANGE')).toBe(true);

    const doubleCrank: CompatibilityPart = {
      name: 'Synthetic 36/22T 2x Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [36, 22], chainlineMm: 51.8 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'mtb' } }],
    };
    const fdConflict = evaluateBuildCompatibility([doubleCrank], {
      frame: frameMd,
      stockShock,
    });
    expect(fdConflict.status).toBe('mismatch');
    expect(
      fdConflict.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur'),
    ).toBe(true);
  });
});
