import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getFrame, getPart } from './helpers.js';

describe('Sklar PBJ frameset, PBJ fork, PBJ handlebar, and Sklar headset', () => {
  const sizes = [
    { slug: 'xs', label: 'XS', maxInsertionMm: 172 },
    { slug: 'small', label: 'Small', maxInsertionMm: 223 },
    { slug: 'medium', label: 'Medium', maxInsertionMm: 251 },
    { slug: 'large', label: 'Large', maxInsertionMm: 316 },
    { slug: 'xl', label: 'XL', maxInsertionMm: 340 },
  ] as const;

  const pbjFork = getPart('openbikespec.org/part/sklar/pbj-fork');
  const pbjHandlebar = getPart('openbikespec.org/part/sklar/pbj-handlebar');
  const sklarHeadset = getPart('openbikespec.org/part/sklar/sklar-headset');

  const wrongHeadsetZs44 = getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-30');
  const stem318 = getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm');
  const stem350 = getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm');
  const bbDubBsa = getPart('openbikespec.org/part/sram/bb-dub-bsa-a1');
  const bbT47 = getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5');
  const crankGx52 = getPart('openbikespec.org/part/sram/fc-gx-1-c1-32t-170mm');
  const axsPod = getPart('openbikespec.org/part/sram/ec-axs-pod-b1');
  const rdGxAxsStandard = getPart('openbikespec.org/part/sram/rd-gx-1e-a1');
  const rdGxUdh = getPart('openbikespec.org/part/sram/rd-gx-e-b1');
  const cassetteXg1275 = getPart('openbikespec.org/part/sram/cs-xg-1275-c1-10-52t');
  const chainGx12 = getPart('openbikespec.org/part/sram/cn-eagl-gx-a1');
  const wheelsetXmc29 = getPart(
    'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
  );
  const tireMezcal235 = getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35');
  const tireRekon260 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
  const brakeDb8 = getPart('openbikespec.org/part/sram/db-db8-a1');
  const rotor160 = getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock');
  const rotor180 = getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-centerlock');
  const rotor200 = getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock');
  const dropperReverb150 = getPart('openbikespec.org/part/rockshox/sp-rvb-s-c1-31-6-150mm');
  const dropperRevive185 = getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm');
  const dropperLoam150 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm');
  const dropperLoam309 = getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-30-9-150mm');
  const reba120Fork = getPart('openbikespec.org/part/rockshox/fs-reba-gld-b1-29-120mm-44mm');
  const zeb170Fork = getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-170mm-44mm');

  it('publishes all 5 geometry sizes and OEM PBJ fork, handlebar, and headset specs', () => {
    for (const { slug, label, maxInsertionMm } of sizes) {
      const frame = getFrame(`openbikespec.org/frame/sklar/pbj/gen1/${slug}`);
      expect(frame.sizeLabel).toBe(label);
      expect(frame.stockForkId).toBe(pbjFork.id);
      expect(frame.geometry?.fork).toEqual(pbjFork.fork);
      expect(frame.geometry?.bbDropMm).toBe(68);
      expect(frame.geometry?.bbHeightMm).toBe(317);
      expect(frame.geometry?.chainstayLengthMm).toBe(432);
      expect(frame.geometry?.chainstayRangeMm).toEqual({ min: 432 });
      expect(frame.geometry?.standoverMm).toBeUndefined();
      expect(frame.weightGrams).toBeNull();
      expect(frame.weightSource).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual(['TW']);
      expect(frame.drivetrain?.frontDerailleurCompatible).toBeUndefined();
      expect(frame.drivetrain?.maxChainring1xTeeth).toBe(36);
      expect(frame.drivetrain?.chainlineRangeMm).toEqual({ min: 52, max: 52 });

      const seatpostIface = frame.interfaces?.find((i) => i.role === 'seatpost');
      expect(seatpostIface?.spec).toBe('31.6');
      expect(seatpostIface?.params?.maxInsertionMm).toBe(maxInsertionMm);
      expect(seatpostIface?.params?.dropperRouting).toBe('internal');
    }

    expect(pbjFork.weightGrams).toBe(1570);
    expect(pbjFork.weightSource).toBe('claimed');
    expect(pbjFork.fork).toEqual({ axleToCrownMm: 485, offsetMm: 52, travelMm: 0 });
    expect(pbjFork.clearances).toEqual([
      { bsdMm: 622, position: 'front', maxTireWidthMm: 71 },
      { bsdMm: 584, position: 'front', maxTireWidthMm: 71 },
      { bsdMm: 686, position: 'front', maxTireWidthMm: 61 },
    ]);

    expect(pbjHandlebar.weightGrams).toBe(395);
    expect(pbjHandlebar.weightSource).toBe('claimed');
    expect(pbjHandlebar.handlebar).toEqual({
      barStyle: 'alt-bar',
      widthMm: 795,
      widthMeasuredAt: 'ends',
      minTrimWidthMm: 725,
      riseMm: 40,
      backsweepDeg: 28,
      upsweepDeg: 3,
      reachMm: -112,
    });

    expect(sklarHeadset.weightGrams).toBeNull();
    expect(sklarHeadset.weightSource).toBeUndefined();
    expect(sklarHeadset.interfaces).toEqual([
      { role: 'headset', position: 'upper', spec: 'EC34/28.6' },
      { role: 'headset', position: 'lower', spec: 'EC44/30' },
      { role: 'headset', position: 'lower', spec: 'EC44/40' },
      { role: 'crown_race', spec: '30' },
      { role: 'crown_race', spec: '40' },
    ]);
  });

  it('accepts valid rigid OEM 1x12 ATB and 120mm suspension-fork builds', () => {
    const frameLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
    const rigidBuild = evaluateBuildCompatibility(
      [
        sklarHeadset,
        stem318,
        pbjHandlebar,
        bbDubBsa,
        crankGx52,
        axsPod,
        rdGxAxsStandard,
        cassetteXg1275,
        chainGx12,
        wheelsetXmc29,
        tireMezcal235,
        brakeDb8,
        rotor180,
        dropperRevive185,
      ],
      { frame: frameLarge, stockFork: pbjFork },
    );
    expect(rigidBuild.status).toBe('compatible');
    expect(rigidBuild.mismatches).toEqual([]);
    expect(rigidBuild.warnings).toEqual([]);
    expect(rigidBuild.unknownParts).toBe(0);

    // Tapered 120mm suspension fork swap uses the included 40mm crown race on Sklar Headset
    const suspBuild = evaluateBuildCompatibility(
      [
        sklarHeadset,
        reba120Fork,
        stem318,
        pbjHandlebar,
        bbDubBsa,
        crankGx52,
        axsPod,
        rdGxAxsStandard,
        cassetteXg1275,
        chainGx12,
        wheelsetXmc29,
        tireRekon260,
        brakeDb8,
        rotor180,
        dropperReverb150,
      ],
      { frame: frameLarge, stockFork: pbjFork },
    );
    expect(suspBuild.status).toBe('compatible');
    expect(suspBuild.mismatches).toEqual([]);
    expect(suspBuild.warnings).toEqual([]);
    expect(suspBuild.unknownParts).toBe(0);

    // Medium maxInsertionMm (251mm) flags full-insertion warning on 254mm full-insertion dropper
    const frameMedium = getFrame('openbikespec.org/frame/sklar/pbj/gen1/medium');
    const mediumDropperCheck = evaluateBuildCompatibility([dropperLoam150], {
      frame: frameMedium,
      stockFork: pbjFork,
    });
    expect(mediumDropperCheck.status).toBe('compatible');
    expect(mediumDropperCheck.mismatches).toEqual([]);
    expect(mediumDropperCheck.warnings.some((w) => w.code === 'SEATPOST_FULL_INSERTION')).toBe(
      true,
    );
  });

  it('rejects tire clearance, drivetrain, UDH, rotor, headset, BB, axle, seatpost, fork travel, and bar-clamp mismatches', () => {
    const frameLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
    const frameXs = getFrame('openbikespec.org/frame/sklar/pbj/gen1/xs');

    // 29x3.0" (76mm) exceeds 71mm frame & fork 29er clearance
    const tire29x30: CompatibilityPart = {
      name: 'Synthetic 29x3.0" Trail Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 76 },
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
    };
    const oversizedTire = evaluateBuildCompatibility([tire29x30], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(oversizedTire.status).toBe('mismatch');
    expect(oversizedTire.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 38T 1x crankset exceeds 36T frame limit
    const crank38t: CompatibilityPart = {
      name: 'Synthetic 38T 1x Boost Crankset',
      type: 'crankset',
      crankset: { armLengthMm: 170, chainrings: [38], chainlineMm: 52 },
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'mtb' } }],
    };
    const over1x = evaluateBuildCompatibility([crank38t], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(over1x.status).toBe('mismatch');
    expect(
      over1x.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    // Stock standard-hanger dropout rejects UDH Full Mount rear derailleur without optional UDH insert kit
    const udhConflict = evaluateBuildCompatibility([rdGxUdh], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(udhConflict.status).toBe('mismatch');
    expect(udhConflict.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(true);

    // 160mm front rotor conflicts with 180mm native PBJ Fork post mount; 200mm rear rotor exceeds 180mm rear max
    const front160: CompatibilityPart = {
      ...rotor160,
      interfaces: [{ role: 'rotor_mount', position: 'front', spec: 'centerlock' }],
    };
    const undersizedFrontRotor = evaluateBuildCompatibility([front160], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(undersizedFrontRotor.status).toBe('mismatch');
    expect(
      undersizedFrontRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    const rear200: CompatibilityPart = {
      ...rotor200,
      interfaces: [{ role: 'rotor_mount', position: 'rear', spec: 'centerlock' }],
    };
    const oversizedRearRotor = evaluateBuildCompatibility([rear200], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(oversizedRearRotor.status).toBe('mismatch');
    expect(
      oversizedRearRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // ZS44/EC44 headset mismatches EC34/28.6 upper head tube
    const wrongHeadset = evaluateBuildCompatibility([wrongHeadsetZs44], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // T47 bottom bracket mismatches BSA-73 shell
    const wrongBb = evaluateBuildCompatibility([bbT47], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // M12x1.0 rear hub axle pitch mismatches stock 171mm M12x1.5 rear thru-axle
    const wrongPitchRearHub: CompatibilityPart = {
      name: 'Synthetic 12x148 M12x1.0 Rear Hub',
      type: 'hub',
      interfaces: [
        { role: 'axle', position: 'rear', spec: '12x148', params: { threadPitchMm: 1.0 } },
        { role: 'rotor_mount', position: 'rear', spec: 'centerlock' },
        { role: 'freehub', spec: 'XD' },
        { role: 'spoke_holes', position: 'rear', spec: '32' },
      ],
    };
    const wrongRearPitch = evaluateBuildCompatibility([wrongPitchRearHub], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(wrongRearPitch.status).toBe('mismatch');
    expect(wrongRearPitch.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // 30.9mm seatpost mismatches 31.6mm seat tube
    const wrongSeatpost = evaluateBuildCompatibility([dropperLoam309], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // XS 172mm max insertion rejects seatpost requiring 180mm minimum insertion
    const deepMinPost: CompatibilityPart = {
      name: 'Synthetic 31.6mm Long-Min-Insertion Seatpost',
      type: 'seatpost',
      seatpost: { lengthMm: 450, minInsertionMm: 180 },
      interfaces: [
        {
          role: 'seatpost',
          spec: '31.6',
          params: { diameterMm: 31.6, minInsertionMm: 180 },
        },
      ],
    };
    const xsInsertionConflict = evaluateBuildCompatibility([deepMinPost], {
      frame: frameXs,
      stockFork: pbjFork,
    });
    expect(xsInsertionConflict.status).toBe('mismatch');
    expect(xsInsertionConflict.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // 170mm travel enduro fork exceeds 120mm max approved fork travel
    const overForkTravel = evaluateBuildCompatibility([zeb170Fork], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(overForkTravel.status).toBe('mismatch');
    expect(overForkTravel.mismatches.some((m) => m.comparison.key === 'fork::travel_range')).toBe(
      true,
    );

    // 35.0mm stem mismatches 31.8mm PBJ handlebar
    const wrongStemClamp = evaluateBuildCompatibility([pbjHandlebar, stem350], {
      frame: frameLarge,
      stockFork: pbjFork,
    });
    expect(wrongStemClamp.status).toBe('mismatch');
    expect(wrongStemClamp.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
      true,
    );
  });
});
