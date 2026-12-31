import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Wilde Supertramp frameset, Supertramp Steel Fork, and Country Bar', () => {
  const sizes = [
    { slug: 'x-small', label: 'X-Small', bsdMm: 584, sku: undefined },
    { slug: 'small', label: 'Small', bsdMm: 622, sku: 'SUPERTRAMP-SM-DC' },
    { slug: 'medium', label: 'Medium', bsdMm: 622, sku: 'SUPERTRAMP-MD-DC' },
    { slug: 'large', label: 'Large', bsdMm: 622, sku: 'SUPERTRAMP--LG-DC' },
    { slug: 'x-large', label: 'X-Large', bsdMm: 622, sku: 'SUPERTRAMP-XL-DC' },
  ] as const;

  const supertrampFork = getPart('openbikespec.org/part/wilde/supertramp-steel-fork');
  const countryBar = getPart('openbikespec.org/part/wilde/country-bar-nitto-b804aa');

  const deoreM6100Parts = getBundleParts('openbikespec.org/bundle/shimano/deore-m6100-1x12-10-51t');
  const gxTransmissionParts = getBundleParts(
    'openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t',
  );
  const stem318 = getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm');
  const stem350 = getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm');
  const dropper316 = getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm');
  const dropper309 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-30-9-150mm');
  const wheelset29MsHooked = getPart(
    'openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-micro-spline',
  );
  const wheelset275Ms = getPart(
    'openbikespec.org/part/dt-swiss/xm-1700-spline-30-27-5-boost-centerlock-micro-spline',
  );
  const tire29x225 = getPart('openbikespec.org/part/wtb/ranger-29x2-25-tcs-light-fast-rolling-sg2');
  const tire29x260 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
  const tire275x260 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');
  const brakeLeverXt = getPart('openbikespec.org/part/shimano/bl-m8100');
  const caliperPostMount = getPart('openbikespec.org/part/shimano/br-m8120');
  const rotor180_6Bolt = getPart('openbikespec.org/part/shimano/sm-rt86-180mm');
  const rotor203 = getPart('openbikespec.org/part/shimano/rt-cl800-203mm');
  const wrongHeadsetZs44 = getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-30');
  const bbT47 = getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5');
  const bbDubBsa = getPart('openbikespec.org/part/sram/bb-dub-bsa-a1');
  const wheelset29Xd = getPart(
    'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
  );

  const ec34Headset: CompatibilityPart = {
    name: 'Synthetic EC34/34 External Cup Headset',
    type: 'headset',
    interfaces: [
      { role: 'headset', position: 'upper', spec: 'EC34/28.6' },
      { role: 'headset', position: 'lower', spec: 'EC34/30' },
      { role: 'crown_race', spec: '30' },
    ],
  };

  const frontIsCaliper: CompatibilityPart = {
    ...caliperPostMount,
    name: 'Synthetic Shimano IS Front Brake Caliper',
    interfaces: [
      { role: 'brake_mount', position: 'front', spec: 'IS' },
      { role: 'brake_actuation', spec: 'hydraulic_mineral_shimano' },
    ],
  };

  const rearPostCaliper: CompatibilityPart = {
    ...caliperPostMount,
    interfaces: [
      { role: 'brake_mount', position: 'rear', spec: 'post_mount' },
      { role: 'brake_actuation', spec: 'hydraulic_mineral_shimano' },
    ],
  };

  it('publishes all 5 sizes, Taiwan origin, stock fork, and Wilde Country Bar specs', () => {
    for (const { slug, label, bsdMm, sku } of sizes) {
      const frame = getFrame(`openbikespec.org/frame/wilde/supertramp/gen2/${slug}`);
      expect(frame.sizeLabel).toBe(label);
      expect(frame.sku).toBe(sku);
      expect(frame.stockForkId).toBe(supertrampFork.id);
      expect(frame.geometry?.fork).toEqual(supertrampFork.fork);
      expect(frame.geometry?.seatTubeAngleDeg).toBe(73.5);
      expect(frame.geometry?.seatTubeLengthCtMm).toBeUndefined();
      expect(frame.geometry?.seatTubeLengthCcMm).toBeTypeOf('number');
      expect(frame.clearances).toEqual([{ bsdMm, position: 'rear', maxTireWidthMm: 66 }]);
      expect(frame.weightGrams).toBeNull();
      expect(frame.weightSource).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual(['TW']);
      expect(frame.drivetrain?.maxChainring1xTeeth).toBe(36);
      expect(frame.drivetrain?.mechanicalShiftingCompatible).toBe(true);
    }

    expect(supertrampFork.weightGrams).toBeNull();
    expect(supertrampFork.weightSource).toBeUndefined();
    expect(supertrampFork.fork).toEqual({ offsetMm: 50, axleToCrownMm: 450, travelMm: 0 });
    expect(supertrampFork.clearances).toEqual([
      { bsdMm: 622, position: 'front', maxTireWidthMm: 71.1 },
      { bsdMm: 584, position: 'front', maxTireWidthMm: 71.1 },
    ]);

    expect(countryBar.weightGrams).toBe(420);
    expect(countryBar.weightSource).toBe('claimed');
    expect(countryBar.provenance?.originCountries).toEqual(['JP']);
    expect(countryBar.handlebar).toEqual({
      barStyle: 'alt-bar',
      widthMm: 800,
      minTrimWidthMm: 660,
      riseMm: 50,
      backsweepDeg: 27,
      upsweepDeg: 7,
    });
  });

  it('accepts valid 29er Deore M6100, 650b X-Small, and UDH Transmission builds', () => {
    const rotor180Centerlock = getPart('openbikespec.org/part/shimano/rt-cl800-180mm');
    const frameMedium = getFrame('openbikespec.org/frame/wilde/supertramp/gen2/medium');
    const build29 = evaluateBuildCompatibility(
      [
        ec34Headset,
        stem318,
        countryBar,
        dropper316,
        wheelset29MsHooked,
        tire29x225,
        brakeLeverXt,
        frontIsCaliper,
        rearPostCaliper,
        rotor180_6Bolt,
        ...deoreM6100Parts,
      ],
      { frame: frameMedium, stockFork: supertrampFork },
    );
    expect(build29.status).toBe('compatible');
    expect(build29.mismatches).toEqual([]);
    expect(build29.warnings).toEqual([]);
    expect(build29.unknownParts).toBe(0);

    const frameXs = getFrame('openbikespec.org/frame/wilde/supertramp/gen2/x-small');
    const build650b = evaluateBuildCompatibility(
      [
        ec34Headset,
        stem318,
        countryBar,
        dropper316,
        wheelset275Ms,
        tire275x260,
        brakeLeverXt,
        frontIsCaliper,
        rearPostCaliper,
        rotor180Centerlock,
        ...deoreM6100Parts,
      ],
      { frame: frameXs, stockFork: supertrampFork },
    );
    expect(build650b.status).toBe('compatible');
    expect(build650b.mismatches).toEqual([]);
    expect(build650b.warnings).toEqual([]);
    expect(build650b.unknownParts).toBe(0);

    const frameLarge = getFrame('openbikespec.org/frame/wilde/supertramp/gen2/large');
    const buildUdh = evaluateBuildCompatibility(
      [
        ec34Headset,
        stem318,
        countryBar,
        dropper316,
        wheelset29Xd,
        tire29x260,
        bbDubBsa,
        ...gxTransmissionParts,
      ],
      { frame: frameLarge, stockFork: supertrampFork },
    );
    expect(buildUdh.status).toBe('compatible');
    expect(buildUdh.mismatches).toEqual([]);
    expect(buildUdh.warnings).toEqual([]);
    expect(buildUdh.unknownParts).toBe(0);
  });

  it('rejects oversized wheels/tires, chainring limit, IS front brake/rotor, headset, BB, axle pitch, seatpost, and stem clamp mismatches', () => {
    const frameXs = getFrame('openbikespec.org/frame/wilde/supertramp/gen2/x-small');
    const frameMedium = getFrame('openbikespec.org/frame/wilde/supertramp/gen2/medium');

    // 29er rear wheel exceeds X-Small 650b (584mm BSD) rear clearance
    const rear29WheelOnXs: CompatibilityPart = {
      name: 'Synthetic 29er Rear Wheel',
      type: 'wheelset',
      interfaces: [
        { role: 'wheel_bsd', position: 'rear', spec: '622' },
        { role: 'axle', position: 'rear', spec: '12x148' },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'Micro Spline' },
      ],
    };
    const xs29Conflict = evaluateBuildCompatibility([rear29WheelOnXs], {
      frame: frameXs,
      stockFork: supertrampFork,
    });
    expect(xs29Conflict.status).toBe('mismatch');
    expect(xs29Conflict.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd')).toBe(
      true,
    );

    // 29x2.8" (71.1mm) fits the Supertramp Steel Fork (71.1mm), but exceeds Medium 29x2.6" (66mm) rear frame clearance
    const rear29x28Tire: CompatibilityPart = {
      name: 'Synthetic 29x2.8" Rear Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 71.1 },
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '622' }],
    };
    const oversizedRearTire = evaluateBuildCompatibility([rear29x28Tire], {
      frame: frameMedium,
      stockFork: supertrampFork,
    });
    expect(oversizedRearTire.status).toBe('mismatch');
    expect(oversizedRearTire.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    // 38T 1x crankset exceeds 36T frame chainring clearance
    const crank38t: CompatibilityPart = {
      name: 'Synthetic 38T 1x Boost Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [38], chainlineMm: 52 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'mtb' } }],
    };
    const overChainring = evaluateBuildCompatibility([crank38t], {
      frame: frameMedium,
      stockFork: supertrampFork,
    });
    expect(overChainring.status).toBe('mismatch');
    expect(
      overChainring.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // Bare post_mount front caliper mismatches IS mount on Supertramp Steel Fork
    const frontPostOnly: CompatibilityPart = {
      ...caliperPostMount,
      interfaces: [
        { role: 'brake_mount', position: 'front', spec: 'post_mount' },
        { role: 'brake_actuation', spec: 'hydraulic_mineral_shimano' },
      ],
    };
    const frontBrakeMountConflict = evaluateBuildCompatibility([frontPostOnly], {
      frame: frameMedium,
      stockFork: supertrampFork,
    });
    expect(frontBrakeMountConflict.status).toBe('mismatch');
    expect(
      frontBrakeMountConflict.mismatches.some((m) => m.comparison.key === 'brake_mount::front'),
    ).toBe(true);

    // 203mm front rotor exceeds 180mm maxRotorMm on Supertramp Steel Fork
    const front203Rotor: CompatibilityPart = {
      ...rotor203,
      interfaces: [{ role: 'rotor_mount', position: 'front', spec: 'centerlock' }],
    };
    const oversizedFrontRotor = evaluateBuildCompatibility([front203Rotor], {
      frame: frameMedium,
      stockFork: supertrampFork,
    });
    expect(oversizedFrontRotor.status).toBe('mismatch');
    expect(
      oversizedFrontRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // ZS44/EC44 headset mismatches EC34/28.6 | EC34/30 Supertramp head tube
    const wrongHeadset = evaluateBuildCompatibility([wrongHeadsetZs44], {
      frame: frameMedium,
      stockFork: supertrampFork,
    });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // T47 bottom bracket mismatches BSA-73 shell
    const wrongBb = evaluateBuildCompatibility([bbT47], {
      frame: frameMedium,
      stockFork: supertrampFork,
    });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // M12x1.5 rear hub axle pitch mismatches 2nd-gen M12x1.0 UDH rear thru-axle
    const wrongPitchRearHub: CompatibilityPart = {
      name: 'Synthetic 12x148 M12x1.5 Rear Hub',
      type: 'hub',
      interfaces: [
        { role: 'axle', position: 'rear', spec: '12x148', params: { threadPitchMm: 1.5 } },
        { role: 'rotor_mount', position: 'rear', spec: 'centerlock' },
        { role: 'freehub', spec: 'Micro Spline' },
        { role: 'spoke_holes', position: 'rear', spec: '32' },
      ],
    };
    const wrongAxlePitch = evaluateBuildCompatibility([wrongPitchRearHub], {
      frame: frameMedium,
      stockFork: supertrampFork,
    });
    expect(wrongAxlePitch.status).toBe('mismatch');
    expect(wrongAxlePitch.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // 30.9mm seatpost mismatches 31.6mm seat tube
    const wrongSeatpost = evaluateBuildCompatibility([dropper309], {
      frame: frameMedium,
      stockFork: supertrampFork,
    });
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // 35.0mm stem mismatches 31.8mm Wilde Country Bar
    const wrongStemClamp = evaluateBuildCompatibility([countryBar, stem350], {
      frame: frameMedium,
      stockFork: supertrampFork,
    });
    expect(wrongStemClamp.status).toBe('mismatch');
    expect(wrongStemClamp.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
      true,
    );
  });
});
