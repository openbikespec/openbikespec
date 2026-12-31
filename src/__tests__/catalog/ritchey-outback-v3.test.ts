import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Ritchey Outback (2025) frameset and WCS Carbon Adventure Gravel Fork', () => {
  const sizes = ['xs', 's', 'm', 'l', 'xl', 'xxl'] as const;
  const wcsFork = getPart('openbikespec.org/part/ritchey/wcs-carbon-adventure-gravel-fork');

  const is42Is52Headset = getPart('openbikespec.org/part/cane-creek/40-is42-is52-40');
  const bbBsa68 = getPart('openbikespec.org/part/shimano/sm-bbr60-bsa');
  const bbT47 = getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5');
  const wheelset700Ms = getPart(
    'openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-micro-spline',
  );
  const wheelset650Xdr = getPart(
    'openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-xdr',
  );
  const tire700x45 = getPart('openbikespec.org/part/teravail/rutland-gen-2-700x45c-durable');
  const tire700x50 = getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable');
  const tire650x47 = getPart('openbikespec.org/part/wtb/venture-650x47-tcs-light-fast-rolling-sg2');
  const tire650x260 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');
  const rotor160 = getPart('openbikespec.org/part/shimano/rt-cl800-160mm');
  const rotor180 = getPart('openbikespec.org/part/shimano/rt-cl800-180mm');
  const ritcheyStem = getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm');
  const ritcheyBar = getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-420mm');
  const rigidPost272 = getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm');
  const dropperPost272 = getPart('openbikespec.org/part/oneup-components/dropper-post-v3-27-2-90mm');
  const seatpost316 = getPart('openbikespec.org/part/rockshox/sp-rvb-s-c1-31-6-150mm');
  const grx1xParts = getBundleParts('openbikespec.org/bundle/shimano/grx-rx822-1x12-10-45t');
  const rivalXplrParts = getBundleParts('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t');
  const forceXplrParts = getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t');
  const grx2xCrank = getPart('openbikespec.org/part/shimano/fc-rx820-2-48-31t-170mm');
  const grxBrazeOnFd = getPart('openbikespec.org/part/shimano/fd-rx820');
  const taperedSuspFork = getPart('openbikespec.org/part/cane-creek/invert-cs-40mm');

  const is42WcsHeadset: CompatibilityPart = {
    name: 'Synthetic Ritchey WCS IS42/28.6 | IS42/30 Headset',
    type: 'headset',
    interfaces: [
      { role: 'headset', position: 'upper', spec: 'IS42/28.6' },
      { role: 'headset', position: 'lower', spec: 'IS42/30' },
      { role: 'crown_race', spec: '30' },
    ],
  };

  const clamp286Fd: CompatibilityPart = {
    name: 'Synthetic 28.6mm Clamp 2x12 Gravel Front Derailleur',
    type: 'front_derailleur',
    frontDerailleur: {
      supportedSpeeds: [12],
      maxChainringTeeth: 50,
      minTopChainringTeeth: 46,
      maxCapacityTeeth: 16,
      chainlineMm: 49,
    },
    interfaces: [
      { role: 'front_derailleur_mount', spec: 'clamp_28.6' },
      { role: 'shift_actuation', position: 'front', spec: 'shimano_road_12_mech' },
      { role: 'chain_profile', spec: 'shimano_hg_plus_12' },
    ],
  };

  it('publishes all 6 geometry sizes linked to the OEM WCS Carbon Adventure Gravel Fork', () => {
    for (const sizeSlug of sizes) {
      const frame = getFrame(`openbikespec.org/frame/ritchey/outback/2025/${sizeSlug}`);
      expect(frame.stockForkId).toBe(wcsFork.id);
      expect(frame.geometry?.fork).toEqual(wcsFork.fork);
      expect(frame.geometry?.chainstayLengthMm).toBe(453);
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.maxSystemWeightKg).toBeUndefined();
      expect(frame.drivetrain?.frontDerailleurCompatible).toBe(true);
      expect(frame.drivetrain?.maxChainring1xTeeth).toBe(46);
      expect(frame.drivetrain?.maxChainring2xTeeth).toBe(50);

      if (sizeSlug === 'l') {
        expect(frame.weightGrams).toBe(2175);
        expect(frame.weightSource).toBe('claimed');
      } else {
        expect(frame.weightGrams).toBeNull();
        expect(frame.weightSource).toBeUndefined();
      }
    }

    expect(wcsFork.weightGrams).toBe(445);
    expect(wcsFork.weightSource).toBe('claimed');
    expect(wcsFork.sku).toBe('34556117012');
    expect(wcsFork.provenance?.originCountries).toEqual([]);
    expect(wcsFork.mounts?.some((m) => m.location === 'fork_blade' && m.kind === 'boss' && m.bolts === 3)).toBe(true);
    expect(wcsFork.mounts?.some((m) => m.location === 'fork_crown' && m.kind === 'fender')).toBe(true);
  });

  it('accepts valid 700c 1x mechanical, 650b dropper, and 2x gravel builds', () => {
    const frameL = getFrame('openbikespec.org/frame/ritchey/outback/2025/l');
    const build700c1x = evaluateBuildCompatibility(
      [
        is42WcsHeadset,
        wheelset700Ms,
        tire700x45,
        rotor160,
        ritcheyStem,
        ritcheyBar,
        rigidPost272,
        ...grx1xParts,
      ],
      { frame: frameL, stockFork: wcsFork },
    );
    expect(build700c1x.status).toBe('compatible');
    expect(build700c1x.mismatches).toEqual([]);
    expect(build700c1x.warnings).toEqual([]);
    expect(build700c1x.unknownParts).toBe(0);

    const frameM = getFrame('openbikespec.org/frame/ritchey/outback/2025/m');
    const crank49mm2x: CompatibilityPart = {
      name: 'Synthetic 50-34T 2x12 49mm Chainline Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [50, 34], chainlineMm: 49 },
      interfaces: [
        { role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'road' } },
        { role: 'chain_profile', spec: 'shimano_hg_plus_12' },
      ],
    };
    const build2x = evaluateBuildCompatibility(
      [is42WcsHeadset, bbBsa68, crank49mm2x, clamp286Fd, tire700x45, dropperPost272],
      { frame: frameM, stockFork: wcsFork },
    );
    expect(build2x.status).toBe('compatible');
    expect(build2x.mismatches).toEqual([]);
    expect(build2x.warnings).toEqual([]);
    expect(build2x.unknownParts).toBe(0);

    // 650bx47 fits 50.8mm 650b clearance; Rival XPLR 47.5mm chainline emits FRAME_CHAINLINE_RANGE warning
    const build650bAxs = evaluateBuildCompatibility(
      [
        is42WcsHeadset,
        wheelset650Xdr,
        tire650x47,
        rotor160,
        ritcheyStem,
        ritcheyBar,
        dropperPost272,
        ...rivalXplrParts,
      ],
      { frame: frameM, stockFork: wcsFork },
    );
    expect(build650bAxs.status).toBe('compatible');
    expect(build650bAxs.mismatches).toEqual([]);
    expect(build650bAxs.warnings.some((w) => w.code === 'FRAME_CHAINLINE_RANGE')).toBe(true);
    expect(build650bAxs.unknownParts).toBe(0);
  });

  it('rejects tire clearance, rotor, headset, tapered fork, BB, seatpost, FD mount, hanger, and chainring mismatches', () => {
    const frameL = getFrame('openbikespec.org/frame/ritchey/outback/2025/l');

    // 700x50 exceeds 48mm 700c frame & fork clearance
    const oversized700c = evaluateBuildCompatibility([tire700x50], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(oversized700c.status).toBe('mismatch');
    expect(oversized700c.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 27.5x2.60 (66mm) exceeds 50.8mm (2.0in) 650b frame & fork clearance
    const oversized650b = evaluateBuildCompatibility([tire650x260], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(oversized650b.status).toBe('mismatch');
    expect(oversized650b.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 180mm rotor exceeds 160mm maxRotorMm on frame & fork flat mounts
    const oversizedRotor = evaluateBuildCompatibility([rotor180], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(oversizedRotor.status).toBe('mismatch');
    expect(
      oversizedRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // IS42/IS52 tapered headset mismatches straight IS42/28.6 | IS42/30 head tube & fork crown race
    const wrongHeadset = evaluateBuildCompatibility([is42Is52Headset], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    // Tapered suspension fork (crown_race 40) mismatches straight IS42/30 lower head tube
    const taperedSwap = evaluateBuildCompatibility([taperedSuspFork], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(taperedSwap.status).toBe('mismatch');
    expect(taperedSwap.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    // T47 bottom bracket mismatches BSA-68 shell
    const wrongBb = evaluateBuildCompatibility([bbT47], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // 31.6mm seatpost mismatches 27.2mm seat tube
    const wrongPost = evaluateBuildCompatibility([seatpost316], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(wrongPost.status).toBe('mismatch');
    expect(wrongPost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // Braze-on front derailleur mismatches clamp_28.6 seat tube
    const brazeOnFdConflict = evaluateBuildCompatibility([grxBrazeOnFd], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(brazeOnFdConflict.status).toBe('mismatch');
    expect(
      brazeOnFdConflict.mismatches.some((m) => m.comparison.role === 'front_derailleur_mount'),
    ).toBe(true);

    // Standard hanger frame rejects UDH Full Mount rear derailleur
    const udhBuild = evaluateBuildCompatibility(forceXplrParts, {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(udhBuild.status).toBe('mismatch');
    expect(udhBuild.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(true);

    // 1x > 46T and 2x > 50T exceed frame chainring limits
    const crank48t1x: CompatibilityPart = {
      name: 'Synthetic 48T 1x Gravel Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [48], chainlineMm: 49 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'road' } }],
    };
    const over1x = evaluateBuildCompatibility([crank48t1x], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(over1x.status).toBe('mismatch');
    expect(
      over1x.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    const crank52t2x: CompatibilityPart = {
      name: 'Synthetic 52-36T 2x Road Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [52, 36], chainlineMm: 49 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'road' } }],
    };
    const over2x = evaluateBuildCompatibility([crank52t2x], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(over2x.status).toBe('mismatch');
    expect(
      over2x.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    // 47mm GRX 2x chainline warns against 49mm frame chainline
    const grx2xChainlineWarning = evaluateBuildCompatibility([grx2xCrank], {
      frame: frameL,
      stockFork: wcsFork,
    });
    expect(grx2xChainlineWarning.status).toBe('compatible');
    expect(grx2xChainlineWarning.warnings.some((w) => w.code === 'FRAME_CHAINLINE_RANGE')).toBe(
      true,
    );
  });
});
