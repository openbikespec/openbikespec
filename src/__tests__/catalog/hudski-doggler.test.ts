import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Hudski Doggler Reissue frame family', () => {
  const sizes = [
    {
      slug: 's',
      label: 'S',
      sku: 'FRAME_ALMOSTBLACK_S',
      riderHeightMm: { min: 1549, max: 1651 },
      stackMm: 555,
      reachMm: 420,
      bbDropMm: 81,
      frontCenterMm: 668,
      headTubeLengthMm: 115,
      seatTubeLengthCtMm: 390,
      wheelbaseMm: 1105,
      standoverMm: 685,
    },
    {
      slug: 'm',
      label: 'M',
      sku: 'FRAME_ALMOSTBLACK_M',
      riderHeightMm: { min: 1651, max: 1765 },
      stackMm: 583,
      reachMm: 440,
      bbDropMm: 81,
      frontCenterMm: 699,
      headTubeLengthMm: 145,
      seatTubeLengthCtMm: 430,
      wheelbaseMm: 1137,
      standoverMm: 720,
    },
    {
      slug: 'l',
      label: 'L',
      sku: 'FRAME_ALMOSTBLACK_L',
      riderHeightMm: { min: 1765, max: 1854 },
      stackMm: 606,
      reachMm: 465,
      bbDropMm: 76,
      frontCenterMm: 735,
      headTubeLengthMm: 175,
      seatTubeLengthCtMm: 470,
      wheelbaseMm: 1175,
      standoverMm: 760,
    },
    {
      slug: 'xl',
      label: 'XL',
      sku: 'FRAME_ALMOSTBLACK_XL',
      riderHeightMm: { min: 1854, max: 1956 },
      stackMm: 633,
      reachMm: 490,
      bbDropMm: 76,
      frontCenterMm: 771,
      headTubeLengthMm: 205,
      seatTubeLengthCtMm: 510,
      wheelbaseMm: 1210,
      standoverMm: 795,
    },
  ] as const;

  const cuesU6000Parts = getBundleParts('openbikespec.org/bundle/shimano/cues-u6000-1x11-11-50t');
  const gxAxsParts = getBundleParts('openbikespec.org/bundle/sram/gx-eagle-axs-1x12-10-52t');

  const wheelset700cHg11 = getPart(
    'openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11',
  );
  const wheelset650bXdr = getPart(
    'openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-xdr',
  );
  const wheelsetBoostXd = getPart(
    'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
  );
  const tire700x55 = getPart('openbikespec.org/part/rene-herse/fleecer-ridge-tc-700x55-standard');
  const tire29x240 = getPart('openbikespec.org/part/maxxis/aspen-29x2-40-maxxspeed-120tpi-exo-tr');
  const tire275x260 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');
  const brakeLever = getPart('openbikespec.org/part/shimano/bl-m6100');
  const rearFlatCaliper = getPart('openbikespec.org/part/shimano/br-rx410-r');
  const postMountCaliper = getPart('openbikespec.org/part/shimano/br-m8120');
  const rotor180 = getPart('openbikespec.org/part/shimano/rt-cl800-180mm');
  const rotor203 = getPart('openbikespec.org/part/shimano/rt-cl800-203mm');
  const dropper316 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm');
  const dropper309 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-30-9-150mm');
  const dropperLever = getPart('openbikespec.org/part/pnw-components/loam-lever-gen2');
  const stem350 = getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm');
  const bar350 = getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm');
  const saddle = getPart('openbikespec.org/part/wtb/volt-medium-steel');
  const grips = getPart('openbikespec.org/part/pnw-components/loam-grips-regular');
  const fdClamp349 = getPart('openbikespec.org/part/shimano/fd-u4000-l');
  const fdDirectMount = getPart('openbikespec.org/part/shimano/fd-u4000-d');
  const rdGxUdh = getPart('openbikespec.org/part/sram/rd-gx-e-b1');
  const crankApex40t = getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm');
  const bbT47 = getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5');
  const headsetEc34 = getPart('openbikespec.org/part/cane-creek/40-ec34-28-6-30');
  const fox32TcFork = getPart('openbikespec.org/part/fox/32-tc-factory-700c-40mm-45mm');

  it('publishes all 4 sizes with verified geometry, clearances, standards, Taiwan origin, and honest omissions', () => {
    for (const spec of sizes) {
      const frame = getFrame(`openbikespec.org/frame/hudski/doggler/reissue/${spec.slug}`);
      expect(frame.brand).toBe('Hudski');
      expect(frame.model).toBe('Doggler');
      expect(frame.revision).toBe('reissue');
      expect(frame.discipline).toBe('atb');
      expect(frame.material).toBe('aluminum');
      expect(frame.barStyle).toBe('flat-bar');
      expect(frame.sizeLabel).toBe(spec.label);
      expect(frame.sku).toBe(spec.sku);
      expect(frame.riderHeightMm).toEqual(spec.riderHeightMm);
      expect(frame.weightGrams).toBeNull();
      expect(frame.weightSource).toBeUndefined();
      expect(frame.stockForkId).toBeUndefined();
      expect(frame.forkTravelRangeMm).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual(['TW']);

      expect(frame.geometry).toEqual({
        stackMm: spec.stackMm,
        reachMm: spec.reachMm,
        headTubeAngleDeg: 67.5,
        seatTubeAngleDeg: 74,
        bbDropMm: spec.bbDropMm,
        chainstayLengthMm: 450,
        frontCenterMm: spec.frontCenterMm,
        headTubeLengthMm: spec.headTubeLengthMm,
        seatTubeLengthCtMm: spec.seatTubeLengthCtMm,
        wheelbaseMm: spec.wheelbaseMm,
        standoverMm: spec.standoverMm,
        fork: {
          offsetMm: 44,
          axleToCrownMm: 400,
          travelMm: 0,
        },
      });

      expect(frame.clearances).toEqual([
        { bsdMm: 622, position: 'rear', maxTireWidthMm: 56 },
        { bsdMm: 584, position: 'rear', maxTireWidthMm: 66 },
      ]);

      expect(frame.drivetrain).toEqual({
        frontDerailleurCompatible: true,
        maxChainring1xTeeth: 36,
        mechanicalShiftingCompatible: true,
      });

      expect(frame.mounts).toHaveLength(1);
      expect(frame.mounts?.[0]).toMatchObject({
        location: 'rear_dropout',
        kind: 'fender',
      });

      expect(frame.interfaces?.find((i) => i.role === 'bottom_bracket')?.spec).toBe('BSA-73');
      expect(frame.interfaces?.find((i) => i.role === 'axle' && i.position === 'rear')).toMatchObject(
        {
          spec: '12x142',
          params: { threadPitchMm: 1 },
        },
      );
      expect(
        frame.interfaces?.find((i) => i.role === 'headset' && i.position === 'upper')?.spec,
      ).toBe('ZS44/28.6');
      expect(
        frame.interfaces?.some((i) => i.role === 'headset' && i.position === 'lower'),
      ).toBe(false);
      expect(frame.interfaces?.find((i) => i.role === 'seatpost')).toMatchObject({
        spec: '31.6',
        params: { dropperRouting: 'internal' },
      });
      expect(
        frame.interfaces?.find((i) => i.role === 'brake_mount' && i.position === 'rear'),
      ).toMatchObject({
        spec: 'flat_mount',
        params: { nativeRotorMm: 160, maxRotorMm: 180 },
      });
      expect(frame.interfaces?.find((i) => i.role === 'derailleur_hanger')?.spec).toBe('standard');
      expect(frame.interfaces?.find((i) => i.role === 'front_derailleur_mount')?.spec).toBe(
        'clamp_34.9',
      );
    }
  });

  it('accepts valid 29er CUES 1x11 and 27.5+ GX AXS 1x12 builds', () => {
    const frameMedium = getFrame('openbikespec.org/frame/hudski/doggler/reissue/m');
    const build29 = evaluateBuildCompatibility(
      [
        ...cuesU6000Parts,
        wheelset700cHg11,
        tire700x55,
        brakeLever,
        rearFlatCaliper,
        rotor180,
        dropper316,
        dropperLever,
        stem350,
        bar350,
        saddle,
        grips,
      ],
      { frame: frameMedium },
    );
    expect(build29.status).toBe('no_known_conflicts');
    expect(build29.mismatches).toEqual([]);
    // Zero-interface saddle and grips account for unknownParts: 2.
    expect(build29.unknownParts).toBe(2);
    expect(
      build29.warnings.every(
        (w) => w.code === 'UNCHECKED_FRONT_WITHOUT_FORK' || w.code === 'FREEHUB_SPACER_REQUIRED',
      ),
    ).toBe(true);

    const frameLarge = getFrame('openbikespec.org/frame/hudski/doggler/reissue/l');
    const build275Plus = evaluateBuildCompatibility(
      [
        ...gxAxsParts,
        wheelset650bXdr,
        tire275x260,
        dropper316,
        stem350,
        bar350,
      ],
      { frame: frameLarge },
    );
    expect(build275Plus.status).toBe('compatible');
    expect(build275Plus.mismatches).toEqual([]);
    expect(build275Plus.unknownParts).toBe(0);
    expect(
      build275Plus.warnings.every(
        (w) => w.code === 'UNCHECKED_FRONT_WITHOUT_FORK' || w.code === 'FREEHUB_SPACER_REQUIRED',
      ),
    ).toBe(true);

    // 34.9mm clamp front derailleur is compatible with the Doggler seat tube mount
    const fdCheck = evaluateBuildCompatibility([fdClamp349], { frame: frameMedium });
    expect(fdCheck.mismatches).toEqual([]);

    // Gravel suspension fork (Fox 32 TC 40mm) has no hard fork_travel mismatch when forkTravelRangeMm is omitted
    const gravelForkCheck = evaluateBuildCompatibility([fox32TcFork], { frame: frameMedium });
    expect(gravelForkCheck.mismatches).toEqual([]);
  });

  it('rejects tire clearance, chainring limit, Boost/pitch axle, UDH, rotor, brake mount, BB, seatpost, headset, and FD mount mismatches', () => {
    const frameMedium = getFrame('openbikespec.org/frame/hudski/doggler/reissue/m');

    // 29x2.40" (61mm) exceeds 56mm (29x2.2") rear tire clearance
    const oversized29Tire = evaluateBuildCompatibility([tire29x240], { frame: frameMedium });
    expect(oversized29Tire.status).toBe('mismatch');
    expect(oversized29Tire.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    // 40T 1x crankset exceeds 36T max chainring limit
    const oversizedCrank = evaluateBuildCompatibility([crankApex40t], { frame: frameMedium });
    expect(oversizedCrank.status).toBe('mismatch');
    expect(
      oversizedCrank.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // 12x148 Boost wheelset mismatches 12x142 rear dropout spacing
    const boostWheelConflict = evaluateBuildCompatibility([wheelsetBoostXd], {
      frame: frameMedium,
    });
    expect(boostWheelConflict.status).toBe('mismatch');
    expect(boostWheelConflict.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(
      true,
    );

    // 12x142 M12x1.5 rear wheel mismatches M12x1.0 frame thread pitch
    const wrongPitchRearWheel: CompatibilityPart = {
      name: 'Synthetic 12x142 M12x1.5 Rear Wheel',
      type: 'wheelset',
      interfaces: [
        { role: 'wheel_bsd', position: 'rear', spec: '622' },
        { role: 'axle', position: 'rear', spec: '12x142', params: { threadPitchMm: 1.5 } },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'HG-11' },
      ],
    };
    const pitchConflict = evaluateBuildCompatibility([wrongPitchRearWheel], {
      frame: frameMedium,
    });
    expect(pitchConflict.status).toBe('mismatch');
    expect(pitchConflict.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // UDH Full Mount rear derailleur mismatches standard derailleur hanger
    const udhConflict = evaluateBuildCompatibility([rdGxUdh], { frame: frameMedium });
    expect(udhConflict.status).toBe('mismatch');
    expect(udhConflict.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(
      true,
    );

    // 203mm rear rotor exceeds 180mm flat-mount max rotor limit
    const rear203: CompatibilityPart = {
      ...rotor203,
      interfaces: [{ role: 'rotor_mount', position: 'rear', spec: 'centerlock' }],
    };
    const rotorConflict = evaluateBuildCompatibility([rear203], { frame: frameMedium });
    expect(rotorConflict.status).toBe('mismatch');
    expect(
      rotorConflict.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Post-mount rear caliper mismatches rear flat-mount dropout
    const rearPostCaliper: CompatibilityPart = {
      ...postMountCaliper,
      interfaces: [
        { role: 'brake_mount', position: 'rear', spec: 'post_mount' },
        { role: 'brake_actuation', spec: 'hydraulic_mineral_shimano' },
      ],
    };
    const brakeMountConflict = evaluateBuildCompatibility([rearPostCaliper], {
      frame: frameMedium,
    });
    expect(brakeMountConflict.status).toBe('mismatch');
    expect(
      brakeMountConflict.mismatches.some((m) => m.comparison.key === 'brake_mount::rear'),
    ).toBe(true);

    // T47-85.5 BB mismatches BSA-73 shell
    const bbConflict = evaluateBuildCompatibility([bbT47], { frame: frameMedium });
    expect(bbConflict.status).toBe('mismatch');
    expect(bbConflict.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // 30.9mm seatpost mismatches 31.6mm seat tube
    const seatpostConflict = evaluateBuildCompatibility([dropper309], { frame: frameMedium });
    expect(seatpostConflict.status).toBe('mismatch');
    expect(seatpostConflict.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // EC34/28.6 upper headset mismatches ZS44/28.6 upper head tube
    const headsetConflict = evaluateBuildCompatibility([headsetEc34], { frame: frameMedium });
    expect(headsetConflict.status).toBe('mismatch');
    expect(headsetConflict.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // Direct-mount front derailleur mismatches 34.9mm clamp frame spec
    const fdConflict = evaluateBuildCompatibility([fdDirectMount], { frame: frameMedium });
    expect(fdConflict.status).toBe('mismatch');
    expect(
      fdConflict.mismatches.some((m) => m.comparison.role === 'front_derailleur_mount'),
    ).toBe(true);
  });
});
