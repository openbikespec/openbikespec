import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Rodeo Labs Traildonkey 4.2 frame family and Spork 3.3 / 4.0 forks', () => {
  const sizes = [
    {
      slug: '52',
      label: '52',
      stockForkId: 'openbikespec.org/part/rodeo-labs/spork-3-3-50mm',
      forkOffsetMm: 50,
      riderHeightMm: { min: 1620, max: 1670 },
      stackMm: 538,
      reachMm: 366,
      headTubeAngleDeg: 70,
      seatTubeAngleDeg: 74,
      headTubeLengthMm: 125,
      seatTubeLengthCtMm: 450,
      effectiveTopTubeMm: 520,
      frontCenterMm: 595,
      wheelbaseMm: 1022,
      standoverMm: 773,
    },
    {
      slug: '54',
      label: '54',
      stockForkId: 'openbikespec.org/part/rodeo-labs/spork-3-3-50mm',
      forkOffsetMm: 50,
      riderHeightMm: { min: 1670, max: 1750 },
      stackMm: 559,
      reachMm: 374,
      headTubeAngleDeg: 71,
      seatTubeAngleDeg: 74,
      headTubeLengthMm: 145,
      seatTubeLengthCtMm: 470,
      effectiveTopTubeMm: 540,
      frontCenterMm: 606,
      wheelbaseMm: 1032,
      standoverMm: 793,
    },
    {
      slug: '56',
      label: '56',
      stockForkId: 'openbikespec.org/part/rodeo-labs/spork-3-3-45mm',
      forkOffsetMm: 45,
      riderHeightMm: { min: 1750, max: 1820 },
      stackMm: 578,
      reachMm: 386,
      headTubeAngleDeg: 72,
      seatTubeAngleDeg: 73,
      headTubeLengthMm: 160,
      seatTubeLengthCtMm: 490,
      effectiveTopTubeMm: 563,
      frontCenterMm: 609,
      wheelbaseMm: 1036,
      standoverMm: 812,
    },
    {
      slug: '58',
      label: '58',
      stockForkId: 'openbikespec.org/part/rodeo-labs/spork-3-3-45mm',
      forkOffsetMm: 45,
      riderHeightMm: { min: 1820, max: 1870 },
      stackMm: 595,
      reachMm: 393,
      headTubeAngleDeg: 72,
      seatTubeAngleDeg: 73,
      headTubeLengthMm: 175,
      seatTubeLengthCtMm: 520,
      effectiveTopTubeMm: 581,
      frontCenterMm: 616,
      wheelbaseMm: 1043,
      standoverMm: 833,
    },
    {
      slug: '61',
      label: '61',
      stockForkId: 'openbikespec.org/part/rodeo-labs/spork-3-3-45mm',
      forkOffsetMm: 45,
      riderHeightMm: { min: 1870, max: 1930 },
      stackMm: 625,
      reachMm: 408,
      headTubeAngleDeg: 72,
      seatTubeAngleDeg: 73,
      headTubeLengthMm: 207,
      seatTubeLengthCtMm: 540,
      effectiveTopTubeMm: 605,
      frontCenterMm: 641,
      wheelbaseMm: 1067,
      standoverMm: 858,
    },
  ] as const;

  const spork33_50 = getPart('openbikespec.org/part/rodeo-labs/spork-3-3-50mm');
  const spork33_45 = getPart('openbikespec.org/part/rodeo-labs/spork-3-3-45mm');
  const spork40 = getPart('openbikespec.org/part/rodeo-labs/spork-4-0');

  const headsetIs52 = getPart('openbikespec.org/part/cane-creek/hcr-is52-is52-40');
  const headsetIs41 = getPart('openbikespec.org/part/cane-creek/40-is41-is52-40');
  const headset36Deg = getPart('openbikespec.org/part/chris-king/dropset-3');
  const bbDubT47 = getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5');
  const bbHtiiT47 = getPart('openbikespec.org/part/chris-king/threadfit-t47-24i');
  const bbBsa = getPart('openbikespec.org/part/shimano/sm-bbr60-bsa');

  const wheelset700Xdr = getPart(
    'openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-xdr',
  );
  const wheelset700Hg11 = getPart(
    'openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11',
  );
  const wheelset650Xdr = getPart(
    'openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-xdr',
  );
  const wheelsetBoostXd = getPart(
    'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
  );

  const tire700x55 = getPart('openbikespec.org/part/rene-herse/fleecer-ridge-tc-700x55-standard');
  const tire29x240 = getPart('openbikespec.org/part/maxxis/aspen-29x2-40-maxxspeed-120tpi-exo-tr');
  const tire650x47 = getPart('openbikespec.org/part/wtb/venture-650x47-tcs-light-fast-rolling-sg2');
  const tire650x240 = getPart(
    'openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr',
  );
  const tire650x260 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');

  const rotor160 = getPart('openbikespec.org/part/shimano/rt-cl800-160mm');
  const rotor180 = getPart('openbikespec.org/part/shimano/rt-cl800-180mm');
  const rotor203 = getPart('openbikespec.org/part/shimano/rt-cl800-203mm');

  const stem = getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm');
  const handlebar = getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm');
  const dropper316 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm');
  const dropper309 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-30-9-150mm');
  const fdClamp349 = getPart('openbikespec.org/part/shimano/fd-u4000-l');

  const forceXplrParts = getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t');
  const grx2xParts = getBundleParts('openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t');

  it('publishes all 5 sizes with verified geometry, standards, clearances, China origin, and Spork fork specs', () => {
    for (const spec of sizes) {
      const frame = getFrame(`openbikespec.org/frame/rodeo-labs/traildonkey/4-2/${spec.slug}`);
      expect(frame.brand).toBe('Rodeo Labs');
      expect(frame.model).toBe('Traildonkey');
      expect(frame.revision).toBe('4.2');
      expect(frame.discipline).toBe('gravel_bikepacking');
      expect(frame.material).toBe('carbon');
      expect(frame.barStyle).toBe('drop-bar');
      expect(frame.sizeLabel).toBe(spec.label);
      expect(frame.stockForkId).toBe(spec.stockForkId);
      expect(frame.riderHeightMm).toEqual(spec.riderHeightMm);
      expect(frame.maxSystemWeightKg).toBeUndefined();
      expect(frame.forkTravelRangeMm).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual(['CN']);

      if (spec.slug === '58') {
        expect(frame.weightGrams).toBe(1190);
        expect(frame.weightSource).toBe('claimed');
      } else {
        expect(frame.weightGrams).toBeNull();
        expect(frame.weightSource).toBeUndefined();
      }

      expect(frame.geometry).toEqual({
        stackMm: spec.stackMm,
        reachMm: spec.reachMm,
        headTubeAngleDeg: spec.headTubeAngleDeg,
        seatTubeAngleDeg: spec.seatTubeAngleDeg,
        bbDropMm: 65,
        chainstayLengthMm: 435,
        chainstayRangeMm: { min: 425, max: 455 },
        frontCenterMm: spec.frontCenterMm,
        headTubeLengthMm: spec.headTubeLengthMm,
        seatTubeLengthCtMm: spec.seatTubeLengthCtMm,
        effectiveTopTubeMm: spec.effectiveTopTubeMm,
        wheelbaseMm: spec.wheelbaseMm,
        standoverMm: spec.standoverMm,
        fork: {
          offsetMm: spec.forkOffsetMm,
          axleToCrownMm: 398,
          travelMm: 0,
        },
      });

      expect(frame.clearances).toEqual([
        { bsdMm: 622, position: 'rear', maxTireWidthMm: 55 },
        { bsdMm: 584, position: 'rear', maxTireWidthMm: 61 },
      ]);

      expect(frame.drivetrain).toEqual({
        frontDerailleurCompatible: true,
        maxChainring1xTeeth: 48,
        maxChainring2xTeeth: 50,
      });

      expect(frame.interfaces?.find((i) => i.role === 'bottom_bracket')).toMatchObject({
        spec: 'T47-85.5',
        params: { shellWidthMm: 85.5 },
      });
      expect(
        frame.interfaces?.find((i) => i.role === 'headset' && i.position === 'upper')?.spec,
      ).toBe('IS52/28.6');
      expect(
        frame.interfaces?.find((i) => i.role === 'headset' && i.position === 'lower')?.spec,
      ).toBe('IS52/40');
      expect(frame.interfaces?.find((i) => i.role === 'derailleur_hanger')?.spec).toBe('UDH');
      expect(frame.interfaces?.find((i) => i.role === 'front_derailleur_mount')?.spec).toBe(
        'braze_on',
      );
      expect(frame.interfaces?.find((i) => i.role === 'seatpost')).toMatchObject({
        spec: '31.6',
        params: { dropperRouting: 'internal' },
      });
    }

    expect(spork33_50.weightGrams).toBe(495);
    expect(spork33_50.fork).toEqual({ offsetMm: 50, axleToCrownMm: 398, travelMm: 0 });
    expect(spork33_45.fork).toEqual({ offsetMm: 45, axleToCrownMm: 398, travelMm: 0 });
    expect(
      spork33_50.interfaces?.find((i) => i.role === 'crown_race')?.params,
    ).toBeUndefined();
    expect(spork40.weightGrams).toBe(475);
    expect(spork40.fork).toEqual({ offsetMm: 50, axleToCrownMm: 405, travelMm: 0 });
    expect(
      spork40.interfaces?.find((i) => i.role === 'crown_race')?.params,
    ).toEqual({ angleDeg: 45 });
  });

  it('accepts valid 700c 1x13 UDH AXS, 650b x 2.4, and 2x12 GRX mechanical builds with Spork 3.3 and Spork 4.0', () => {
    const frame54 = getFrame('openbikespec.org/frame/rodeo-labs/traildonkey/4-2/54');
    const build700cUdh = evaluateBuildCompatibility(
      [
        headsetIs52,
        bbDubT47,
        wheelset700Xdr,
        tire700x55,
        rotor160,
        stem,
        handlebar,
        dropper316,
        ...forceXplrParts.filter((p) => p.type !== 'bottom_bracket'),
      ],
      { frame: frame54, stockFork: spork33_50 },
    );
    expect(build700cUdh.status).toBe('compatible');
    expect(build700cUdh.mismatches).toEqual([]);
    expect(build700cUdh.warnings.map((w) => w.code)).toEqual(['CRANK_SPINDLE_SPACER_REQUIRED']);
    expect(build700cUdh.unknownParts).toBe(0);

    const frame58 = getFrame('openbikespec.org/frame/rodeo-labs/traildonkey/4-2/58');
    const build650bSpork40 = evaluateBuildCompatibility(
      [
        headsetIs52,
        bbDubT47,
        wheelset650Xdr,
        tire650x47,
        rotor160,
        stem,
        handlebar,
        dropper316,
        ...forceXplrParts.filter((p) => p.type !== 'bottom_bracket'),
      ],
      { frame: frame58, stockFork: spork40 },
    );
    expect(build650bSpork40.status).toBe('compatible');
    expect(build650bSpork40.mismatches).toEqual([]);
    expect(build650bSpork40.warnings.map((w) => w.code)).toEqual(['CRANK_SPINDLE_SPACER_REQUIRED']);
    expect(build650bSpork40.unknownParts).toBe(0);

    // 650b x 2.40 (61mm) fits TD4.2 frame and Spork 4.0 clearance ceiling
    const max650bCheck = evaluateBuildCompatibility([tire650x240], {
      frame: frame58,
      stockFork: spork40,
    });
    expect(max650bCheck.mismatches).toEqual([]);

    // Non-integrated Spork 3.3 accepts 36 deg crown race headsets (split crown race),
    // whereas integrated 45 deg Spork 4.0 rejects 36 deg crown race headsets
    const cutthroatFrame = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const spork33With36Deg = evaluateBuildCompatibility([headset36Deg], {
      frame: cutthroatFrame,
      stockFork: spork33_45,
    });
    expect(spork33With36Deg.mismatches).toEqual([]);

    const spork40With36Deg = evaluateBuildCompatibility([headset36Deg], {
      frame: cutthroatFrame,
      stockFork: spork40,
    });
    expect(spork40With36Deg.status).toBe('mismatch');
    expect(spork40With36Deg.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    const build2xGrx = evaluateBuildCompatibility(
      [
        headsetIs52,
        bbHtiiT47,
        wheelset700Hg11,
        tire700x55,
        rotor160,
        stem,
        handlebar,
        ...grx2xParts.filter((p) => p.type !== 'bottom_bracket'),
      ],
      { frame: frame58, stockFork: spork33_45 },
    );
    expect(build2xGrx.status).toBe('compatible');
    expect(build2xGrx.mismatches).toEqual([]);
    expect(build2xGrx.unknownParts).toBe(0);
  });

  it('rejects tire clearance, chainring, BB, headset, seatpost, axle, rotor, and FD mount mismatches', () => {
    const frame58 = getFrame('openbikespec.org/frame/rodeo-labs/traildonkey/4-2/58');

    // 29x2.40 (61mm) exceeds 55mm stock 700c clearance on both TD4.2 frame and Spork 3.3
    const oversized700c = evaluateBuildCompatibility([tire29x240], {
      frame: frame58,
      stockFork: spork33_45,
    });
    expect(oversized700c.status).toBe('mismatch');
    expect(oversized700c.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 29x2.40 (61mm) front tire fits Spork 4.0 (62mm max), while rear still exceeds 55mm stock slider
    const frontOnly29x240: CompatibilityPart = {
      ...tire29x240,
      interfaces: [{ role: 'wheel_bsd', position: 'front', spec: '622' }],
    };
    const spork40FrontTire = evaluateBuildCompatibility([frontOnly29x240], {
      frame: frame58,
      stockFork: spork40,
    });
    expect(spork40FrontTire.mismatches).toEqual([]);

    // 27.5x2.60 (66mm) exceeds 61mm 650b clearance
    const oversized650b = evaluateBuildCompatibility([tire650x260], {
      frame: frame58,
      stockFork: spork33_45,
    });
    expect(oversized650b.status).toBe('mismatch');
    expect(oversized650b.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 50T 1x crankset exceeds 48T max 1x chainring limit
    const crank50t1x: CompatibilityPart = {
      name: 'Synthetic 50T 1x Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [50], chainlineMm: 47.5 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'road' } }],
    };
    const over1x = evaluateBuildCompatibility([crank50t1x], {
      frame: frame58,
      stockFork: spork33_45,
    });
    expect(over1x.status).toBe('mismatch');
    expect(
      over1x.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    // BSA-68 BB mismatches T47-85.5 shell
    const wrongBb = evaluateBuildCompatibility([bbBsa], {
      frame: frame58,
      stockFork: spork33_45,
    });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // IS41/28.6 upper headset mismatches IS52/28.6 upper head tube
    const wrongHeadset = evaluateBuildCompatibility([headsetIs41], {
      frame: frame58,
      stockFork: spork33_45,
    });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // 30.9mm seatpost mismatches 31.6mm native seat tube
    const wrongSeatpost = evaluateBuildCompatibility([dropper309], {
      frame: frame58,
      stockFork: spork33_45,
    });
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // 12x148 Boost wheelset mismatches 12x142 rear dropout
    const boostWheelConflict = evaluateBuildCompatibility([wheelsetBoostXd], {
      frame: frame58,
      stockFork: spork33_45,
    });
    expect(boostWheelConflict.status).toBe('mismatch');
    expect(boostWheelConflict.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // M12x1.0 front hub axle pitch mismatches Spork 3.3 / 4.0 M12x1.5 axle
    const wrongPitchFrontHub: CompatibilityPart = {
      name: 'Synthetic 12x100 M12x1.0 Front Hub',
      type: 'hub',
      interfaces: [
        { role: 'axle', position: 'front', spec: '12x100', params: { threadPitchMm: 1.0 } },
        { role: 'rotor_mount', position: 'front', spec: 'centerlock' },
        { role: 'spoke_holes', position: 'front', spec: '28' },
      ],
    };
    const wrongFrontPitch = evaluateBuildCompatibility([wrongPitchFrontHub], {
      frame: frame58,
      stockFork: spork33_45,
    });
    expect(wrongFrontPitch.status).toBe('mismatch');
    expect(wrongFrontPitch.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);

    // 180mm front rotor exceeds 160mm maxRotorMm on Spork 3.3, but fits Spork 4.0
    const front180: CompatibilityPart = {
      ...rotor180,
      interfaces: [{ role: 'rotor_mount', position: 'front', spec: 'centerlock' }],
    };
    const over180Stock = evaluateBuildCompatibility([front180], {
      frame: frame58,
      stockFork: spork33_45,
    });
    expect(over180Stock.status).toBe('mismatch');
    expect(
      over180Stock.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    const spork40Front180 = evaluateBuildCompatibility([front180], {
      frame: frame58,
      stockFork: spork40,
    });
    expect(spork40Front180.mismatches).toEqual([]);

    const front203: CompatibilityPart = {
      ...rotor203,
      interfaces: [{ role: 'rotor_mount', position: 'front', spec: 'centerlock' }],
    };
    const spork40Front203 = evaluateBuildCompatibility([front203], {
      frame: frame58,
      stockFork: spork40,
    });
    expect(spork40Front203.status).toBe('mismatch');
    expect(
      spork40Front203.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // 34.9mm clamp front derailleur mismatches braze_on frame mount
    const wrongFdMount = evaluateBuildCompatibility([fdClamp349], {
      frame: frame58,
      stockFork: spork33_45,
    });
    expect(wrongFdMount.status).toBe('mismatch');
    expect(
      wrongFdMount.mismatches.some((m) => m.comparison.role === 'front_derailleur_mount'),
    ).toBe(true);
  });
});
