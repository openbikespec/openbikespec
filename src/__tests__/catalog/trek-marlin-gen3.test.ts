import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Trek Marlin Gen 3 frameset', () => {
  const sizes = [
    { slug: 'xxs', label: 'XXS', sku: '5288503', maxInsertionMm: 200, maxRotorMm: 160, bottles: 1 },
    { slug: 'xs', label: 'XS', sku: '5288504', maxInsertionMm: 200, maxRotorMm: 180, bottles: 1 },
    { slug: 's', label: 'S', sku: '5288505', maxInsertionMm: 200, maxRotorMm: 180, bottles: 1 },
    { slug: 'm', label: 'M', sku: '5288506', maxInsertionMm: 216, maxRotorMm: 180, bottles: 2 },
    { slug: 'ml', label: 'ML', sku: '5288507', maxInsertionMm: 240, maxRotorMm: 180, bottles: 2 },
    { slug: 'l', label: 'L', sku: '5288508', maxInsertionMm: 240, maxRotorMm: 180, bottles: 2 },
    { slug: 'xl', label: 'XL', sku: '5288509', maxInsertionMm: 240, maxRotorMm: 180, bottles: 2 },
    { slug: 'xxl', label: 'XXL', sku: '5288510', maxInsertionMm: 245, maxRotorMm: 180, bottles: 2 },
  ] as const;

  const headsetZsEc44 = getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40');
  const headsetIs41Is52 = getPart('openbikespec.org/part/cane-creek/40-is41-is52-40');
  const sidSl110Fork = getPart('openbikespec.org/part/rockshox/fs-sids-ult3-d1-29-110mm-44mm');
  const reba120Fork = getPart('openbikespec.org/part/rockshox/fs-reba-gld-b1-29-120mm-44mm');
  const zeb170Fork = getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-170mm-44mm');
  const stem35 = getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm');
  const bar35 = getPart('openbikespec.org/part/pnw-components/range-handlebar-gen4-35mm-38mm');
  const reverb150 = getPart('openbikespec.org/part/rockshox/sp-rvb-s-c1-31-6-150mm');
  const loamDropper150 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm');
  const loamDropper309 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-30-9-150mm');
  const loamLever = getPart('openbikespec.org/part/pnw-components/loam-lever-gen2');
  const cues1x11Parts = getBundleParts('openbikespec.org/bundle/shimano/cues-u6000-1x11-11-50t');
  const gxTransmissionParts = getBundleParts(
    'openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t',
  );
  const crank70TType55 = getPart('openbikespec.org/part/sram/fc-70-a1-32t-170mm');
  const bbT47 = getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5');
  const brakeLeverXt = getPart('openbikespec.org/part/shimano/bl-m8100');
  const brakeCaliperXt = getPart('openbikespec.org/part/shimano/br-m8120');
  const rotor180 = getPart('openbikespec.org/part/shimano/rt-cl800-180mm');
  const rotor160 = getPart('openbikespec.org/part/shimano/rt-cl800-160mm');
  const rotor203 = getPart('openbikespec.org/part/shimano/rt-cl800-203mm');
  const tire29x235 = getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35');
  const tire29x240 = getPart('openbikespec.org/part/maxxis/aspen-29x2-40-maxxspeed-120tpi-exo-tr');
  const tire29x260 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
  const tire275x260 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');
  const wheelsetBoost12x148 = getPart(
    'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
  );

  it('publishes all 8 geometry sizes with verified SKUs, wheel sizes, clearances, mounts, and standards', () => {
    for (const { slug, label, sku, maxInsertionMm, maxRotorMm, bottles } of sizes) {
      const frame = getFrame(`openbikespec.org/frame/trek/marlin/gen3/${slug}`);
      expect(frame.sizeLabel).toBe(label);
      expect(frame.sku).toBe(sku);
      expect(frame.stockForkId).toBeUndefined();
      expect(frame.weightGrams).toBeNull();
      expect(frame.weightSource).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.maxSystemWeightKg).toBe(136);
      expect(frame.drivetrain?.frontDerailleurCompatible).toBe(true);
      expect(frame.drivetrain?.maxChainring1xTeeth).toBe(34);
      expect(frame.drivetrain?.maxChainring2xTeeth).toBe(36);
      expect(frame.drivetrain?.chainlineRangeMm).toEqual({ min: 49, max: 52 });
      expect(frame.drivetrain?.mechanicalShiftingCompatible).toBe(true);

      const bottleCount = (frame.mounts ?? []).filter(
        (m) => m.kind === 'boss' && m.bolts === 2,
      ).length;
      expect(bottleCount).toBe(bottles);

      const seatpostIface = frame.interfaces?.find((i) => i.role === 'seatpost');
      expect(seatpostIface?.spec).toBe('31.6');
      expect(seatpostIface?.params?.maxInsertionMm).toBe(maxInsertionMm);
      expect(seatpostIface?.params?.dropperRouting).toBe('internal');

      const rearBrake = frame.interfaces?.find(
        (i) => i.role === 'brake_mount' && i.position === 'rear',
      );
      expect(rearBrake?.spec).toBe('post_mount');
      expect(rearBrake?.params?.nativeRotorMm).toBe(160);
      expect(rearBrake?.params?.maxRotorMm).toBe(maxRotorMm);
    }

    const xxs = getFrame('openbikespec.org/frame/trek/marlin/gen3/xxs');
    expect(xxs.forkTravelRangeMm).toEqual({ max: 100 });
    expect(xxs.maxForkAxleToCrownMm).toBe(478);
    expect(xxs.clearances?.map((c) => c.bsdMm)).toEqual([559, 584]);

    const xs = getFrame('openbikespec.org/frame/trek/marlin/gen3/xs');
    expect(xs.forkTravelRangeMm).toEqual({ max: 120 });
    expect(xs.maxForkAxleToCrownMm).toBeUndefined();
    expect(xs.geometry?.fork).toEqual({ offsetMm: 42, travelMm: 100 });
    expect(xs.clearances).toEqual([
      { bsdMm: 584, position: 'rear', maxTireWidthMm: 61, withFrontDerailleurMm: 56 },
    ]);

    const s = getFrame('openbikespec.org/frame/trek/marlin/gen3/s');
    expect(s.maxForkAxleToCrownMm).toBeUndefined();
    expect(s.geometry?.fork).toEqual({ offsetMm: 42, travelMm: 100 });

    const large = getFrame('openbikespec.org/frame/trek/marlin/gen3/l');
    expect(large.forkTravelRangeMm).toEqual({ max: 120 });
    expect(large.maxForkAxleToCrownMm).toBeUndefined();
    expect(large.clearances).toEqual([
      { bsdMm: 622, position: 'rear', maxTireWidthMm: 61, withFrontDerailleurMm: 56 },
    ]);
  });

  it('accepts valid 29er tapered 110mm 1x11 CUES build and XXS straight-steerer 26er 2x build', () => {
    const frameL = getFrame('openbikespec.org/frame/trek/marlin/gen3/l');
    const marlin29Wheelset: CompatibilityPart = {
      name: 'Synthetic 29er Trail Wheelset (15x110 Front, QR-135 Rear, Center Lock, HG)',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'front', spec: '15x110' },
        { role: 'axle', position: 'rear', spec: 'QR-135' },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'HG' },
        { role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 25, hookless: false } },
      ],
    };

    // 521mm bare fork A2C + 12mm Cane Creek EC44/40 lower stack = 533mm <= 540mm max axle-to-race
    const buildL = evaluateBuildCompatibility(
      [
        headsetZsEc44,
        sidSl110Fork,
        stem35,
        bar35,
        reverb150,
        loamLever,
        marlin29Wheelset,
        tire29x235,
        brakeLeverXt,
        brakeCaliperXt,
        rotor180,
        ...cues1x11Parts,
      ],
      { frame: frameL },
    );
    expect(buildL.status).toBe('compatible');
    expect(buildL.mismatches).toEqual([]);
    expect(buildL.warnings).toEqual([]);
    expect(buildL.unknownParts).toBe(0);

    // XXS valid straight-steerer 1-1/8" 80mm fork + 26x2.20" (56mm) 2x 36/22T build
    const frameXxs = getFrame('openbikespec.org/frame/trek/marlin/gen3/xxs');
    const straight80Fork: CompatibilityPart = {
      name: 'Synthetic Straight 1-1/8" 80mm QR-100 26" Fork',
      type: 'fork',
      fork: { offsetMm: 40, axleToCrownMm: 478, travelMm: 80 },
      clearances: [{ bsdMm: 559, position: 'front', maxTireWidthMm: 61 }],
      interfaces: [
        { role: 'axle', position: 'front', spec: 'QR-100' },
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'crown_race', spec: '30' },
        {
          role: 'brake_mount',
          position: 'front',
          spec: 'post_mount',
          params: { nativeRotorMm: 160, maxRotorMm: 160 },
        },
      ],
    };
    const zs44StraightHeadset: CompatibilityPart = {
      name: 'Synthetic ZS44/28.6 | ZS44/30 Straight Headset',
      type: 'headset',
      interfaces: [
        { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
        { role: 'headset', position: 'lower', spec: 'ZS44/30' },
        { role: 'crown_race', spec: '30' },
      ],
    };
    const marlin26Wheelset: CompatibilityPart = {
      name: 'Synthetic 26" Wheelset (QR-100 Front, QR-135 Rear, Center Lock, HG)',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'front', spec: 'QR-100' },
        { role: 'axle', position: 'rear', spec: 'QR-135' },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'HG' },
        { role: 'wheel_bsd', spec: '559', params: { internalWidthMm: 23, hookless: false } },
      ],
    };
    const tire26x220: CompatibilityPart = {
      name: 'Synthetic 26x2.20" Tire',
      type: 'tire',
      tire: { bsdMm: 559, widthMm: 56, hooklessCompatible: true },
      interfaces: [{ role: 'wheel_bsd', spec: '559' }],
    };
    const crank2x36: CompatibilityPart = {
      name: 'Synthetic 36-22T 2x 49mm Chainline Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [36, 22], chainlineMm: 49 },
      interfaces: [
        { role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'mtb' } },
        { role: 'chain_profile', spec: 'standard_11' },
      ],
    };
    const fd2x: CompatibilityPart = {
      name: 'Synthetic 2x11 MTB Front Derailleur',
      type: 'front_derailleur',
      frontDerailleur: {
        speeds: 11,
        maxChainringTeeth: 36,
        minTopChainringTeeth: 34,
        maxCapacityTeeth: 14,
        chainlineMm: 49,
      },
      interfaces: [
        { role: 'front_derailleur_mount', spec: 'clamp_34.9' },
        { role: 'shift_actuation', position: 'front', spec: 'shimano_linkglide_11_mech' },
        { role: 'chain_profile', spec: 'standard_11' },
      ],
    };

    const buildXxs2x = evaluateBuildCompatibility(
      [
        zs44StraightHeadset,
        straight80Fork,
        marlin26Wheelset,
        tire26x220,
        rotor160,
        crank2x36,
        fd2x,
      ],
      { frame: frameXxs },
    );
    expect(buildXxs2x.status).toBe('compatible');
    expect(buildXxs2x.mismatches).toEqual([]);
    expect(buildXxs2x.warnings).toEqual([]);
    expect(buildXxs2x.unknownParts).toBe(0);

    // Size M (216mm max insertion) flags SEATPOST_FULL_INSERTION warning on 254mm full-insertion dropper
    const frameM = getFrame('openbikespec.org/frame/trek/marlin/gen3/m');
    const dropperWarning = evaluateBuildCompatibility([loamDropper150], { frame: frameM });
    expect(dropperWarning.status).toBe('compatible');
    expect(dropperWarning.warnings.some((w) => w.code === 'SEATPOST_FULL_INSERTION')).toBe(true);
  });

  it('rejects fork travel/A2C, rotor limits, wheel/tire clearances, QR-135 axle, BB, headset, UDH, seatpost, and chainring mismatches', () => {
    const frameXxs = getFrame('openbikespec.org/frame/trek/marlin/gen3/xxs');
    const frameXs = getFrame('openbikespec.org/frame/trek/marlin/gen3/xs');
    const frameM = getFrame('openbikespec.org/frame/trek/marlin/gen3/m');

    // M (120mm max travel) rejects 170mm ZEB fork; XXS (100mm / 478mm max) rejects 120mm / 534mm Reba
    const zebOnM = evaluateBuildCompatibility([zeb170Fork], { frame: frameM });
    expect(zebOnM.status).toBe('mismatch');
    expect(zebOnM.mismatches.some((m) => m.comparison.key === 'fork::travel_range')).toBe(true);

    const rebaOnXxs = evaluateBuildCompatibility([reba120Fork], { frame: frameXxs });
    expect(rebaOnXxs.status).toBe('mismatch');
    expect(rebaOnXxs.mismatches.some((m) => m.comparison.key === 'fork::travel_range')).toBe(true);
    expect(rebaOnXxs.mismatches.some((m) => m.comparison.key === 'fork::max_axle_to_crown')).toBe(
      true,
    );

    // XXS rejects 180mm rear rotor (160mm max); M rejects 203mm rear rotor (180mm max)
    const rear180: CompatibilityPart = {
      ...rotor180,
      interfaces: [{ role: 'rotor_mount', position: 'rear', spec: 'centerlock' }],
    };
    const xxsRotorConflict = evaluateBuildCompatibility([rear180], { frame: frameXxs });
    expect(xxsRotorConflict.status).toBe('mismatch');
    expect(
      xxsRotorConflict.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    const mRotorConflict = evaluateBuildCompatibility([rotor203], { frame: frameM });
    expect(mRotorConflict.status).toBe('mismatch');
    expect(
      mRotorConflict.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // M rejects 29x2.60" (66mm > 61mm); XS rejects 29er rear wheel (622 > 584) and 27.5x2.60" (66 > 61)
    const mTireConflict = evaluateBuildCompatibility([tire29x260], { frame: frameM });
    expect(mTireConflict.status).toBe('mismatch');
    expect(mTireConflict.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    const xsTireConflict = evaluateBuildCompatibility([tire275x260], { frame: frameXs });
    expect(xsTireConflict.status).toBe('mismatch');
    expect(xsTireConflict.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    const xs29RearWheel: CompatibilityPart = {
      name: 'Synthetic 29er QR-135 Rear Wheel',
      type: 'wheelset',
      interfaces: [
        { role: 'wheel_bsd', position: 'rear', spec: '622' },
        { role: 'axle', position: 'rear', spec: 'QR-135' },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'HG' },
      ],
    };
    const xsWheelConflict = evaluateBuildCompatibility([xs29RearWheel], { frame: frameXs });
    expect(xsWheelConflict.status).toBe('mismatch');
    expect(xsWheelConflict.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd')).toBe(
      true,
    );

    // XS reduces rear tire clearance from 61mm to 56mm when a front derailleur is installed
    const rear275x240: CompatibilityPart = {
      name: 'Synthetic 27.5x2.40" Rear Tire',
      type: 'tire',
      tire: { bsdMm: 584, widthMm: 61 },
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '584' }],
    };
    const dummyFd: CompatibilityPart = {
      name: 'Synthetic 2x Front Derailleur',
      type: 'front_derailleur',
      frontDerailleur: { speeds: 11, maxChainringTeeth: 36 },
      interfaces: [
        { role: 'front_derailleur_mount', spec: 'clamp_34.9' },
        { role: 'shift_actuation', position: 'front', spec: 'shimano_linkglide_11_mech' },
        { role: 'chain_profile', spec: 'standard_11' },
      ],
    };
    const xsFdTireConflict = evaluateBuildCompatibility([dummyFd, rear275x240], { frame: frameXs });
    expect(xsFdTireConflict.status).toBe('mismatch');
    expect(
      xsFdTireConflict.mismatches.some(
        (m) => m.comparison.key === 'tire_clearance::front_derailleur',
      ),
    ).toBe(true);

    // M also conservatively reduces rear tire clearance from 61mm to 56mm when a front derailleur is installed
    const mFdTireConflict = evaluateBuildCompatibility([dummyFd, tire29x240], { frame: frameM });
    expect(mFdTireConflict.status).toBe('mismatch');
    expect(
      mFdTireConflict.mismatches.some(
        (m) => m.comparison.key === 'tire_clearance::front_derailleur',
      ),
    ).toBe(true);

    // Boost 12x148 rear wheelset mismatches QR-135 ThruSkew rear dropout
    const boostAxleConflict = evaluateBuildCompatibility([wheelsetBoost12x148], { frame: frameM });
    expect(boostAxleConflict.status).toBe('mismatch');
    expect(boostAxleConflict.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // T47 BB mismatches BSA-73 shell
    const wrongBb = evaluateBuildCompatibility([bbT47], { frame: frameM });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // Integrated IS41/IS52 headset mismatches ZS44/EC44 head tube
    const wrongHeadset = evaluateBuildCompatibility([headsetIs41Is52], { frame: frameM });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // Standard hanger rejects UDH Full Mount Transmission derailleur
    const udhConflict = evaluateBuildCompatibility(gxTransmissionParts, { frame: frameM });
    expect(udhConflict.status).toBe('mismatch');
    expect(udhConflict.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(true);

    // 30.9mm seatpost mismatches 31.6mm seat tube; XXS 200mm max insertion rejects 210mm min-insertion post
    const wrongSeatpost = evaluateBuildCompatibility([loamDropper309], { frame: frameM });
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const deepMinPost: CompatibilityPart = {
      name: 'Synthetic 31.6mm 210mm-Min-Insertion Seatpost',
      type: 'seatpost',
      seatpost: { lengthMm: 450, minInsertionMm: 210 },
      interfaces: [
        {
          role: 'seatpost',
          spec: '31.6',
          params: { diameterMm: 31.6, minInsertionMm: 210 },
        },
      ],
    };
    const xxsInsertionConflict = evaluateBuildCompatibility([deepMinPost], { frame: frameXxs });
    expect(xxsInsertionConflict.status).toBe('mismatch');
    expect(xxsInsertionConflict.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(
      true,
    );

    // 36T 1x crankset (> 34T max) and 38-24T 2x crankset (> 36T max) exceed frame chainring limits
    const crank36t1x: CompatibilityPart = {
      name: 'Synthetic 36T 1x MTB Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [36], chainlineMm: 52 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'mtb' } }],
    };
    const over1x = evaluateBuildCompatibility([crank36t1x], { frame: frameM });
    expect(over1x.status).toBe('mismatch');
    expect(
      over1x.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    const crank38t2x: CompatibilityPart = {
      name: 'Synthetic 38-24T 2x MTB Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [38, 24], chainlineMm: 49 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'mtb' } }],
    };
    const over2x = evaluateBuildCompatibility([crank38t2x], { frame: frameM });
    expect(over2x.status).toBe('mismatch');
    expect(
      over2x.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    // 55mm Transmission chainline warns against 49-52mm frame chainline range
    const chainlineWarning = evaluateBuildCompatibility([crank70TType55], { frame: frameM });
    expect(chainlineWarning.status).toBe('compatible');
    expect(chainlineWarning.warnings.some((w) => w.code === 'FRAME_CHAINLINE_RANGE')).toBe(true);
  });
});
