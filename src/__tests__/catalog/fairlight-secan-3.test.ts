import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Fairlight Secan 3.0 frameset and Cempa 3.0 fork', () => {
  const sizes = ['51r', '51t', '54r', '54t', '56r', '56t', '58r', '58t', '61r', '61t'] as const;
  const cempaFork = getPart('openbikespec.org/part/fairlight/cempa-3-0-fork');

  const headsetZsEc = getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40');
  const headsetIs = getPart('openbikespec.org/part/cane-creek/40-is41-is52-40');
  const bbBsa = getPart('openbikespec.org/part/shimano/sm-bbr60-bsa');
  const bbT47 = getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5');
  const wheelset700Ms = getPart(
    'openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-micro-spline',
  );
  const wheelset650Xdr = getPart(
    'openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-xdr',
  );
  const tire700x45 = getPart('openbikespec.org/part/teravail/rutland-gen-2-700x45c-durable');
  const tire700x50 = getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable');
  const tire700x55 = getPart('openbikespec.org/part/teravail/cannonball-gen-2-700x55c-durable');
  const tire650x47 = getPart('openbikespec.org/part/wtb/venture-650x47-tcs-light-fast-rolling-sg2');
  const tire650x260 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');
  const rotor160 = getPart('openbikespec.org/part/shimano/rt-cl800-160mm');
  const rotor203 = getPart('openbikespec.org/part/shimano/rt-cl800-203mm');
  const stem = getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm');
  const handlebar = getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm');
  const rigidPost = getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm');
  const dropperPost = getPart('openbikespec.org/part/oneup-components/dropper-post-v3-27-2-90mm');
  const grx1xParts = getBundleParts('openbikespec.org/bundle/shimano/grx-rx822-1x12-10-45t');
  const rivalXplrParts = getBundleParts('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t');
  const forceXplrParts = getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t');
  const grx2xCrank = getPart('openbikespec.org/part/shimano/fc-rx820-2-48-31t-170mm');
  const grxBrazeOnFd = getPart('openbikespec.org/part/shimano/fd-rx820');
  const suspendFork40 = getPart('openbikespec.org/part/cane-creek/invert-cs-40mm');

  const clamp286Fd: CompatibilityPart = {
    name: 'Synthetic 28.6mm Clamp 2x12 Gravel Front Derailleur',
    type: 'front_derailleur',
    frontDerailleur: {
      supportedSpeeds: [12],
      maxChainringTeeth: 48,
      minTopChainringTeeth: 46,
      maxCapacityTeeth: 17,
      chainlineMm: 47,
    },
    interfaces: [
      { role: 'front_derailleur_mount', spec: 'clamp_28.6' },
      { role: 'shift_actuation', position: 'front', spec: 'shimano_road_12_mech' },
      { role: 'chain_profile', spec: 'shimano_hg_plus_12' },
    ],
  };

  it('publishes all 10 proportional geometry sizes linked to the OEM Cempa 3.0 fork', () => {
    for (const sizeSlug of sizes) {
      const frame = getFrame(`openbikespec.org/frame/fairlight/secan/3-0/${sizeSlug}`);
      expect(frame.stockForkId).toBe(cempaFork.id);
      expect(frame.geometry?.fork).toEqual(cempaFork.fork);
      expect(frame.provenance?.originCountries).toEqual(['TW']);
      expect(frame.maxSystemWeightKg).toBeUndefined();

      if (sizeSlug === '56r') {
        expect(frame.weightGrams).toBe(1987);
        expect(frame.weightSource).toBe('claimed');
      } else {
        expect(frame.weightGrams).toBeNull();
        expect(frame.weightSource).toBeUndefined();
      }

      const seatTubeMount = frame.mounts?.find((m) => m.location === 'seat_tube');
      const expectedBolts =
        sizeSlug.startsWith('58') || sizeSlug.startsWith('61') ? 3 : 2;
      expect(seatTubeMount?.bolts).toBe(expectedBolts);
    }

    expect(cempaFork.weightGrams).toBe(495);
    expect(cempaFork.weightSource).toBe('claimed');
    expect(cempaFork.provenance?.originCountries).toEqual([]);
  });

  it('accepts valid 700c 1x mechanical, 650b 1x wireless dropper, and 2x gravel builds', () => {
    const frame56r = getFrame('openbikespec.org/frame/fairlight/secan/3-0/56r');
    const build700c1x = evaluateBuildCompatibility(
      [
        headsetZsEc,
        wheelset700Ms,
        tire700x50,
        rotor160,
        stem,
        handlebar,
        rigidPost,
        ...grx1xParts,
      ],
      { frame: frame56r, stockFork: cempaFork },
    );
    expect(build700c1x.status).toBe('compatible');
    expect(build700c1x.mismatches).toEqual([]);
    expect(build700c1x.warnings).toEqual([]);
    expect(build700c1x.unknownParts).toBe(0);

    const frame54t = getFrame('openbikespec.org/frame/fairlight/secan/3-0/54t');
    const build650bAxs = evaluateBuildCompatibility(
      [
        headsetZsEc,
        wheelset650Xdr,
        tire650x47,
        rotor160,
        stem,
        handlebar,
        dropperPost,
        ...rivalXplrParts,
      ],
      { frame: frame54t, stockFork: cempaFork },
    );
    expect(build650bAxs.status).toBe('compatible');
    expect(build650bAxs.mismatches).toEqual([]);
    expect(build650bAxs.warnings).toEqual([]);
    expect(build650bAxs.unknownParts).toBe(0);

    const frame58r = getFrame('openbikespec.org/frame/fairlight/secan/3-0/58r');
    const build2x = evaluateBuildCompatibility(
      [headsetZsEc, bbBsa, grx2xCrank, clamp286Fd, tire700x45],
      { frame: frame58r, stockFork: cempaFork },
    );
    expect(build2x.status).toBe('compatible');
    expect(build2x.mismatches).toEqual([]);
    expect(build2x.warnings).toEqual([]);
    expect(build2x.unknownParts).toBe(0);
  });

  it('rejects tire clearance, drivetrain, hanger, fork travel, headset, BB, rotor, and axle mismatches', () => {
    const frame56r = getFrame('openbikespec.org/frame/fairlight/secan/3-0/56r');

    // 700x55 exceeds 53mm 700c frame & fork clearance
    const oversized700c = evaluateBuildCompatibility([tire700x55], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(oversized700c.status).toBe('mismatch');
    expect(oversized700c.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 27.5x2.60 (66mm) exceeds 62mm 650b frame & fork clearance
    const oversized650b = evaluateBuildCompatibility([tire650x260], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(oversized650b.status).toBe('mismatch');
    expect(oversized650b.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 700x50 fits 1x (53mm max) and front fork (53mm), but exceeds 2x rear clearance (48mm withFrontDerailleurMm)
    const fdTireWarning = evaluateBuildCompatibility([clamp286Fd, tire700x50], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(fdTireWarning.status).toBe('compatible');
    expect(fdTireWarning.warnings.some((w) => w.code === 'TIRE_POSITION_CLEARANCE')).toBe(true);

    const rear700x50: CompatibilityPart = {
      ...tire700x50,
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '622' }],
    };
    const fdTireConflict = evaluateBuildCompatibility([clamp286Fd, rear700x50], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(fdTireConflict.status).toBe('mismatch');
    expect(
      fdTireConflict.mismatches.some((m) => m.comparison.key === 'tire_clearance::front_derailleur'),
    ).toBe(true);

    // Bare braze-on front derailleur mismatches clamp_28.6 frame mount
    const brazeOnFdConflict = evaluateBuildCompatibility([grxBrazeOnFd], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(brazeOnFdConflict.status).toBe('mismatch');
    expect(
      brazeOnFdConflict.mismatches.some((m) => m.comparison.role === 'front_derailleur_mount'),
    ).toBe(true);

    // 1x > 42T and 2x > 48T exceed frame chainring limits
    const crank44t1x: CompatibilityPart = {
      name: 'Synthetic 44T 1x Gravel Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [44], chainlineMm: 47.5 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'road' } }],
    };
    const over1x = evaluateBuildCompatibility([crank44t1x], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(over1x.status).toBe('mismatch');
    expect(
      over1x.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    const crank50t2x: CompatibilityPart = {
      name: 'Synthetic 50-34T 2x Road Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [50, 34], chainlineMm: 47 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'road' } }],
    };
    const over2x = evaluateBuildCompatibility([crank50t2x], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(over2x.status).toBe('mismatch');
    expect(
      over2x.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    // Standard hanger frame rejects UDH Full Mount rear derailleur under conservative Layer 3
    const udhBuild = evaluateBuildCompatibility(forceXplrParts, {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(udhBuild.status).toBe('mismatch');
    expect(udhBuild.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(true);

    // Rigid-only frame (forkTravelRangeMm: 0..0) rejects 40mm gravel suspension fork
    const suspensionSwap = evaluateBuildCompatibility([suspendFork40], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(suspensionSwap.status).toBe('mismatch');
    expect(suspensionSwap.mismatches.some((m) => m.comparison.key === 'fork::travel_range')).toBe(
      true,
    );

    // Integrated IS41/IS52 headset mismatches ZS44/EC44 frame
    const wrongHeadset = evaluateBuildCompatibility([headsetIs], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // T47 bottom bracket mismatches BSA-68 shell
    const wrongBb = evaluateBuildCompatibility([bbT47], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // 203mm rotor exceeds 180mm maxRotorMm
    const oversizedRotor = evaluateBuildCompatibility([rotor203], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(oversizedRotor.status).toBe('mismatch');
    expect(
      oversizedRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // M12x1.0 front hub axle pitch mismatches Cempa 3.0 M12x1.5 axle
    const wrongPitchHub: CompatibilityPart = {
      name: 'Synthetic 12x100 M12x1.0 Front Hub',
      type: 'hub',
      interfaces: [
        { role: 'axle', position: 'front', spec: '12x100', params: { threadPitchMm: 1.0 } },
        { role: 'rotor_mount', position: 'front', spec: 'centerlock' },
        { role: 'spoke_holes', position: 'front', spec: '32' },
      ],
    };
    const wrongAxlePitch = evaluateBuildCompatibility([wrongPitchHub], {
      frame: frame56r,
      stockFork: cempaFork,
    });
    expect(wrongAxlePitch.status).toBe('mismatch');
    expect(wrongAxlePitch.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);
  });
});
