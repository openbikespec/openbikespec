import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Lauf Seigla gen1 frameset, Grit 3rd gen fork, and JAF 2nd gen fork', () => {
  const sizes = ['x-small', 'small', 'medium', 'large', 'x-large'] as const;
  const gritFork = getPart('openbikespec.org/part/lauf/grit-3rd-gen');
  const jafFork = getPart('openbikespec.org/part/lauf/jaf-2nd-gen');

  const headsetIs42 = getPart('openbikespec.org/part/chris-king/dropset-2');
  const headsetIs42_36Deg = getPart('openbikespec.org/part/cane-creek/40-is42-is52-40');
  const headsetIs41 = getPart('openbikespec.org/part/cane-creek/40-is41-is52-40');
  const bbBsa68 = getPart('openbikespec.org/part/shimano/sm-bbr60-bsa');
  const wheelset303Xplr = getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr');
  const wheelsetGrc1400 = getPart(
    'openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-xdr',
  );
  const tire700x40 = getPart('openbikespec.org/part/maxxis/rambler-700x40c-dual-exo-tr');
  const tire700x55 = getPart('openbikespec.org/part/teravail/cannonball-gen-2-700x55c-durable');
  const tire29x260 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
  const tire650x47 = getPart('openbikespec.org/part/wtb/venture-650x47-tcs-light-fast-rolling-sg2');
  const rotor160Cl = getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock');
  const stem = getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm');
  const handlebar = getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm');
  const seatpost272 = getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm');
  const seatpost316 = getPart('openbikespec.org/part/rockshox/sp-rvb-s-c1-31-6-150mm');

  const forceXplr1x13 = getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t');
  const rivalXplr1x12 = getBundleParts('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t');
  const force2x12 = getBundleParts('openbikespec.org/bundle/sram/force-axs-2x12-10-33t');

  it('publishes all 5 sizes linked to Grit 3rd gen and matching JAF 2nd gen geometry', () => {
    for (const sizeSlug of sizes) {
      const frame = getFrame(`openbikespec.org/frame/lauf/seigla/gen1/${sizeSlug}`);
      expect(frame.stockForkId).toBe(gritFork.id);
      expect(frame.geometry?.fork).toEqual(gritFork.fork);
      expect(frame.geometry?.fork?.offsetMm).toBe(jafFork.fork?.offsetMm);
      expect(frame.geometry?.fork?.axleToCrownMm).toBe(jafFork.fork?.axleToCrownMm);
      expect(frame.provenance?.originCountries).toEqual(['CN']);
      expect(frame.maxSystemWeightKg).toBe(120);
      expect(frame.drivetrain?.frontDerailleurCompatible).toBe(false);
      expect(frame.drivetrain?.maxChainring1xTeeth).toBe(48);
      expect(frame.drivetrain?.chainlineRangeMm?.min).toBe(47.5);

      if (sizeSlug === 'medium') {
        expect(frame.weightGrams).toBe(1030);
        expect(frame.weightSource).toBe('claimed');
      } else {
        expect(frame.weightGrams).toBeNull();
        expect(frame.weightSource).toBeUndefined();
      }
    }

    expect(gritFork.weightGrams).toBe(827);
    expect(gritFork.weightSource).toBe('claimed');
    expect(gritFork.maxSystemWeightKg).toBe(120);
    expect(gritFork.provenance?.originCountries).toEqual(['CN']);

    expect(jafFork.weightGrams).toBe(412);
    expect(jafFork.weightSource).toBe('claimed');
    expect(jafFork.maxSystemWeightKg).toBe(120);
    expect(jafFork.fork?.travelMm).toBe(0);
    expect(jafFork.provenance?.originCountries).toEqual(['CN']);
  });

  it('accepts valid 1x13 UDH (Grit) and 1x12 standard-hanger (JAF rigid) builds with zero warnings', () => {
    const frameM = getFrame('openbikespec.org/frame/lauf/seigla/gen1/medium');
    const gritUdhBuild = evaluateBuildCompatibility(
      [
        headsetIs42,
        wheelsetGrc1400,
        tire700x55,
        rotor160Cl,
        stem,
        handlebar,
        seatpost272,
        ...forceXplr1x13,
      ],
      { frame: frameM, stockFork: gritFork },
    );
    expect(gritUdhBuild.status).toBe('compatible');
    expect(gritUdhBuild.mismatches).toEqual([]);
    expect(gritUdhBuild.warnings.map((w) => w.code)).toEqual(['FRAME_MIN_SEATPOST_INSERTION']);
    expect(gritUdhBuild.unknownParts).toBe(0);

    const frameL = getFrame('openbikespec.org/frame/lauf/seigla/gen1/large');
    const jafRigidBuild = evaluateBuildCompatibility(
      [
        headsetIs42,
        wheelset303Xplr,
        tire700x40,
        rotor160Cl,
        stem,
        handlebar,
        seatpost272,
        ...rivalXplr1x12,
      ],
      { frame: frameL, stockFork: jafFork },
    );
    expect(jafRigidBuild.status).toBe('compatible');
    expect(jafRigidBuild.mismatches).toEqual([]);
    expect(jafRigidBuild.warnings.map((w) => w.code)).toEqual(['FRAME_MIN_SEATPOST_INSERTION']);
    expect(jafRigidBuild.unknownParts).toBe(0);
  });

  it('rejects 2x drivetrains, >48T 1x rings, >57mm tires, BSA-68 BBs, wrong headsets, 31.6mm posts, and mismatched axle pitches', () => {
    const frameM = getFrame('openbikespec.org/frame/lauf/seigla/gen1/medium');

    // 2x groupset rejected on 1x-only frame
    const twoByBuild = evaluateBuildCompatibility(force2x12, {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(twoByBuild.status).toBe('mismatch');
    expect(twoByBuild.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur')).toBe(
      true,
    );

    // 50T 1x crankset exceeds 48T maxChainring1xTeeth
    const crank50t1x: CompatibilityPart = {
      name: 'Synthetic 50T 1x Gravel Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [50], chainlineMm: 47.5 },
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'road_wide' } }],
    };
    const overRing = evaluateBuildCompatibility([crank50t1x], {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(overRing.status).toBe('mismatch');
    expect(
      overRing.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    // Standard road-width crank spindle mismatches BSA-73 shell
    const crankRoadWidth: CompatibilityPart = {
      name: 'Synthetic 42T Road-Width Spindle Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [42], chainlineMm: 45 },
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'road' } }],
    };
    const narrowSpindle = evaluateBuildCompatibility([crankRoadWidth], {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(narrowSpindle.status).toBe('mismatch');
    expect(narrowSpindle.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(true);

    // 45mm chainline 1x road_wide crankset warns against >=47.5mm chainline requirement
    const crank45mmChainline: CompatibilityPart = {
      name: 'Synthetic 42T 45mm Chainline Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [42], chainlineMm: 45 },
      interfaces: [
        { role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'road_wide' } },
      ],
    };
    const narrowChainline = evaluateBuildCompatibility([crank45mmChainline], {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(narrowChainline.status).toBe('compatible');
    expect(narrowChainline.warnings.some((w) => w.code === 'FRAME_CHAINLINE_RANGE')).toBe(true);

    // 29x2.60 (66mm) exceeds 57mm rear and front tire clearance
    const oversizedTire = evaluateBuildCompatibility([tire29x260], {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(oversizedTire.status).toBe('mismatch');
    expect(oversizedTire.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 650b (584mm) tire warns as undeclared smaller BSD ('No plan (650) B')
    const undeclared650b = evaluateBuildCompatibility([tire650x47], {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(undeclared650b.status).toBe('compatible');
    expect(undeclared650b.warnings.some((w) => w.code === 'UNDECLARED_WHEEL_SIZE')).toBe(true);

    // BSA-68-only BB mismatches BSA-73 frame shell
    const wrongBb = evaluateBuildCompatibility([bbBsa68], {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // IS41/28.6 upper headset mismatches IS42/28.6 frame
    const wrongHeadset = evaluateBuildCompatibility([headsetIs41], {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // 36-deg Cane Creek 40 IS42/IS52 mismatches Grit's 45-deg integrated carbon crown race
    const wrongCrownRaceAngle = evaluateBuildCompatibility([headsetIs42_36Deg], {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(wrongCrownRaceAngle.status).toBe('mismatch');
    expect(wrongCrownRaceAngle.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
      true,
    );

    // 31.6mm seatpost mismatches 27.2mm seat tube
    const wrongSeatpost = evaluateBuildCompatibility([seatpost316], {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // M12x1.5 rear hub axle pitch mismatches Seigla UDH M12x1.0 rear axle
    const wrongRearPitchHub: CompatibilityPart = {
      name: 'Synthetic 12x142 M12x1.5 Rear Hub',
      type: 'hub',
      interfaces: [
        { role: 'axle', position: 'rear', spec: '12x142', params: { threadPitchMm: 1.5 } },
        { role: 'freehub', spec: 'XDR' },
        { role: 'rotor_mount', position: 'rear', spec: 'centerlock' },
        { role: 'spoke_holes', position: 'rear', spec: '28' },
      ],
    };
    const wrongRearPitch = evaluateBuildCompatibility([wrongRearPitchHub], {
      frame: frameM,
      stockFork: gritFork,
    });
    expect(wrongRearPitch.status).toBe('mismatch');
    expect(wrongRearPitch.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // M12x1.0 front hub axle pitch mismatches Grit/JAF M12x1.5 front axle
    const wrongFrontPitchHub: CompatibilityPart = {
      name: 'Synthetic 12x100 M12x1.0 Front Hub',
      type: 'hub',
      interfaces: [
        { role: 'axle', position: 'front', spec: '12x100', params: { threadPitchMm: 1.0 } },
        { role: 'rotor_mount', position: 'front', spec: 'centerlock' },
        { role: 'spoke_holes', position: 'front', spec: '28' },
      ],
    };
    const wrongFrontPitch = evaluateBuildCompatibility([wrongFrontPitchHub], {
      frame: frameM,
      stockFork: jafFork,
    });
    expect(wrongFrontPitch.status).toBe('mismatch');
    expect(wrongFrontPitch.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);
  });
});
