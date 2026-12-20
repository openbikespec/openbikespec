import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  matchInterfaces,
  type CompatibilityPart,
} from '../compatibility.js';
import { buildCatalogIndex } from '../node/catalog.js';
import type { Frame, Part } from '../types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const { catalog, index } = buildCatalogIndex(repoRoot);

if (!catalog.valid || !index) {
  throw new Error('Catalog index failed to build for catalog consumer tests.');
}

const framesById = new Map<string, Frame>(
  index.frames.map((doc) => [doc.frame.id ?? '', doc.frame]),
);
const partsById = new Map<string, Part>(
  index.parts.map((doc) => [doc.part.id ?? '', doc.part]),
);
const bundlesById = new Map(
  index.bundles.map((doc) => [doc.bundle.id, doc.bundle]),
);

function getFrame(id: string): Frame {
  const frame = framesById.get(id);
  if (!frame) {
    throw new Error(`Missing catalog frame: ${id}`);
  }
  return frame;
}

function getPart(id: string): Part {
  const part = partsById.get(id);
  if (!part) {
    throw new Error(`Missing catalog part: ${id}`);
  }
  return part;
}

function getBundleParts(id: string): Part[] {
  const bundle = bundlesById.get(id);
  if (!bundle) {
    throw new Error(`Missing catalog bundle: ${id}`);
  }
  return bundle.items.map((item) => getPart(item.partId));
}

function roleSet(part: Part): Set<string> {
  return new Set((part.interfaces ?? []).map((iface) => iface.role));
}

describe('catalog consumer robustness', () => {
  it('populates required structured fields and interface roles for each part type', () => {
    const requiredRoles: Record<string, readonly string[]> = {
      bottom_bracket: ['bottom_bracket', 'crank_spindle'],
      brake: ['brake_actuation', 'brake_mount', 'control_clamp'],
      brake_caliper: ['brake_actuation', 'brake_mount'],
      brake_lever: ['brake_actuation', 'control_clamp'],
      cassette: ['freehub', 'chain_profile'],
      chain: ['chain_profile'],
      crankset: ['crank_spindle', 'chain_profile'],
      dropper_lever: ['control_clamp'],
      fork: ['axle', 'brake_mount', 'crown_race', 'steerer'],
      front_derailleur: ['front_derailleur_mount', 'shift_actuation', 'chain_profile'],
      handlebar: ['handlebar_clamp', 'control_clamp'],
      hub: ['axle', 'rotor_mount', 'spoke_holes'],
      rear_derailleur: ['derailleur_hanger', 'shift_actuation', 'chain_profile'],
      rear_shock: ['rear_shock'],
      rim: ['spoke_holes', 'wheel_bsd'],
      rotor: ['rotor_mount'],
      seatpost: ['seatpost'],
      shift_brake_lever: ['brake_actuation', 'shift_actuation', 'control_clamp'],
      shifter: ['shift_actuation', 'control_clamp'],
      stem: ['handlebar_clamp', 'steerer'],
      tire: ['wheel_bsd'],
      wheelset: ['axle', 'rotor_mount', 'wheel_bsd'],
    };

    for (const part of partsById.values()) {
      const partType = part.type;
      if (!partType) {
        continue;
      }
      const roles = roleSet(part);
      const expected = requiredRoles[partType];
      if (expected) {
        for (const role of expected) {
          expect(roles.has(role), `${part.id} (${partType}) missing role "${role}"`).toBe(true);
        }
      }

      if (partType === 'brake' || partType === 'brake_caliper') {
        expect(part.brake?.pistons, `${part.id} missing brake.pistons`).toBeTypeOf('number');
      } else if (partType === 'cassette') {
        expect(part.cassette?.speeds, `${part.id} missing cassette.speeds`).toBeTypeOf('number');
        expect(part.cassette?.minTeeth, `${part.id} missing cassette.minTeeth`).toBeTypeOf('number');
        expect(part.cassette?.maxTeeth, `${part.id} missing cassette.maxTeeth`).toBeTypeOf('number');
      } else if (partType === 'crankset') {
        expect(part.crankset?.armLengthMm, `${part.id} missing crankset.armLengthMm`).toBeTypeOf('number');
        expect(part.crankset?.chainrings?.length, `${part.id} missing crankset.chainrings`).toBeGreaterThan(0);
      } else if (partType === 'fork') {
        expect(part.fork?.offsetMm, `${part.id} missing fork.offsetMm`).toBeTypeOf('number');
        expect(part.fork?.axleToCrownMm, `${part.id} missing fork.axleToCrownMm`).toBeTypeOf('number');
        expect(part.fork?.travelMm, `${part.id} missing fork.travelMm`).toBeTypeOf('number');
        expect(part.clearances?.length, `${part.id} missing fork.clearances`).toBeGreaterThan(0);
      } else if (partType === 'front_derailleur') {
        expect(part.frontDerailleur?.speeds, `${part.id} missing frontDerailleur.speeds`).toBeTypeOf('number');
        expect(part.frontDerailleur?.maxChainringTeeth, `${part.id} missing frontDerailleur.maxChainringTeeth`).toBeTypeOf('number');
        expect(part.frontDerailleur?.maxCapacityTeeth, `${part.id} missing frontDerailleur.maxCapacityTeeth`).toBeTypeOf('number');
      } else if (partType === 'handlebar') {
        expect(part.handlebar?.barStyle, `${part.id} missing handlebar.barStyle`).toBeTypeOf('string');
        expect(part.handlebar?.widthMm, `${part.id} missing handlebar.widthMm`).toBeTypeOf('number');
      } else if (partType === 'hub') {
        const isRearHub = (part.interfaces ?? []).some(
          (iface) => iface.role === 'axle' && iface.position === 'rear',
        );
        if (isRearHub) {
          expect(roles.has('freehub'), `${part.id} (rear hub) missing role "freehub"`).toBe(true);
        }
      } else if (partType === 'rear_derailleur') {
        expect(part.rearDerailleur?.speeds, `${part.id} missing rearDerailleur.speeds`).toBeTypeOf('number');
        expect(part.rearDerailleur?.maxCogTeeth, `${part.id} missing rearDerailleur.maxCogTeeth`).toBeTypeOf('number');
      } else if (partType === 'rotor') {
        expect(part.rotor?.diameterMm, `${part.id} missing rotor.diameterMm`).toBeTypeOf('number');
      } else if (partType === 'seatpost') {
        expect(part.seatpost, `${part.id} missing seatpost dimensions`).toBeDefined();
      } else if (partType === 'stem') {
        expect(part.stem?.lengthMm, `${part.id} missing stem.lengthMm`).toBeTypeOf('number');
      } else if (partType === 'tire') {
        expect(part.tire?.bsdMm, `${part.id} missing tire.bsdMm`).toBeTypeOf('number');
        expect(part.tire?.widthMm, `${part.id} missing tire.widthMm`).toBeTypeOf('number');
      }
    }
  });

  it('keeps every curated catalog bundle internally compatible with zero unknown parts', () => {
    for (const bundle of bundlesById.values()) {
      const parts = bundle.items.map((item) => getPart(item.partId));
      const result = evaluateBundleCompatibility(parts, undefined);
      expect(result.mismatches, `${bundle.id} mismatches`).toEqual([]);
      expect(result.unknownParts, `${bundle.id} unknownParts`).toBe(0);
      expect(result.status, `${bundle.id} status`).toBe('compatible');
    }
  });

  it('accepts valid real-world builds assembled from catalog records', () => {
    const hayduke = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');
    const mtbBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-29x2-40-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: hayduke },
    );
    expect(mtbBuild.status).toBe('compatible');
    expect(mtbBuild.mismatches).toEqual([]);
    expect(mtbBuild.warnings).toEqual([]);

    const midnightSpecial = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const midnightStockFork = midnightSpecial.stockForkId
      ? getPart(midnightSpecial.stockForkId)
      : undefined;
    const gravelBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-rudy-ult-a2-700c-40mm-45mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/continental/terra-speed-protection-700x40c'),
      ],
      { frame: midnightSpecial, stockFork: midnightStockFork },
    );
    expect(gravelBuild.status).toBe('compatible');
    expect(gravelBuild.mismatches).toEqual([]);
    expect(gravelBuild.warnings).toEqual([]);

    const santaCruz5010 = getFrame('openbikespec.org/frame/santa-cruz/5010-cc/v4/m-low');
    const santaCruzStockShock = santaCruz5010.stockShockId
      ? getPart(santaCruz5010.stockShockId)
      : undefined;
    const trailBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-27-5-140mm-37mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr'),
      ],
      { frame: santaCruz5010, stockShock: santaCruzStockShock },
    );
    expect(trailBuild.status).toBe('compatible');
    expect(trailBuild.mismatches).toEqual([]);

    const grx2xBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/panaracer/gravelking-sk-tlr-700x40c'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/salsa/cowchipper-31-8mm-440mm'),
      ],
      { frame: midnightSpecial, stockFork: midnightStockFork },
    );
    expect(grx2xBuild.mismatches).toEqual([]);
    expect(grx2xBuild.warnings).toEqual([]);
    expect(grx2xBuild.unknownParts).toBe(0);
    expect(grx2xBuild.status).toBe('compatible');

    const forceXplrGroup = evaluateBundleCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t'),
        getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/schwalbe/g-one-rs-pro-700x40c'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
      ],
      undefined,
    );
    expect(forceXplrGroup.status).toBe('compatible');
    expect(forceXplrGroup.mismatches).toEqual([]);
    expect(forceXplrGroup.unknownParts).toBe(0);
  });

  it('catches real-world catalog mismatches', () => {
    const hayduke = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');
    const midnightSpecial = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const midnightStockFork = midnightSpecial.stockForkId
      ? getPart(midnightSpecial.stockForkId)
      : undefined;

    const tTypeOnNonUdh = evaluateBuildCompatibility(
      getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
      { frame: midnightSpecial, stockFork: midnightStockFork },
    );
    expect(tTypeOnNonUdh.status).toBe('mismatch');
    expect(
      tTypeOnNonUdh.mismatches.some((m) => m.comparison.role === 'derailleur_hanger'),
    ).toBe(true);

    const rotorTooSmall = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-170mm-44mm'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
      ],
      { frame: hayduke },
    );
    expect(rotorTooSmall.status).toBe('mismatch');
    expect(
      rotorTooSmall.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    const tireTooWide = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-rudy-ult-a2-700c-40mm-45mm'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: midnightSpecial, stockFork: midnightStockFork },
    );
    expect(tireTooWide.status).toBe('mismatch');
    expect(
      tireTooWide.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    const wrongBbs = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'),
      ],
      { frame: hayduke },
    );
    expect(wrongBbs.status).toBe('mismatch');
    expect(wrongBbs.mismatches.filter((m) => m.comparison.role === 'bottom_bracket')).toHaveLength(2);

    const dotVsMineral = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/ed-riv-d1'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
      ],
      { frame: midnightSpecial, stockFork: midnightStockFork },
    );
    expect(dotVsMineral.status).toBe('mismatch');
    expect(dotVsMineral.mismatches.some((m) => m.comparison.role === 'brake_actuation')).toBe(true);

    const tTypeVsHgPlus = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
        getPart('openbikespec.org/part/shimano/cn-m8100'),
      ],
      { frame: hayduke },
    );
    expect(tTypeVsHgPlus.status).toBe('mismatch');
    expect(tTypeVsHgPlus.mismatches.some((m) => m.comparison.role === 'chain_profile')).toBe(true);

    const centerlockOnSixBolt = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
      ],
      { frame: hayduke },
    );
    expect(centerlockOnSixBolt.status).toBe('mismatch');
    expect(centerlockOnSixBolt.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);

    const force13sOnNonUdh = evaluateBuildCompatibility(
      getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t'),
      { frame: midnightSpecial, stockFork: midnightStockFork },
    );
    expect(force13sOnNonUdh.status).toBe('mismatch');
    expect(
      force13sOnNonUdh.mismatches.some((m) => m.comparison.role === 'derailleur_hanger'),
    ).toBe(true);

    const hg11CassetteOnXdr = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/cs-hg710-12-11-36t'),
        getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr'),
      ],
      undefined,
    );
    expect(hg11CassetteOnXdr.status).toBe('mismatch');
    expect(hg11CassetteOnXdr.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const xdrCassetteOnHg11 = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/cs-xg-1371-e1-10-46t'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
      ],
      undefined,
    );
    expect(xdrCassetteOnHg11.status).toBe('mismatch');
    expect(xdrCassetteOnHg11.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const barClampMismatch = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/salsa/cowchipper-31-8mm-440mm'),
        getPart('openbikespec.org/part/pnw/loam-stem-35mm-50mm'),
      ],
      undefined,
    );
    expect(barClampMismatch.status).toBe('mismatch');
    expect(
      barClampMismatch.mismatches.some((m) => m.comparison.role === 'handlebar_clamp'),
    ).toBe(true);

    const roadWheelOnBoostFrame = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11')],
      { frame: hayduke },
    );
    expect(roadWheelOnBoostFrame.status).toBe('mismatch');
    expect(
      roadWheelOnBoostFrame.mismatches.some((m) => m.comparison.key === 'axle::rear'),
    ).toBe(true);
  });

  it('enforces all resolved MTB and gravel spec gaps against real catalog records', () => {
    const hayduke = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');

    // Gap #8: 12-speed RD vs. 13-speed cassette.
    const rd12WithCassette13 = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/rd-riv1-e-d1'),
        getPart('openbikespec.org/part/sram/cs-xg-1371-e1-10-46t'),
      ],
      undefined,
    );
    expect(rd12WithCassette13.status).toBe('mismatch');
    expect(rd12WithCassette13.mismatches.some((m) => m.comparison.key === 'drivetrain::speeds')).toBe(true);

    // Gap #3: 32mm hookless gravel wheelset (40-61mm) rejects 28mm road tire.
    const narrowTireOnWideHookless = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c'),
      ],
      undefined,
    );
    expect(narrowTireOnWideHookless.status).toBe('mismatch');
    expect(
      narrowTireOnWideHookless.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    // Gap #6: 36T-max 2x RD rejects 51T MTB cassette.
    const rd36WithCassette51 = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/rd-rx820'),
        getPart('openbikespec.org/part/shimano/cs-m8100-12-10-51t'),
      ],
      undefined,
    );
    expect(rd36WithCassette51.status).toBe('mismatch');
    expect(
      rd36WithCassette51.mismatches.some((m) => m.comparison.key === 'drivetrain::max_cog'),
    ).toBe(true);

    // Gap #5: Flat-bar shifter (22.2mm) mismatches flared drop bar (23.8mm).
    const flatShifterOnDropBar = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/ec-axs-pod-b1'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
      ],
      undefined,
    );
    expect(flatShifterOnDropBar.status).toBe('mismatch');
    expect(flatShifterOnDropBar.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);

    // Gap #9: XD cassette on XDR wheelset warns for 1.85mm spacer; reverse remains a hard mismatch.
    const xdOnXdr = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/cs-xg-1275-c1-10-52t'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr'),
      ],
      undefined,
    );
    expect(xdOnXdr.status).toBe('compatible');
    expect(xdOnXdr.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);

    const xdrOnXd = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/cs-xg-1371-e1-10-46t'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
      ],
      undefined,
    );
    expect(xdrOnXd.status).toBe('mismatch');
    expect(xdrOnXd.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    // Gap #1: Road 68mm HTII crank fails on 73mm BSA MTB frame; Road Wide DUB passes on BSA-73 per SRAM chart.
    const roadHtiiOnMtbFrame = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/fc-rx820-2-48-31t-170mm')],
      { frame: hayduke },
    );
    expect(roadHtiiOnMtbFrame.status).toBe('mismatch');
    expect(
      roadHtiiOnMtbFrame.mismatches.some((m) => m.comparison.key === 'crank_spindle::shell_width'),
    ).toBe(true);

    const mtbWideWithRoadBb = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/fc-gx-d1-32t-170mm'),
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'),
      ],
      undefined,
    );
    expect(mtbWideWithRoadBb.status).toBe('mismatch');
    expect(mtbWideWithRoadBb.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(true);

    const roadWideDubOnMtbBsa = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/fc-frc-1w-e1-40t-170mm'),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
      ],
      { frame: hayduke },
    );
    expect(roadWideDubOnMtbBsa.status).toBe('compatible');

    // Gap #7: Front derailleur rejects 1x crankset.
    const fdWith1x = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/fd-rx820'),
        getPart('openbikespec.org/part/shimano/fc-rx820-1-40t-170mm'),
      ],
      undefined,
    );
    expect(fdWith1x.status).toBe('mismatch');
    expect(
      fdWith1x.mismatches.some((m) => m.comparison.key === 'front_derailleur::chainrings'),
    ).toBe(true);

    // Gap #2: Rotor thickness checks (mismatch below Maven min; warning on Shimano + HS2 2.0mm).
    const mavenWithShimanoRotor = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
      ],
      undefined,
    );
    expect(mavenWithShimanoRotor.status).toBe('mismatch');
    expect(
      mavenWithShimanoRotor.mismatches.some((m) => m.comparison.key === 'brake_rotor::thickness'),
    ).toBe(true);

    const shimanoWithHs2 = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/br-m8120'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
      ],
      undefined,
    );
    expect(shimanoWithHs2.status).toBe('compatible');
    expect(shimanoWithHs2.warnings.map((w) => w.code)).toEqual(['ROTOR_THICKNESS_RECOMMENDATION']);

    // Gap #4: Unpositioned 66mm tire fits Hayduke rear (76.2mm) but warns on SID SL front (60mm).
    const asymmetricTire = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-sids-ult3-d1-29-110mm-44mm'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
      ],
      { frame: hayduke },
    );
    expect(asymmetricTire.status).toBe('compatible');
    expect(asymmetricTire.warnings.map((w) => w.code)).toEqual(['TIRE_POSITION_CLEARANCE']);

    // Combined HRD shift_brake_lever kit emits rotor thickness warning against 2.0mm HS2 rotor.
    const forceHrdWithHs2 = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/ed-frc-e1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-centerlock'),
      ],
      undefined,
    );
    expect(forceHrdWithHs2.status).toBe('compatible');
    expect(forceHrdWithHs2.warnings.map((w) => w.code)).toEqual(['ROTOR_THICKNESS_RECOMMENDATION']);

    // Mechanical left shift lever (front) does not falsely match a rear derailleur.
    const leftShifterWithRearRd = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/st-rx820-l'),
        getPart('openbikespec.org/part/shimano/rd-rx820'),
      ],
      undefined,
    );
    expect(leftShifterWithRearRd.status).toBe('unknown');

    // 29" Boost wheelset on bare 27.5" Santa Cruz 5010 fails rear wheel envelope and warns on unchecked front.
    const wheel29OnBare5010 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd')],
      { frame: getFrame('openbikespec.org/frame/santa-cruz/5010-cc/v4/m-low') },
    );
    expect(wheel29OnBare5010.status).toBe('mismatch');
    expect(wheel29OnBare5010.mismatches.map((m) => m.comparison.key)).toContain(
      'wheel_envelope::bsd',
    );
    expect(wheel29OnBare5010.warnings.map((w) => w.code)).toEqual(['UNCHECKED_FRONT_WITHOUT_FORK']);

    // 27.5" tire on 29"-only Esker Hayduke + 29" Pike emits UNDECLARED_WHEEL_SIZE warning.
    const smallerTireOn29 = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr'),
      ],
      { frame: hayduke },
    );
    expect(smallerTireOn29.status).toBe('compatible');
    expect(smallerTireOn29.mismatches).toEqual([]);
    expect(smallerTireOn29.warnings.map((w) => w.code)).toEqual(['UNDECLARED_WHEEL_SIZE']);
  });

  it('supports structured consumer picker queries without parsing prose specs', () => {
    const midnightSpecial = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const rear700cMax = midnightSpecial.clearances?.find(
      (c) => c.position === 'rear' && c.bsdMm === 622,
    )?.maxTireWidthMm;
    expect(rear700cMax).toBe(42);

    const fitting700cTubelessIds = Array.from(partsById.values())
      .filter(
        (part) =>
          part.type === 'tire' &&
          part.tire?.bsdMm === 622 &&
          part.tire?.tubelessReady === true &&
          typeof part.tire.widthMm === 'number' &&
          part.tire.widthMm <= (rear700cMax ?? 0),
      )
      .map((part) => part.id);

    for (const expectedId of [
      'openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c',
      'openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c',
      'openbikespec.org/part/continental/terra-speed-protection-700x40c',
      'openbikespec.org/part/maxxis/rambler-700x40c-dual-exo-tr',
      'openbikespec.org/part/panaracer/gravelking-sk-tlr-700x40c',
      'openbikespec.org/part/panaracer/gravelking-ss-tlr-700x40c',
      'openbikespec.org/part/schwalbe/g-one-rs-pro-700x40c',
    ]) {
      expect(fitting700cTubelessIds).toContain(expectedId);
    }
    for (const excludedId of [
      'openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr',
      'openbikespec.org/part/maxxis/minion-dhr-ii-29x2-40-wt-3c-maxxterra-exo-tr',
      'openbikespec.org/part/maxxis/assegai-29x2-50-wt-3c-maxxterra-exo-plus-tr',
      'openbikespec.org/part/maxxis/dissector-29x2-40-wt-3c-maxxterra-exo-tr',
      'openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr',
      'openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35',
    ]) {
      expect(fitting700cTubelessIds).not.toContain(excludedId);
    }

    const hayduke = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');
    const matchingForkIds = Array.from(partsById.values())
      .filter((part: CompatibilityPart & Part) => {
        if (part.type !== 'fork') {
          return false;
        }
        const travelMm = part.fork?.travelMm;
        const is29 = part.clearances?.some((c) => c.position === 'front' && c.bsdMm === 622);
        const isBoost = part.interfaces?.some(
          (i) => i.role === 'axle' && i.position === 'front' && i.spec === '15x110',
        );
        return (
          is29 === true &&
          isBoost === true &&
          typeof travelMm === 'number' &&
          travelMm >= 120 &&
          travelMm <= 160 &&
          matchInterfaces(part.interfaces, hayduke.interfaces).status !== 'mismatch'
        );
      })
      .map((part) => part.id);

    for (const expectedId of [
      'openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm',
      'openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm',
      'openbikespec.org/part/rockshox/fs-reba-gld-b1-29-120mm-44mm',
      'openbikespec.org/part/rockshox/fs-sid-ult3-d1-29-120mm-44mm',
      'openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-150mm-44mm',
      'openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm',
    ]) {
      expect(matchingForkIds).toContain(expectedId);
    }
    for (const excludedId of [
      'openbikespec.org/part/rockshox/fs-rudy-ult-a2-700c-40mm-45mm',
      'openbikespec.org/part/rockshox/fs-sids-ult3-d1-29-110mm-44mm',
      'openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-170mm-44mm',
      'openbikespec.org/part/rockshox/fs-pike-ult-c2-27-5-140mm-37mm',
    ]) {
      expect(matchingForkIds).not.toContain(excludedId);
    }
  });
});
