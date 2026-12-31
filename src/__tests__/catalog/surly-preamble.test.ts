import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Surly Preamble frameset and Preamble Fork', () => {
  const sizes = [
    {
      slug: 'xs',
      label: 'XS',
      sku: 'FM9977',
      forkId: 'openbikespec.org/part/surly/preamble-fork-650b',
      bsdMm: 584,
      bbDropMm: 54,
      chainstayLengthMm: 420,
      forkOffsetMm: 47,
      forkA2cMm: 380,
    },
    {
      slug: 's',
      label: 'S',
      sku: 'FM9978',
      forkId: 'openbikespec.org/part/surly/preamble-fork-650b',
      bsdMm: 584,
      bbDropMm: 54,
      chainstayLengthMm: 420,
      forkOffsetMm: 47,
      forkA2cMm: 380,
    },
    {
      slug: 'm',
      label: 'M',
      sku: 'FM9979',
      forkId: 'openbikespec.org/part/surly/preamble-fork-700c',
      bsdMm: 622,
      bbDropMm: 66,
      chainstayLengthMm: 435,
      forkOffsetMm: 44,
      forkA2cMm: 400,
    },
    {
      slug: 'l',
      label: 'L',
      sku: 'FM9980',
      forkId: 'openbikespec.org/part/surly/preamble-fork-700c',
      bsdMm: 622,
      bbDropMm: 66,
      chainstayLengthMm: 435,
      forkOffsetMm: 44,
      forkA2cMm: 400,
    },
    {
      slug: 'xl',
      label: 'XL',
      sku: 'FM9981',
      forkId: 'openbikespec.org/part/surly/preamble-fork-700c',
      bsdMm: 622,
      bbDropMm: 66,
      chainstayLengthMm: 435,
      forkOffsetMm: 44,
      forkA2cMm: 400,
    },
  ] as const;

  const fork650b = getPart('openbikespec.org/part/surly/preamble-fork-650b');
  const fork700c = getPart('openbikespec.org/part/surly/preamble-fork-700c');

  const headsetEc34 = getPart('openbikespec.org/part/cane-creek/40-ec34-28-6-30');
  const headsetIs42Is52 = getPart('openbikespec.org/part/chris-king/dropset-2');
  const stem = getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm');
  const dropBar = getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm');
  const altBar = getPart('openbikespec.org/part/wilde/country-bar-nitto-b804aa');
  const seatpost272 = getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm');
  const seatpost349 = getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm');
  const saddle = getPart('openbikespec.org/part/brooks-england/b17');
  const pedals = getPart('openbikespec.org/part/wolf-tooth-components/waveform-aluminum-pedals-small');

  const cues1x11Parts = getBundleParts('openbikespec.org/bundle/shimano/cues-u6000-1x11-11-50t');
  const sword1x10Parts = getBundleParts('openbikespec.org/bundle/microshift/sword-1x10-11-48t');
  const shimano105Parts = getBundleParts('openbikespec.org/bundle/shimano/105-r7100-2x12-11-34t');
  const gxTransmissionParts = getBundleParts(
    'openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t',
  );
  const bsaBb = getPart('openbikespec.org/part/shimano/sm-bbr60-bsa');
  const t47aBb = getPart('openbikespec.org/part/wheels-manufacturing/bb-t47a-24mm');

  const tire650x40 = getPart('openbikespec.org/part/continental/terra-speed-protection-650bx40');
  const tire700x40 = getPart('openbikespec.org/part/continental/terra-speed-protection-700x40c');
  const tire650x47 = getPart('openbikespec.org/part/wtb/venture-650x47-tcs-light-fast-rolling-sg2');
  const tire700x42 = getPart('openbikespec.org/part/wtb/resolute-700x42-tcs-light-fast-rolling-sg2');
  const tire700x44 = getPart('openbikespec.org/part/wtb/raddler-700x44-tcs-light-fast-rolling-sg2');

  const rotor160 = getPart('openbikespec.org/part/shimano/rt-cl800-160mm');
  const rotor180 = getPart('openbikespec.org/part/shimano/rt-cl800-180mm');
  const rotor203 = getPart('openbikespec.org/part/shimano/rt-cl800-203mm');
  const thruAxleWheelset = getPart(
    'openbikespec.org/part/dt-swiss/er-1600-spline-30-700c-centerlock-hg-11',
  );
  const enveFork = getPart('openbikespec.org/part/enve/adventure-fork-49mm');
  const reba120Fork = getPart('openbikespec.org/part/rockshox/fs-reba-gld-b1-29-120mm-44mm');

  it('publishes all 5 size variants and both wheel-size stock forks with verified specs and honest omissions', () => {
    expect(fork650b.brand).toBe('Surly');
    expect(fork650b.model).toBe('Preamble Fork');
    expect(fork650b.weightGrams).toBe(1134);
    expect(fork650b.weightSource).toBe('claimed');
    expect(fork650b.provenance?.originCountries).toEqual([]);
    expect(fork650b.fork).toEqual({ offsetMm: 47, axleToCrownMm: 380, travelMm: 0 });
    expect(fork650b.clearances).toEqual([
      { bsdMm: 584, position: 'front', maxTireWidthMm: 42, withFendersMm: 42 },
    ]);

    expect(fork700c.weightGrams).toBe(1134);
    expect(fork700c.weightSource).toBe('claimed');
    expect(fork700c.fork).toEqual({ offsetMm: 44, axleToCrownMm: 400, travelMm: 0 });
    expect(fork700c.clearances).toEqual([
      { bsdMm: 622, position: 'front', maxTireWidthMm: 42, withFendersMm: 42 },
    ]);

    for (const fork of [fork650b, fork700c]) {
      expect(fork.mounts).toHaveLength(4);
      expect(fork.interfaces).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ role: 'axle', position: 'front', spec: 'QR-100' }),
          expect.objectContaining({ role: 'steerer', spec: '28.6_threadless' }),
          expect.objectContaining({ role: 'crown_race', spec: '30' }),
          expect.objectContaining({
            role: 'brake_mount',
            position: 'front',
            spec: 'IS',
            params: { maxRotorMm: 203 },
          }),
        ]),
      );
    }

    for (const entry of sizes) {
      const frame = getFrame(`openbikespec.org/frame/surly/preamble/gen1/${entry.slug}`);
      expect(frame.brand).toBe('Surly');
      expect(frame.model).toBe('Preamble');
      expect(frame.sizeLabel).toBe(entry.label);
      expect(frame.sku).toBe(entry.sku);
      expect(frame.stockForkId).toBe(entry.forkId);
      expect(frame.weightGrams).toBeNull();
      expect(frame.weightSource).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.forkTravelRangeMm).toEqual({ min: 0, max: 0 });
      expect(frame.geometry?.bbDropMm).toBe(entry.bbDropMm);
      expect(frame.geometry?.chainstayLengthMm).toBe(entry.chainstayLengthMm);
      expect(frame.geometry?.fork).toEqual({
        offsetMm: entry.forkOffsetMm,
        axleToCrownMm: entry.forkA2cMm,
        travelMm: 0,
      });
      expect(frame.clearances).toEqual([
        { bsdMm: entry.bsdMm, position: 'rear', maxTireWidthMm: 41, withFendersMm: 41 },
      ]);
      expect(frame.drivetrain).toEqual({
        frontDerailleurCompatible: true,
        maxChainring1xTeeth: 42,
        maxChainring2xTeeth: 46,
      });
      expect(frame.interfaces).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ role: 'axle', position: 'rear', spec: 'QR-135' }),
          expect.objectContaining({ role: 'bottom_bracket', spec: 'BSA-68' }),
          expect.objectContaining({ role: 'headset', position: 'upper', spec: 'EC34/28.6' }),
          expect.objectContaining({ role: 'headset', position: 'lower', spec: 'EC34/30' }),
          expect.objectContaining({ role: 'seatpost', spec: '27.2' }),
          expect.objectContaining({
            role: 'brake_mount',
            position: 'rear',
            spec: 'IS',
            params: { maxRotorMm: 180 },
          }),
          expect.objectContaining({ role: 'derailleur_hanger', spec: 'standard' }),
          expect.objectContaining({ role: 'front_derailleur_mount', spec: 'direct_mount_high' }),
        ]),
      );
    }
  });

  it('accepts valid 650b flat/alt-bar CUES and 700c drop-bar Sword builds', () => {
    const frameXs = getFrame('openbikespec.org/frame/surly/preamble/gen1/xs');
    const qr650bWheelset: CompatibilityPart = {
      name: 'Synthetic 650b QR-100/QR-135 Center Lock HG Wheelset',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'front', spec: 'QR-100' },
        { role: 'axle', position: 'rear', spec: 'QR-135' },
        { role: 'wheel_bsd', spec: '584', params: { internalWidthMm: 21, hookless: false } },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'HG' },
      ],
    };
    const isHydroBrake: CompatibilityPart = {
      name: 'Synthetic IS Hydraulic Disc Brake (22.2mm Clamp)',
      type: 'brake',
      interfaces: [
        { role: 'brake_mount', spec: 'IS' },
        { role: 'brake_actuation', spec: 'hydraulic_mineral_shimano' },
        { role: 'control_clamp', spec: '22.2' },
      ],
    };

    const xsBuild = evaluateBuildCompatibility(
      [
        headsetEc34,
        stem,
        altBar,
        seatpost272,
        saddle,
        pedals,
        qr650bWheelset,
        tire650x40,
        rotor180,
        isHydroBrake,
        ...cues1x11Parts,
      ],
      { frame: frameXs, stockFork: fork650b },
    );
    expect(xsBuild.status).toBe('no_known_conflicts');
    expect(xsBuild.mismatches).toEqual([]);
    expect(xsBuild.warnings).toEqual([]);
    // Brooks B17 saddle and Wolf Tooth Waveform pedals intentionally omit interfaces.
    expect(xsBuild.unknownParts).toBe(2);

    const frameM = getFrame('openbikespec.org/frame/surly/preamble/gen1/m');
    const qr700cWheelset: CompatibilityPart = {
      name: 'Synthetic 700c QR-100/QR-135 Center Lock HG Wheelset',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'front', spec: 'QR-100' },
        { role: 'axle', position: 'rear', spec: 'QR-135' },
        { role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 21, hookless: false } },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'HG' },
      ],
    };
    const isShortPullCaliper: CompatibilityPart = {
      name: 'Synthetic IS Mechanical Short-Pull Disc Caliper',
      type: 'brake_caliper',
      interfaces: [
        { role: 'brake_mount', spec: 'IS' },
        { role: 'brake_actuation', spec: 'cable_short_pull' },
      ],
    };
    const chain10s: CompatibilityPart = {
      name: 'Synthetic 10-Speed Chain',
      type: 'chain',
      interfaces: [{ role: 'chain_profile', spec: 'standard_10' }],
    };

    const mBuild = evaluateBuildCompatibility(
      [
        headsetEc34,
        stem,
        dropBar,
        seatpost272,
        bsaBb,
        qr700cWheelset,
        tire700x40,
        rotor160,
        isShortPullCaliper,
        chain10s,
        ...sword1x10Parts,
      ],
      { frame: frameM, stockFork: fork700c },
    );
    expect(mBuild.status).toBe('compatible');
    expect(mBuild.mismatches).toEqual([]);
    expect(mBuild.warnings).toEqual([]);
    expect(mBuild.unknownParts).toBe(0);
  });

  it('rejects wheel BSD splits, oversized tires, thru-axles, suspension/tapered forks, flat-mount brakes, and drivetrain/seatpost/BB mismatches', () => {
    const frameXs = getFrame('openbikespec.org/frame/surly/preamble/gen1/xs');
    const frameM = getFrame('openbikespec.org/frame/surly/preamble/gen1/m');

    // 700c tire mismatches XS 650b rear & fork clearances; 650b tire mismatches M 700c clearances
    const wrongWheelXs = evaluateBuildCompatibility([tire700x40], {
      frame: frameXs,
      stockFork: fork650b,
    });
    expect(wrongWheelXs.status).toBe('mismatch');
    expect(wrongWheelXs.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd')).toBe(
      true,
    );

    const wrongWheelM = evaluateBuildCompatibility([tire650x40], {
      frame: frameM,
      stockFork: fork700c,
    });
    expect(wrongWheelM.status).toBe('compatible');
    expect(wrongWheelM.warnings.some((w) => w.code === 'UNDECLARED_WHEEL_SIZE')).toBe(true);

    // 650x47mm exceeds 41mm frame / 42mm fork on XS; 700x44mm exceeds 41mm frame / 42mm fork on M
    const wide650b = evaluateBuildCompatibility([tire650x47], {
      frame: frameXs,
      stockFork: fork650b,
    });
    expect(wide650b.status).toBe('mismatch');
    expect(wide650b.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    const wide700c = evaluateBuildCompatibility([tire700x44], {
      frame: frameM,
      stockFork: fork700c,
    });
    expect(wide700c.status).toBe('mismatch');
    expect(wide700c.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 700x42mm clears 42mm front fork but exceeds 41mm rear frame clearance on M
    const borderline700x42 = evaluateBuildCompatibility([tire700x42], {
      frame: frameM,
      stockFork: fork700c,
    });
    expect(borderline700x42.warnings.some((w) => w.code === 'TIRE_POSITION_CLEARANCE')).toBe(true);
    const rearOnly700x42 = evaluateBuildCompatibility([tire700x42], { frame: frameM });
    expect(rearOnly700x42.status).toBe('mismatch');
    expect(rearOnly700x42.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 12x100 / 12x142 thru-axle wheelset mismatches QR-100 front and QR-135 rear dropouts
    const wrongAxle = evaluateBuildCompatibility([thruAxleWheelset], {
      frame: frameM,
      stockFork: fork700c,
    });
    expect(wrongAxle.status).toBe('mismatch');
    expect(wrongAxle.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);
    expect(wrongAxle.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // Rigid-only frame rejects 120mm suspension fork; straight EC34/30 head tube rejects 40mm crown race & IS headset
    const susForkMismatch = evaluateBuildCompatibility([reba120Fork], { frame: frameM });
    expect(susForkMismatch.status).toBe('mismatch');
    expect(susForkMismatch.mismatches.some((m) => m.comparison.key === 'fork::travel_range')).toBe(
      true,
    );
    expect(susForkMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    const taperedForkMismatch = evaluateBuildCompatibility([enveFork], { frame: frameM });
    expect(taperedForkMismatch.status).toBe('mismatch');
    expect(taperedForkMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
      true,
    );

    const wrongHeadset = evaluateBuildCompatibility([headsetIs42Is52], {
      frame: frameM,
      stockFork: fork700c,
    });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // 203mm rotor clears front fork (203mm max) but exceeds rear frame (180mm max)
    const rotor203Combo = evaluateBuildCompatibility([rotor203], {
      frame: frameM,
      stockFork: fork700c,
    });
    expect(rotor203Combo.warnings.some((w) => w.code === 'ROTOR_POSITION_LIMIT')).toBe(true);
    const rotor203Rear = evaluateBuildCompatibility([rotor203], { frame: frameM });
    expect(rotor203Rear.status).toBe('mismatch');
    expect(
      rotor203Rear.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // T47A BB mismatches BSA-68 shell; 34.9mm seatpost mismatches 27.2mm seat tube
    const wrongBb = evaluateBuildCompatibility([t47aBb], { frame: frameM });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const wrongSeatpost = evaluateBuildCompatibility([seatpost349], { frame: frameM });
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // UDH Transmission derailleur mismatches standard hanger
    const udhMismatch = evaluateBuildCompatibility(gxTransmissionParts, { frame: frameM });
    expect(udhMismatch.status).toBe('mismatch');
    expect(udhMismatch.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(true);

    // 50-34T 2x (> 46T max), braze-on FD (!= direct_mount_high), and flat-mount calipers (!= IS) mismatch
    const road2xMismatch = evaluateBuildCompatibility(shimano105Parts, {
      frame: frameM,
      stockFork: fork700c,
    });
    expect(road2xMismatch.status).toBe('mismatch');
    expect(
      road2xMismatch.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);
    expect(
      road2xMismatch.mismatches.some((m) => m.comparison.role === 'front_derailleur_mount'),
    ).toBe(true);
    expect(road2xMismatch.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    // 44T 1x crankset exceeds 42T max 1x chainring limit
    const crank44t1x: CompatibilityPart = {
      name: 'Synthetic 44T 1x Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [44], chainlineMm: 47 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'road' } }],
    };
    const over1x = evaluateBuildCompatibility([crank44t1x], { frame: frameM });
    expect(over1x.status).toBe('mismatch');
    expect(
      over1x.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);
  });
});
