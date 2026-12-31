import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  matchInterfaces,
  type CompatibilityPart,
} from '../compatibility.js';
import { REQUIRED_PART_INTERFACE_ROLES } from '../specRules.js';
import type { Part } from '../types.js';
import {
  bundlesById,
  getBundleParts,
  getFrame,
  getPart,
  partsById,
  roleSet,
} from './catalog/helpers.js';

describe('catalog consumer robustness', () => {
  it('populates required interface roles for each part type', () => {
    for (const part of partsById.values()) {
      const partType = part.type;
      if (!partType) {
        continue;
      }
      const roles = roleSet(part);
      const expected = REQUIRED_PART_INTERFACE_ROLES[partType];
      if (expected) {
        for (const role of expected) {
          expect(roles.has(role), `${part.id} (${partType}) missing role "${role}"`).toBe(true);
        }
      }
      if (partType === 'hub') {
        const isRearHub = (part.interfaces ?? []).some(
          (iface) => iface.role === 'axle' && iface.position === 'rear',
        );
        if (isRearHub) {
          expect(roles.has('freehub'), `${part.id} (rear hub) missing role "freehub"`).toBe(true);
        }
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

    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const stigmataStockFork = stigmataM.stockForkId
      ? getPart(stigmataM.stockForkId)
      : undefined;
    const grx2xBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/panaracer/gravelking-sk-tlr-700x40c'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/salsa/cowchipper-31-8mm-440mm'),
      ],
      { frame: stigmataM, stockFork: stigmataStockFork },
    );
    expect(grx2xBuild.mismatches).toEqual([]);
    expect(grx2xBuild.warnings).toEqual([]);
    expect(grx2xBuild.unknownParts).toBe(0);
    expect(grx2xBuild.status).toBe('compatible');

    const forceXplrBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/schwalbe/g-one-rs-pro-700x40c'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
      ],
      { frame: stigmataM, stockFork: stigmataStockFork },
    );
    expect(forceXplrBuild.mismatches).toEqual([]);
    expect(forceXplrBuild.warnings).toEqual([]);
    expect(forceXplrBuild.unknownParts).toBe(0);
    expect(forceXplrBuild.status).toBe('compatible');

    const stigmataFoxDi2Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/fox/32-tc-factory-700c-40mm-45mm'),
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-di2-rx825-2x12-11-34t'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/panaracer/gravelking-sk-tlr-700x40c'),
      ],
      { frame: stigmataM, stockFork: stigmataStockFork },
    );
    expect(stigmataFoxDi2Build.mismatches).toEqual([]);
    expect(stigmataFoxDi2Build.warnings).toEqual([]);
    expect(stigmataFoxDi2Build.unknownParts).toBe(0);
    expect(stigmataFoxDi2Build.status).toBe('compatible');

    const aspero54Fwd = getFrame('openbikespec.org/frame/cervelo/aspero/mk1/54-fwd');
    const asperoStockFork = aspero54Fwd.stockForkId
      ? getPart(aspero54Fwd.stockForkId)
      : undefined;
    const asperoApexBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/apex-xplr-axs-1x12-11-44t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/bb-dub-pf30-a1-bbright'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/continental/terra-speed-protection-700x40c'),
      ],
      { frame: aspero54Fwd, stockFork: asperoStockFork },
    );
    expect(asperoApexBuild.mismatches).toEqual([]);
    expect(asperoApexBuild.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);
    expect(asperoApexBuild.unknownParts).toBe(0);
    expect(asperoApexBuild.status).toBe('compatible');

    const tallboyMLow = getFrame('openbikespec.org/frame/santa-cruz/tallboy-cc/v5/m-low');
    const tallboyStockShock = tallboyMLow.stockShockId
      ? getPart(tallboyMLow.stockShockId)
      : undefined;
    const tallboyBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/berd/hawk30-talon-29-boost-xd'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
      ],
      { frame: tallboyMLow, stockShock: tallboyStockShock },
    );
    expect(tallboyBuild.mismatches).toEqual([]);
    expect(tallboyBuild.unknownParts).toBe(0);
    expect(tallboyBuild.status).toBe('compatible');

    const caledonia54 = getFrame('openbikespec.org/frame/cervelo/caledonia/gen2/54');
    const caledoniaStockFork = caledonia54.stockForkId
      ? getPart(caledonia54.stockForkId)
      : undefined;
    const caledoniaDi2Build = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/105-di2-r7170-2x12-11-34t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/wheels-manufacturing/bb-t47a-24mm'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c'),
        getPart('openbikespec.org/part/shimano/rt-cl700-160mm'),
      ],
      { frame: caledonia54, stockFork: caledoniaStockFork },
    );
    expect(caledoniaDi2Build.mismatches).toEqual([]);
    expect(caledoniaDi2Build.warnings).toEqual([]);
    expect(caledoniaDi2Build.unknownParts).toBe(0);
    expect(caledoniaDi2Build.status).toBe('compatible');

    const axsMulletBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/ed-apx-d1'),
        getPart('openbikespec.org/part/sram/rd-gx-1e-a1'),
        getPart('openbikespec.org/part/sram/cs-xg-1275-c1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-eagl-gx-a1'),
        getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm'),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr'),
      ],
      { frame: stigmataM, stockFork: stigmataStockFork },
    );
    expect(axsMulletBuild.status).toBe('compatible');
    expect(axsMulletBuild.mismatches).toEqual([]);
    expect(axsMulletBuild.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);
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
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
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

    const brazeOnFdOnClampFrame = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/fd-rx820')],
      { frame: midnightSpecial, stockFork: midnightStockFork },
    );
    expect(brazeOnFdOnClampFrame.status).toBe('mismatch');
    expect(
      brazeOnFdOnClampFrame.mismatches.some((m) => m.comparison.role === 'front_derailleur_mount'),
    ).toBe(true);

    const aspero54Rwd = getFrame('openbikespec.org/frame/cervelo/aspero/mk1/54-rwd');
    const asperoRwdFork = aspero54Rwd.stockForkId ? getPart(aspero54Rwd.stockForkId) : undefined;
    const force13sOnAspero = evaluateBuildCompatibility(
      getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t', {
        includeOptional: false,
      }),
      { frame: aspero54Rwd, stockFork: asperoRwdFork },
    );
    expect(force13sOnAspero.status).toBe('mismatch');
    expect(
      force13sOnAspero.mismatches.some((m) => m.comparison.role === 'derailleur_hanger'),
    ).toBe(true);

    const bsaBbOnAspero = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-bsa-a1')],
      { frame: aspero54Rwd, stockFork: asperoRwdFork },
    );
    expect(bsaBbOnAspero.status).toBe('mismatch');
    expect(bsaBbOnAspero.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const caledonia54 = getFrame('openbikespec.org/frame/cervelo/caledonia/gen2/54');
    const mtbCrankOnT47a = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-gx-1-c1-32t-170mm')],
      { frame: caledonia54 },
    );
    expect(mtbCrankOnT47a.status).toBe('mismatch');
    expect(
      mtbCrankOnT47a.mismatches.some((m) => m.comparison.key === 'crank_spindle::shell_width'),
    ).toBe(true);

    const di2LeverWithMechRd = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/st-r7170-r'),
        getPart('openbikespec.org/part/shimano/rd-r7100'),
      ],
      undefined,
    );
    expect(di2LeverWithMechRd.status).toBe('mismatch');
    expect(
      di2LeverWithMechRd.mismatches.some((m) => m.comparison.role === 'shift_actuation'),
    ).toBe(true);

    const roadFdWithGrxCrank = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/fd-r7150'),
        getPart('openbikespec.org/part/shimano/fc-rx820-2-48-31t-170mm'),
      ],
      undefined,
    );
    expect(roadFdWithGrxCrank.status).toBe('mismatch');
    expect(
      roadFdWithGrxCrank.mismatches.some((m) => m.comparison.key === 'front_derailleur::capacity'),
    ).toBe(true);
    expect(roadFdWithGrxCrank.warnings.map((w) => w.code)).toContain('FRONT_DERAILLEUR_CHAINLINE');

    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const stigmataStockFork = stigmataM.stockForkId ? getPart(stigmataM.stockForkId) : undefined;
    const zs44HeadsetOnIsFrame = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40')],
      { frame: stigmataM },
    );
    expect(zs44HeadsetOnIsFrame.status).toBe('mismatch');
    expect(zs44HeadsetOnIsFrame.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    const rear48Tire: CompatibilityPart = {
      name: 'Synthetic 700x48 Rear Gravel Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 48 },
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '622' }],
    };
    const stigmata1x48 = evaluateBuildCompatibility([rear48Tire], {
      frame: stigmataM,
      stockFork: stigmataStockFork,
    });
    expect(stigmata1x48.status).toBe('compatible');
    expect(stigmata1x48.mismatches).toEqual([]);

    const stigmata2x48 = evaluateBuildCompatibility(
      [rear48Tire, getPart('openbikespec.org/part/shimano/fd-rx820')],
      { frame: stigmataM, stockFork: stigmataStockFork },
    );
    expect(stigmata2x48.status).toBe('mismatch');
    expect(
      stigmata2x48.mismatches.some((m) => m.comparison.key === 'tire_clearance::front_derailleur'),
    ).toBe(true);

    const tallboyMLow = getFrame('openbikespec.org/frame/santa-cruz/tallboy-cc/v5/m-low');
    const dropper309On316Frame = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-30-9-150mm')],
      { frame: tallboyMLow },
    );
    expect(dropper309On316Frame.status).toBe('mismatch');
    expect(dropper309On316Frame.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const fdOnTallboy = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/fd-rx820')],
      { frame: tallboyMLow },
    );
    expect(fdOnTallboy.status).toBe('mismatch');
    expect(
      fdOnTallboy.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur'),
    ).toBe(true);

    const crank40OnTallboy = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: tallboyMLow },
    );
    expect(crank40OnTallboy.status).toBe('mismatch');
    expect(
      crank40OnTallboy.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    const crank32OnTallboy = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-gx-1-c1-32t-170mm')],
      { frame: tallboyMLow },
    );
    expect(crank32OnTallboy.status).toBe('compatible');
    expect(crank32OnTallboy.mismatches).toEqual([]);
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
      'openbikespec.org/part/pirelli/cinturato-gravel-h-high-performance-700x40c',
      'openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x40c',
      'openbikespec.org/part/pirelli/p-zero-race-tlr-700x28c',
      'openbikespec.org/part/pirelli/p-zero-race-tlr-700x30c',
      'openbikespec.org/part/pirelli/p-zero-race-tlr-rs-700x28c',
      'openbikespec.org/part/pirelli/p-zero-race-tlr-rs-700x30c',
      'openbikespec.org/part/schwalbe/g-one-rs-pro-700x40c',
    ]) {
      expect(fitting700cTubelessIds).toContain(expectedId);
    }
    for (const excludedId of [
      'openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x45c',
      'openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr',
      'openbikespec.org/part/maxxis/minion-dhr-ii-29x2-40-wt-3c-maxxterra-exo-tr',
      'openbikespec.org/part/maxxis/assegai-29x2-50-wt-3c-maxxterra-exo-plus-tr',
      'openbikespec.org/part/maxxis/dissector-29x2-40-wt-3c-maxxterra-exo-tr',
      'openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr',
      'openbikespec.org/part/maxxis/forekaster-29x2-40-maxxterra-exo-tr',
      'openbikespec.org/part/maxxis/aspen-29x2-40-maxxspeed-120tpi-exo-tr',
      'openbikespec.org/part/maxxis/shorty-29x2-40-3c-maxxgrip-dd-tr',
      'openbikespec.org/part/maxxis/shorty-29x2-40-3c-maxxterra-exo-tr',
      'openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35',
      'openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40',
      'openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40',
      'openbikespec.org/part/continental/xynotal-enduro-soft-29x2-40',
      'openbikespec.org/part/schwalbe/magic-mary-trail-pro-29x2-40',
      'openbikespec.org/part/schwalbe/magic-mary-radial-trail-pro-29x2-50',
      'openbikespec.org/part/schwalbe/albert-radial-trail-pro-29x2-50',
      'openbikespec.org/part/schwalbe/nobby-nic-trail-pro-29x2-40',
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
      'openbikespec.org/part/cane-creek/helm-mkii-air-29-150mm-44mm',
      'openbikespec.org/part/cane-creek/helm-mkii-air-29-160mm-44mm',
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

  it('validates new frame families, 27.5/650b wheelsets, Rene Herse tires, and RockShox forks', () => {
    // Trek Checkpoint SL Gen 3 (ML): T47-85.5 + Force XPLR 13s + Oracle Ridge 700x48
    const checkpointMl = getFrame('openbikespec.org/frame/trek/checkpoint-sl/gen3/ml');
    const checkpointFork = checkpointMl.stockForkId ? getPart(checkpointMl.stockForkId) : undefined;
    const checkpointBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/rene-herse/oracle-ridge-tc-700x48-standard'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: checkpointMl, stockFork: checkpointFork },
    );
    expect(checkpointBuild.status).toBe('compatible');
    expect(checkpointBuild.mismatches).toEqual([]);
    expect(checkpointBuild.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);
    expect(checkpointBuild.unknownParts).toBe(0);

    const checkpointBadBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-bsa-a1')],
      { frame: checkpointMl, stockFork: checkpointFork },
    );
    expect(checkpointBadBb.status).toBe('mismatch');
    expect(checkpointBadBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const checkpointBadRotor = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-cln-a2-200mm-centerlock')],
      { frame: checkpointMl, stockFork: checkpointFork },
    );
    expect(checkpointBadRotor.status).toBe('mismatch');
    expect(
      checkpointBadRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Canyon Grizl CF R126 (M): PF41-86.5 with both Shimano SM-BB72-41B and SRAM DUB PF86.5
    const grizlM = getFrame('openbikespec.org/frame/canyon/grizl-cf/r126/m');
    const grizlFork = grizlM.stockForkId ? getPart(grizlM.stockForkId) : undefined;
    const grizlGrxBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/shimano/sm-bb72-41b'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/rene-herse/oracle-ridge-tc-700x48-standard'),
      ],
      { frame: grizlM, stockFork: grizlFork },
    );
    expect(grizlGrxBuild.status).toBe('compatible');
    expect(grizlGrxBuild.mismatches).toEqual([]);
    expect(grizlGrxBuild.warnings).toEqual([]);

    const grizlSramBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf86-5'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/rene-herse/oracle-ridge-tc-700x48-standard'),
      ],
      { frame: grizlM, stockFork: grizlFork },
    );
    expect(grizlSramBuild.status).toBe('compatible');
    expect(grizlSramBuild.mismatches).toEqual([]);
    expect(grizlSramBuild.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);

    const grizlBadBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-bsa-a1')],
      { frame: grizlM, stockFork: grizlFork },
    );
    expect(grizlBadBb.status).toBe('mismatch');
    expect(grizlBadBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // Ibis Ripley V5 (MD): 34.9mm dropper, ZS44/ZS56 headset, 140mm Pike, 32T <= 34T max
    const ripleyMd = getFrame('openbikespec.org/frame/ibis/ripley/v5/md');
    const ripleyBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-34-9-150mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
      ],
      { frame: ripleyMd },
    );
    expect(ripleyBuild.status).toBe('compatible');
    expect(ripleyBuild.mismatches).toEqual([]);

    const ripleyBadPost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm')],
      { frame: ripleyMd },
    );
    expect(ripleyBadPost.status).toBe('mismatch');
    expect(ripleyBadPost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const ripleyBadHeadset = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-is41-is52-40')],
      { frame: ripleyMd },
    );
    expect(ripleyBadHeadset.status).toBe('mismatch');
    expect(ripleyBadHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    const ripleyBadCrank = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: ripleyMd },
    );
    expect(ripleyBadCrank.status).toBe('mismatch');
    expect(
      ripleyBadCrank.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    const ripleyBadFd = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/fd-rx820')],
      { frame: ripleyMd },
    );
    expect(ripleyBadFd.status).toBe('mismatch');
    expect(
      ripleyBadFd.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur'),
    ).toBe(true);

    // Neuhaus Metalworks Hummingbird Core (M): 120mm Pike, IS42/IS52, 31.6mm dropper insertion, 29x2.6 Rekon
    const hummingbirdM = getFrame('openbikespec.org/frame/neuhaus-metalworks/hummingbird/core/m');
    const hummingbirdBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
      ],
      { frame: hummingbirdM },
    );
    expect(hummingbirdBuild.status).toBe('compatible');
    expect(hummingbirdBuild.mismatches).toEqual([]);
    expect(hummingbirdBuild.warnings).toEqual([]);

    const hummingbirdLongDropper = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-175mm')],
      { frame: hummingbirdM },
    );
    expect(hummingbirdLongDropper.status).toBe('compatible');
    expect(hummingbirdLongDropper.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    const hummingbirdBadCrank = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: hummingbirdM },
    );
    expect(hummingbirdBadCrank.status).toBe('mismatch');
    expect(
      hummingbirdBadCrank.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // Santa Cruz 5010 CC v4: full 27.5" build with XM 1700 XD, DHF/DHR II, Lyrik 27.5" 150mm
    const sc5010 = getFrame('openbikespec.org/frame/santa-cruz/5010-cc/v4/m-low');
    const sc5010Shock = sc5010.stockShockId ? getPart(sc5010.stockShockId) : undefined;
    const sc5010Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-27-5-150mm-37mm'),
        getPart('openbikespec.org/part/dt-swiss/xm-1700-spline-30-27-5-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-27-5x2-50-3c-maxxterra-exo-tr'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr'),
      ],
      { frame: sc5010, stockShock: sc5010Shock },
    );
    expect(sc5010Build.status).toBe('compatible');
    expect(sc5010Build.mismatches).toEqual([]);
    expect(sc5010Build.warnings).toEqual([]);

    const sc5010WrongTire = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-27-5-150mm-37mm'),
        getPart('openbikespec.org/part/dt-swiss/xm-1700-spline-30-27-5-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: sc5010, stockShock: sc5010Shock },
    );
    expect(sc5010WrongTire.status).toBe('mismatch');
    expect(sc5010WrongTire.mismatches.some((m) => m.comparison.key === 'wheel_bsd')).toBe(true);

    // Surly Midnight Special: 650b build with GR 1600 650b HG-11 + Rene Herse Switchback Hill & GravelKing SK 650bx48
    const midnightSpecial = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const midnightFork = midnightSpecial.stockForkId
      ? getPart(midnightSpecial.stockForkId)
      : undefined;
    const midnight650bBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-hg-11'),
        getPart('openbikespec.org/part/rene-herse/switchback-hill-tc-650bx48-standard'),
        getPart('openbikespec.org/part/panaracer/gravelking-sk-tlr-650bx48'),
      ],
      { frame: midnightSpecial, stockFork: midnightFork },
    );
    expect(midnight650bBuild.status).toBe('compatible');
    expect(midnight650bBuild.mismatches).toEqual([]);
    expect(midnight650bBuild.warnings).toEqual([]);

    // Santa Cruz Tallboy CC v5: stock-travel 130mm Pike Ultimate 29"
    const tallboy = getFrame('openbikespec.org/frame/santa-cruz/tallboy-cc/v5/m-low');
    const tallboyShock = tallboy.stockShockId ? getPart(tallboy.stockShockId) : undefined;
    const tallboy130Build = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm')],
      { frame: tallboy, stockShock: tallboyShock },
    );
    expect(tallboy130Build.status).toBe('compatible');
    expect(tallboy130Build.mismatches).toEqual([]);
    expect(tallboy130Build.warnings).toEqual([]);

    // Salsa Cutthroat C (2026, 56cm): Boost drop-bar bikepacking mullet with stock Cutthroat Carbon Fork
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    const cutthroatBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/sram/fc-gx-d1-32t-170mm'),
        getPart('openbikespec.org/part/sram/rd-gx-e-b1'),
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-ttyp-gx-a1'),
        getPart('openbikespec.org/part/sram/ed-riv-d1'),
        getPart('openbikespec.org/part/salsa/cowchipper-31-8mm-440mm'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(cutthroatBuild.status).toBe('compatible');
    expect(cutthroatBuild.mismatches).toEqual([]);
    expect(cutthroatBuild.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);

    // Cutthroat C rejects 12x100/12x142 non-Boost gravel wheels
    const cutthroatNonBoost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr')],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(cutthroatNonBoost.status).toBe('mismatch');
    expect(cutthroatNonBoost.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);
    expect(cutthroatNonBoost.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);

    // Cutthroat C rejects 29x2.6" rear tire (>61mm rear clearance) while accepting it on the 76.2mm front fork
    const rekon26 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
    const rearRekon26: CompatibilityPart = {
      ...rekon26,
      interfaces: (rekon26.interfaces ?? []).map((iface) =>
        iface.role === 'wheel_bsd' ? { ...iface, position: 'rear' } : iface,
      ),
    };
    const cutthroatWideRearTire = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        rearRekon26,
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(cutthroatWideRearTire.status).toBe('mismatch');
    expect(
      cutthroatWideRearTire.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    // Cutthroat C PF41-92 shell rejects road-wide DUB cranksets
    const cutthroatRoadWideCrank = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(cutthroatRoadWideCrank.status).toBe('mismatch');
    expect(
      cutthroatRoadWideCrank.mismatches.some(
        (m) => m.comparison.key === 'crank_spindle::shell_width',
      ),
    ).toBe(true);

    // Shimano Ultegra Di2 R8170 2x12 road build on Cervelo Caledonia Gen 2 (54cm)
    const caledonia54 = getFrame('openbikespec.org/frame/cervelo/caledonia/gen2/54');
    const caledoniaFork = caledonia54.stockForkId ? getPart(caledonia54.stockForkId) : undefined;
    const ultegraCaledoniaBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/ultegra-di2-r8170-2x12-11-34t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/wheels-manufacturing/bb-t47a-24mm'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: caledonia54, stockFork: caledoniaFork },
    );
    expect(ultegraCaledoniaBuild.status).toBe('compatible');
    expect(ultegraCaledoniaBuild.mismatches).toEqual([]);
    expect(ultegraCaledoniaBuild.warnings).toEqual([]);
    expect(ultegraCaledoniaBuild.unknownParts).toBe(0);

    // Ultegra RD-R8150 (34T max cog, 39T capacity) rejects 11-36T cassette with 50-34T crankset
    const ultegraOverRange = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/rd-r8150'),
        getPart('openbikespec.org/part/shimano/fc-r8100-50-34t-170mm'),
        getPart('openbikespec.org/part/shimano/cs-hg710-12-11-36t'),
      ],
      undefined,
    );
    expect(ultegraOverRange.status).toBe('mismatch');
    expect(ultegraOverRange.mismatches.some((m) => m.comparison.key === 'drivetrain::max_cog')).toBe(
      true,
    );
    expect(
      ultegraOverRange.mismatches.some((m) => m.comparison.key === 'drivetrain::wrap_capacity'),
    ).toBe(true);

    // Ultegra FD-R8150 (16T capacity, 44.5mm chainline) rejects GRX 48-31T (17T spread, 47mm chainline)
    const ultegraFdWithGrxCrank = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/fd-r8150'),
        getPart('openbikespec.org/part/shimano/fc-rx820-2-48-31t-170mm'),
      ],
      undefined,
    );
    expect(ultegraFdWithGrxCrank.status).toBe('mismatch');
    expect(
      ultegraFdWithGrxCrank.mismatches.some((m) => m.comparison.key === 'front_derailleur::capacity'),
    ).toBe(true);
    expect(ultegraFdWithGrxCrank.warnings.map((w) => w.code)).toContain('FRONT_DERAILLEUR_CHAINLINE');

    // Ultegra ST-R8170 Di2 lever rejects mechanical 105 RD-R7100; CS-R8101-12 rejects XDR freehub
    const ultegraDi2WithMechRd = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/st-r8170-r'),
        getPart('openbikespec.org/part/shimano/rd-r7100'),
      ],
      undefined,
    );
    expect(ultegraDi2WithMechRd.status).toBe('mismatch');
    expect(
      ultegraDi2WithMechRd.mismatches.some((m) => m.comparison.role === 'shift_actuation'),
    ).toBe(true);

    const ultegraCassetteOnXdr = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/cs-r8101-12-11-34t'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'),
      ],
      undefined,
    );
    expect(ultegraCassetteOnXdr.status).toBe('mismatch');
    expect(ultegraCassetteOnXdr.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    // Transition Spur V2 (LG, Low): 130mm Pike + IS42/IS52 + 175mm dropper (279<=288mm) + GX T-Type + stock FLOAT SL
    const spurLgLow = getFrame('openbikespec.org/frame/transition/spur/v2/lg-low');
    const spurStockShock = spurLgLow.stockShockId ? getPart(spurLgLow.stockShockId) : undefined;
    expect(spurStockShock?.id).toBe('openbikespec.org/part/fox/float-sl-factory-190x45');
    const spurBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-175mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
      ],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(spurBuild.status).toBe('compatible');
    expect(spurBuild.mismatches).toEqual([]);
    expect(spurBuild.warnings).toEqual([]);
    expect(spurBuild.unknownParts).toBe(0);

    // Spur V2 MD (248mm max insertion) warns when paired with 254mm full-insertion 150mm dropper
    const spurMdLow = getFrame('openbikespec.org/frame/transition/spur/v2/md-low');
    const spurMdDropperWarn = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm')],
      { frame: spurMdLow, stockShock: spurStockShock },
    );
    expect(spurMdDropperWarn.status).toBe('compatible');
    expect(spurMdDropperWarn.mismatches).toEqual([]);
    expect(spurMdDropperWarn.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    // Spur V2 rejects 210x55 rear shock, IS41 upper headset, 40T chainring (>36T), and 29x2.50" rear tire (>61mm)
    const spurWrongShock = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/float-x-factory-210x55')],
      { frame: spurLgLow },
    );
    expect(spurWrongShock.status).toBe('mismatch');
    expect(spurWrongShock.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);

    const spurWrongHeadset = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-is41-is52-40')],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(spurWrongHeadset.status).toBe('mismatch');
    expect(spurWrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    const spurOverMaxChainring = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(spurOverMaxChainring.status).toBe('mismatch');
    expect(
      spurOverMaxChainring.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    const dhf25 = getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr');
    const rearDhf25: CompatibilityPart = {
      ...dhf25,
      interfaces: (dhf25.interfaces ?? []).map((iface) =>
        iface.role === 'wheel_bsd' ? { ...iface, position: 'rear' } : iface,
      ),
    };
    const spurWideRearTire = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        rearDhf25,
      ],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(spurWideRearTire.status).toBe('mismatch');
    expect(
      spurWideRearTire.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    // Shimano XTR M9100 1x12 drivetrain + M9120 4-piston brakes on Transition Spur V2 (LG, Low)
    const xtrSpurBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-175mm'),
        ...getBundleParts('openbikespec.org/bundle/shimano/xtr-m9100-1x12-10-51t'),
        getPart('openbikespec.org/part/shimano/bl-m9120'),
        getPart('openbikespec.org/part/shimano/br-m9120'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
        getPart('openbikespec.org/part/berd/hawk30-talon-29-boost-micro-spline'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
      ],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(xtrSpurBuild.status).toBe('compatible');
    expect(xtrSpurBuild.mismatches).toEqual([]);
    expect(xtrSpurBuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(xtrSpurBuild.unknownParts).toBe(0);

    // XTR BL-M9120 (standard mineral oil) rejects Deore XT BR-M8220 (low-viscosity mineral oil)
    const xtrLeverWithLvCaliper = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/bl-m9120'),
        getPart('openbikespec.org/part/shimano/br-m8220'),
      ],
      undefined,
    );
    expect(xtrLeverWithLvCaliper.status).toBe('mismatch');
    expect(
      xtrLeverWithLvCaliper.mismatches.some((m) => m.comparison.role === 'brake_actuation'),
    ).toBe(true);

    // XTR BR-M9120 (post mount) rejects flat-mount Caledonia frame
    const xtrCaliperOnFlatMount = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/br-m9120')],
      { frame: caledonia54, stockFork: caledoniaFork },
    );
    expect(xtrCaliperOnFlatMount.status).toBe('mismatch');
    expect(
      xtrCaliperOnFlatMount.mismatches.some((m) => m.comparison.role === 'brake_mount'),
    ).toBe(true);

    // XTR CS-M9101-12 (Micro Spline) rejects XD wheelset; CN-M9100 rejects SRAM T-Type cassette
    const xtrCassetteOnXd = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/cs-m9101-12-10-51t'),
        getPart('openbikespec.org/part/berd/hawk30-talon-29-boost-xd'),
      ],
      undefined,
    );
    expect(xtrCassetteOnXd.status).toBe('mismatch');
    expect(xtrCassetteOnXd.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const xtrChainOnTType = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/cn-m9100'),
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
      ],
      undefined,
    );
    expect(xtrChainOnTType.status).toBe('mismatch');
    expect(xtrChainOnTType.mismatches.some((m) => m.comparison.role === 'chain_profile')).toBe(true);

    // XTR SL-M9100-R rejects road/GRX mechanical RD; SM-BB93 (MTB HTII) rejects road FC-R8100; 22.2mm lever rejects drop bar
    const xtrShifterWithGrxRd = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/sl-m9100-r'),
        getPart('openbikespec.org/part/shimano/rd-rx820'),
      ],
      undefined,
    );
    expect(xtrShifterWithGrxRd.status).toBe('mismatch');
    expect(
      xtrShifterWithGrxRd.mismatches.some((m) => m.comparison.role === 'shift_actuation'),
    ).toBe(true);

    const smBb93WithRoadCrank = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/sm-bb93'),
        getPart('openbikespec.org/part/shimano/fc-r8100-50-34t-170mm'),
      ],
      undefined,
    );
    expect(smBb93WithRoadCrank.status).toBe('mismatch');
    expect(
      smBb93WithRoadCrank.mismatches.some((m) => m.comparison.role === 'crank_spindle'),
    ).toBe(true);

    const xtrControlsOnDropBar = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/shimano/bl-m9120'),
        getPart('openbikespec.org/part/salsa/cowchipper-31-8mm-440mm'),
      ],
      undefined,
    );
    expect(xtrControlsOnDropBar.status).toBe('mismatch');
    expect(
      xtrControlsOnDropBar.mismatches.some((m) => m.comparison.role === 'control_clamp'),
    ).toBe(true);

    // Ritchey WCS gravel/bikepacking cockpit builds (Beacon 440 + Toyon 80 on Cutthroat C; VentureMax 420 + Toyon 90 on Stigmata)
    const ritcheyBeaconCutthroatBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/sram/fc-gx-d1-32t-170mm'),
        getPart('openbikespec.org/part/sram/rd-gx-e-b1'),
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-ttyp-gx-a1'),
        getPart('openbikespec.org/part/sram/ed-riv-d1'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(ritcheyBeaconCutthroatBuild.status).toBe('compatible');
    expect(ritcheyBeaconCutthroatBuild.mismatches).toEqual([]);
    expect(ritcheyBeaconCutthroatBuild.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);
    expect(ritcheyBeaconCutthroatBuild.unknownParts).toBe(0);

    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const stigmataFork = stigmataM.stockForkId ? getPart(stigmataM.stockForkId) : undefined;
    const ritcheyVentureMaxBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-90mm'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/panaracer/gravelking-sk-tlr-700x40c'),
      ],
      { frame: stigmataM, stockFork: stigmataFork },
    );
    expect(ritcheyVentureMaxBuild.status).toBe('compatible');
    expect(ritcheyVentureMaxBuild.mismatches).toEqual([]);
    expect(ritcheyVentureMaxBuild.warnings).toEqual([]);
    expect(ritcheyVentureMaxBuild.unknownParts).toBe(0);

    // Remaining Ritchey widths pair cleanly with Toyon stems
    const ritcheySiblingCockpit = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-90mm'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-440mm'),
        getPart('openbikespec.org/part/shimano/st-rx820-r'),
      ],
      undefined,
    );
    expect(ritcheySiblingCockpit.status).toBe('compatible');
    expect(ritcheySiblingCockpit.mismatches).toEqual([]);

    const ritcheyBeacon420Cockpit = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-420mm'),
        getPart('openbikespec.org/part/shimano/st-rx820-r'),
      ],
      undefined,
    );
    expect(ritcheyBeacon420Cockpit.status).toBe('compatible');
    expect(ritcheyBeacon420Cockpit.mismatches).toEqual([]);

    // Ritchey 31.8mm cockpit mismatches 35.0mm MTB stem/bar and 22.2mm flat-bar controls
    const ventureMaxOn35Stem = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
      ],
      undefined,
    );
    expect(ventureMaxOn35Stem.status).toBe('mismatch');
    expect(
      ventureMaxOn35Stem.mismatches.some((m) => m.comparison.role === 'handlebar_clamp'),
    ).toBe(true);

    const toyonOn35Bar = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
      ],
      undefined,
    );
    expect(toyonOn35Bar.status).toBe('mismatch');
    expect(toyonOn35Bar.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
      true,
    );

    const flatShifterOnBeacon = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/shimano/sl-m9100-r'),
      ],
      undefined,
    );
    expect(flatShifterOnBeacon.status).toBe('mismatch');
    expect(
      flatShifterOnBeacon.mismatches.some((m) => m.comparison.role === 'control_clamp'),
    ).toBe(true);

    // Clamp-zone width boundary: 110mm wide 31.8mm clamp exceeds VentureMax (100mm) but fits Beacon 420 (120mm)
    const wideClampStem: CompatibilityPart = {
      name: 'Synthetic Wide-Clamp 31.8mm Stem (110mm)',
      type: 'stem',
      interfaces: [
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'handlebar_clamp', spec: '31.8', params: { clampWidthMm: 110 } },
      ],
    };
    const wideClampOnVentureMax = evaluateBundleCompatibility(
      [wideClampStem, getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-440mm')],
      undefined,
    );
    expect(wideClampOnVentureMax.status).toBe('mismatch');
    expect(
      wideClampOnVentureMax.mismatches.some((m) => m.comparison.role === 'handlebar_clamp'),
    ).toBe(true);

    const wideClampOnBeacon = evaluateBundleCompatibility(
      [wideClampStem, getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-420mm')],
      undefined,
    );
    expect(wideClampOnBeacon.status).toBe('compatible');
    expect(wideClampOnBeacon.mismatches).toEqual([]);

    // BikeYoke Revive 3.0 droppers + Triggy Alpha remotes across 31.6mm and 34.9mm MTB builds
    const bikeYokeSpurLgBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm'),
        getPart('openbikespec.org/part/bikeyoke/triggy-alpha-long'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
      ],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(bikeYokeSpurLgBuild.status).toBe('compatible');
    expect(bikeYokeSpurLgBuild.mismatches).toEqual([]);
    expect(bikeYokeSpurLgBuild.warnings).toEqual([]);
    expect(bikeYokeSpurLgBuild.unknownParts).toBe(0);

    const ripleyV5Lg = getFrame('openbikespec.org/frame/ibis/ripley/v5/lg');
    const bikeYokeRipleyBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm'),
        getPart('openbikespec.org/part/bikeyoke/triggy-alpha-short'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
      ],
      { frame: ripleyV5Lg },
    );
    expect(bikeYokeRipleyBuild.status).toBe('compatible');
    expect(bikeYokeRipleyBuild.mismatches).toEqual([]);
    expect(bikeYokeRipleyBuild.warnings).toEqual([]);
    expect(bikeYokeRipleyBuild.unknownParts).toBe(0);

    // Full-insertion warnings include the 21mm actuator foot (254mm on 160mm, 279mm on 185mm)
    const bikeYokeSpurMdWarn = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm')],
      { frame: spurMdLow, stockShock: spurStockShock },
    );
    expect(bikeYokeSpurMdWarn.status).toBe('compatible');
    expect(bikeYokeSpurMdWarn.mismatches).toEqual([]);
    expect(bikeYokeSpurMdWarn.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    const bikeYokeHummingbirdMWarn = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm')],
      { frame: hummingbirdM },
    );
    expect(bikeYokeHummingbirdMWarn.status).toBe('compatible');
    expect(bikeYokeHummingbirdMWarn.mismatches).toEqual([]);
    expect(bikeYokeHummingbirdMWarn.warnings.map((w) => w.code)).toContain(
      'SEATPOST_FULL_INSERTION',
    );

    // Diameter and control-clamp mismatches for BikeYoke posts and Triggy Alpha levers
    const revive309OnSpur = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-30-9-160mm')],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(revive309OnSpur.status).toBe('mismatch');
    expect(revive309OnSpur.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const revive316OnRipley = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm')],
      { frame: ripleyV5Lg },
    );
    expect(revive316OnRipley.status).toBe('mismatch');
    expect(revive316OnRipley.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const reviveMaxOnSpur = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm')],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(reviveMaxOnSpur.status).toBe('mismatch');
    expect(reviveMaxOnSpur.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const triggyLongOnDropBar = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/bikeyoke/triggy-alpha-long'),
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
      ],
      undefined,
    );
    expect(triggyLongOnDropBar.status).toBe('mismatch');
    expect(
      triggyLongOnDropBar.mismatches.some((m) => m.comparison.role === 'control_clamp'),
    ).toBe(true);

    const triggyShortOnDropBar = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/bikeyoke/triggy-alpha-short'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm'),
      ],
      undefined,
    );
    expect(triggyShortOnDropBar.status).toBe('mismatch');
    expect(
      triggyShortOnDropBar.mismatches.some((m) => m.comparison.role === 'control_clamp'),
    ).toBe(true);

    // Specialized S-Works Crux (2026 UDH) + stock FACT carbon fork: valid 1x13 UDH and 2x12 GRX builds
    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const cruxStockFork = crux56.stockForkId ? getPart(crux56.stockForkId) : undefined;
    expect(cruxStockFork?.id).toBe('openbikespec.org/part/specialized/s-works-crux-fact-carbon-fork');

    const cruxForceXplrBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/schwalbe/g-one-rs-pro-700x40c'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-90mm'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm'),
      ],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(cruxForceXplrBuild.status).toBe('compatible');
    expect(cruxForceXplrBuild.mismatches).toEqual([]);
    expect(cruxForceXplrBuild.warnings).toEqual([]);
    expect(cruxForceXplrBuild.unknownParts).toBe(0);

    const crux54 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/54');
    const cruxGrxDi2Build = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-di2-rx825-2x12-11-34t'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/panaracer/gravelking-sk-tlr-700x40c'),
      ],
      { frame: crux54, stockFork: cruxStockFork },
    );
    expect(cruxGrxDi2Build.status).toBe('compatible');
    expect(cruxGrxDi2Build.mismatches).toEqual([]);
    expect(cruxGrxDi2Build.warnings).toEqual([]);
    expect(cruxGrxDi2Build.unknownParts).toBe(0);

    // S-Works Crux rejects standard IS52/40 lower headset (requires Specialized IS49.5/40 lower bearing)
    const standardIs52OnCrux = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-is42-is52-40')],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(standardIs52OnCrux.status).toBe('mismatch');
    expect(
      standardIs52OnCrux.mismatches.some((m) => m.comparison.key === 'headset::lower'),
    ).toBe(true);

    // S-Works Crux rejects oversized 700c (>47mm) and 650b (>53.3mm) tires, T47 BB, 31.6mm post, and Boost wheels
    const wide700cTireOnCrux = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic 700x50 Gravel Tire',
          type: 'tire',
          tire: { bsdMm: 622, widthMm: 50 },
          interfaces: [{ role: 'wheel_bsd', spec: '622' }],
        },
      ],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(wide700cTireOnCrux.status).toBe('mismatch');
    expect(
      wide700cTireOnCrux.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    const wide650bTireOnCrux = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr')],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(wide650bTireOnCrux.status).toBe('mismatch');
    expect(
      wide650bTireOnCrux.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    const t47BbOnCrux = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5')],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(t47BbOnCrux.status).toBe('mismatch');
    expect(t47BbOnCrux.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const post316OnCrux = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm')],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(post316OnCrux.status).toBe('mismatch');
    expect(post316OnCrux.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const boostWheelOnCrux = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd')],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(boostWheelOnCrux.status).toBe('mismatch');
    expect(boostWheelOnCrux.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    // Yeti SB140 29 (2026) + reused stock FOX FLOAT X Factory 210x55mm rear shock
    const sb140Md = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/md');
    const sb140StockShock = sb140Md.stockShockId ? getPart(sb140Md.stockShockId) : undefined;
    expect(sb140StockShock?.id).toBe('openbikespec.org/part/fox/float-x-factory-210x55');

    const sb140Eagle90Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/bikeyoke/triggy-alpha-long'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/eagle-90-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(sb140Eagle90Build.status).toBe('compatible');
    expect(sb140Eagle90Build.mismatches).toEqual([]);
    expect(sb140Eagle90Build.warnings).toEqual([]);
    expect(sb140Eagle90Build.unknownParts).toBe(0);

    // SB140 29 LG (316.8mm max insertion) accepts 210x55 RockShox shock override + 185mm dropper cleanly
    const sb140Lg = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/lg');
    const sb140LgCustomShock = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/rs-sdlx-ult-d1-210x55'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm'),
      ],
      { frame: sb140Lg },
    );
    expect(sb140LgCustomShock.status).toBe('compatible');
    expect(sb140LgCustomShock.mismatches).toEqual([]);
    expect(sb140LgCustomShock.warnings).toEqual([]);

    // SB140 29 SM (242.8mm max insertion) warns when paired with 254mm full-insertion 160mm dropper
    const sb140Sm = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/sm');
    const sb140SmDropperWarn = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm')],
      { frame: sb140Sm, stockShock: sb140StockShock },
    );
    expect(sb140SmDropperWarn.status).toBe('compatible');
    expect(sb140SmDropperWarn.mismatches).toEqual([]);
    expect(sb140SmDropperWarn.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    // SB140 29 rejects 210x50 shock, IS42 upper headset, 40T ring (>34T), PF92 BB, 34.9mm post, 160/220mm rear rotors, and 29x2.8" rear tire
    const sb140WrongShock = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/float-x-factory-210x50')],
      { frame: sb140Md },
    );
    expect(sb140WrongShock.status).toBe('mismatch');
    expect(sb140WrongShock.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);

    const sb140WrongHeadset = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-is42-is52-40')],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(sb140WrongHeadset.status).toBe('mismatch');
    expect(sb140WrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    const sb140OverMaxChainring = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(sb140OverMaxChainring.status).toBe('mismatch');
    expect(
      sb140OverMaxChainring.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    const sb140Pf92Bb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92')],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(sb140Pf92Bb.status).toBe('mismatch');
    expect(sb140Pf92Bb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const sb140Post349 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm')],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(sb140Post349.status).toBe('mismatch');
    expect(sb140Post349.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const sb140Rotor160 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt')],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(sb140Rotor160.status).toBe('mismatch');
    expect(sb140Rotor160.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    const sb140Rotor220 = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic 220mm Rear Rotor',
          type: 'rotor',
          rotor: { diameterMm: 220, thicknessMm: 2.0 },
          interfaces: [{ role: 'rotor_mount', position: 'rear', spec: '6-bolt' }],
        },
      ],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(sb140Rotor220.status).toBe('mismatch');
    expect(sb140Rotor220.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    const sb140WideRearTire = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic 29x2.80 Rear Tire',
          type: 'tire',
          tire: { bsdMm: 622, widthMm: 71 },
          interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '622' }],
        },
      ],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(sb140WideRearTire.status).toBe('mismatch');
    expect(
      sb140WideRearTire.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    // Schwalbe gravel & XC bikepacking tires: 700x45c gravel (G-One Overland Pro, G-One RX Pro)
    // and 29x2.25" / 57-622 XC (Thunder Burt Super Ground, Rick XC Pro)
    const cruxOverlandBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/schwalbe/g-one-overland-pro-700x45c'),
      ],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(cruxOverlandBuild.status).toBe('compatible');
    expect(cruxOverlandBuild.mismatches).toEqual([]);
    expect(cruxOverlandBuild.warnings).toEqual([]);
    expect(cruxOverlandBuild.unknownParts).toBe(0);

    const cruxRxBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/schwalbe/g-one-rx-pro-700x45c'),
      ],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(cruxRxBuild.status).toBe('compatible');
    expect(cruxRxBuild.mismatches).toEqual([]);
    expect(cruxRxBuild.warnings).toEqual([]);
    expect(cruxRxBuild.unknownParts).toBe(0);

    const schwalbeCutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const schwalbeCutthroatFork = schwalbeCutthroat56.stockForkId
      ? getPart(schwalbeCutthroat56.stockForkId)
      : undefined;
    const cutthroatThunderBurtBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/berd/hawk30-talon-29-boost-xd'),
        getPart('openbikespec.org/part/schwalbe/thunder-burt-super-ground-29x2-25'),
      ],
      { frame: schwalbeCutthroat56, stockFork: schwalbeCutthroatFork },
    );
    expect(cutthroatThunderBurtBuild.status).toBe('compatible');
    expect(cutthroatThunderBurtBuild.mismatches).toEqual([]);
    expect(cutthroatThunderBurtBuild.warnings).toEqual([]);
    expect(cutthroatThunderBurtBuild.unknownParts).toBe(0);

    const cutthroatRickBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/berd/hawk30-talon-29-boost-micro-spline'),
        getPart('openbikespec.org/part/schwalbe/rick-xc-pro-29x2-25'),
      ],
      { frame: schwalbeCutthroat56, stockFork: schwalbeCutthroatFork },
    );
    expect(cutthroatRickBuild.status).toBe('compatible');
    expect(cutthroatRickBuild.mismatches).toEqual([]);
    expect(cutthroatRickBuild.warnings).toEqual([]);
    expect(cutthroatRickBuild.unknownParts).toBe(0);

    // 45mm Schwalbe gravel tires exceed Midnight Special 42mm 700c clearance
    const schwalbeMidnight54 = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const schwalbeMidnightFork = schwalbeMidnight54.stockForkId
      ? getPart(schwalbeMidnight54.stockForkId)
      : undefined;
    for (const gravelTireId of [
      'openbikespec.org/part/schwalbe/g-one-overland-pro-700x45c',
      'openbikespec.org/part/schwalbe/g-one-rx-pro-700x45c',
    ]) {
      const overClearance = evaluateBuildCompatibility([getPart(gravelTireId)], {
        frame: schwalbeMidnight54,
        stockFork: schwalbeMidnightFork,
      });
      expect(overClearance.status).toBe('mismatch');
      expect(
        overClearance.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
      ).toBe(true);
    }

    // 57mm 29x2.25" XC tires exceed S-Works Crux 47mm 700c clearance and Zipp 303 S 50mm max tire width
    for (const xcTireId of [
      'openbikespec.org/part/schwalbe/thunder-burt-super-ground-29x2-25',
      'openbikespec.org/part/schwalbe/rick-xc-pro-29x2-25',
    ]) {
      const xcOnCrux = evaluateBuildCompatibility([getPart(xcTireId)], {
        frame: crux56,
        stockFork: cruxStockFork,
      });
      expect(xcOnCrux.status).toBe('mismatch');
      expect(xcOnCrux.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

      const xcOn303S = evaluateBundleCompatibility(
        [getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'), getPart(xcTireId)],
        undefined,
      );
      expect(xcOn303S.status).toBe('mismatch');
      expect(xcOn303S.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
        true,
      );
    }

    // 700c (622) Schwalbe tire rejects 650b (584) gravel wheelset
    const overlandOn650b = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-hg-11'),
        getPart('openbikespec.org/part/schwalbe/g-one-overland-pro-700x45c'),
      ],
      undefined,
    );
    expect(overlandOn650b.status).toBe('mismatch');
    expect(overlandOn650b.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    // Hope Tech 4 E4/V4 DOT brakes, Floating 180/200mm 6-bolt rotors (1.8mm), and Pro 5 Boost 32H hubs
    const hopeE4XdBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/hope/tech-4-e4'),
        getPart('openbikespec.org/part/hope/floating-rotor-180mm-6-bolt'),
        getPart('openbikespec.org/part/hope/pro-5-front-15x110-6-bolt-32h'),
        getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-xd'),
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
      ],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(hopeE4XdBuild.status).toBe('compatible');
    expect(hopeE4XdBuild.mismatches).toEqual([]);
    expect(hopeE4XdBuild.warnings).toEqual([]);
    expect(hopeE4XdBuild.unknownParts).toBe(0);

    const santaCruz5010MLow = getFrame('openbikespec.org/frame/santa-cruz/5010-cc/v4/m-low');
    const hopeV4MicroSplineBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-27-5-140mm-37mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/hope/tech-4-v4'),
        getPart('openbikespec.org/part/hope/floating-rotor-200mm-6-bolt'),
        getPart('openbikespec.org/part/hope/pro-5-front-15x110-6-bolt-32h'),
        getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-micro-spline'),
        getPart('openbikespec.org/part/shimano/cs-m9101-12-10-51t'),
        getPart('openbikespec.org/part/race-face/ar-offset-30-27-5-32h'),
      ],
      { frame: santaCruz5010MLow },
    );
    expect(hopeV4MicroSplineBuild.status).toBe('compatible');
    expect(hopeV4MicroSplineBuild.mismatches).toEqual([]);
    expect(hopeV4MicroSplineBuild.warnings).toEqual([]);
    expect(hopeV4MicroSplineBuild.unknownParts).toBe(0);

    // 1.8mm Hope Floating rotors fail SRAM Maven Silver 1.85mm minimum rotor thickness
    for (const hopeRotorId of [
      'openbikespec.org/part/hope/floating-rotor-180mm-6-bolt',
      'openbikespec.org/part/hope/floating-rotor-200mm-6-bolt',
    ]) {
      const mavenThinRotor = evaluateBundleCompatibility(
        [getPart('openbikespec.org/part/sram/db-mvn-slv-a1'), getPart(hopeRotorId)],
        undefined,
      );
      expect(mavenThinRotor.status).toBe('mismatch');
      expect(
        mavenThinRotor.mismatches.some((m) => m.comparison.key === 'brake_rotor::thickness'),
      ).toBe(true);
    }

    // Hope Tech 4 brakes reject Shimano mineral-oil levers, flat-mount frames, and 23.8mm drop bars
    const hopeWithShimanoLever = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/hope/tech-4-e4'),
        getPart('openbikespec.org/part/shimano/bl-m8100'),
      ],
      undefined,
    );
    expect(hopeWithShimanoLever.status).toBe('mismatch');
    expect(
      hopeWithShimanoLever.mismatches.some((m) => m.comparison.role === 'brake_actuation'),
    ).toBe(true);

    const hopeV4OnFlatMountFrame = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/hope/tech-4-v4')],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(hopeV4OnFlatMountFrame.status).toBe('mismatch');
    expect(
      hopeV4OnFlatMountFrame.mismatches.some((m) => m.comparison.role === 'brake_mount'),
    ).toBe(true);

    const hopeE4OnDropBar = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/hope/tech-4-e4'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
      ],
      undefined,
    );
    expect(hopeE4OnDropBar.status).toBe('mismatch');
    expect(hopeE4OnDropBar.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);

    // Hope Pro 5 6-bolt Boost hubs reject Centerlock rotors, cross-driver cassettes, and 12x100 forks
    const pro5WithCenterlockRotor = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/hope/pro-5-front-15x110-6-bolt-32h'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
      ],
      undefined,
    );
    expect(pro5WithCenterlockRotor.status).toBe('mismatch');
    expect(
      pro5WithCenterlockRotor.mismatches.some((m) => m.comparison.role === 'rotor_mount'),
    ).toBe(true);

    const pro5XdWithMicroSpline = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-xd'),
        getPart('openbikespec.org/part/shimano/cs-m9101-12-10-51t'),
      ],
      undefined,
    );
    expect(pro5XdWithMicroSpline.status).toBe('mismatch');
    expect(pro5XdWithMicroSpline.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(
      true,
    );

    const pro5MicroSplineWithXd = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-micro-spline'),
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
      ],
      undefined,
    );
    expect(pro5MicroSplineWithXd.status).toBe('mismatch');
    expect(pro5MicroSplineWithXd.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(
      true,
    );

    const pro5FrontOnGravelFork = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/hope/pro-5-front-15x110-6-bolt-32h')],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(pro5FrontOnGravelFork.status).toBe('mismatch');
    expect(pro5FrontOnGravelFork.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    // SON thru-axle dynamo front hubs: SON 28 15 110 Boost on Salsa Cutthroat C stock fork,
    // plus SONdelux 12 and SON 28 12 (12x100 Center Lock) on gravel forks
    const sonCutthroat6BoltBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/son/son-28-15-110-6-bolt-32h'),
        getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-xd'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(sonCutthroat6BoltBuild.status).toBe('compatible');
    expect(sonCutthroat6BoltBuild.mismatches).toEqual([]);
    expect(sonCutthroat6BoltBuild.warnings).toEqual([]);
    expect(sonCutthroat6BoltBuild.unknownParts).toBe(0);

    const sonCutthroatCenterLockBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/son/son-28-15-110-centerlock-32h'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(sonCutthroatCenterLockBuild.status).toBe('compatible');
    expect(sonCutthroatCenterLockBuild.mismatches).toEqual([]);
    expect(sonCutthroatCenterLockBuild.warnings).toEqual([]);
    expect(sonCutthroatCenterLockBuild.unknownParts).toBe(0);

    const sonDeluxCruxBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/son/sondelux-12-12x100-centerlock-32h'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(sonDeluxCruxBuild.status).toBe('compatible');
    expect(sonDeluxCruxBuild.mismatches).toEqual([]);
    expect(sonDeluxCruxBuild.warnings).toEqual([]);
    expect(sonDeluxCruxBuild.unknownParts).toBe(0);

    const son28StigmataBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/son/son-28-12-12x100-centerlock-32h'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: stigmataM, stockFork: stigmataFork },
    );
    expect(son28StigmataBuild.status).toBe('compatible');
    expect(son28StigmataBuild.mismatches).toEqual([]);
    expect(son28StigmataBuild.warnings).toEqual([]);
    expect(son28StigmataBuild.unknownParts).toBe(0);

    // 32H SON dynamo hub pairs with 32H rim and rejects 28H rim
    const son32hRimMatch = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/son/son-28-15-110-6-bolt-32h'),
        getPart('openbikespec.org/part/race-face/ar-offset-30-27-5-32h'),
      ],
      undefined,
    );
    expect(son32hRimMatch.status).toBe('compatible');
    expect(son32hRimMatch.mismatches).toEqual([]);

    const synthetic28hRim: CompatibilityPart = {
      name: 'Synthetic 28H 700c Rim',
      type: 'rim',
      interfaces: [
        { role: 'wheel_bsd', spec: '622' },
        { role: 'spoke_holes', spec: '28' },
      ],
    };
    const son32hOn28hRim = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/son/sondelux-12-12x100-centerlock-32h'), synthetic28hRim],
      undefined,
    );
    expect(son32hOn28hRim.status).toBe('mismatch');
    expect(son32hOn28hRim.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    // SON 12x100 hubs reject 15x110 Boost forks; SON 28 15 110 Boost hubs reject 12x100 gravel forks
    for (const nonBoostSonId of [
      'openbikespec.org/part/son/sondelux-12-12x100-centerlock-32h',
      'openbikespec.org/part/son/son-28-12-12x100-centerlock-32h',
    ]) {
      const son12OnBoostFork = evaluateBuildCompatibility([getPart(nonBoostSonId)], {
        frame: cutthroat56,
        stockFork: cutthroatFork,
      });
      expect(son12OnBoostFork.status).toBe('mismatch');
      expect(son12OnBoostFork.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
        true,
      );
    }

    for (const boostSonId of [
      'openbikespec.org/part/son/son-28-15-110-6-bolt-32h',
      'openbikespec.org/part/son/son-28-15-110-centerlock-32h',
    ]) {
      const sonBoostOnGravelFork = evaluateBuildCompatibility([getPart(boostSonId)], {
        frame: crux56,
        stockFork: cruxStockFork,
      });
      expect(sonBoostOnGravelFork.status).toBe('mismatch');
      expect(sonBoostOnGravelFork.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
        true,
      );
    }

    // SON rotor-mount checks: 6-bolt hub rejects Center Lock rotor; Center Lock hubs reject 6-bolt rotor
    const son6BoltWithClRotor = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/son/son-28-15-110-6-bolt-32h'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
      ],
      undefined,
    );
    expect(son6BoltWithClRotor.status).toBe('mismatch');
    expect(son6BoltWithClRotor.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(
      true,
    );

    for (const clSonId of [
      'openbikespec.org/part/son/sondelux-12-12x100-centerlock-32h',
      'openbikespec.org/part/son/son-28-12-12x100-centerlock-32h',
      'openbikespec.org/part/son/son-28-15-110-centerlock-32h',
    ]) {
      const sonClWith6BoltRotor = evaluateBundleCompatibility(
        [getPart(clSonId), getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt')],
        undefined,
      );
      expect(sonClWith6BoltRotor.status).toBe('mismatch');
      expect(sonClWith6BoltRotor.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(
        true,
      );
    }

    // Continental Gravity MTB tires (Enduro Soft): Kryptotal-Fr 29x2.40, Kryptotal-Re 29x2.40 &
    // 27.5x2.40, and Xynotal 29x2.40 on hookless and hooked 29er and 27.5" trail/enduro builds
    const contiSb140HooklessBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/berd/hawk30-talon-29-boost-xd'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40'),
      ],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(contiSb140HooklessBuild.status).toBe('compatible');
    expect(contiSb140HooklessBuild.mismatches).toEqual([]);
    expect(contiSb140HooklessBuild.warnings).toEqual([]);
    expect(contiSb140HooklessBuild.unknownParts).toBe(0);

    const contiXynotalBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/continental/xynotal-enduro-soft-29x2-40'),
      ],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(contiXynotalBuild.status).toBe('compatible');
    expect(contiXynotalBuild.mismatches).toEqual([]);
    expect(contiXynotalBuild.warnings).toEqual([]);
    expect(contiXynotalBuild.unknownParts).toBe(0);

    const conti5010Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-27-5-150mm-37mm'),
        getPart('openbikespec.org/part/dt-swiss/xm-1700-spline-30-27-5-boost-centerlock-xd'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40'),
      ],
      { frame: sc5010, stockShock: sc5010Shock },
    );
    expect(conti5010Build.status).toBe('compatible');
    expect(conti5010Build.mismatches).toEqual([]);
    expect(conti5010Build.warnings).toEqual([]);
    expect(conti5010Build.unknownParts).toBe(0);

    const conti275OnRim = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/race-face/ar-offset-30-27-5-32h'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40'),
      ],
      undefined,
    );
    expect(conti275OnRim.status).toBe('compatible');
    expect(conti275OnRim.mismatches).toEqual([]);
    expect(conti275OnRim.warnings).toEqual([]);

    // 60mm Continental 29x2.40" MTB tires fail S-Works Crux clearance (47mm), Zipp 303 S max
    // tire width (50mm), and 27.5" XM 1700 wheelset BSD (584mm)
    for (const conti29Id of [
      'openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40',
      'openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40',
      'openbikespec.org/part/continental/xynotal-enduro-soft-29x2-40',
      'openbikespec.org/part/schwalbe/magic-mary-trail-pro-29x2-40',
      'openbikespec.org/part/schwalbe/magic-mary-radial-trail-pro-29x2-50',
      'openbikespec.org/part/schwalbe/albert-radial-trail-pro-29x2-50',
      'openbikespec.org/part/schwalbe/nobby-nic-trail-pro-29x2-40',
    ]) {
      const contiOnCrux = evaluateBuildCompatibility([getPart(conti29Id)], {
        frame: crux56,
        stockFork: cruxStockFork,
      });
      expect(contiOnCrux.status).toBe('mismatch');
      expect(contiOnCrux.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

      const contiOn303S = evaluateBundleCompatibility(
        [getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'), getPart(conti29Id)],
        undefined,
      );
      expect(contiOn303S.status).toBe('mismatch');
      expect(contiOn303S.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
        true,
      );

      const conti29On275Wheel = evaluateBundleCompatibility(
        [
          getPart('openbikespec.org/part/dt-swiss/xm-1700-spline-30-27-5-boost-centerlock-xd'),
          getPart(conti29Id),
        ],
        undefined,
      );
      expect(conti29On275Wheel.status).toBe('mismatch');
      expect(conti29On275Wheel.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(
        true,
      );
    }

    // 27.5" Kryptotal-Re (584mm) fails 29" wheelset BSD and warns on 29"-only Yeti SB140 29
    const conti275On29Wheel = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/berd/hawk30-talon-29-boost-xd'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40'),
      ],
      undefined,
    );
    expect(conti275On29Wheel.status).toBe('mismatch');
    expect(conti275On29Wheel.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    const conti275OnSb140 = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40'),
      ],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(conti275OnSb140.status).toBe('compatible');
    expect(conti275OnSb140.mismatches).toEqual([]);
    expect(conti275OnSb140.warnings.map((w) => w.code)).toEqual(['UNDECLARED_WHEEL_SIZE']);

    // Continental 21-35mm permitted inner rim width emits a recommendation warning on a 19mm rim
    const syntheticNarrow19Rim: CompatibilityPart = {
      name: 'Synthetic 19mm Internal 29er Rim',
      type: 'rim',
      interfaces: [{ role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 19 } }],
    };
    const contiOnNarrowRim = evaluateBundleCompatibility(
      [
        syntheticNarrow19Rim,
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
      ],
      undefined,
    );
    expect(contiOnNarrowRim.status).toBe('compatible');
    expect(contiOnNarrowRim.mismatches).toEqual([]);
    expect(contiOnNarrowRim.warnings.map((w) => w.code)).toEqual(['TIRE_RIM_WIDTH_RECOMMENDATION']);

    // Trek Domane SL Gen 4 (50-60) + size-split 53mm/48mm stock carbon forks
    const domane54 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/54');
    const domane54Fork = domane54.stockForkId ? getPart(domane54.stockForkId) : undefined;
    const domane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const domane56Fork = domane56.stockForkId ? getPart(domane56.stockForkId) : undefined;
    expect(domane54Fork?.id).toBe('openbikespec.org/part/trek/domane-sl-gen4-fork-53mm');
    expect(domane54Fork?.fork?.offsetMm).toBe(53);
    expect(domane54Fork?.weightGrams).toBeNull();
    expect(domane56Fork?.id).toBe('openbikespec.org/part/trek/domane-sl-gen4-fork-48mm');
    expect(domane56Fork?.fork?.offsetMm).toBe(48);
    expect(domane56Fork?.weightGrams).toBe(433);
    expect(domane56.weightGrams).toBe(1391);
    expect(domane56.maxSystemWeightKg).toBe(125);

    // Valid 2x12 road endurance build on Domane SL Gen 4 (56) with Ultegra Di2 R8170, 32mm GP5000 S TR, and 160mm rotors
    const domaneUltegraBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/ultegra-di2-r8170-2x12-11-34t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: domane56, stockFork: domane56Fork },
    );
    expect(domaneUltegraBuild.status).toBe('compatible');
    expect(domaneUltegraBuild.mismatches).toEqual([]);
    expect(domaneUltegraBuild.warnings).toEqual([]);
    expect(domaneUltegraBuild.unknownParts).toBe(0);

    // Valid 1x12 all-road build on Domane SL Gen 4 (54) with T47-85.5 DUB BB and Rival XPLR AXS (conventional hanger)
    const domaneRivalBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: domane54, stockFork: domane54Fork },
    );
    expect(domaneRivalBuild.status).toBe('compatible');
    expect(domaneRivalBuild.mismatches).toEqual([]);
    expect(domaneRivalBuild.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);
    expect(domaneRivalBuild.unknownParts).toBe(0);

    // Invalid: UDH-only Full Mount RD mismatches Domane SL Gen 4 conventional hanger (W524188)
    const domaneUdhRd = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rd-frc-1e-e1')],
      { frame: domane56, stockFork: domane56Fork },
    );
    expect(domaneUdhRd.status).toBe('mismatch');
    expect(domaneUdhRd.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(true);

    // Invalid: BSA-68 bottom bracket mismatches T47-85.5 shell
    const domaneBadBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-bsa-a1')],
      { frame: domane56, stockFork: domane56Fork },
    );
    expect(domaneBadBb.status).toBe('mismatch');
    expect(domaneBadBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // Invalid: 180mm rotor exceeds 160mm max front and rear flat-mount limits
    const domaneBadRotor = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/rt-cl800-180mm')],
      { frame: domane56, stockFork: domane56Fork },
    );
    expect(domaneBadRotor.status).toBe('mismatch');
    expect(
      domaneBadRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Invalid: 40mm gravel tire exceeds 38mm max front and rear clearance
    const domaneBadTire = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/continental/terra-speed-protection-700x40c')],
      { frame: domane56, stockFork: domane56Fork },
    );
    expect(domaneBadTire.status).toBe('mismatch');
    expect(domaneBadTire.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // Proprietary KVF D-shaped seatpost omits round seatpost interface; round 27.2mm post stays unknown
    const domaneRoundSeatpost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm')],
      { frame: domane56, stockFork: domane56Fork },
    );
    expect(domaneRoundSeatpost.status).toBe('unknown');
    expect(domaneRoundSeatpost.mismatches).toEqual([]);

    // SRAM Force AXS E1 2x12 road groupset + bundle
    const domaneForce2xBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-axs-2x12-10-33t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: domane56, stockFork: domane56Fork },
    );
    expect(domaneForce2xBuild.status).toBe('compatible');
    expect(domaneForce2xBuild.mismatches).toEqual([]);
    expect(domaneForce2xBuild.warnings).toEqual([]);
    expect(domaneForce2xBuild.unknownParts).toBe(0);

    const caledoniaForce54Fork = caledonia54.stockForkId
      ? getPart(caledonia54.stockForkId)
      : undefined;
    const caledoniaForce2xBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-axs-2x12-10-33t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-t47a-79'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: caledonia54, stockFork: caledoniaForce54Fork },
    );
    expect(caledoniaForce2xBuild.status).toBe('compatible');
    expect(caledoniaForce2xBuild.mismatches).toEqual([]);
    expect(caledoniaForce2xBuild.warnings).toEqual([]);
    expect(caledoniaForce2xBuild.unknownParts).toBe(0);

    // Invalid: Force AXS 12s RD (36T max) rejects 10-44T XPLR cassette and 13-speed 10-46T cassette
    const forceRdWith44t = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/rd-frc-e-e1'),
        getPart('openbikespec.org/part/sram/cs-xg-1251-d1-10-44t'),
      ],
      undefined,
    );
    expect(forceRdWith44t.status).toBe('mismatch');
    expect(forceRdWith44t.mismatches.some((m) => m.comparison.key === 'drivetrain::max_cog')).toBe(
      true,
    );

    const forceRd12With13s = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/rd-frc-e-e1'),
        getPart('openbikespec.org/part/sram/cs-xg-1371-e1-10-46t'),
      ],
      undefined,
    );
    expect(forceRd12With13s.status).toBe('mismatch');
    expect(forceRd12With13s.mismatches.some((m) => m.comparison.key === 'drivetrain::speeds')).toBe(
      true,
    );

    // Invalid: Force AXS FD rejects 1x Force XPLR crankset, clamp-only frame, and 1x-only MTB frame
    const forceFdWith1x = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/fd-frc-e-e1'),
        getPart('openbikespec.org/part/sram/fc-frc-1w-e1-40t-170mm'),
      ],
      undefined,
    );
    expect(forceFdWith1x.status).toBe('mismatch');
    expect(
      forceFdWith1x.mismatches.some((m) => m.comparison.key === 'front_derailleur::chainrings'),
    ).toBe(true);

    const midnightSpecial54 = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const forceFdOnClampFrame = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fd-frc-e-e1')],
      { frame: midnightSpecial54 },
    );
    expect(forceFdOnClampFrame.status).toBe('mismatch');
    expect(
      forceFdOnClampFrame.mismatches.some((m) => m.comparison.role === 'front_derailleur_mount'),
    ).toBe(true);

    const tallboyMLow = getFrame('openbikespec.org/frame/santa-cruz/tallboy-cc/v5/m-low');
    const forceFdOn1xFrame = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fd-frc-e-e1')],
      { frame: tallboyMLow },
    );
    expect(forceFdOn1xFrame.status).toBe('mismatch');
    expect(
      forceFdOn1xFrame.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur'),
    ).toBe(true);

    // Invalid: Force XG-1270 XDR cassette mismatches HG-11 wheelset; DUB road 2x crank mismatches BSA-73 MTB shell
    const forceCassetteOnHg11 = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/cs-xg-1270-e1-10-33t'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-hg-11'),
      ],
      undefined,
    );
    expect(forceCassetteOnHg11.status).toBe('mismatch');
    expect(forceCassetteOnHg11.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const haydukeLg = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');
    const forceRoadCrankOnBsa73 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-frc-e1-48-35t-170mm')],
      { frame: haydukeLg },
    );
    expect(forceRoadCrankOnBsa73.status).toBe('mismatch');
    expect(
      forceRoadCrankOnBsa73.mismatches.some(
        (m) => m.comparison.key === 'crank_spindle::shell_width',
      ),
    ).toBe(true);

    // 1. minLowCogTeeth (36T on RD-APX-1E-D1) warns against 10-33T cassette maxTeeth.
    const apexXplrRdWith33t = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/rd-apx-1e-d1'),
        getPart('openbikespec.org/part/sram/cs-xg-1270-e1-10-33t'),
      ],
      undefined,
    );
    expect(apexXplrRdWith33t.status).toBe('compatible');
    expect(apexXplrRdWith33t.warnings.map((w) => w.code)).toContain('DRIVETRAIN_MIN_LOW_COG');

    // 2. frontDerailleur.speeds (12s) mismatches 13s XPLR RD and cassette.
    const force12FdWith13sXplr = evaluateBundleCompatibility(
      [
        getPart('openbikespec.org/part/sram/fd-frc-e-e1'),
        getPart('openbikespec.org/part/sram/fc-frc-e1-48-35t-170mm'),
        getPart('openbikespec.org/part/sram/rd-frc-1e-e1'),
        getPart('openbikespec.org/part/sram/cs-xg-1371-e1-10-46t'),
      ],
      undefined,
    );
    expect(force12FdWith13sXplr.status).toBe('mismatch');
    expect(
      force12FdWith13sXplr.mismatches.some(
        (m) => m.comparison.key === 'front_derailleur::speeds',
      ),
    ).toBe(true);

    // DT Swiss EX 1700 CLASSIC 30 (29" & 27.5", hooked TC) and XMC 1500 SPLINE 30 (29", hookless TSS)
    const ex170029Xd = getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd');
    const ex170029Ms = getPart(
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-micro-spline',
    );
    const ex1700275Xd = getPart(
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd',
    );
    const ex1700275Ms = getPart(
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-micro-spline',
    );
    const xmc150029Xd = getPart(
      'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
    );
    const xmc150029Ms = getPart(
      'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-micro-spline',
    );
    expect(ex170029Xd.weightGrams).toBe(2010);
    expect(ex170029Ms.weightGrams).toBe(2015);
    expect(ex1700275Xd.weightGrams).toBe(1919);
    expect(ex1700275Ms.weightGrams).toBe(1924);
    expect(xmc150029Xd.weightGrams).toBe(1599);
    expect(xmc150029Ms.weightGrams).toBeNull();

    // Valid 29" enduro build on Yeti SB140 (2026, LG) with EX 1700 CLASSIC 30 XD, GX T-Type, HS2 CL, Kryptotal 29x2.4
    const yetiSb140Lg = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/lg');
    const yetiStockShock = yetiSb140Lg.stockShockId ? getPart(yetiSb140Lg.stockShockId) : undefined;
    const yetiEx1700Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        ex170029Xd,
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40'),
      ],
      { frame: yetiSb140Lg, stockShock: yetiStockShock },
    );
    expect(yetiEx1700Build.status).toBe('compatible');
    expect(yetiEx1700Build.mismatches).toEqual([]);
    expect(yetiEx1700Build.warnings).toEqual([]);
    expect(yetiEx1700Build.unknownParts).toBe(0);

    // Valid 29" downcountry build on Transition Spur V2 (LG, Low) with hookless XMC 1500 Micro Spline + XTR M9100
    const spurXmcBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        ...getBundleParts('openbikespec.org/bundle/shimano/xtr-m9100-1x12-10-51t'),
        xmc150029Ms,
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
        getPart('openbikespec.org/part/schwalbe/thunder-burt-super-ground-29x2-25'),
      ],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(spurXmcBuild.status).toBe('compatible');
    expect(spurXmcBuild.mismatches).toEqual([]);
    expect(spurXmcBuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(spurXmcBuild.unknownParts).toBe(0);

    // Valid 29" trail build on Ibis Ripley V5 (MD) with hookless XMC 1500 XD + GX T-Type + Mezcal 29x2.35
    const ripleyXmcBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-34-9-150mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        xmc150029Xd,
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-centerlock'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
      ],
      { frame: ripleyMd },
    );
    expect(ripleyXmcBuild.status).toBe('compatible');
    expect(ripleyXmcBuild.mismatches).toEqual([]);
    expect(ripleyXmcBuild.warnings).toEqual([]);
    expect(ripleyXmcBuild.unknownParts).toBe(0);

    // Valid 27.5" build on Santa Cruz 5010 CC v4 (M, Low) with EX 1700 CLASSIC 30 27.5" Micro Spline + XTR M9100
    const sc5010Ex1700Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-27-5-150mm-37mm'),
        ...getBundleParts('openbikespec.org/bundle/shimano/xtr-m9100-1x12-10-51t'),
        ex1700275Ms,
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-27-5x2-50-3c-maxxterra-exo-tr'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr'),
      ],
      { frame: sc5010, stockShock: sc5010Shock },
    );
    expect(sc5010Ex1700Build.status).toBe('compatible');
    expect(sc5010Ex1700Build.mismatches).toEqual([]);
    expect(sc5010Ex1700Build.warnings).toEqual([]);
    expect(sc5010Ex1700Build.unknownParts).toBe(0);

    // Invalid: 45mm gravel tire violates DT Swiss 30mm rim 47mm minimum tire width
    const xmcNarrowTire = evaluateBundleCompatibility(
      [xmc150029Xd, getPart('openbikespec.org/part/schwalbe/g-one-overland-pro-700x45c')],
      undefined,
    );
    expect(xmcNarrowTire.status).toBe('mismatch');
    expect(xmcNarrowTire.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
      true,
    );

    // Invalid vs valid hookless check: non-hookless 29x2.4" tire fails on hookless XMC 1500 but passes on hooked EX 1700
    const hookedOnlyMtbTire: CompatibilityPart = {
      ...getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
      name: 'Synthetic Non-Hookless 29x2.4 Tire',
      tire: {
        bsdMm: 622,
        widthMm: 60,
        tubelessReady: false,
        hooklessCompatible: false,
      },
    };
    const xmcNonHookless = evaluateBundleCompatibility([xmc150029Xd, hookedOnlyMtbTire], undefined);
    expect(xmcNonHookless.status).toBe('mismatch');
    expect(xmcNonHookless.mismatches.some((m) => m.comparison.key === 'wheel_bsd::hookless')).toBe(
      true,
    );
    const ex1700HookedNonTl = evaluateBundleCompatibility(
      [ex170029Xd, hookedOnlyMtbTire],
      undefined,
    );
    expect(ex1700HookedNonTl.status).toBe('compatible');
    expect(ex1700HookedNonTl.mismatches).toEqual([]);

    // Invalid: XD vs Micro Spline freehub and 6-bolt vs Center Lock rotor mismatches
    const ex1700MsWithXdCassette = evaluateBundleCompatibility(
      [ex170029Ms, getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t')],
      undefined,
    );
    expect(ex1700MsWithXdCassette.status).toBe('mismatch');
    expect(ex1700MsWithXdCassette.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(
      true,
    );

    const xmcXdWithMsCassette = evaluateBundleCompatibility(
      [xmc150029Xd, getPart('openbikespec.org/part/shimano/cs-m9101-12-10-51t')],
      undefined,
    );
    expect(xmcXdWithMsCassette.status).toBe('mismatch');
    expect(xmcXdWithMsCassette.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const ex1700ClWith6BoltRotor = evaluateBundleCompatibility(
      [ex170029Xd, getPart('openbikespec.org/part/hope/floating-rotor-200mm-6-bolt')],
      undefined,
    );
    expect(ex1700ClWith6BoltRotor.status).toBe('mismatch');
    expect(ex1700ClWith6BoltRotor.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(
      true,
    );

    // Invalid: Boost 15x110 / 12x148 XMC 1500 mismatches 12x100 / 12x142 road/gravel frame
    const xmcOnRoadAxles = evaluateBuildCompatibility([xmc150029Xd], {
      frame: domane56,
      stockFork: domane56Fork,
    });
    expect(xmcOnRoadAxles.status).toBe('mismatch');
    expect(xmcOnRoadAxles.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);
    expect(xmcOnRoadAxles.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // SRAM X0 Eagle Transmission 1x12 AXS groupset + bundle (FC-X0-D1, RD-X0-E-B1, CS-XS-1295-A1, CN-TTYP-X0-A1)
    const x0Crank = getPart('openbikespec.org/part/sram/fc-x0-d1-32t-170mm');
    const x0Rd = getPart('openbikespec.org/part/sram/rd-x0-e-b1');
    const x0Cassette = getPart('openbikespec.org/part/sram/cs-xs-1295-a1-10-52t');
    const x0Chain = getPart('openbikespec.org/part/sram/cn-ttyp-x0-a1');
    expect(x0Crank.weightGrams).toBe(685);
    expect(x0Crank.crankset?.chainlineMm).toBe(55);
    expect(x0Crank.crankset?.qFactorMm).toBe(174);
    expect(x0Rd.weightGrams).toBe(466);
    expect(x0Cassette.weightGrams).toBe(385);
    expect(x0Chain.weightGrams).toBe(256);

    // Valid 29" enduro build on Yeti SB140 (2026, LG) with X0 Eagle Transmission bundle + EX 1700 XD
    const yetiX0Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        ex170029Xd,
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40'),
      ],
      { frame: yetiSb140Lg, stockShock: yetiStockShock },
    );
    expect(yetiX0Build.status).toBe('compatible');
    expect(yetiX0Build.mismatches).toEqual([]);
    expect(yetiX0Build.warnings).toEqual([]);
    expect(yetiX0Build.unknownParts).toBe(0);

    // Valid 29" downcountry build on Transition Spur V2 (LG, Low) with X0 Eagle Transmission bundle + XMC 1500 XD
    const spurX0Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        xmc150029Xd,
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-centerlock'),
        getPart('openbikespec.org/part/schwalbe/thunder-burt-super-ground-29x2-25'),
      ],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(spurX0Build.status).toBe('compatible');
    expect(spurX0Build.mismatches).toEqual([]);
    expect(spurX0Build.warnings).toEqual([]);
    expect(spurX0Build.unknownParts).toBe(0);

    // Valid backward compatibility: FC-X0-D1 T-Type crankset pairs with legacy Eagle 12-speed chain & drivetrain
    const x0CrankLegacyEagle = evaluateBundleCompatibility(
      [
        x0Crank,
        getPart('openbikespec.org/part/sram/cn-eagl-gx-a1'),
        getPart('openbikespec.org/part/sram/cs-xg-1275-c1-10-52t'),
        getPart('openbikespec.org/part/sram/rd-gx-1e-a1'),
      ],
      undefined,
    );
    expect(x0CrankLegacyEagle.status).toBe('compatible');
    expect(x0CrankLegacyEagle.mismatches).toEqual([]);
    expect(x0CrankLegacyEagle.warnings).toEqual([]);

    // Warning: XS-1295 XD cassette on XDR driver requires 1.85mm spacer
    const x0CassetteOnXdr = evaluateBundleCompatibility(
      [x0Cassette, getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr')],
      undefined,
    );
    expect(x0CassetteOnXdr.status).toBe('compatible');
    expect(x0CassetteOnXdr.mismatches).toEqual([]);
    expect(x0CassetteOnXdr.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);

    // Invalid: X0 Full Mount UDH derailleur mismatches conventional-hanger frame
    const x0RdOnConventionalHanger = evaluateBuildCompatibility([x0Rd], {
      frame: domane56,
      stockFork: domane56Fork,
    });
    expect(x0RdOnConventionalHanger.status).toBe('mismatch');
    expect(
      x0RdOnConventionalHanger.mismatches.some((m) => m.comparison.role === 'derailleur_hanger'),
    ).toBe(true);

    // Invalid: XS-1295 XD cassette mismatches Micro Spline wheelset
    const x0CassetteOnMs = evaluateBundleCompatibility([x0Cassette, ex170029Ms], undefined);
    expect(x0CassetteOnMs.status).toBe('mismatch');
    expect(x0CassetteOnMs.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    // Invalid: X0 T-Type RD rejects legacy Eagle cassette; X0 T-Type chain rejects Shimano HG+ cassette
    const x0RdWithLegacyEagle = evaluateBundleCompatibility(
      [x0Rd, getPart('openbikespec.org/part/sram/cs-xg-1275-c1-10-52t')],
      undefined,
    );
    expect(x0RdWithLegacyEagle.status).toBe('mismatch');
    expect(x0RdWithLegacyEagle.mismatches.some((m) => m.comparison.role === 'chain_profile')).toBe(
      true,
    );

    const x0ChainWithShimano = evaluateBundleCompatibility(
      [x0Chain, getPart('openbikespec.org/part/shimano/cs-m9101-12-10-51t')],
      undefined,
    );
    expect(x0ChainWithShimano.status).toBe('mismatch');
    expect(x0ChainWithShimano.mismatches.some((m) => m.comparison.role === 'chain_profile')).toBe(
      true,
    );

    // Invalid: X0 AXS RD rejects mechanical Eagle 90 T-Type shifter
    const x0RdWithMechShifter = evaluateBundleCompatibility(
      [x0Rd, getPart('openbikespec.org/part/sram/sl-90-a1')],
      undefined,
    );
    expect(x0RdWithMechShifter.status).toBe('mismatch');
    expect(x0RdWithMechShifter.mismatches.some((m) => m.comparison.role === 'shift_actuation')).toBe(
      true,
    );

    // Invalid: FC-X0-D1 DUB MTB Wide crankset mismatches road internal T47-85.5 DUB BB and T47-85.5 frame shell
    const x0CrankOnRoadT47Bb = evaluateBundleCompatibility(
      [x0Crank, getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5')],
      undefined,
    );
    expect(x0CrankOnRoadT47Bb.status).toBe('mismatch');
    expect(x0CrankOnRoadT47Bb.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(
      true,
    );

    const x0CrankOnDomaneT47 = evaluateBuildCompatibility([x0Crank], {
      frame: domane56,
      stockFork: domane56Fork,
    });
    expect(x0CrankOnDomaneT47.status).toBe('mismatch');
    expect(
      x0CrankOnDomaneT47.mismatches.some((m) => m.comparison.key === 'crank_spindle::shell_width'),
    ).toBe(true);

    // Pivot Switchblade Gen 3 (SWBV6, Low & High) + stock FOX FLOAT X Factory 185x55mm trunnion shock
    const switchbladeMdLow = getFrame('openbikespec.org/frame/pivot/switchblade/gen3/md-low');
    const switchbladeMdHigh = getFrame('openbikespec.org/frame/pivot/switchblade/gen3/md-high');
    const switchbladeXsLow = getFrame('openbikespec.org/frame/pivot/switchblade/gen3/xs-low');
    const switchbladeStockShock = switchbladeMdLow.stockShockId
      ? getPart(switchbladeMdLow.stockShockId)
      : undefined;
    expect(switchbladeStockShock?.id).toBe('openbikespec.org/part/fox/float-x-factory-185x55-trunnion');
    expect(switchbladeMdLow.geometry?.headTubeAngleDeg).toBe(65.2);
    expect(switchbladeMdHigh.geometry?.headTubeAngleDeg).toBe(65.7);
    expect(switchbladeMdLow.geometry?.bbDropMm).toBe(29);
    expect(switchbladeMdHigh.geometry?.bbDropMm).toBe(23);
    expect(switchbladeMdLow.geometry?.rearTravelMm).toBe(142);

    // Valid 29" all-mountain build on Pivot Switchblade Gen 3 (MD, Low) with stock 185x55 trunnion shock
    const switchbladeValidBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40'),
      ],
      { frame: switchbladeMdLow, stockShock: switchbladeStockShock },
    );
    expect(switchbladeValidBuild.status).toBe('compatible');
    expect(switchbladeValidBuild.mismatches).toEqual([]);
    expect(switchbladeValidBuild.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);
    expect(switchbladeValidBuild.unknownParts).toBe(0);

    // Valid MX rear clearance on Pivot Switchblade Gen 3 (MD, High) with 27.5x2.4" rear tire
    const switchbladeMxBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40'),
      ],
      { frame: switchbladeMdHigh, stockShock: switchbladeStockShock },
    );
    expect(switchbladeMxBuild.status).toBe('compatible');
    expect(switchbladeMxBuild.mismatches).toEqual([]);

    // Warning: 160mm BikeYoke Revive 3.0 (254mm full insertion) exceeds XS 220mm max insertion depth
    const switchbladeXsDropperWarn = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm')],
      { frame: switchbladeXsLow, stockShock: switchbladeStockShock },
    );
    expect(switchbladeXsDropperWarn.status).toBe('compatible');
    expect(switchbladeXsDropperWarn.mismatches).toEqual([]);
    expect(switchbladeXsDropperWarn.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    // Invalid: 12x157 Super Boost Switchblade rejects 12x148 Boost wheelset and rear hub
    const boostWheelOnSwitchblade = evaluateBuildCompatibility([ex170029Xd], {
      frame: switchbladeMdLow,
      stockShock: switchbladeStockShock,
    });
    expect(boostWheelOnSwitchblade.status).toBe('mismatch');
    expect(
      boostWheelOnSwitchblade.mismatches.some((m) => m.comparison.key === 'axle::rear'),
    ).toBe(true);

    const boostHubOnSwitchblade = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-xd')],
      { frame: switchbladeMdLow, stockShock: switchbladeStockShock },
    );
    expect(boostHubOnSwitchblade.status).toBe('mismatch');
    expect(boostHubOnSwitchblade.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(
      true,
    );

    // Invalid: 185x55-trunnion frame rejects standard-eyelet 210x55 shock (and vice versa)
    const wrongShockOnSwitchblade = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/float-x-factory-210x55')],
      { frame: switchbladeMdLow },
    );
    expect(wrongShockOnSwitchblade.status).toBe('mismatch');
    expect(
      wrongShockOnSwitchblade.mismatches.some((m) => m.comparison.role === 'rear_shock'),
    ).toBe(true);

    const trunnionShockOnYeti = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/float-x-factory-185x55-trunnion')],
      { frame: yetiSb140Lg },
    );
    expect(trunnionShockOnYeti.status).toBe('mismatch');
    expect(trunnionShockOnYeti.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(
      true,
    );

    // Invalid: PF41-92 shell rejects BSA-73 bottom bracket; ZS44/ZS56 head tube rejects IS41/IS52 headset
    const bsaBbOnSwitchblade = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-bsa-a1')],
      { frame: switchbladeMdLow, stockShock: switchbladeStockShock },
    );
    expect(bsaBbOnSwitchblade.status).toBe('mismatch');
    expect(
      bsaBbOnSwitchblade.mismatches.some((m) => m.comparison.role === 'bottom_bracket'),
    ).toBe(true);

    const isHeadsetOnSwitchblade = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-is41-is52-40')],
      { frame: switchbladeMdLow, stockShock: switchbladeStockShock },
    );
    expect(isHeadsetOnSwitchblade.status).toBe('mismatch');
    expect(isHeadsetOnSwitchblade.mismatches.some((m) => m.comparison.role === 'headset')).toBe(
      true,
    );

    // Invalid: 29x2.5" (63.5mm) rear clearance rejects 29x2.6" (66mm) tire; 1x 36T limit rejects FD and 40T crank
    const wide29TireOnSwitchblade = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr')],
      { frame: switchbladeMdLow, stockShock: switchbladeStockShock },
    );
    expect(wide29TireOnSwitchblade.status).toBe('mismatch');
    expect(
      wide29TireOnSwitchblade.mismatches.some(
        (m) => m.comparison.key === 'tire_clearance',
      ),
    ).toBe(true);

    const fdAnd40tOnSwitchblade = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/fd-rx820'),
        getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm'),
      ],
      { frame: switchbladeMdLow, stockShock: switchbladeStockShock },
    );
    expect(fdAnd40tOnSwitchblade.status).toBe('mismatch');
    expect(
      fdAnd40tOnSwitchblade.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::front_derailleur',
      ),
    ).toBe(true);
    expect(
      fdAnd40tOnSwitchblade.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // Giant TCR Advanced Pro Gen 10 (XS-XL, PF41-86.5, 33mm rear clearance, omitted proprietary fork/seatpost/headset)
    const tcrM = getFrame('openbikespec.org/frame/giant/tcr-advanced-pro/gen10/m');
    const tcrXs = getFrame('openbikespec.org/frame/giant/tcr-advanced-pro/gen10/xs');
    const tcrXl = getFrame('openbikespec.org/frame/giant/tcr-advanced-pro/gen10/xl');
    expect(tcrM.weightGrams).toBe(800);
    expect(tcrXs.weightGrams).toBeNull();
    expect(tcrXl.weightGrams).toBeNull();
    expect(tcrM.stockForkId).toBeUndefined();
    expect(tcrM.geometry?.fork?.offsetMm).toBe(45);
    expect(tcrM.riderHeightMm).toEqual({ min: 1710, max: 1810 });

    // Valid 2x12 Shimano Ultegra Di2 R8170 road race build on Giant TCR Advanced Pro Gen 10 (M)
    const tcrUltegraBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/sm-bb72-41b'),
        ...getBundleParts('openbikespec.org/bundle/shimano/ultegra-di2-r8170-2x12-11-34t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/dt-swiss/er-1600-spline-30-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c'),
      ],
      { frame: tcrM },
    );
    expect(tcrUltegraBuild.status).toBe('compatible');
    expect(tcrUltegraBuild.mismatches).toEqual([]);
    expect(tcrUltegraBuild.unknownParts).toBe(0);
    expect(tcrUltegraBuild.warnings.every((w) => w.code === 'UNCHECKED_FRONT_WITHOUT_FORK')).toBe(
      true,
    );
    expect(tcrUltegraBuild.warnings.length).toBeGreaterThan(0);

    // Valid 2x12 SRAM Force AXS E1 road race build on Giant TCR Advanced Pro Gen 10 (M)
    const tcrForceBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf86-5'),
        ...getBundleParts('openbikespec.org/bundle/sram/force-axs-2x12-10-33t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/dt-swiss/er-1600-spline-30-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c'),
      ],
      { frame: tcrM },
    );
    expect(tcrForceBuild.status).toBe('compatible');
    expect(tcrForceBuild.mismatches).toEqual([]);
    expect(tcrForceBuild.unknownParts).toBe(0);
    expect(tcrForceBuild.warnings.every((w) => w.code === 'UNCHECKED_FRONT_WITHOUT_FORK')).toBe(
      true,
    );

    // Invalid: PF41-86.5 PowerCore shell rejects BSA-68 and PF41-92 BBs and DUB MTB Wide crankset
    const bsaAndPf92OnTcr = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/sm-bbr60-bsa'),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        x0Crank,
      ],
      { frame: tcrM },
    );
    expect(bsaAndPf92OnTcr.status).toBe('mismatch');
    expect(
      bsaAndPf92OnTcr.mismatches.some((m) => m.comparison.role === 'bottom_bracket'),
    ).toBe(true);
    expect(
      bsaAndPf92OnTcr.mismatches.some((m) => m.comparison.key === 'crank_spindle::shell_width'),
    ).toBe(true);

    // Invalid: conventional hanger rejects UDH-only Transmission RD; flat mount rejects post-mount brake;
    // 12x142 rear axle rejects Boost wheelset; 33mm rear clearance rejects 40mm tire
    const incompatiblePartsOnTcr = evaluateBuildCompatibility(
      [
        x0Rd,
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        ex170029Xd,
        getPart('openbikespec.org/part/continental/terra-speed-protection-700x40c'),
      ],
      { frame: tcrM },
    );
    expect(incompatiblePartsOnTcr.status).toBe('mismatch');
    expect(
      incompatiblePartsOnTcr.mismatches.some((m) => m.comparison.role === 'derailleur_hanger'),
    ).toBe(true);
    expect(
      incompatiblePartsOnTcr.mismatches.some((m) => m.comparison.role === 'brake_mount'),
    ).toBe(true);
    expect(
      incompatiblePartsOnTcr.mismatches.some((m) => m.comparison.key === 'axle::rear'),
    ).toBe(true);
    expect(
      incompatiblePartsOnTcr.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    // Documented omitted-interface blind spots: proprietary Variant aero seatpost, OverDrive Aero
    // headset, and D-shaped steerer fork are omitted rather than faking round standards.
    const roundPostOnTcr = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm')],
      { frame: tcrM },
    );
    expect(roundPostOnTcr.status).toBe('unknown');
    expect(roundPostOnTcr.mismatches).toEqual([]);

    const aftermarketHeadsetOnTcr = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-is41-is52-40')],
      { frame: tcrM },
    );
    expect(aftermarketHeadsetOnTcr.status).toBe('unknown');
    expect(aftermarketHeadsetOnTcr.mismatches).toEqual([]);

    const roundStemOnTcr = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
      ],
      { frame: tcrM },
    );
    expect(roundStemOnTcr.mismatches).toEqual([]);
    expect(roundStemOnTcr.warnings.map((w) => w.code)).toContain('UNCHECKED_FRONT_WITHOUT_FORK');

    // microSHIFT Sword 1x10 mechanical gravel groupset + bundle (reusing ADVENT X CS-G104 11-48T)
    const swordLevers = getPart('openbikespec.org/part/microshift/sb-g7000-b');
    const swordRd = getPart('openbikespec.org/part/microshift/rd-g7005m');
    const swordCrank = getPart('openbikespec.org/part/microshift/fc-g7000-40t-170mm');
    const swordCassette = getPart('openbikespec.org/part/microshift/cs-g104-11-48t');
    const swordBundleParts = getBundleParts('openbikespec.org/bundle/microshift/sword-1x10-11-48t');
    expect(swordLevers.weightGrams).toBe(466);
    expect(swordRd.weightGrams).toBe(305);
    expect(swordRd.rearDerailleur).toEqual({
      speeds: 10,
      maxCogTeeth: 48,
      minLowCogTeeth: 42,
      minCogTeeth: 11,
      totalCapacityTeeth: 37,
      maxFrontChainrings: 1,
    });
    expect(swordCrank.weightGrams).toBe(795);
    expect(swordCrank.crankset).toEqual({
      armLengthMm: 170,
      chainrings: [40],
      chainlineMm: 50,
    });
    expect(swordBundleParts.map((p) => p.id)).toEqual([
      'openbikespec.org/part/microshift/sb-g7000-b',
      'openbikespec.org/part/microshift/rd-g7005m',
      'openbikespec.org/part/microshift/fc-g7000-40t-170mm',
      'openbikespec.org/part/microshift/cs-g104-11-48t',
    ]);

    const swordBundleCompat = evaluateBundleCompatibility(swordBundleParts, undefined);
    expect(swordBundleCompat.status).toBe('compatible');
    expect(swordBundleCompat.checkedParts).toBe(4);
    expect(swordBundleCompat.unknownParts).toBe(0);
    expect(swordBundleCompat.mismatches).toEqual([]);
    expect(swordBundleCompat.warnings).toEqual([]);

    // Valid BSA-68 gravel build with Sword 1x10 bundle, Shimano SM-BBR60 24mm road BB, Ritchey drop bar,
    // and Zipp 303 S HG-11 wheelset (emits expected 1.85mm freehub spacer warning for HG cassette)
    const swordOnStigmata = evaluateBuildCompatibility(
      [
        ...swordBundleParts,
        getPart('openbikespec.org/part/shimano/sm-bbr60-bsa'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-hg-11'),
      ],
      {
        frame: stigmataM,
        stockFork: stigmataM.stockForkId ? getPart(stigmataM.stockForkId) : undefined,
      },
    );
    expect(swordOnStigmata.status).toBe('compatible');
    expect(swordOnStigmata.mismatches).toEqual([]);
    expect(swordOnStigmata.unknownParts).toBe(0);
    expect(swordOnStigmata.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);

    // Valid PF41-86.5 gravel build with Sword 1x10 bundle and Shimano SM-BB72-41B 24mm road BB
    const swordOnGrizl = evaluateBuildCompatibility(
      [
        ...swordBundleParts,
        getPart('openbikespec.org/part/shimano/sm-bb72-41b'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm'),
      ],
      {
        frame: grizlM,
        stockFork: grizlM.stockForkId ? getPart(grizlM.stockForkId) : undefined,
      },
    );
    expect(swordOnGrizl.status).toBe('compatible');
    expect(swordOnGrizl.mismatches).toEqual([]);
    expect(swordOnGrizl.warnings).toEqual([]);
    expect(swordOnGrizl.unknownParts).toBe(0);

    // Valid microSHIFT Sword <-> ADVENT X 10-speed pull-ratio cross-compatibility in both directions
    const swordLeversWithAdventXRd = evaluateBundleCompatibility(
      [swordLevers, getPart('openbikespec.org/part/microshift/rd-m6205am'), swordCassette],
      undefined,
    );
    expect(swordLeversWithAdventXRd.status).toBe('compatible');
    expect(swordLeversWithAdventXRd.mismatches).toEqual([]);

    const adventXShifterWithSwordRd = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/microshift/sl-m9605-r'), swordRd, swordCassette],
      undefined,
    );
    expect(adventXShifterWithSwordRd.status).toBe('compatible');
    expect(adventXShifterWithSwordRd.mismatches).toEqual([]);

    // Invalid: Sword 24mm road crankset rejects MTB HTII BB, DUB BB, and BSA-73 MTB frame shell
    const swordCrankOnMtbBb = evaluateBundleCompatibility(
      [swordCrank, getPart('openbikespec.org/part/shimano/bb-mt801')],
      undefined,
    );
    expect(swordCrankOnMtbBb.status).toBe('mismatch');
    expect(swordCrankOnMtbBb.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(
      true,
    );

    const swordCrankOnDubBb = evaluateBundleCompatibility(
      [swordCrank, getPart('openbikespec.org/part/sram/bb-dub-bsa-a1')],
      undefined,
    );
    expect(swordCrankOnDubBb.status).toBe('mismatch');
    expect(swordCrankOnDubBb.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(
      true,
    );

    const swordCrankOnBsa73Frame = evaluateBuildCompatibility([swordCrank], {
      frame: yetiSb140Lg,
    });
    expect(swordCrankOnBsa73Frame.status).toBe('mismatch');
    expect(
      swordCrankOnBsa73Frame.mismatches.some(
        (m) => m.comparison.key === 'crank_spindle::shell_width',
      ),
    ).toBe(true);

    // Invalid: Sword short-pull drop-bar levers reject hydraulic caliper, 22.2mm flat bar, and Shimano RD
    const swordLeverMismatches = evaluateBundleCompatibility(
      [
        swordLevers,
        getPart('openbikespec.org/part/shimano/br-rx820-f'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/shimano/rd-rx822-gs'),
      ],
      undefined,
    );
    expect(swordLeverMismatches.status).toBe('mismatch');
    expect(
      swordLeverMismatches.mismatches.some((m) => m.comparison.role === 'brake_actuation'),
    ).toBe(true);
    expect(
      swordLeverMismatches.mismatches.some((m) => m.comparison.role === 'control_clamp'),
    ).toBe(true);
    expect(
      swordLeverMismatches.mismatches.some((m) => m.comparison.key === 'shift_actuation::rear'),
    ).toBe(true);

    // Invalid: Sword 10-speed RD rejects 12-speed HG+ chain and 2x wrap overload (54T > 37T)
    const swordRdChainMismatch = evaluateBundleCompatibility(
      [swordRd, getPart('openbikespec.org/part/shimano/cn-m8100')],
      undefined,
    );
    expect(swordRdChainMismatch.status).toBe('mismatch');
    expect(swordRdChainMismatch.mismatches.some((m) => m.comparison.role === 'chain_profile')).toBe(
      true,
    );

    const swordRdWrapOverload = evaluateBundleCompatibility(
      [
        swordRd,
        swordCassette,
        {
          name: 'Hypothetical 10s 46-30T 2x Crankset',
          type: 'crankset',
          crankset: { armLengthMm: 170, chainrings: [46, 30], chainlineMm: 47 },
          interfaces: [{ role: 'chain_profile', spec: 'standard_10' }],
        },
      ],
      undefined,
    );
    expect(swordRdWrapOverload.status).toBe('mismatch');
    expect(
      swordRdWrapOverload.mismatches.some((m) => m.comparison.key === 'drivetrain::wrap_capacity'),
    ).toBe(true);

    // RD-G7005M minLowCogTeeth (42T) emits conservative warning against smaller cassettes
    const swordRdSmallLowCog = evaluateBundleCompatibility(
      [
        swordRd,
        {
          name: 'Hypothetical 10s 11-36T Cassette',
          type: 'cassette',
          cassette: { speeds: 10, minTeeth: 11, maxTeeth: 36 },
          interfaces: [
            { role: 'freehub', spec: 'HG' },
            { role: 'chain_profile', spec: 'standard_10' },
          ],
        },
      ],
      undefined,
    );
    expect(swordRdSmallLowCog.status).toBe('compatible');
    expect(swordRdSmallLowCog.mismatches).toEqual([]);
    expect(swordRdSmallLowCog.warnings.map((w) => w.code)).toContain('DRIVETRAIN_MIN_LOW_COG');

    // Schwalbe Trail Pro gravity/trail MTB tires (diagonal & radial): Magic Mary 29x2.40,
    // Magic Mary Radial 29x2.50, Albert Radial 29x2.50 & 27.5x2.50, and Nobby Nic 29x2.40
    const magicMaryDiag = getPart('openbikespec.org/part/schwalbe/magic-mary-trail-pro-29x2-40');
    const magicMaryRadial = getPart(
      'openbikespec.org/part/schwalbe/magic-mary-radial-trail-pro-29x2-50',
    );
    const albertRadial29 = getPart(
      'openbikespec.org/part/schwalbe/albert-radial-trail-pro-29x2-50',
    );
    const albertRadial275 = getPart(
      'openbikespec.org/part/schwalbe/albert-radial-trail-pro-27-5x2-50',
    );
    const nobbyNicTrailPro = getPart('openbikespec.org/part/schwalbe/nobby-nic-trail-pro-29x2-40');

    expect(magicMaryDiag.weightGrams).toBe(1155);
    expect(magicMaryDiag.tire).toEqual({
      bsdMm: 622,
      widthMm: 62,
      tubelessReady: true,
      hooklessCompatible: true,
    });
    expect(magicMaryRadial.weightGrams).toBe(1190);
    expect(magicMaryRadial.tire).toEqual({
      bsdMm: 622,
      widthMm: 63,
      tubelessReady: true,
      hooklessCompatible: true,
    });
    expect(albertRadial29.weightGrams).toBe(1170);
    expect(albertRadial29.tire).toEqual({
      bsdMm: 622,
      widthMm: 63,
      tubelessReady: true,
      hooklessCompatible: true,
    });
    expect(albertRadial275.weightGrams).toBe(1100);
    expect(albertRadial275.tire).toEqual({
      bsdMm: 584,
      widthMm: 63,
      tubelessReady: true,
      hooklessCompatible: true,
    });
    expect(nobbyNicTrailPro.weightGrams).toBe(955);
    expect(nobbyNicTrailPro.tire).toEqual({
      bsdMm: 622,
      widthMm: 62,
      tubelessReady: true,
      hooklessCompatible: true,
    });

    // Valid 29er hookless radial enduro/trail build on Yeti SB140 29
    const schwalbeRadialSb140Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/berd/hawk30-talon-29-boost-xd'),
        magicMaryRadial,
        albertRadial29,
      ],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(schwalbeRadialSb140Build.status).toBe('compatible');
    expect(schwalbeRadialSb140Build.mismatches).toEqual([]);
    expect(schwalbeRadialSb140Build.warnings).toEqual([]);
    expect(schwalbeRadialSb140Build.unknownParts).toBe(0);

    // Valid 29er hooked diagonal trail build on Yeti SB140 29 with DT Swiss EX 1700 Classic 30
    const schwalbeDiagSb140Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        ex170029Xd,
        magicMaryDiag,
        nobbyNicTrailPro,
      ],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(schwalbeDiagSb140Build.status).toBe('compatible');
    expect(schwalbeDiagSb140Build.mismatches).toEqual([]);
    expect(schwalbeDiagSb140Build.warnings).toEqual([]);
    expect(schwalbeDiagSb140Build.unknownParts).toBe(0);

    // Valid 27.5" build on Santa Cruz 5010 CC v4 with Albert Radial 27.5x2.50"
    const schwalbe5010Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-27-5-150mm-37mm'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd'),
        albertRadial275,
      ],
      { frame: sc5010, stockShock: sc5010Shock },
    );
    expect(schwalbe5010Build.status).toBe('compatible');
    expect(schwalbe5010Build.mismatches).toEqual([]);
    expect(schwalbe5010Build.warnings).toEqual([]);
    expect(schwalbe5010Build.unknownParts).toBe(0);

    // Invalid: 62mm and 63mm 29er Schwalbe MTB tires fail S-Works Crux (47mm), Zipp 303 XPLR S
    // hookless gravel wheelset (61mm max tire width), and 27.5" EX 1700 wheelset BSD (584mm)
    for (const schwalbe29Tire of [
      magicMaryDiag,
      magicMaryRadial,
      albertRadial29,
      nobbyNicTrailPro,
    ]) {
      const tireOnCrux = evaluateBuildCompatibility([schwalbe29Tire], {
        frame: crux56,
        stockFork: cruxStockFork,
      });
      expect(tireOnCrux.status).toBe('mismatch');
      expect(tireOnCrux.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

      const tireOn303Xplr = evaluateBundleCompatibility(
        [getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr'), schwalbe29Tire],
        undefined,
      );
      expect(tireOn303Xplr.status).toBe('mismatch');
      expect(
        tireOn303Xplr.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
      ).toBe(true);

      const tire29On275Wheel = evaluateBundleCompatibility(
        [
          getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd'),
          schwalbe29Tire,
        ],
        undefined,
      );
      expect(tire29On275Wheel.status).toBe('mismatch');
      expect(tire29On275Wheel.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);
    }

    // Invalid / warning: 63mm Magic Mary Radial exceeds 60mm SID SL XC fork clearance (warns
    // unpositioned against 76.2mm Hayduke rear; hard-mismatches when positioned front)
    const radialOnSidUnpositioned = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-sids-ult3-d1-29-110mm-44mm'),
        magicMaryRadial,
      ],
      { frame: getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg') },
    );
    expect(radialOnSidUnpositioned.status).toBe('compatible');
    expect(radialOnSidUnpositioned.warnings.map((w) => w.code)).toEqual([
      'TIRE_POSITION_CLEARANCE',
    ]);

    // Invalid / warning: 27.5" Albert Radial (584mm) fails 29" wheelset BSD and warns on 29"-only SB140
    const albert275On29Wheel = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/berd/hawk30-talon-29-boost-xd'), albertRadial275],
      undefined,
    );
    expect(albert275On29Wheel.status).toBe('mismatch');
    expect(albert275On29Wheel.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    const albert275OnSb140 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'), albertRadial275],
      { frame: sb140Md, stockShock: sb140StockShock },
    );
    expect(albert275OnSb140.status).toBe('compatible');
    expect(albert275OnSb140.mismatches).toEqual([]);
    expect(albert275OnSb140.warnings.map((w) => w.code)).toEqual(['UNDECLARED_WHEEL_SIZE']);

    // Chris King DropSet 2/3 headsets and ThreadFit 24 / T47 24i / T47 30i bottom brackets
    const ckDropSet2 = getPart('openbikespec.org/part/chris-king/dropset-2');
    const ckDropSet3 = getPart('openbikespec.org/part/chris-king/dropset-3');
    const ckThreadFit24 = getPart('openbikespec.org/part/chris-king/threadfit-24');
    const ckT4724i = getPart('openbikespec.org/part/chris-king/threadfit-t47-24i');
    const ckT4730i = getPart('openbikespec.org/part/chris-king/threadfit-t47-30i');

    for (const ckPart of [ckDropSet2, ckDropSet3, ckThreadFit24, ckT4724i, ckT4730i]) {
      expect(ckPart.provenance?.originCountries).toEqual(['US']);
      expect(ckPart.weightGrams).toBeNull();
    }

    // Valid: DropSet 2 (IS42/IS52) on Neuhaus Hummingbird Core (M) + Pike Ultimate
    const ckHummingbirdBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm'),
        ckDropSet2,
        ckThreadFit24,
        getPart('openbikespec.org/part/shimano/fc-m8100-1-32t-170mm'),
      ],
      { frame: hummingbirdM },
    );
    expect(ckHummingbirdBuild.status).toBe('compatible');
    expect(ckHummingbirdBuild.mismatches).toEqual([]);
    expect(ckHummingbirdBuild.warnings).toEqual([]);
    expect(ckHummingbirdBuild.unknownParts).toBe(0);

    // Valid: DropSet 3 (IS41/IS52 36 deg) + ThreadFit 24 on Santa Cruz Stigmata CC v4 (BSA-68) with GRX 24mm
    const ckStigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const ckStigmataFork = ckStigmataM.stockForkId ? getPart(ckStigmataM.stockForkId) : undefined;
    const ckStigmataBuild = evaluateBuildCompatibility(
      [
        ckDropSet3,
        ckThreadFit24,
        getPart('openbikespec.org/part/shimano/fc-rx820-1-40t-170mm'),
      ],
      { frame: ckStigmataM, stockFork: ckStigmataFork },
    );
    expect(ckStigmataBuild.status).toBe('compatible');
    expect(ckStigmataBuild.mismatches).toEqual([]);
    expect(ckStigmataBuild.warnings).toEqual([]);
    expect(ckStigmataBuild.unknownParts).toBe(0);

    // Valid: DropSet 3 on Cervelo Caledonia Gen 2 (IS41/IS52)
    const ckCaledoniaHeadset = evaluateBuildCompatibility([ckDropSet3], {
      frame: caledonia54,
      stockFork: caledoniaFork,
    });
    expect(ckCaledoniaHeadset.status).toBe('compatible');
    expect(ckCaledoniaHeadset.mismatches).toEqual([]);

    // Invalid headsets: DropSet 2 rejects IS41/IS52 (Stigmata), IS42/IS49.5 (Crux), and ZS44/EC44 (Midnight Special);
    // DropSet 3 rejects IS42/IS52 (Hummingbird)
    const dropSet2OnStigmata = evaluateBuildCompatibility([ckDropSet2], {
      frame: ckStigmataM,
      stockFork: ckStigmataFork,
    });
    expect(dropSet2OnStigmata.status).toBe('mismatch');
    expect(dropSet2OnStigmata.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(
      true,
    );

    const dropSet2OnCrux = evaluateBuildCompatibility([ckDropSet2], {
      frame: crux56,
      stockFork: cruxStockFork,
    });
    expect(dropSet2OnCrux.status).toBe('mismatch');
    expect(dropSet2OnCrux.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(true);

    const dropSet2OnMidnight = evaluateBuildCompatibility([ckDropSet2], {
      frame: midnightSpecial,
      stockFork: midnightFork,
    });
    expect(dropSet2OnMidnight.status).toBe('mismatch');
    expect(dropSet2OnMidnight.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    const dropSet3OnHummingbird = evaluateBuildCompatibility([ckDropSet3], {
      frame: hummingbirdM,
    });
    expect(dropSet3OnHummingbird.status).toBe('mismatch');
    expect(
      dropSet3OnHummingbird.mismatches.some((m) => m.comparison.key === 'headset::upper'),
    ).toBe(true);

    // Invalid ThreadFit 24 pairings: road 24mm crank on BSA-73 frame, DUB crank, and T47-85.5 frame
    const ckThreadFit24RoadOn73 = evaluateBuildCompatibility(
      [ckThreadFit24, getPart('openbikespec.org/part/shimano/fc-rx820-1-40t-170mm')],
      { frame: sc5010, stockShock: sc5010Shock },
    );
    expect(ckThreadFit24RoadOn73.status).toBe('mismatch');
    expect(
      ckThreadFit24RoadOn73.mismatches.some(
        (m) => m.comparison.key === 'crank_spindle::shell_width',
      ),
    ).toBe(true);

    const ckThreadFit24WithDub = evaluateBuildCompatibility(
      [ckThreadFit24, getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: ckStigmataM, stockFork: ckStigmataFork },
    );
    expect(ckThreadFit24WithDub.status).toBe('mismatch');
    expect(ckThreadFit24WithDub.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(
      true,
    );

    const ckThreadFit24OnT47 = evaluateBuildCompatibility([ckThreadFit24], {
      frame: checkpointMl,
      stockFork: checkpointFork,
    });
    expect(ckThreadFit24OnT47.status).toBe('mismatch');
    expect(ckThreadFit24OnT47.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(
      true,
    );

    // Valid: ThreadFit T47 24i and T47 30i on Trek Domane SL Gen 4 & Checkpoint SL Gen 3 (T47-85.5)
    const ckDomane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const ckDomaneFork = ckDomane56.stockForkId ? getPart(ckDomane56.stockForkId) : undefined;
    const ckDomaneShimano = evaluateBuildCompatibility(
      [ckT4724i, getPart('openbikespec.org/part/shimano/fc-r8100-50-34t-170mm')],
      { frame: ckDomane56, stockFork: ckDomaneFork },
    );
    expect(ckDomaneShimano.status).toBe('compatible');
    expect(ckDomaneShimano.mismatches).toEqual([]);
    expect(ckDomaneShimano.warnings).toEqual([]);

    const ckDomaneSram = evaluateBuildCompatibility(
      [ckT4730i, getPart('openbikespec.org/part/sram/fc-frc-e1-48-35t-170mm')],
      { frame: ckDomane56, stockFork: ckDomaneFork },
    );
    expect(ckDomaneSram.status).toBe('compatible');
    expect(ckDomaneSram.mismatches).toEqual([]);
    expect(ckDomaneSram.warnings).toEqual([]);

    const ckCheckpointGrx = evaluateBuildCompatibility(
      [ckT4724i, getPart('openbikespec.org/part/shimano/fc-rx820-1-40t-170mm')],
      { frame: checkpointMl, stockFork: checkpointFork },
    );
    expect(ckCheckpointGrx.status).toBe('compatible');
    expect(ckCheckpointGrx.mismatches).toEqual([]);
    expect(ckCheckpointGrx.warnings).toEqual([]);

    const ckCheckpointApexWide = evaluateBuildCompatibility(
      [ckT4730i, getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: checkpointMl, stockFork: checkpointFork },
    );
    expect(ckCheckpointApexWide.status).toBe('compatible');
    expect(ckCheckpointApexWide.mismatches).toEqual([]);
    expect(ckCheckpointApexWide.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);

    // Invalid T47 24i & 30i pairings: T47A-79 shell, BSA-68 shell, cross-spindle, MTB cranks, and T47-73 DUB
    for (const ckT47Bb of [ckT4724i, ckT4730i]) {
      const onCaledoniaT47a = evaluateBuildCompatibility([ckT47Bb], {
        frame: caledonia54,
        stockFork: caledoniaFork,
      });
      expect(onCaledoniaT47a.status).toBe('mismatch');
      expect(onCaledoniaT47a.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(
        true,
      );

      const onBsa68 = evaluateBuildCompatibility([ckT47Bb], {
        frame: ckStigmataM,
        stockFork: ckStigmataFork,
      });
      expect(onBsa68.status).toBe('mismatch');
      expect(onBsa68.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);
    }

    const ckT4724iWithMtb = evaluateBundleCompatibility(
      [ckT4724i, getPart('openbikespec.org/part/shimano/fc-m8100-1-32t-170mm')],
      undefined,
    );
    expect(ckT4724iWithMtb.status).toBe('mismatch');
    expect(ckT4724iWithMtb.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(true);

    const ckT4724iWithDub = evaluateBundleCompatibility(
      [ckT4724i, getPart('openbikespec.org/part/sram/fc-frc-e1-48-35t-170mm')],
      undefined,
    );
    expect(ckT4724iWithDub.status).toBe('mismatch');
    expect(ckT4724iWithDub.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(true);

    const ckT4730iWithHtii = evaluateBundleCompatibility(
      [ckT4730i, getPart('openbikespec.org/part/shimano/fc-r8100-50-34t-170mm')],
      undefined,
    );
    expect(ckT4730iWithHtii.status).toBe('mismatch');
    expect(ckT4730iWithHtii.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(
      true,
    );

    const ckT4730iWithMtbDub = evaluateBundleCompatibility(
      [ckT4730i, getPart('openbikespec.org/part/sram/fc-gx-1-c1-32t-170mm')],
      undefined,
    );
    expect(ckT4730iWithMtbDub.status).toBe('mismatch');
    expect(ckT4730iWithMtbDub.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(
      true,
    );

    const ckT4730iOnSyntheticT4773 = evaluateBundleCompatibility(
      [ckT4730i, getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      [{ role: 'bottom_bracket', spec: 'T47-73' }],
    );
    expect(ckT4730iOnSyntheticT4773.status).toBe('mismatch');
    expect(
      ckT4730iOnSyntheticT4773.mismatches.some((m) => m.comparison.role === 'bottom_bracket'),
    ).toBe(true);

    // RockShox SIDLuxe Ultimate 3P (190x45) and Vivid Ultimate D1 (230x60, 230x65, 205x60-trunnion)
    const sidluxe190x45 = getPart('openbikespec.org/part/rockshox/rs-sidl-ult3-a2-190x45');
    const vivid230x60 = getPart('openbikespec.org/part/rockshox/rs-vivd-ult-d1-230x60');
    const vivid230x65 = getPart('openbikespec.org/part/rockshox/rs-vivd-ult-d1-230x65');
    const vivid205x60Trunnion = getPart(
      'openbikespec.org/part/rockshox/rs-vivd-ult-d1-205x60-trunnion',
    );
    expect(sidluxe190x45.weightGrams).toBe(247);
    expect(vivid230x60.weightGrams).toBeNull();
    expect(vivid230x65.weightGrams).toBeNull();
    expect(vivid205x60Trunnion.weightGrams).toBeNull();

    // Valid: SIDLuxe Ultimate 3P 190x45 on Transition Spur V2 and Santa Cruz Tallboy CC v5
    const sidluxeOnSpur = evaluateBuildCompatibility(
      [
        sidluxe190x45,
        getPart('openbikespec.org/part/rockshox/fs-sid-ult3-d1-29-120mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
      ],
      { frame: spurLgLow },
    );
    expect(sidluxeOnSpur.status).toBe('compatible');
    expect(sidluxeOnSpur.mismatches).toEqual([]);
    expect(sidluxeOnSpur.warnings).toEqual([]);
    expect(sidluxeOnSpur.unknownParts).toBe(0);

    const sidluxeOnTallboy = evaluateBuildCompatibility([sidluxe190x45], { frame: tallboy });
    expect(sidluxeOnTallboy.status).toBe('compatible');
    expect(sidluxeOnTallboy.mismatches).toEqual([]);
    expect(sidluxeOnTallboy.warnings).toEqual([]);
    expect(sidluxeOnTallboy.unknownParts).toBe(0);

    // Valid & trunnion-guard checks for Vivid Ultimate D1 against enduro shock specs
    for (const [shock, expectedSpec] of [
      [vivid230x60, '230x60'],
      [vivid230x65, '230x65'],
      [vivid205x60Trunnion, '205x60-trunnion'],
    ] as const) {
      const matched = evaluateBundleCompatibility([shock], [
        { role: 'rear_shock', spec: expectedSpec },
      ]);
      expect(matched.status).toBe('compatible');
      expect(matched.mismatches).toEqual([]);
      expect(matched.warnings).toEqual([]);
    }

    const vividTrunnionOnStandardEyelet = evaluateBundleCompatibility([vivid205x60Trunnion], [
      { role: 'rear_shock', spec: '205x60' },
    ]);
    expect(vividTrunnionOnStandardEyelet.status).toBe('mismatch');
    expect(
      vividTrunnionOnStandardEyelet.mismatches.some((m) => m.comparison.role === 'rear_shock'),
    ).toBe(true);

    // Invalid: Vivid sizes rejected on 190x45 (Spur V2), 210x55 (SB140), and 185x55-trunnion (Switchblade)
    for (const shock of [vivid230x60, vivid230x65, vivid205x60Trunnion]) {
      for (const frame of [spurLgLow, sb140Md, switchbladeMdLow]) {
        const res = evaluateBuildCompatibility([shock], { frame });
        expect(res.status).toBe('mismatch');
        expect(res.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);
      }
    }

    // Invalid: SIDLuxe 190x45 rejected on 210x55 (SB140) and 185x55-trunnion (Switchblade)
    for (const frame of [sb140Md, switchbladeMdLow]) {
      const res = evaluateBuildCompatibility([sidluxe190x45], { frame });
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);
    }

    // Hardtail frame without rear_shock interface evaluates shock as unknown rather than compatible
    const sidluxeOnHardtail = evaluateBuildCompatibility([sidluxe190x45], { frame: hummingbirdM });
    expect(sidluxeOnHardtail.status).toBe('unknown');
    expect(sidluxeOnHardtail.unknownParts).toBe(1);
    expect(sidluxeOnHardtail.mismatches).toEqual([]);

    // Pirelli Cinturato Gravel M/H High Performance Line & P ZERO Race TLR / RS tires
    const pirelliGravelH40 = getPart(
      'openbikespec.org/part/pirelli/cinturato-gravel-h-high-performance-700x40c',
    );
    const pirelliGravelM40 = getPart(
      'openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x40c',
    );
    const pirelliGravelM45 = getPart(
      'openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x45c',
    );
    const pirelliPZero28 = getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-700x28c');
    const pirelliPZero30 = getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-700x30c');
    const pirelliPZeroRs28 = getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-rs-700x28c');
    const pirelliPZeroRs30 = getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-rs-700x30c');

    for (const [tire, expectedWeight] of [
      [pirelliGravelH40, 500],
      [pirelliGravelM40, 520],
      [pirelliGravelM45, 570],
      [pirelliPZero28, 315],
      [pirelliPZero30, 335],
      [pirelliPZeroRs28, 290],
      [pirelliPZeroRs30, 310],
    ] as const) {
      expect(tire.weightGrams).toBe(expectedWeight);
      expect(tire.provenance?.originCountries).toEqual(['IT']);
      expect(tire.tire?.hooklessCompatible).toBe(true);
      expect(tire.tire?.maxHooklessPressureBar).toBeUndefined();
    }

    // Valid road builds: P ZERO Race TLR & RS 28c/30c on Cervelo Caledonia Gen 2 + hookless Zipp 303 S
    for (const roadTire of [pirelliPZero28, pirelliPZero30, pirelliPZeroRs28, pirelliPZeroRs30]) {
      const roadBuild = evaluateBuildCompatibility(
        [getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'), roadTire],
        { frame: caledonia54, stockFork: caledoniaFork },
      );
      expect(roadBuild.status).toBe('compatible');
      expect(roadBuild.mismatches).toEqual([]);
      expect(roadBuild.warnings).toEqual([]);
      expect(roadBuild.unknownParts).toBe(0);
    }

    // Valid gravel builds: Cinturato Gravel H/M 40c & 45c on Santa Cruz Stigmata 4 + hookless Zipp 303 XPLR S
    for (const gravelTire of [pirelliGravelH40, pirelliGravelM40, pirelliGravelM45]) {
      const gravelBuild = evaluateBuildCompatibility(
        [getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr'), gravelTire],
        { frame: ckStigmataM, stockFork: ckStigmataFork },
      );
      expect(gravelBuild.status).toBe('compatible');
      expect(gravelBuild.mismatches).toEqual([]);
      expect(gravelBuild.warnings).toEqual([]);
      expect(gravelBuild.unknownParts).toBe(0);
    }

    // Invalid: road 28c/30c tires rejected on wide 32mm-internal hookless Zipp 303 XPLR S (40-61mm)
    for (const roadTire of [pirelliPZero28, pirelliPZeroRs30]) {
      const narrowOnXplr = evaluateBundleCompatibility(
        [getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr'), roadTire],
        undefined,
      );
      expect(narrowOnXplr.status).toBe('mismatch');
      expect(narrowOnXplr.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
        true,
      );
    }

    // Invalid: Cinturato Gravel M 700x45c exceeds Surly Midnight Special (42mm rear 700c) and Caledonia (34mm)
    const pirelli45OnMidnight = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'), pirelliGravelM45],
      { frame: midnightSpecial, stockFork: midnightFork },
    );
    expect(pirelli45OnMidnight.status).toBe('mismatch');
    expect(pirelli45OnMidnight.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    const pirelli45OnCaledonia = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'), pirelliGravelM45],
      { frame: caledonia54, stockFork: caledoniaFork },
    );
    expect(pirelli45OnCaledonia.status).toBe('mismatch');
    expect(pirelli45OnCaledonia.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    // Invalid: 700c Cinturato Gravel M rejected on 650b wheelset
    const pirelli700On650b = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-hg-11'), pirelliGravelM40],
      undefined,
    );
    expect(pirelli700On650b.status).toBe('mismatch');
    expect(pirelli700On650b.mismatches.some((m) => m.comparison.key === 'wheel_bsd')).toBe(true);

    // Ibis Ripmo V3 (SM-XL) frames and stock FOX FLOAT X2 Factory (230x60mm) rear shock
    const ripmoFloatX2 = getPart('openbikespec.org/part/fox/float-x2-factory-230x60');
    expect(ripmoFloatX2.weightGrams).toBeNull();
    expect(ripmoFloatX2.provenance?.originCountries).toEqual([]);

    const ripmoSizes = [
      ['openbikespec.org/frame/ibis/ripmo/v3/sm', 300],
      ['openbikespec.org/frame/ibis/ripmo/v3/md', 310],
      ['openbikespec.org/frame/ibis/ripmo/v3/xm', 310],
      ['openbikespec.org/frame/ibis/ripmo/v3/lg', 320],
      ['openbikespec.org/frame/ibis/ripmo/v3/xl', 385],
    ] as const;

    for (const [frameId, expectedMaxInsertion] of ripmoSizes) {
      const ripmoFrame = getFrame(frameId);
      expect(ripmoFrame.stockShockId).toBe(ripmoFloatX2.id);
      const seatpostIface = ripmoFrame.interfaces?.find((i) => i.role === 'seatpost');
      expect(seatpostIface?.spec).toBe('34.9');
      expect(seatpostIface?.params?.maxInsertionMm).toBe(expectedMaxInsertion);
    }

    const ripmoXm = getFrame('openbikespec.org/frame/ibis/ripmo/v3/xm');
    const ripmoSm = getFrame('openbikespec.org/frame/ibis/ripmo/v3/sm');
    const ripmoLg = getFrame('openbikespec.org/frame/ibis/ripmo/v3/lg');

    // Valid full 29er all-mountain build on Ibis Ripmo V3 XM with stock FOX FLOAT X2 Factory 230x60 shock
    const ripmoFull29Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/assegai-29x2-50-wt-3c-maxxterra-exo-plus-tr'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-29x2-40-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: ripmoXm, stockShock: ripmoFloatX2 },
    );
    expect(ripmoFull29Build.status).toBe('compatible');
    expect(ripmoFull29Build.mismatches).toEqual([]);
    expect(ripmoFull29Build.warnings).toEqual([]);
    expect(ripmoFull29Build.unknownParts).toBe(0);

    // Valid aftermarket 230x60 shock swap (RockShox Vivid Ultimate D1) on Ripmo V3 LG
    const ripmoWithVivid230x60 = evaluateBuildCompatibility([vivid230x60], { frame: ripmoLg });
    expect(ripmoWithVivid230x60.status).toBe('compatible');
    expect(ripmoWithVivid230x60.mismatches).toEqual([]);
    expect(ripmoWithVivid230x60.warnings).toEqual([]);
    expect(ripmoWithVivid230x60.unknownParts).toBe(0);

    // Valid MX 27.5" rear tire clearance on Ripmo V3 SM (584 BSD, 63.5mm max)
    const ripmoMxRearTire = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr'),
      ],
      { frame: ripmoSm, stockShock: ripmoFloatX2 },
    );
    expect(ripmoMxRearTire.status).toBe('compatible');
    expect(ripmoMxRearTire.mismatches).toEqual([]);

    // Invalid: wrong shock eye-to-eye / stroke / trunnion rejected on Ripmo V3
    for (const wrongShock of [
      vivid230x65,
      vivid205x60Trunnion,
      getPart('openbikespec.org/part/fox/float-x-factory-210x55'),
    ]) {
      const res = evaluateBuildCompatibility([wrongShock], { frame: ripmoXm });
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);
    }

    // Invalid: FOX FLOAT X2 Factory 230x60 rejected on 210x55 (SB140) and 185x55-trunnion (Switchblade)
    for (const otherFrame of [sb140Md, switchbladeMdLow]) {
      const res = evaluateBuildCompatibility([ripmoFloatX2], { frame: otherFrame });
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);
    }

    // Invalid: 31.6mm dropper rejected on 34.9mm Ripmo V3 seat tube
    const ripmoWrongSeatpost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm')],
      { frame: ripmoXm },
    );
    expect(ripmoWrongSeatpost.status).toBe('mismatch');
    expect(ripmoWrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // Tire clearance: 29x2.60" tire (66mm) exceeds Ripmo V3 2.5" (63.5mm) rear clearance
    const ripmoWideTireBare = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr')],
      { frame: ripmoXm, stockShock: ripmoFloatX2 },
    );
    expect(ripmoWideTireBare.status).toBe('mismatch');
    expect(ripmoWideTireBare.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    const ripmoWideTireWithFork = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
      ],
      { frame: ripmoXm, stockShock: ripmoFloatX2 },
    );
    expect(ripmoWideTireWithFork.status).toBe('compatible');
    expect(ripmoWideTireWithFork.warnings.map((w) => w.code)).toContain('TIRE_POSITION_CLEARANCE');

    // Invalid: 160mm rotor rejected on 180mm native rear post mount
    const ripmoSmallRotor = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock')],
      { frame: ripmoXm },
    );
    expect(ripmoSmallRotor.status).toBe('mismatch');
    expect(ripmoSmallRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit')).toBe(
      true,
    );

    // Invalid: IS41/IS52 headset, PF41-92 BB, 40T chainring, and front derailleur rejected on Ripmo V3
    const ripmoWrongHeadset = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-is41-is52-40')],
      { frame: ripmoXm },
    );
    expect(ripmoWrongHeadset.status).toBe('mismatch');
    expect(ripmoWrongHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    const ripmoWrongBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92')],
      { frame: ripmoXm },
    );
    expect(ripmoWrongBb.status).toBe('mismatch');
    expect(ripmoWrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const ripmoBigRing = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: ripmoXm },
    );
    expect(ripmoBigRing.status).toBe('mismatch');
    expect(
      ripmoBigRing.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    const ripmoWithFd = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/fd-rx820')],
      { frame: ripmoXm },
    );
    expect(ripmoWithFd.status).toBe('mismatch');
    expect(ripmoWithFd.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur')).toBe(
      true,
    );

    // DT Swiss G 1800 SPLINE/CLASSIC 20, GRC 1400 DICUT 30, and ERC 1400 DICUT 45 wheelsets
    const g1800SplineHg11 = getPart(
      'openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-hg-11',
    );
    const g1800SplineXdr = getPart(
      'openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr',
    );
    const g1800SplineMs = getPart(
      'openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-micro-spline',
    );
    const g1800ClassicHg11 = getPart(
      'openbikespec.org/part/dt-swiss/g-1800-classic-20-700c-centerlock-hg-11',
    );
    const g1800ClassicXdr = getPart(
      'openbikespec.org/part/dt-swiss/g-1800-classic-20-700c-centerlock-xdr',
    );
    const grc1400Hg11 = getPart(
      'openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-hg-11',
    );
    const grc1400Xdr = getPart(
      'openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-xdr',
    );
    const grc1400Ms = getPart(
      'openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-micro-spline',
    );
    const erc1400Hg11 = getPart(
      'openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-hg-11',
    );
    const erc1400Xdr = getPart(
      'openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-xdr',
    );

    expect(g1800SplineHg11.weightGrams).toBe(1704);
    expect(g1800SplineXdr.weightGrams).toBe(1681);
    expect(g1800SplineMs.weightGrams).toBe(1691);
    expect(g1800ClassicHg11.weightGrams).toBe(1880);
    expect(g1800ClassicXdr.weightGrams).toBe(1858);
    expect(g1800ClassicHg11.maxSystemWeightKg).toBe(150);
    expect(g1800ClassicXdr.maxSystemWeightKg).toBe(150);
    expect(grc1400Hg11.weightGrams).toBe(1431);
    expect(grc1400Xdr.weightGrams).toBeNull();
    expect(grc1400Ms.weightGrams).toBe(1430);
    expect(erc1400Hg11.weightGrams).toBe(1528);
    expect(erc1400Xdr.weightGrams).toBeNull();
    expect(erc1400Hg11.maxSystemWeightKg).toBe(120);

    for (const dtWheel of [
      g1800SplineHg11,
      g1800SplineXdr,
      g1800SplineMs,
      g1800ClassicHg11,
      g1800ClassicXdr,
      grc1400Hg11,
      grc1400Xdr,
      grc1400Ms,
      erc1400Hg11,
      erc1400Xdr,
    ]) {
      expect(dtWheel.provenance?.originCountries).toEqual([]);
      const bsdIfaces = (dtWheel.interfaces ?? []).filter((i) => i.role === 'wheel_bsd');
      expect(bsdIfaces).toHaveLength(2);
      for (const iface of bsdIfaces) {
        expect(iface.spec).toBe('622');
        expect(iface.params?.hookless).toBe(false);
      }
    }

    // Valid: Specialized Crux 56 + GRX RX822 1x12 (10-45T Micro Spline) + GRC 1400 DICUT 30 MS + 700x45c
    const cruxGrc1400MsBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx822-1x12-10-45t'),
        grc1400Ms,
        pirelliGravelM45,
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(cruxGrc1400MsBuild.status).toBe('compatible');
    expect(cruxGrc1400MsBuild.mismatches).toEqual([]);
    expect(cruxGrc1400MsBuild.warnings).toEqual([]);
    expect(cruxGrc1400MsBuild.unknownParts).toBe(0);

    // Valid: Specialized Crux 56 + Force XPLR 1x13 + G 1800 SPLINE 20 XDR + G-One Overland Pro 700x45c
    const cruxG1800XdrBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t'),
        g1800SplineXdr,
        getPart('openbikespec.org/part/schwalbe/g-one-overland-pro-700x45c'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: crux56, stockFork: cruxStockFork },
    );
    expect(cruxG1800XdrBuild.status).toBe('compatible');
    expect(cruxG1800XdrBuild.mismatches).toEqual([]);
    expect(cruxG1800XdrBuild.warnings).toEqual([]);
    expect(cruxG1800XdrBuild.unknownParts).toBe(0);

    // Valid: Specialized Crux 54 + GRX Di2 RX825 2x12 + G 1800 CLASSIC 20 HG-11 (150 kg) + 700x40c
    const cruxG1800ClassicBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-di2-rx825-2x12-11-34t'),
        g1800ClassicHg11,
        pirelliGravelH40,
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: crux54, stockFork: cruxStockFork },
    );
    expect(cruxG1800ClassicBuild.status).toBe('compatible');
    expect(cruxG1800ClassicBuild.mismatches).toEqual([]);
    expect(cruxG1800ClassicBuild.warnings).toEqual([]);
    expect(cruxG1800ClassicBuild.unknownParts).toBe(0);

    // Valid: Trek Domane SL Gen 4 (56) + Ultegra Di2 R8170 2x12 + ERC 1400 DICUT 45 HG-11 + P ZERO Race 700x30c
    const domaneErc1400Hg11Build = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/ultegra-di2-r8170-2x12-11-34t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/chris-king/threadfit-t47-24i'),
        erc1400Hg11,
        pirelliPZero30,
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: domane56, stockFork: domane56Fork },
    );
    expect(domaneErc1400Hg11Build.status).toBe('compatible');
    expect(domaneErc1400Hg11Build.mismatches).toEqual([]);
    expect(domaneErc1400Hg11Build.warnings).toEqual([]);
    expect(domaneErc1400Hg11Build.unknownParts).toBe(0);

    // Valid: Giant TCR Advanced Pro Gen 10 (M) + Force AXS 2x12 + ERC 1400 DICUT 45 XDR + P ZERO Race RS 700x28c
    const tcrErc1400XdrBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-axs-2x12-10-33t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf86-5'),
        erc1400Xdr,
        pirelliPZeroRs28,
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: tcrM },
    );
    expect(tcrErc1400XdrBuild.status).toBe('compatible');
    expect(tcrErc1400XdrBuild.mismatches).toEqual([]);
    expect(tcrErc1400XdrBuild.warnings.map((w) => w.code)).toEqual([
      'UNCHECKED_FRONT_WITHOUT_FORK',
    ]);
    expect(tcrErc1400XdrBuild.unknownParts).toBe(0);

    // Invalid: tire width bounds per DT Swiss Wheels User Manual V2026.07 (26mm/24mm/22mm inner widths)
    const g1800TooNarrowTire = evaluateBundleCompatibility(
      [g1800SplineHg11, getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c')],
      undefined,
    );
    expect(g1800TooNarrowTire.status).toBe('mismatch');
    expect(
      g1800TooNarrowTire.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    const grc1400TooNarrowTire = evaluateBundleCompatibility(
      [grc1400Hg11, pirelliPZero28],
      undefined,
    );
    expect(grc1400TooNarrowTire.status).toBe('mismatch');
    expect(
      grc1400TooNarrowTire.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    const erc1400TooWideTire = evaluateBundleCompatibility(
      [erc1400Hg11, getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr')],
      undefined,
    );
    expect(erc1400TooWideTire.status).toBe('mismatch');
    expect(
      erc1400TooWideTire.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    // Invalid: freehub mismatches (Micro Spline vs HG-11/XDR; XDR vs HG-11)
    const msCassetteOnG1800Hg11 = evaluateBundleCompatibility(
      [g1800SplineHg11, getPart('openbikespec.org/part/shimano/cs-m8100-12-10-45t')],
      undefined,
    );
    expect(msCassetteOnG1800Hg11.status).toBe('mismatch');
    expect(msCassetteOnG1800Hg11.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(
      true,
    );

    const msCassetteOnGrc1400Xdr = evaluateBundleCompatibility(
      [grc1400Xdr, getPart('openbikespec.org/part/shimano/cs-m8100-12-10-45t')],
      undefined,
    );
    expect(msCassetteOnGrc1400Xdr.status).toBe('mismatch');
    expect(msCassetteOnGrc1400Xdr.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(
      true,
    );

    const xdrCassetteOnErc1400Hg11 = evaluateBundleCompatibility(
      [erc1400Hg11, getPart('openbikespec.org/part/sram/cs-xg-1270-e1-10-33t')],
      undefined,
    );
    expect(xdrCassetteOnErc1400Hg11.status).toBe('mismatch');
    expect(xdrCassetteOnErc1400Hg11.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(
      true,
    );

    // Invalid: 6-bolt rotor rejected on Center Lock GRC 1400; 12x100/12x142 G 1800 rejected on Boost Cutthroat
    const sixBoltOnGrc1400 = evaluateBundleCompatibility(
      [grc1400Hg11, getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt')],
      undefined,
    );
    expect(sixBoltOnGrc1400.status).toBe('mismatch');
    expect(sixBoltOnGrc1400.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);

    const g1800OnBoostCutthroat = evaluateBuildCompatibility([g1800ClassicXdr], {
      frame: cutthroat56,
      stockFork: cutthroatFork,
    });
    expect(g1800OnBoostCutthroat.status).toBe('mismatch');
    expect(g1800OnBoostCutthroat.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
      true,
    );
    expect(g1800OnBoostCutthroat.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(
      true,
    );
  });

  it('validates Magura Storm HC and MDR-P 2.0mm MTB rotors across 6-bolt, Center Lock, and brake thickness checks', () => {
    const stormHc180 = getPart('openbikespec.org/part/magura/storm-hc-180mm-6-bolt');
    const stormHc203 = getPart('openbikespec.org/part/magura/storm-hc-203mm-6-bolt');
    const mdrP180 = getPart('openbikespec.org/part/magura/mdr-p-180mm-6-bolt');
    const mdrP203 = getPart('openbikespec.org/part/magura/mdr-p-203mm-6-bolt');
    const mdrPCl180 = getPart('openbikespec.org/part/magura/mdr-p-cl-180mm');
    const mdrPCl203 = getPart('openbikespec.org/part/magura/mdr-p-cl-203mm');

    const ripmoLg = getFrame('openbikespec.org/frame/ibis/ripmo/v3/lg');
    const sb140Lg = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/lg');
    const spurMdLow = getFrame('openbikespec.org/frame/transition/spur/v2/md-low');
    const lyrik160 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');
    const maven = getPart('openbikespec.org/part/sram/db-mvn-slv-a1');
    const motive = getPart('openbikespec.org/part/sram/db-motv-slv-a1');
    const hopeV4 = getPart('openbikespec.org/part/hope/tech-4-v4');
    const shimanoXt4p = getPart('openbikespec.org/part/shimano/br-m8120');
    const i9SixBoltWheels = getPart(
      'openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd',
    );
    const dtEx1700ClWheels = getPart(
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd',
    );

    // Valid: Storm HC 2.0mm 6-bolt rotors (180/203mm) with SRAM Maven Silver + 6-bolt Boost wheelset on Ibis Ripmo V3
    const ripmoMavenStormHc = evaluateBuildCompatibility(
      [lyrik160, maven, i9SixBoltWheels, stormHc203, stormHc180],
      { frame: ripmoLg },
    );
    expect(ripmoMavenStormHc.status).toBe('compatible');
    expect(ripmoMavenStormHc.mismatches).toEqual([]);
    expect(ripmoMavenStormHc.warnings).toEqual([]);
    expect(ripmoMavenStormHc.unknownParts).toBe(0);

    // Valid: MDR-P 2.0mm 6-bolt rotors (180/203mm) with SRAM Motive Silver + Hope Pro 5 6-bolt hubs on Ibis Ripmo V3
    const ripmoMotiveMdrP = evaluateBuildCompatibility(
      [
        lyrik160,
        motive,
        getPart('openbikespec.org/part/hope/pro-5-front-15x110-6-bolt-32h'),
        getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-xd'),
        mdrP203,
        mdrP180,
      ],
      { frame: ripmoLg },
    );
    expect(ripmoMotiveMdrP.status).toBe('compatible');
    expect(ripmoMotiveMdrP.mismatches).toEqual([]);
    expect(ripmoMotiveMdrP.warnings).toEqual([]);
    expect(ripmoMotiveMdrP.unknownParts).toBe(0);

    // Valid: MDR-P CL 2.0mm Center Lock rotors (180/203mm) with Hope Tech 4 V4 + DT Swiss EX 1700 CL on Yeti SB140 29
    const sb140HopeMdrPCl = evaluateBuildCompatibility(
      [lyrik160, hopeV4, dtEx1700ClWheels, mdrPCl203, mdrPCl180],
      { frame: sb140Lg },
    );
    expect(sb140HopeMdrPCl.status).toBe('compatible');
    expect(sb140HopeMdrPCl.mismatches).toEqual([]);
    expect(sb140HopeMdrPCl.warnings).toEqual([]);
    expect(sb140HopeMdrPCl.unknownParts).toBe(0);

    // Warning: Shimano 4-piston caliper (1.8mm recommended) emits thickness recommendation warning with 2.0mm Magura rotors
    const xtWithStormHc = evaluateBundleCompatibility([shimanoXt4p, stormHc203], undefined);
    expect(xtWithStormHc.status).toBe('compatible');
    expect(xtWithStormHc.mismatches).toEqual([]);
    expect(xtWithStormHc.warnings.map((w) => w.code)).toEqual(['ROTOR_THICKNESS_RECOMMENDATION']);

    const xtWithMdrPCl = evaluateBundleCompatibility([shimanoXt4p, mdrPCl203], undefined);
    expect(xtWithMdrPCl.status).toBe('compatible');
    expect(xtWithMdrPCl.mismatches).toEqual([]);
    expect(xtWithMdrPCl.warnings.map((w) => w.code)).toEqual(['ROTOR_THICKNESS_RECOMMENDATION']);

    // Invalid: 203mm Magura rotors exceed Transition Spur V2 maxRotorMm (200mm)
    const stormHc203OnSpur = evaluateBuildCompatibility([stormHc203], { frame: spurMdLow });
    expect(stormHc203OnSpur.status).toBe('mismatch');
    expect(
      stormHc203OnSpur.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Invalid: rotor_mount mismatches (6-bolt MDR-P on Center Lock wheels; Center Lock MDR-P CL on 6-bolt wheels)
    const mdrPSixBoltOnCl = evaluateBundleCompatibility([dtEx1700ClWheels, mdrP203], undefined);
    expect(mdrPSixBoltOnCl.status).toBe('mismatch');
    expect(mdrPSixBoltOnCl.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);

    const mdrPClOnSixBolt = evaluateBundleCompatibility([i9SixBoltWheels, mdrPCl180], undefined);
    expect(mdrPClOnSixBolt.status).toBe('mismatch');
    expect(mdrPClOnSixBolt.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);
  });

  it('validates Shimano GRX RD-RX822-SGS, RX610 1x12 parts, and 10-51T bikepacking bundles', () => {
    const rdRx822Sgs = getPart('openbikespec.org/part/shimano/rd-rx822-sgs');
    const fcRx61038 = getPart('openbikespec.org/part/shimano/fc-rx610-1-38t-170mm');
    const fcRx61040 = getPart('openbikespec.org/part/shimano/fc-rx610-1-40t-170mm');
    const stRx610R = getPart('openbikespec.org/part/shimano/st-rx610-r');
    const blRx610L = getPart('openbikespec.org/part/shimano/bl-rx610-l');
    const brRx410F = getPart('openbikespec.org/part/shimano/br-rx410-f');
    const brRx410R = getPart('openbikespec.org/part/shimano/br-rx410-r');

    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const cruxFork = crux56.stockForkId ? getPart(crux56.stockForkId) : undefined;
    const grizlM = getFrame('openbikespec.org/frame/canyon/grizl-cf/r126/m');
    const grizlFork = grizlM.stockForkId ? getPart(grizlM.stockForkId) : undefined;
    const checkpointMl = getFrame('openbikespec.org/frame/trek/checkpoint-sl/gen3/ml');
    const checkpointFork = checkpointMl.stockForkId
      ? getPart(checkpointMl.stockForkId)
      : undefined;
    const ripmoLg = getFrame('openbikespec.org/frame/ibis/ripmo/v3/lg');

    // Valid: Specialized S-Works Crux (BSA-68, UDH) + GRX RX822-SGS 1x12 10-51T bundle + Micro Spline GRC 1400
    const cruxRx822SgsBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx822-sgs-1x12-10-51t'),
        getPart('openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-micro-spline'),
        getPart('openbikespec.org/part/schwalbe/g-one-overland-pro-700x45c'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-440mm'),
      ],
      { frame: crux56, stockFork: cruxFork },
    );
    expect(cruxRx822SgsBuild.status).toBe('compatible');
    expect(cruxRx822SgsBuild.mismatches).toEqual([]);
    expect(cruxRx822SgsBuild.warnings).toEqual([]);
    expect(cruxRx822SgsBuild.unknownParts).toBe(0);

    // Valid: Canyon Grizl CF R126 (PF41-86.5) + GRX RX610 1x12 38T / 10-51T bundle + SM-BB72-41B + G 1800 Micro Spline + RT-CL700
    const grizlRx610Build = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx610-1x12-10-51t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/shimano/sm-bb72-41b'),
        getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-micro-spline'),
        getPart('openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x45c'),
        getPart('openbikespec.org/part/shimano/rt-cl700-160mm'),
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
      ],
      { frame: grizlM, stockFork: grizlFork },
    );
    expect(grizlRx610Build.status).toBe('compatible');
    expect(grizlRx610Build.mismatches).toEqual([]);
    expect(grizlRx610Build.warnings).toEqual([]);
    expect(grizlRx610Build.unknownParts).toBe(0);

    // Valid: Trek Checkpoint SL Gen 3 (T47-85.5) + FC-RX610-1 40T 170mm + RD-RX822-SGS + RX610 controls/calipers + Chris King T47 24i
    const checkpointRx61040tBuild = evaluateBuildCompatibility(
      [
        stRx610R,
        blRx610L,
        brRx410F,
        brRx410R,
        rdRx822Sgs,
        fcRx61040,
        getPart('openbikespec.org/part/shimano/cs-m8100-12-10-51t'),
        getPart('openbikespec.org/part/shimano/cn-m8100'),
        getPart('openbikespec.org/part/chris-king/threadfit-t47-24i'),
        getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-micro-spline'),
        getPart('openbikespec.org/part/shimano/rt-cl700-160mm'),
      ],
      { frame: checkpointMl, stockFork: checkpointFork },
    );
    expect(checkpointRx61040tBuild.status).toBe('compatible');
    expect(checkpointRx61040tBuild.mismatches).toEqual([]);
    expect(checkpointRx61040tBuild.warnings).toEqual([]);
    expect(checkpointRx61040tBuild.unknownParts).toBe(0);

    // Invalid: Micro Spline 10-51T GRX RX610 bundle paired with HG-11 gravel wheelset fails freehub check
    const rx610OnHg11Wheel = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx610-1x12-10-51t'),
        getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-hg-11'),
      ],
      { frame: crux56, stockFork: cruxFork },
    );
    expect(rx610OnHg11Wheel.status).toBe('mismatch');
    expect(rx610OnHg11Wheel.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    // Invalid: ST-RX610-R (shimano_road_12_mech) paired with MTB RD-M8100-SGS (shimano_mtb_12_mech) fails shift_actuation
    const rx610WithMtbRd = evaluateBundleCompatibility(
      [stRx610R, getPart('openbikespec.org/part/shimano/rd-m8100-sgs')],
      undefined,
    );
    expect(rx610WithMtbRd.status).toBe('mismatch');
    expect(rx610WithMtbRd.mismatches.some((m) => m.comparison.role === 'shift_actuation')).toBe(
      true,
    );

    // Invalid: ST-RX610-R / BL-RX610-L (hydraulic_mineral_shimano) paired with LV caliper BR-M8220 fails brake_actuation
    const rx610WithLvCaliper = evaluateBundleCompatibility(
      [stRx610R, blRx610L, getPart('openbikespec.org/part/shimano/br-m8220')],
      undefined,
    );
    expect(rx610WithLvCaliper.status).toBe('mismatch');
    expect(rx610WithLvCaliper.mismatches.some((m) => m.comparison.role === 'brake_actuation')).toBe(
      true,
    );

    // Invalid: FC-RX610-1 (HTII-24 road spindle) on BSA-73 MTB frame fails crank_spindle::shell_width
    const rx610CrankOnBsa73 = evaluateBuildCompatibility([fcRx61038], { frame: ripmoLg });
    expect(rx610CrankOnBsa73.status).toBe('mismatch');
    expect(
      rx610CrankOnBsa73.mismatches.some((m) => m.comparison.key === 'crank_spindle::shell_width'),
    ).toBe(true);

    // Invalid: ST-RX610-R (23.8mm drop-bar clamp) paired with 22.2mm MTB riser bar fails control_clamp
    const rx610OnFlatBar = evaluateBundleCompatibility(
      [stRx610R, getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm')],
      undefined,
    );
    expect(rx610OnFlatBar.status).toBe('mismatch');
    expect(rx610OnFlatBar.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);

    // Warning: BR-RX410-F (1.8mm recommended) emits ROTOR_THICKNESS_RECOMMENDATION with 2.0mm Magura rotor
    const rx410With2mmRotor = evaluateBundleCompatibility(
      [brRx410F, getPart('openbikespec.org/part/magura/mdr-p-cl-180mm')],
      undefined,
    );
    expect(rx410With2mmRotor.status).toBe('compatible');
    expect(rx410With2mmRotor.mismatches).toEqual([]);
    expect(rx410With2mmRotor.warnings.map((w) => w.code)).toEqual([
      'ROTOR_THICKNESS_RECOMMENDATION',
    ]);

    // RD-RX822-SGS minLowCogTeeth (51T) warns when paired with a 10-45T cassette.
    const rx822SgsWith1045 = evaluateBundleCompatibility(
      [rdRx822Sgs, getPart('openbikespec.org/part/shimano/cs-m8100-12-10-45t')],
      undefined,
    );
    expect(rx822SgsWith1045.status).toBe('compatible');
    expect(rx822SgsWith1045.warnings.map((w) => w.code)).toContain('DRIVETRAIN_MIN_LOW_COG');
  });

  it('validates Maxxis Forekaster, Aspen, and Shorty 29x2.40 MTB tires across XC, trail, and wet-enduro builds', () => {
    const forekaster = getPart('openbikespec.org/part/maxxis/forekaster-29x2-40-maxxterra-exo-tr');
    const aspen = getPart('openbikespec.org/part/maxxis/aspen-29x2-40-maxxspeed-120tpi-exo-tr');
    const shortyDd = getPart('openbikespec.org/part/maxxis/shorty-29x2-40-3c-maxxgrip-dd-tr');
    const shortyExo = getPart('openbikespec.org/part/maxxis/shorty-29x2-40-3c-maxxterra-exo-tr');

    const spurLgLow = getFrame('openbikespec.org/frame/transition/spur/v2/lg-low');
    const spurShock = spurLgLow.stockShockId ? getPart(spurLgLow.stockShockId) : undefined;
    const ripmoLg = getFrame('openbikespec.org/frame/ibis/ripmo/v3/lg');
    const ripmoShock = ripmoLg.stockShockId ? getPart(ripmoLg.stockShockId) : undefined;
    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const cruxFork = crux56.stockForkId ? getPart(crux56.stockForkId) : undefined;

    // Valid: Downcountry/XC Transition Spur V2 (61mm rear clearance) + SID Ultimate 120mm + hookless 30mm XMC 1500 + Forekaster + Aspen
    const spurXcBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-sid-ult3-d1-29-120mm-44mm'),
        getPart('openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd'),
        forekaster,
        aspen,
      ],
      { frame: spurLgLow, stockShock: spurShock },
    );
    expect(spurXcBuild.status).toBe('compatible');
    expect(spurXcBuild.mismatches).toEqual([]);
    expect(spurXcBuild.warnings).toEqual([]);
    expect(spurXcBuild.unknownParts).toBe(0);

    // Valid: Wet all-mountain/enduro Ibis Ripmo V3 (63.5mm rear clearance) + Lyrik Ultimate 160mm + hooked 30mm EX 1700 + Shorty DD & EXO
    const ripmoWetBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
        shortyDd,
        shortyExo,
      ],
      { frame: ripmoLg, stockShock: ripmoShock },
    );
    expect(ripmoWetBuild.status).toBe('compatible');
    expect(ripmoWetBuild.mismatches).toEqual([]);
    expect(ripmoWetBuild.warnings).toEqual([]);
    expect(ripmoWetBuild.unknownParts).toBe(0);

    // Warning: Aspen Wide Trail XC (25-30mm recommended rim width) emits TIRE_RIM_WIDTH_RECOMMENDATION on 30.5mm I9 Enduro S
    const aspenOnWideRim = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'), aspen],
      undefined,
    );
    expect(aspenOnWideRim.status).toBe('compatible');
    expect(aspenOnWideRim.mismatches).toEqual([]);
    expect(aspenOnWideRim.warnings.map((w) => w.code)).toEqual(['TIRE_RIM_WIDTH_RECOMMENDATION']);

    // Warning: Forekaster & Shorty (30-35mm recommended rim width) emit TIRE_RIM_WIDTH_RECOMMENDATION on 26mm DT Swiss G 1800
    const forekasterOn26mm = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr'), forekaster],
      undefined,
    );
    expect(forekasterOn26mm.status).toBe('compatible');
    expect(forekasterOn26mm.mismatches).toEqual([]);
    expect(forekasterOn26mm.warnings.map((w) => w.code)).toEqual(['TIRE_RIM_WIDTH_RECOMMENDATION']);

    // Valid: Aspen (25-30mm recommended rim width) fits cleanly on 26mm DT Swiss G 1800 (35-71mm tire range) with zero warnings
    const aspenOn26mm = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr'), aspen],
      undefined,
    );
    expect(aspenOn26mm.status).toBe('compatible');
    expect(aspenOn26mm.mismatches).toEqual([]);
    expect(aspenOn26mm.warnings).toEqual([]);

    // Invalid: 61mm Forekaster exceeds Specialized S-Works Crux 47mm tire clearance
    const forekasterOnCrux = evaluateBuildCompatibility([forekaster], {
      frame: crux56,
      stockFork: cruxFork,
    });
    expect(forekasterOnCrux.status).toBe('mismatch');
    expect(forekasterOnCrux.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    // Invalid: 61mm Aspen exceeds Zipp 303 S 50mm max tire width
    const aspenOn303S = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'), aspen],
      undefined,
    );
    expect(aspenOn303S.status).toBe('mismatch');
    expect(aspenOn303S.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
      true,
    );

    // Invalid: 29" (622mm) Shorty DD mismatches 27.5" (584mm) DT Swiss EX 1700 wheelset
    const shortyOn275 = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd'), shortyDd],
      undefined,
    );
    expect(shortyOn275.status).toBe('mismatch');
    expect(shortyOn275.mismatches.some((m) => m.comparison.key === 'wheel_bsd')).toBe(true);
  });

  it('validates Cannondale Topstone Carbon Gen 3 frames and stock fork across 1x, 2x, UDH, headset, and rotor checks', () => {
    const topstone47 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/47');
    const topstone54 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/54');
    const topstone56 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/56');
    const topstoneFork = topstone56.stockForkId ? getPart(topstone56.stockForkId) : undefined;
    expect(topstoneFork?.id).toBe('openbikespec.org/part/cannondale/topstone-carbon-gen3-fork');

    const tire45 = getPart('openbikespec.org/part/schwalbe/g-one-overland-pro-700x45c');
    const tire48 = getPart('openbikespec.org/part/rene-herse/oracle-ridge-tc-700x48-standard');
    const tire57 = getPart('openbikespec.org/part/schwalbe/thunder-burt-super-ground-29x2-25');

    // Valid: Topstone Carbon Gen 3 (56cm, BSA-68) + GRX RX610 1x12 10-51T bundle + 48mm tires (<= 52mm 1x rear / 56mm front)
    const grx1xBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx610-1x12-10-51t'),
        getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-micro-spline'),
        tire48,
        getPart('openbikespec.org/part/shimano/rt-cl700-160mm'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-440mm'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-90mm'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
      ],
      { frame: topstone56, stockFork: topstoneFork },
    );
    expect(grx1xBuild.status).toBe('compatible');
    expect(grx1xBuild.mismatches).toEqual([]);
    expect(grx1xBuild.warnings).toEqual([]);
    expect(grx1xBuild.unknownParts).toBe(0);

    // Valid: Topstone Carbon Gen 3 (54cm, UDH, BSA-68) + SRAM Force XPLR AXS 1x13 Full Mount + 180mm max rotor
    const forceXplrBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t'),
        getPart('openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x45c'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-180mm-centerlock'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: topstone54, stockFork: topstoneFork },
    );
    expect(forceXplrBuild.status).toBe('compatible');
    expect(forceXplrBuild.mismatches).toEqual([]);
    expect(forceXplrBuild.warnings).toEqual([]);
    expect(forceXplrBuild.unknownParts).toBe(0);

    // Valid: Topstone Carbon Gen 3 (56cm) + 2x12 Shimano GRX Di2 RX825 + 45mm tires (exact 2x rear limit)
    const grxDi22xBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-di2-rx825-2x12-11-34t'),
        getPart('openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-hg-11'),
        tire45,
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: topstone56, stockFork: topstoneFork },
    );
    expect(grxDi22xBuild.status).toBe('compatible');
    expect(grxDi22xBuild.mismatches).toEqual([]);
    expect(grxDi22xBuild.warnings).toEqual([]);
    expect(grxDi22xBuild.unknownParts).toBe(0);

    // Warning: 2x GRX Di2 build with 48mm tire exceeds rear withFrontDerailleurMm (45mm) while fitting 1x (52mm) and fork (56mm)
    const grx2xWideTire = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-di2-rx825-2x12-11-34t'),
        getPart('openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-hg-11'),
        tire48,
      ],
      { frame: topstone56, stockFork: topstoneFork },
    );
    expect(grx2xWideTire.status).toBe('compatible');
    expect(grx2xWideTire.mismatches).toEqual([]);
    expect(grx2xWideTire.warnings.map((w) => w.code)).toContain('TIRE_POSITION_CLEARANCE');

    // Invalid: 57mm tire exceeds both rear (52mm) and stock fork (56mm) clearances
    const oversizedTire = evaluateBuildCompatibility([tire57], {
      frame: topstone56,
      stockFork: topstoneFork,
    });
    expect(oversizedTire.status).toBe('mismatch');
    expect(oversizedTire.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // Invalid: IS42/28.6 and IS41/28.6 upper headsets mismatch Topstone Gen 3 IS52/28.6 upper head tube
    const wrongHeadsetIs42 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/chris-king/dropset-2')],
      { frame: topstone56, stockFork: topstoneFork },
    );
    expect(wrongHeadsetIs42.status).toBe('mismatch');
    expect(wrongHeadsetIs42.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(
      true,
    );

    const wrongHeadsetIs41 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/chris-king/dropset-3')],
      { frame: topstone47, stockFork: topstoneFork },
    );
    expect(wrongHeadsetIs41.status).toBe('mismatch');
    expect(wrongHeadsetIs41.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(
      true,
    );

    // Invalid: 200mm rotor exceeds 180mm flat-mount maxRotorMm on frame and stock fork
    const oversizedRotor = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-cln-a2-200mm-centerlock')],
      { frame: topstone56, stockFork: topstoneFork },
    );
    expect(oversizedRotor.status).toBe('mismatch');
    expect(
      oversizedRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Invalid: PF41-86.5 BB, 30.9mm seatpost, and Boost wheelset mismatch BSA-68 / 27.2 / 12x100-12x142
    const wrongHardware = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/sm-bb72-41b'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-30-9-160mm'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
      ],
      { frame: topstone56, stockFork: topstoneFork },
    );
    expect(wrongHardware.status).toBe('mismatch');
    expect(wrongHardware.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);
    expect(wrongHardware.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);
    expect(wrongHardware.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);
    expect(wrongHardware.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);
  });

  it('validates Specialized Stumpjumper 15 (S1-S6) frames and FOX FLOAT Factory GENIE shocks', () => {
    const sj15S1 = getFrame('openbikespec.org/frame/specialized/stumpjumper-15/2025/s1');
    const sj15S3 = getFrame('openbikespec.org/frame/specialized/stumpjumper-15/2025/s3');
    const sj15S4 = getFrame('openbikespec.org/frame/specialized/stumpjumper-15/2025/s4');
    const genie210x525 = sj15S1.stockShockId ? getPart(sj15S1.stockShockId) : undefined;
    const genie210x55 = sj15S4.stockShockId ? getPart(sj15S4.stockShockId) : undefined;
    expect(genie210x525?.id).toBe('openbikespec.org/part/fox/float-factory-genie-210x52-5');
    expect(genie210x55?.id).toBe('openbikespec.org/part/fox/float-factory-genie-210x55');

    // Valid: S4 29er build (210x55 GENIE shock, 150mm fork, X0 Transmission, Maven Silver + 200mm rotor, 34.9mm 160mm dropper <= 255mm max insertion)
    const sj15S4Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-150mm-44mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock'),
        getPart('openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40'),
        getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm'),
        getPart('openbikespec.org/part/bikeyoke/triggy-alpha-long'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
      ],
      { frame: sj15S4, stockShock: genie210x55 },
    );
    expect(sj15S4Build.status).toBe('compatible');
    expect(sj15S4Build.mismatches).toEqual([]);
    expect(sj15S4Build.warnings).toEqual([]);
    expect(sj15S4Build.unknownParts).toBe(0);

    // Valid: S1 mixed-wheel build (210x52.5 GENIE shock, 140mm 29er fork, 29" front / 27.5" rear mullet tires, native 180mm rear rotor)
    const front29Tire = getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40');
    const rear275Tire = getPart(
      'openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40',
    );
    const sj15S1MulletBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        getPart('openbikespec.org/part/hope/pro-5-front-15x110-6-bolt-32h'),
        getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-xd'),
        {
          ...front29Tire,
          interfaces: front29Tire.interfaces?.map((i) => ({ ...i, position: 'front' as const })),
        },
        {
          ...rear275Tire,
          interfaces: rear275Tire.interfaces?.map((i) => ({ ...i, position: 'rear' as const })),
        },
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
      ],
      { frame: sj15S1, stockShock: genie210x525 },
    );
    expect(sj15S1MulletBuild.status).toBe('compatible');
    expect(sj15S1MulletBuild.mismatches).toEqual([]);
    expect(sj15S1MulletBuild.warnings).toEqual([]);
    expect(sj15S1MulletBuild.unknownParts).toBe(0);

    // Warning: S1 (245mm max insertion) warns when paired with 254mm full-insertion 34.9mm 160mm dropper
    const sj15S1DropperWarn = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm')],
      { frame: sj15S1, stockShock: genie210x525 },
    );
    expect(sj15S1DropperWarn.status).toBe('compatible');
    expect(sj15S1DropperWarn.mismatches).toEqual([]);
    expect(sj15S1DropperWarn.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    // Invalid: S1 is mixed-wheel (27.5" rear) only and rejects a 29" rear wheelset
    const sj15S1Full29Wheel = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd')],
      { frame: sj15S1, stockShock: genie210x525 },
    );
    expect(sj15S1Full29Wheel.status).toBe('mismatch');
    expect(
      sj15S1Full29Wheel.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd'),
    ).toBe(true);

    // Invalid: S1 (210x52.5) rejects 210x55 GENIE shock; S4 (210x55) rejects 210x52.5 GENIE shock
    const sj15S1LongShock = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/float-factory-genie-210x55')],
      { frame: sj15S1 },
    );
    expect(sj15S1LongShock.status).toBe('mismatch');
    expect(sj15S1LongShock.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);

    const sj15S4ShortShock = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/float-factory-genie-210x52-5')],
      { frame: sj15S4 },
    );
    expect(sj15S4ShortShock.status).toBe('mismatch');
    expect(sj15S4ShortShock.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);

    // Invalid: S3 (200mm native rear post mount) rejects 180mm rear rotor
    const sj15S3SmallRotor = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-centerlock')],
      { frame: sj15S3, stockShock: genie210x55 },
    );
    expect(sj15S3SmallRotor.status).toBe('mismatch');
    expect(
      sj15S3SmallRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Invalid: 29x2.50" rear tire (63.5mm) exceeds 61mm (2.4") max rear tire clearance
    const sj15S4OversizedTire = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr')],
      { frame: sj15S4, stockShock: genie210x55 },
    );
    expect(sj15S4OversizedTire.status).toBe('mismatch');
    expect(
      sj15S4OversizedTire.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    // Invalid: 31.6mm seatpost, PF92 BB, IS41/28.6 upper headset, and 40T (>34T) chainring mismatch S4
    const sj15S4WrongHardware = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/chris-king/dropset-3'),
        getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm'),
      ],
      { frame: sj15S4, stockShock: genie210x55 },
    );
    expect(sj15S4WrongHardware.status).toBe('mismatch');
    expect(sj15S4WrongHardware.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);
    expect(sj15S4WrongHardware.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(
      true,
    );
    expect(sj15S4WrongHardware.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(
      true,
    );
    expect(
      sj15S4WrongHardware.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // Enforced Layer 3 checks on Stumpjumper 15 S1 (wireless-only, 55mm chainline, 140-150mm fork travel):
    // 160mm fork, mechanical XT M8100 shifting, and 52mm crank are all flagged.
    const sj15LimitsCheck = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/shimano/rd-m8100-sgs'),
        getPart('openbikespec.org/part/shimano/sl-m8100-r'),
        getPart('openbikespec.org/part/shimano/fc-m8100-1-32t-170mm'),
      ],
      { frame: sj15S1, stockShock: genie210x525 },
    );
    expect(sj15LimitsCheck.status).toBe('mismatch');
    expect(sj15LimitsCheck.mismatches.map((m) => m.comparison.key)).toContain('fork::travel_range');
    expect(sj15LimitsCheck.mismatches.map((m) => m.comparison.key)).toContain(
      'drivetrain::mechanical_shifting',
    );
    expect(sj15LimitsCheck.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
  });

  it('validates Paul Component Klamper mechanical disc brake calipers across flat-mount and post-mount builds', () => {
    const klamperFmShort = getPart(
      'openbikespec.org/part/paul-component/klamper-flat-mount-short-pull',
    );
    const klamperPmShort = getPart(
      'openbikespec.org/part/paul-component/klamper-post-mount-short-pull',
    );
    const klamperPmLong = getPart(
      'openbikespec.org/part/paul-component/klamper-post-mount-long-pull',
    );
    for (const caliper of [klamperFmShort, klamperPmShort, klamperPmLong]) {
      expect(caliper.weightGrams).toBe(211);
      expect(caliper.brake).toEqual({ pistons: 1 });
      expect(caliper.provenance?.originCountries).toEqual(['US']);
    }

    const swordBundleParts = getBundleParts('openbikespec.org/bundle/microshift/sword-1x10-11-48t');
    const swordLevers = getPart('openbikespec.org/part/microshift/sb-g7000-b');
    const swordRd = getPart('openbikespec.org/part/microshift/rd-g7005m');
    const midnightSpecial = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const midnightFork = midnightSpecial.stockForkId
      ? getPart(midnightSpecial.stockForkId)
      : undefined;
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    const spurLgLow = getFrame('openbikespec.org/frame/transition/spur/v2/lg-low');
    const spurStockShock = spurLgLow.stockShockId ? getPart(spurLgLow.stockShockId) : undefined;

    // Valid: Surly Midnight Special 54 + microSHIFT Sword 1x10 bundle + Flat Mount Short-Pull Klamper
    const klamperMidnightBuild = evaluateBuildCompatibility(
      [
        ...swordBundleParts,
        klamperFmShort,
        getPart('openbikespec.org/part/shimano/sm-bbr60-bsa'),
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: midnightSpecial, stockFork: midnightFork },
    );
    expect(klamperMidnightBuild.status).toBe('compatible');
    expect(klamperMidnightBuild.mismatches).toEqual([]);
    expect(klamperMidnightBuild.unknownParts).toBe(0);
    expect(klamperMidnightBuild.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);

    // Valid: Salsa Cutthroat C 56 + microSHIFT Sword SB-G7000-B + Flat Mount Short-Pull Klamper
    const klamperCutthroatBuild = evaluateBuildCompatibility(
      [
        swordLevers,
        swordRd,
        klamperFmShort,
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(klamperCutthroatBuild.status).toBe('compatible');
    expect(klamperCutthroatBuild.mismatches).toEqual([]);
    expect(klamperCutthroatBuild.warnings).toEqual([]);
    expect(klamperCutthroatBuild.unknownParts).toBe(0);

    // Valid: Post Mount Short-Pull Klamper with Sword drop-bar levers on post-mount MTB frame + fork
    const klamperPmShortBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        swordLevers,
        klamperPmShort,
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
      ],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(klamperPmShortBuild.status).toBe('compatible');
    expect(klamperPmShortBuild.mismatches).toEqual([]);
    expect(klamperPmShortBuild.warnings).toEqual([]);
    expect(klamperPmShortBuild.unknownParts).toBe(0);

    // Valid: Post Mount Long-Pull Klamper mounts cleanly on post-mount MTB frame + fork
    const klamperPmLongBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        klamperPmLong,
      ],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(klamperPmLongBuild.status).toBe('compatible');
    expect(klamperPmLongBuild.mismatches).toEqual([]);
    expect(klamperPmLongBuild.warnings).toEqual([]);
    expect(klamperPmLongBuild.unknownParts).toBe(0);

    // Invalid: Flat Mount Short-Pull Klamper rejects Shimano mineral-oil and SRAM DOT hydraulic levers
    for (const hydroLeverId of [
      'openbikespec.org/part/shimano/st-rx820-r',
      'openbikespec.org/part/sram/ed-riv-d1',
      'openbikespec.org/part/shimano/bl-m9120',
    ]) {
      const klamperWithHydro = evaluateBundleCompatibility(
        [klamperFmShort, getPart(hydroLeverId)],
        undefined,
      );
      expect(klamperWithHydro.status).toBe('mismatch');
      expect(
        klamperWithHydro.mismatches.some((m) => m.comparison.role === 'brake_actuation'),
      ).toBe(true);
    }

    // Invalid: Post Mount Long-Pull Klamper rejects short-pull microSHIFT Sword levers
    const klamperLongWithShortLever = evaluateBundleCompatibility(
      [klamperPmLong, swordLevers],
      undefined,
    );
    expect(klamperLongWithShortLever.status).toBe('mismatch');
    expect(
      klamperLongWithShortLever.mismatches.some((m) => m.comparison.role === 'brake_actuation'),
    ).toBe(true);

    // Invalid: brake_mount mismatches (Post Mount Klamper on Flat Mount frames, Flat Mount on Post Mount)
    const klamperPmOnMidnight = evaluateBuildCompatibility(
      [klamperPmShort],
      { frame: midnightSpecial, stockFork: midnightFork },
    );
    expect(klamperPmOnMidnight.status).toBe('mismatch');
    expect(
      klamperPmOnMidnight.mismatches.some((m) => m.comparison.role === 'brake_mount'),
    ).toBe(true);

    const klamperPmOnCutthroat = evaluateBuildCompatibility(
      [klamperPmShort],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(klamperPmOnCutthroat.status).toBe('mismatch');
    expect(
      klamperPmOnCutthroat.mismatches.some((m) => m.comparison.role === 'brake_mount'),
    ).toBe(true);

    const klamperFmOnSpur = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        klamperFmShort,
      ],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(klamperFmOnSpur.status).toBe('mismatch');
    expect(
      klamperFmOnSpur.mismatches.some((m) => m.comparison.role === 'brake_mount'),
    ).toBe(true);
  });

  it('validates Trek Fuel EX C Gen 6 carbon trail frames across 27.5" and 29" builds', () => {
    const fuelExIds = [
      'openbikespec.org/frame/trek/fuel-ex-c/gen6/xs-low',
      'openbikespec.org/frame/trek/fuel-ex-c/gen6/s-27-5-low',
      'openbikespec.org/frame/trek/fuel-ex-c/gen6/s-29-low',
      'openbikespec.org/frame/trek/fuel-ex-c/gen6/m-low',
      'openbikespec.org/frame/trek/fuel-ex-c/gen6/ml-low',
      'openbikespec.org/frame/trek/fuel-ex-c/gen6/l-low',
      'openbikespec.org/frame/trek/fuel-ex-c/gen6/xl-low',
    ];
    for (const id of fuelExIds) {
      const f = getFrame(id);
      expect(f.weightGrams).toBeNull();
      expect(f.maxSystemWeightKg).toBe(136);
      expect(f.stockShockId).toBe('openbikespec.org/part/fox/float-x-factory-185x55-trunnion');
      expect(f.geometry?.rearTravelMm).toBe(140);
      expect(f.geometry?.settingLabel).toBe('Low');
    }

    const fuelExXs = getFrame('openbikespec.org/frame/trek/fuel-ex-c/gen6/xs-low');
    const fuelExS275 = getFrame('openbikespec.org/frame/trek/fuel-ex-c/gen6/s-27-5-low');
    const fuelExM = getFrame('openbikespec.org/frame/trek/fuel-ex-c/gen6/m-low');
    const floatX185 = getPart('openbikespec.org/part/fox/float-x-factory-185x55-trunnion');

    // Valid: M (29") chassis build (frame + stock FOX FLOAT X Factory 185x55 trunnion + SRAM X0 Eagle
    // Transmission + 34.9mm BikeYoke Revive Max 160mm (254mm <= 255mm max insertion) + Shimano 4-piston brakes)
    const fuelExMChassisBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm'),
        getPart('openbikespec.org/part/shimano/br-m8120'),
        getPart('openbikespec.org/part/shimano/bl-m8100'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
      ],
      { frame: fuelExM, stockShock: floatX185 },
    );
    expect(fuelExMChassisBuild.status).toBe('compatible');
    expect(fuelExMChassisBuild.mismatches).toEqual([]);
    expect(fuelExMChassisBuild.warnings).toEqual([]);
    expect(fuelExMChassisBuild.unknownParts).toBe(0);

    // Valid: M (29") full wheel/fork/tire build (150mm Lyrik Ultimate 29" within 160mm / 578mm A2C max)
    const fuelExMFullBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-150mm-44mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
        getPart('openbikespec.org/part/shimano/br-m8120'),
        getPart('openbikespec.org/part/shimano/bl-m8100'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
      ],
      { frame: fuelExM, stockShock: floatX185 },
    );
    expect(fuelExMFullBuild.status).toBe('compatible');
    expect(fuelExMFullBuild.mismatches).toEqual([]);
    expect(fuelExMFullBuild.warnings).toEqual([]);
    expect(fuelExMFullBuild.unknownParts).toBe(0);

    // Valid: M (29") also accepts a 27.5" rear wheel/tire (mullet setup, High Mino Link + 160mm fork per Trek FAQ)
    const fuelExMMulletRear = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr'),
      ],
      { frame: fuelExM, stockShock: floatX185 },
    );
    expect(fuelExMMulletRear.status).toBe('compatible');
    expect(fuelExMMulletRear.mismatches).toEqual([]);
    expect(fuelExMMulletRear.warnings.map((w) => w.code)).toEqual(['UNCHECKED_FRONT_WITHOUT_FORK']);

    // Valid: XS (27.5" dedicated) build with 27.5" wheelset/tire and Shimano Deore XT M8100 1x12
    const fuelExXsBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/deore-xt-m8100-1x12-10-51t'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-micro-spline'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr'),
      ],
      { frame: fuelExXs, stockShock: floatX185 },
    );
    expect(fuelExXsBuild.status).toBe('compatible');
    expect(fuelExXsBuild.mismatches).toEqual([]);
    expect(fuelExXsBuild.warnings.map((w) => w.code)).toEqual([
      'FRAME_CHAINLINE_RANGE',
      'UNCHECKED_FRONT_WITHOUT_FORK',
    ]);

    // Warning: 34.9mm x 160mm BikeYoke Revive Max (254mm full insertion) exceeds XS 205mm max seatpost insertion
    const fuelExXsDeepDropper = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm')],
      { frame: fuelExXs, stockShock: floatX185 },
    );
    expect(fuelExXsDeepDropper.status).toBe('compatible');
    expect(fuelExXsDeepDropper.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    // Invalid: dedicated 27.5" XS and S 27.5 frames reject 29" wheelsets
    for (const small275 of [fuelExXs, fuelExS275]) {
      const wheelMismatch = evaluateBuildCompatibility(
        [getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd')],
        { frame: small275, stockShock: floatX185 },
      );
      expect(wheelMismatch.status).toBe('mismatch');
      expect(wheelMismatch.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd')).toBe(
        true,
      );
    }

    // Invalid: 160mm rear rotor (<180mm native), 210x55 shock (!= 185x55-trunnion), 31.6mm seatpost,
    // PF92 BB, 40T chainring (>34T max), and front derailleur all mismatch M
    const fuelExMWrongHardware = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
        getPart('openbikespec.org/part/fox/float-x-factory-210x55'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm'),
        getPart('openbikespec.org/part/shimano/fd-rx820'),
      ],
      { frame: fuelExM },
    );
    expect(fuelExMWrongHardware.status).toBe('mismatch');
    expect(
      fuelExMWrongHardware.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);
    expect(fuelExMWrongHardware.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(
      true,
    );
    expect(fuelExMWrongHardware.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(
      true,
    );
    expect(
      fuelExMWrongHardware.mismatches.some((m) => m.comparison.role === 'bottom_bracket'),
    ).toBe(true);
    expect(
      fuelExMWrongHardware.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);
    expect(
      fuelExMWrongHardware.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur'),
    ).toBe(true);

    // Invalid: 29x2.60" (66mm) rear-positioned tire exceeds 63.5mm (2.5") rear clearance
    const rekon26 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
    const rearRekon26: CompatibilityPart = {
      ...rekon26,
      interfaces: (rekon26.interfaces ?? []).map((iface) =>
        iface.role === 'wheel_bsd' ? { ...iface, position: 'rear' } : iface,
      ),
    };
    const fuelExMOversizedTire = evaluateBuildCompatibility([rearRekon26], {
      frame: fuelExM,
      stockShock: floatX185,
    });
    expect(fuelExMOversizedTire.status).toBe('mismatch');
    expect(
      fuelExMOversizedTire.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    // Enforced Layer 3 limits on Fuel EX C M (160mm / 578mm max A2C, 55mm chainline):
    // 180mm ZEB fails fork travel & A2C limits; 52mm XT crank warns on 55mm chainline.
    const fuelExMLimitsCheck = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-180mm-44mm'),
        getPart('openbikespec.org/part/shimano/fc-m8100-1-32t-170mm'),
      ],
      { frame: fuelExM, stockShock: floatX185 },
    );
    expect(fuelExMLimitsCheck.status).toBe('mismatch');
    expect(fuelExMLimitsCheck.mismatches.map((m) => m.comparison.key)).toEqual([
      'fork::travel_range',
      'fork::max_axle_to_crown',
    ]);
    expect(fuelExMLimitsCheck.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(fuelExMLimitsCheck.unknownParts).toBe(0);
  });

  it('validates Canyon Endurace CF R129 frames and FK0154 1-1/4" steerer stock fork', () => {
    const enduraceIds = [
      'openbikespec.org/frame/canyon/endurace-cf/r129/2xs',
      'openbikespec.org/frame/canyon/endurace-cf/r129/xs',
      'openbikespec.org/frame/canyon/endurace-cf/r129/s',
      'openbikespec.org/frame/canyon/endurace-cf/r129/m',
      'openbikespec.org/frame/canyon/endurace-cf/r129/l',
      'openbikespec.org/frame/canyon/endurace-cf/r129/xl',
      'openbikespec.org/frame/canyon/endurace-cf/r129/2xl',
    ];
    for (const id of enduraceIds) {
      const f = getFrame(id);
      expect(f.weightGrams).toBe(id.endsWith('/m') ? 1080 : null);
      expect(f.maxSystemWeightKg).toBe(120);
      expect(f.stockForkId).toBe('openbikespec.org/part/canyon/fk0154');
    }

    const enduraceM = getFrame('openbikespec.org/frame/canyon/endurace-cf/r129/m');
    const fk0154 = getPart('openbikespec.org/part/canyon/fk0154');
    expect(fk0154.weightGrams).toBe(500);

    // Valid: Shimano 105 R7100 2x12 PF41-86.5 endurance road build with 700x32c tires and 27.2mm post
    const endurace105Build = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/105-r7100-2x12-11-34t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/shimano/sm-bb72-41b'),
        getPart('openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: enduraceM, stockFork: fk0154 },
    );
    expect(endurace105Build.status).toBe('compatible');
    expect(endurace105Build.mismatches).toEqual([]);
    expect(endurace105Build.warnings).toEqual([]);
    expect(endurace105Build.unknownParts).toBe(0);

    // Valid: SRAM Force XPLR AXS 1x13 UDH all-road build with DUB PF86.5 and 700x32c tires
    const enduraceXplrBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf86-5'),
        getPart('openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: enduraceM, stockFork: fk0154 },
    );
    expect(enduraceXplrBuild.status).toBe('compatible');
    expect(enduraceXplrBuild.mismatches).toEqual([]);
    expect(enduraceXplrBuild.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);
    expect(enduraceXplrBuild.unknownParts).toBe(0);

    // Invalid: standard 1-1/8" stem (28.6_threadless) rejects FK0154's 1-1/4" (31.8_threadless) steerer;
    // tapered 40mm headset rejects FK0154's 33mm crown race; 700x40c tire exceeds 38mm clearance;
    // BSA BB, 31.6mm seatpost, and Boost wheelset all mismatch
    const enduraceWrongHardware = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        getPart('openbikespec.org/part/continental/terra-speed-protection-700x40c'),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
      ],
      { frame: enduraceM, stockFork: fk0154 },
    );
    expect(enduraceWrongHardware.status).toBe('mismatch');
    expect(enduraceWrongHardware.mismatches.some((m) => m.comparison.role === 'steerer')).toBe(true);
    expect(enduraceWrongHardware.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
      true,
    );
    expect(
      enduraceWrongHardware.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);
    expect(
      enduraceWrongHardware.mismatches.some((m) => m.comparison.role === 'bottom_bracket'),
    ).toBe(true);
    expect(enduraceWrongHardware.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(
      true,
    );
    expect(enduraceWrongHardware.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(
      true,
    );
    expect(enduraceWrongHardware.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
      true,
    );

    // Documented Layer 3 blind spot (tracked in review-inbox.md Run 44 Pass B):
    // Bare frame omitting non-SHIS Acros GP7172-01 headset leaves replacement 1.5" tapered forks
    // and aftermarket SHIS headsets unknown instead of mismatching
    const enduraceBareReplacementFork = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/trek/domane-sl-gen4-fork-48mm')],
      { frame: enduraceM },
    );
    expect(enduraceBareReplacementFork.status).toBe('unknown');
    expect(enduraceBareReplacementFork.mismatches).toEqual([]);
    expect(enduraceBareReplacementFork.unknownParts).toBe(1);
  });

  it('validates Canyon Spectral CF M179 trail frames (XS MX-only and S-XL 29"/MX)', () => {
    const spectralIds = [
      'openbikespec.org/frame/canyon/spectral-cf/m179/xs',
      'openbikespec.org/frame/canyon/spectral-cf/m179/s',
      'openbikespec.org/frame/canyon/spectral-cf/m179/m',
      'openbikespec.org/frame/canyon/spectral-cf/m179/l',
      'openbikespec.org/frame/canyon/spectral-cf/m179/xl',
    ];
    for (const id of spectralIds) {
      const f = getFrame(id);
      expect(f.weightGrams).toBeNull();
      expect(f.maxSystemWeightKg).toBe(120);
      expect(f.stockShockId).toBe('openbikespec.org/part/fox/float-x-factory-210x55');
      expect(f.geometry?.rearTravelMm).toBe(140);
    }

    const spectralXs = getFrame('openbikespec.org/frame/canyon/spectral-cf/m179/xs');
    const spectralM = getFrame('openbikespec.org/frame/canyon/spectral-cf/m179/m');
    const floatX210 = getPart('openbikespec.org/part/fox/float-x-factory-210x55');

    // XS is MX-only (584 rear only); S-XL accept both 622 and 584 rear with 429-437mm CS range
    expect(spectralXs.clearances?.map((c) => c.bsdMm)).toEqual([584]);
    expect(spectralM.clearances?.map((c) => c.bsdMm)).toEqual([622, 584]);
    expect(spectralM.geometry?.chainstayRangeMm).toEqual({ min: 429, max: 437 });

    // Valid: Spectral CF 9-style 29er trail build (X0 Transmission, BSA-73, 150mm Lyrik, Maven + 200mm HS2, 34.9mm dropper).
    // Bare proprietary-headset frame omits SHIS headset/crown_race, so the aftermarket fork accounts for unknownParts: 1.
    const spectral29Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-150mm-44mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-29x2-40-wt-3c-maxxterra-exo-tr'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock'),
        getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm'),
      ],
      { frame: spectralM, stockShock: floatX210 },
    );
    expect(spectral29Build.status).toBe('no_known_conflicts');
    expect(spectral29Build.mismatches).toEqual([]);
    expect(spectral29Build.warnings).toEqual([]);
    expect(spectral29Build.unknownParts).toBe(1);

    // Valid: XS accepts 27.5" rear Boost wheelset + 27.5x2.40" tire with Shimano Deore XT M8200 1x12 and 34.9mm dropper
    const spectralXs275Build = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/deore-xt-m8200-1x12-10-51t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/shimano/sm-bb93'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-micro-spline'),
        getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr'),
        getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm'),
      ],
      { frame: spectralXs, stockShock: floatX210 },
    );
    expect(spectralXs275Build.status).toBe('compatible');
    expect(spectralXs275Build.mismatches).toEqual([]);
    expect(spectralXs275Build.warnings.map((w) => w.code)).toEqual(['UNCHECKED_FRONT_WITHOUT_FORK']);
    expect(spectralXs275Build.unknownParts).toBe(0);

    // Invalid: XS rejects 29" rear wheelset because XS is mixed-wheel (27.5" rear) only
    const spectralXs29Wheel = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd')],
      { frame: spectralXs, stockShock: floatX210 },
    );
    expect(spectralXs29Wheel.status).toBe('mismatch');
    expect(
      spectralXs29Wheel.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd'),
    ).toBe(true);

    // Invalid: trunnion 185x55 shock, 31.6mm dropper, 2.60" tire (>63.5mm), PF92 BB, flat-mount rear brake, and 2x FD all mismatch
    const spectralWrongHardware = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/fox/float-x-factory-185x55-trunnion'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/shimano/br-rx820-r'),
        getPart('openbikespec.org/part/shimano/fd-rx820'),
      ],
      { frame: spectralM },
    );
    expect(spectralWrongHardware.status).toBe('mismatch');
    expect(spectralWrongHardware.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(
      true,
    );
    expect(spectralWrongHardware.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(
      true,
    );
    expect(
      spectralWrongHardware.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);
    expect(
      spectralWrongHardware.mismatches.some((m) => m.comparison.role === 'bottom_bracket'),
    ).toBe(true);
    expect(
      spectralWrongHardware.mismatches.some((m) => m.comparison.key === 'brake_mount::rear'),
    ).toBe(true);
    expect(
      spectralWrongHardware.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::front_derailleur',
      ),
    ).toBe(true);

    // Documented Layer 3 blind spot (tracked in review-inbox.md Run 47 Pass B):
    // Bare Spectral CF M179 omitting unpublished-SHIS GP7337-01 headset leaves aftermarket SHIS
    // headsets and standalone forks unknown on head-tube fit instead of validating tapered steerer fit
    const spectralBareHeadset = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-is42-is52-40')],
      { frame: spectralM, stockShock: floatX210 },
    );
    expect(spectralBareHeadset.status).toBe('unknown');
    expect(spectralBareHeadset.mismatches).toEqual([]);
    expect(spectralBareHeadset.unknownParts).toBe(1);
  });

  it('validates FOX Transfer Factory droppers and MY26 FLOAT X2 / DHX2 rear shocks', () => {
    const ripmoLg = getFrame('openbikespec.org/frame/ibis/ripmo/v3/lg');
    const fuelExLLow = getFrame('openbikespec.org/frame/trek/fuel-ex-c/gen6/l-low');
    const sb140Lg = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/lg');
    const sb140Sm = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/sm');
    const sb140StockShock = sb140Lg.stockShockId ? getPart(sb140Lg.stockShockId) : undefined;
    const fuelExStockShock = fuelExLLow.stockShockId ? getPart(fuelExLLow.stockShockId) : undefined;

    // Valid: Ibis Ripmo V3 LG (230x60 shock, 34.9mm internal dropper, 320mm max insertion) accepts
    // MY26 DHX2 Factory 230x60 coil shock and Transfer Factory 34.9x180mm (286mm full insertion)
    const ripmoDhx2TransferBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/fox/dhx2-factory-230x60'),
        getPart('openbikespec.org/part/fox/transfer-factory-34-9-180mm'),
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        ...getBundleParts('openbikespec.org/bundle/shimano/deore-xt-m8200-1x12-10-51t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/shimano/sm-bb93'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-micro-spline'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: ripmoLg },
    );
    expect(ripmoDhx2TransferBuild.status).toBe('compatible');
    expect(ripmoDhx2TransferBuild.mismatches).toEqual([]);
    expect(ripmoDhx2TransferBuild.warnings).toEqual([]);
    expect(ripmoDhx2TransferBuild.unknownParts).toBe(0);

    // Valid: 34.9x150mm Transfer Factory (251mm full insertion) fits Trek Fuel EX Gen 6 L (281mm max)
    // cleanly, while 34.9x180mm (286mm full insertion) triggers SEATPOST_FULL_INSERTION warning
    const fuelEx150 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/transfer-factory-34-9-150mm')],
      { frame: fuelExLLow, stockShock: fuelExStockShock },
    );
    expect(fuelEx150.status).toBe('compatible');
    expect(fuelEx150.mismatches).toEqual([]);
    expect(fuelEx150.warnings).toEqual([]);

    const fuelEx180Warn = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/transfer-factory-34-9-180mm')],
      { frame: fuelExLLow, stockShock: fuelExStockShock },
    );
    expect(fuelEx180Warn.status).toBe('compatible');
    expect(fuelEx180Warn.mismatches).toEqual([]);
    expect(fuelEx180Warn.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    // Valid: 31.6x150mm (253mm) & 31.6x180mm (288mm) fit Yeti SB140 29 LG (316.8mm max) cleanly;
    // SB140 29 SM (242.8mm max) warns SEATPOST_FULL_INSERTION on both
    for (const postId of [
      'openbikespec.org/part/fox/transfer-factory-31-6-150mm',
      'openbikespec.org/part/fox/transfer-factory-31-6-180mm',
    ]) {
      const lgFit = evaluateBuildCompatibility([getPart(postId)], {
        frame: sb140Lg,
        stockShock: sb140StockShock,
      });
      expect(lgFit.status).toBe('compatible');
      expect(lgFit.mismatches).toEqual([]);
      expect(lgFit.warnings).toEqual([]);

      const smWarn = evaluateBuildCompatibility([getPart(postId)], {
        frame: sb140Sm,
        stockShock: sb140StockShock,
      });
      expect(smWarn.status).toBe('compatible');
      expect(smWarn.mismatches).toEqual([]);
      expect(smWarn.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');
    }

    // Valid: synthetic 30.9mm internal-dropper frame accepts 30.9x150mm (253<=265mm) cleanly and
    // warns SEATPOST_FULL_INSERTION on 30.9x180mm (288>265mm)
    const synthetic309Frame = {
      name: 'Synthetic 30.9mm Trail Frame',
      interfaces: [
        {
          role: 'seatpost',
          spec: '30.9',
          params: { diameterMm: 30.9, maxInsertionMm: 265, dropperRouting: 'internal' },
        },
      ],
    };
    const fit309x150 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/transfer-factory-30-9-150mm')],
      { frame: synthetic309Frame },
    );
    expect(fit309x150.status).toBe('compatible');
    expect(fit309x150.mismatches).toEqual([]);
    expect(fit309x150.warnings).toEqual([]);

    const warn309x180 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/transfer-factory-30-9-180mm')],
      { frame: synthetic309Frame },
    );
    expect(warn309x180.status).toBe('compatible');
    expect(warn309x180.mismatches).toEqual([]);
    expect(warn309x180.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    // Invalid: 230x65mm FLOAT X2 Factory and DHX2 Factory reject Ibis Ripmo V3 (230x60mm shock)
    for (const shockId of [
      'openbikespec.org/part/fox/float-x2-factory-230x65',
      'openbikespec.org/part/fox/dhx2-factory-230x65',
    ]) {
      const wrongShock = evaluateBuildCompatibility([getPart(shockId)], { frame: ripmoLg });
      expect(wrongShock.status).toBe('mismatch');
      expect(wrongShock.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);
    }

    // Invalid: 30.9mm and 31.6mm Transfer Factory posts mismatch 34.9mm Ripmo V3 seat tube;
    // 34.9mm Transfer Factory post mismatches 31.6mm Yeti SB140 seat tube
    for (const wrongPostId of [
      'openbikespec.org/part/fox/transfer-factory-30-9-150mm',
      'openbikespec.org/part/fox/transfer-factory-30-9-180mm',
      'openbikespec.org/part/fox/transfer-factory-31-6-150mm',
      'openbikespec.org/part/fox/transfer-factory-31-6-180mm',
    ]) {
      const wrongDia = evaluateBuildCompatibility([getPart(wrongPostId)], { frame: ripmoLg });
      expect(wrongDia.status).toBe('mismatch');
      expect(wrongDia.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);
    }

    const post349OnSb140 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/transfer-factory-34-9-150mm')],
      { frame: sb140Lg, stockShock: sb140StockShock },
    );
    expect(post349OnSb140.status).toBe('mismatch');
    expect(post349OnSb140.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);
  });

  it('validates SRAM Rival AXS (E1) 2x12 road groupset and 10-36T bundle across road builds', () => {
    const rivalCrank = getPart('openbikespec.org/part/sram/fc-riv-e1-48-35t-170mm');
    const rivalFd = getPart('openbikespec.org/part/sram/fd-riv-e-e1');
    const rivalRd = getPart('openbikespec.org/part/sram/rd-riv-e-e1');
    const rivalCassette = getPart('openbikespec.org/part/sram/cs-xg-1250-d1-10-36t');
    const rivalLevers = getPart('openbikespec.org/part/sram/ed-riv-e1');
    const rivalBundleParts = getBundleParts('openbikespec.org/bundle/sram/rival-axs-2x12-10-36t', {
      includeOptional: false,
    });

    expect(rivalCrank.weightGrams).toBeNull();
    expect(rivalCrank.crankset).toEqual({
      armLengthMm: 170,
      chainrings: [48, 35],
      chainlineMm: 45,
      qFactorMm: 145,
    });
    expect(rivalFd.frontDerailleur).toEqual({
      speeds: 12,
      maxChainringTeeth: 50,
      minTopChainringTeeth: 46,
      maxCapacityTeeth: 13,
      chainlineMm: 45,
    });
    expect(rivalRd.rearDerailleur).toEqual({
      speeds: 12,
      maxCogTeeth: 36,
      minLowCogTeeth: 28,
      minCogTeeth: 10,
      maxFrontChainrings: 2,
    });
    expect(rivalCassette.cassette).toEqual({
      speeds: 12,
      minTeeth: 10,
      maxTeeth: 36,
      cogs: [10, 11, 12, 13, 15, 17, 19, 21, 24, 28, 32, 36],
    });
    expect(rivalLevers.brake).toEqual({
      pistons: 2,
      recommendedRotorThicknessMm: 1.85,
    });
    expect(rivalBundleParts.map((p) => p.id)).toEqual([
      'openbikespec.org/part/sram/fd-riv-e-e1',
      'openbikespec.org/part/sram/rd-riv-e-e1',
      'openbikespec.org/part/sram/cs-xg-1250-d1-10-36t',
      'openbikespec.org/part/sram/fc-riv-e1-48-35t-170mm',
      'openbikespec.org/part/sram/ed-riv-e1',
      'openbikespec.org/part/sram/cn-riv-e1',
    ]);

    const rivalBundleCompat = evaluateBundleCompatibility(
      getBundleParts('openbikespec.org/bundle/sram/rival-axs-2x12-10-36t'),
      undefined,
    );
    expect(rivalBundleCompat.status).toBe('compatible');
    expect(rivalBundleCompat.mismatches).toEqual([]);
    expect(rivalBundleCompat.warnings).toEqual([]);
    expect(rivalBundleCompat.unknownParts).toBe(0);

    // Valid: Canyon Endurace CF R129 (M) + FK0154 + PF86.5 DUB BB + Rival AXS 2x12 10-36T + ERC 1400 XDR
    const enduraceM = getFrame('openbikespec.org/frame/canyon/endurace-cf/r129/m');
    const enduraceFork = enduraceM.stockForkId ? getPart(enduraceM.stockForkId) : undefined;
    const enduraceRivalBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf86-5'),
        ...rivalBundleParts,
        getPart('openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-700x30c'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
      ],
      { frame: enduraceM, stockFork: enduraceFork },
    );
    expect(enduraceRivalBuild.status).toBe('compatible');
    expect(enduraceRivalBuild.mismatches).toEqual([]);
    expect(enduraceRivalBuild.warnings).toEqual([]);
    expect(enduraceRivalBuild.unknownParts).toBe(0);

    // Valid: Trek Domane SL Gen 4 (56) + T47-85.5 DUB BB + Rival AXS 2x12 10-36T + ER 1600 XDR
    const domane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const domane56Fork = domane56.stockForkId ? getPart(domane56.stockForkId) : undefined;
    const domaneRivalBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5'),
        ...rivalBundleParts,
        getPart('openbikespec.org/part/dt-swiss/er-1600-spline-30-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c'),
      ],
      { frame: domane56, stockFork: domane56Fork },
    );
    expect(domaneRivalBuild.status).toBe('compatible');
    expect(domaneRivalBuild.mismatches).toEqual([]);
    expect(domaneRivalBuild.warnings).toEqual([]);
    expect(domaneRivalBuild.unknownParts).toBe(0);

    // Valid: Giant TCR Advanced Pro Gen 10 (M) + PF86.5 DUB BB + Rival AXS 2x12 10-36T
    const tcrM = getFrame('openbikespec.org/frame/giant/tcr-advanced-pro/gen10/m');
    const tcrRivalBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf86-5'),
        ...rivalBundleParts,
        getPart('openbikespec.org/part/dt-swiss/er-1600-spline-30-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-700x28c'),
      ],
      { frame: tcrM },
    );
    expect(tcrRivalBuild.status).toBe('compatible');
    expect(tcrRivalBuild.mismatches).toEqual([]);
    expect(tcrRivalBuild.unknownParts).toBe(0);
    expect(tcrRivalBuild.warnings.every((w) => w.code === 'UNCHECKED_FRONT_WITHOUT_FORK')).toBe(
      true,
    );

    // Valid cross-tier SRAM AXS road pairing: Rival E1 drivetrain with Force XG-1270 10-33T cassette
    const rivalWithForceCassette = evaluateBundleCompatibility(
      [
        rivalFd,
        rivalRd,
        rivalCrank,
        rivalLevers,
        getPart('openbikespec.org/part/sram/cn-riv-e1'),
        getPart('openbikespec.org/part/sram/cs-xg-1270-e1-10-33t'),
      ],
      undefined,
    );
    expect(rivalWithForceCassette.status).toBe('compatible');
    expect(rivalWithForceCassette.mismatches).toEqual([]);
    expect(rivalWithForceCassette.warnings).toEqual([]);

    // Invalid: Rival AXS 12s RD (36T max) rejects 10-44T XPLR cassette and 13-speed 10-46T cassette
    const rivalRdWith44t = evaluateBundleCompatibility(
      [rivalRd, getPart('openbikespec.org/part/sram/cs-xg-1251-d1-10-44t')],
      undefined,
    );
    expect(rivalRdWith44t.status).toBe('mismatch');
    expect(rivalRdWith44t.mismatches.some((m) => m.comparison.key === 'drivetrain::max_cog')).toBe(
      true,
    );

    const rivalRdWith13s = evaluateBundleCompatibility(
      [rivalRd, getPart('openbikespec.org/part/sram/cs-xg-1371-e1-10-46t')],
      undefined,
    );
    expect(rivalRdWith13s.status).toBe('mismatch');
    expect(rivalRdWith13s.mismatches.some((m) => m.comparison.key === 'drivetrain::speeds')).toBe(
      true,
    );

    // Invalid: Rival AXS FD rejects 1x Rival XPLR crankset, clamp-only frame, and 1x-only MTB frame
    const rivalFdWith1x = evaluateBundleCompatibility(
      [rivalFd, getPart('openbikespec.org/part/sram/fc-riv-1w-d1-40t-170mm')],
      undefined,
    );
    expect(rivalFdWith1x.status).toBe('mismatch');
    expect(
      rivalFdWith1x.mismatches.some((m) => m.comparison.key === 'front_derailleur::chainrings'),
    ).toBe(true);

    const midnightSpecial54 = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const rivalFdOnClampFrame = evaluateBuildCompatibility([rivalFd], {
      frame: midnightSpecial54,
    });
    expect(rivalFdOnClampFrame.status).toBe('mismatch');
    expect(
      rivalFdOnClampFrame.mismatches.some((m) => m.comparison.role === 'front_derailleur_mount'),
    ).toBe(true);

    const tallboyMLow = getFrame('openbikespec.org/frame/santa-cruz/tallboy-cc/v5/m-low');
    const rivalFdOn1xFrame = evaluateBuildCompatibility([rivalFd], { frame: tallboyMLow });
    expect(rivalFdOn1xFrame.status).toBe('mismatch');
    expect(
      rivalFdOn1xFrame.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur'),
    ).toBe(true);

    // Invalid: XG-1250 XDR cassette mismatches HG-11 wheelset and Shimano HG+ chain;
    // DUB road 2x crankset mismatches BSA-73 MTB shell and Shimano HTII BB
    const rivalCassetteOnHg11 = evaluateBundleCompatibility(
      [rivalCassette, getPart('openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-hg-11')],
      undefined,
    );
    expect(rivalCassetteOnHg11.status).toBe('mismatch');
    expect(rivalCassetteOnHg11.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const rivalCassetteWithShimanoChain = evaluateBundleCompatibility(
      [rivalCassette, getPart('openbikespec.org/part/shimano/cn-m8100')],
      undefined,
    );
    expect(rivalCassetteWithShimanoChain.status).toBe('mismatch');
    expect(
      rivalCassetteWithShimanoChain.mismatches.some((m) => m.comparison.role === 'chain_profile'),
    ).toBe(true);

    const haydukeLg = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');
    const rivalCrankOnBsa73 = evaluateBuildCompatibility([rivalCrank], { frame: haydukeLg });
    expect(rivalCrankOnBsa73.status).toBe('mismatch');
    expect(
      rivalCrankOnBsa73.mismatches.some((m) => m.comparison.key === 'crank_spindle::shell_width'),
    ).toBe(true);

    const rivalCrankOnShimanoBb = evaluateBundleCompatibility(
      [rivalCrank, getPart('openbikespec.org/part/shimano/sm-bbr60-bsa')],
      undefined,
    );
    expect(rivalCrankOnShimanoBb.status).toBe('mismatch');
    expect(
      rivalCrankOnShimanoBb.mismatches.some((m) => m.comparison.role === 'crank_spindle'),
    ).toBe(true);

    // Invalid: Rival E1 HRD levers reject post-mount frame, 22.2mm MTB bar, and Shimano Di2 RD
    const rivalLeversMismatches = evaluateBuildCompatibility(
      [
        rivalLevers,
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/shimano/rd-r8150'),
      ],
      { frame: haydukeLg },
    );
    expect(rivalLeversMismatches.status).toBe('mismatch');
    expect(
      rivalLeversMismatches.mismatches.some((m) => m.comparison.role === 'brake_mount'),
    ).toBe(true);
    expect(
      rivalLeversMismatches.mismatches.some((m) => m.comparison.role === 'control_clamp'),
    ).toBe(true);
    expect(
      rivalLeversMismatches.mismatches.some((m) => m.comparison.role === 'shift_actuation'),
    ).toBe(true);

    // 1. 1x-only RD-RIV1-E-D1 (maxFrontChainrings: 1) mismatches 2x Rival crankset and FD.
    const rival2xWith1xXplrRd = evaluateBundleCompatibility(
      [
        rivalFd,
        rivalCrank,
        rivalCassette,
        getPart('openbikespec.org/part/sram/rd-riv1-e-d1'),
      ],
      undefined,
    );
    expect(rival2xWith1xXplrRd.status).toBe('mismatch');
    expect(
      rival2xWith1xXplrRd.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::rd_front_chainrings',
      ),
    ).toBe(true);

    // 2. frontDerailleur.speeds (12s) mismatches 13s Force XPLR RD and cassette.
    const rival12FdWith13sXplr = evaluateBundleCompatibility(
      [
        rivalFd,
        rivalCrank,
        getPart('openbikespec.org/part/sram/rd-frc-1e-e1'),
        getPart('openbikespec.org/part/sram/cs-xg-1371-e1-10-46t'),
      ],
      undefined,
    );
    expect(rival12FdWith13sXplr.status).toBe('mismatch');
    expect(
      rival12FdWith13sXplr.mismatches.some(
        (m) => m.comparison.key === 'front_derailleur::speeds',
      ),
    ).toBe(true);
  });

  it('evaluates Reserve 30|HD Carbon (29" & MX) and 30|SL Carbon Boost MTB wheelsets across valid, invalid, and MX builds', () => {
    const rsv30Hd29Dt350 = getPart(
      'openbikespec.org/part/reserve/30-hd-carbon-29-boost-dt350-6-bolt-xd',
    );
    const rsv30HdMxDt350 = getPart(
      'openbikespec.org/part/reserve/30-hd-carbon-mx-boost-dt350-6-bolt-xd',
    );
    const rsv30Hd29Sidekick = getPart(
      'openbikespec.org/part/reserve/30-hd-carbon-29-boost-sidekick-6-bolt-xd',
    );
    const rsv30HdMxSidekick = getPart(
      'openbikespec.org/part/reserve/30-hd-carbon-mx-boost-sidekick-6-bolt-xd',
    );
    const rsv30Sl29Dt350 = getPart(
      'openbikespec.org/part/reserve/30-sl-carbon-29-boost-dt350-6-bolt-xd',
    );

    expect(rsv30Hd29Dt350.weightGrams).toBe(1791);
    expect(rsv30HdMxDt350.weightGrams).toBe(1788);
    expect(rsv30Hd29Sidekick.weightGrams).toBe(1894);
    expect(rsv30HdMxSidekick.weightGrams).toBe(1891);
    expect(rsv30Sl29Dt350.weightGrams).toBe(1694);

    for (const wheelset of [
      rsv30Hd29Dt350,
      rsv30HdMxDt350,
      rsv30Hd29Sidekick,
      rsv30HdMxSidekick,
      rsv30Sl29Dt350,
    ]) {
      const wheelBsds = (wheelset.interfaces ?? []).filter((i) => i.role === 'wheel_bsd');
      expect(wheelBsds).toHaveLength(2);
      for (const iface of wheelBsds) {
        expect(iface.params?.internalWidthMm).toBe(30);
        expect(iface.params?.minTireWidthMm).toBe(55);
        expect(iface.params?.maxTireWidthMm).toBe(66);
        expect(iface.params?.maxTirePressureBar).toBe(3.4);
        expect(iface.params?.hookless).toBeUndefined();
      }
    }

    // Valid 29" trail/all-mountain build: Yeti SB140 29 + Lyrik 160mm + 30|HD 29 DT 350 + X0 T-Type + 6-bolt rotors + 29x2.40" tires
    const yetiSb140Md = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/md');
    const lyrik160 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');
    const x0BundleParts = getBundleParts(
      'openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t',
    );
    const valid29TrailBuild = evaluateBuildCompatibility(
      [
        lyrik160,
        rsv30Hd29Dt350,
        ...x0BundleParts,
        getPart('openbikespec.org/part/hope/floating-rotor-200mm-6-bolt'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40'),
      ],
      { frame: yetiSb140Md },
    );
    expect(valid29TrailBuild.status).toBe('compatible');
    expect(valid29TrailBuild.mismatches).toEqual([]);
    expect(valid29TrailBuild.warnings).toEqual([]);

    // Valid 29" lightweight trail/downcountry build: Transition Spur V2 + Pike 120mm + 30|SL 29 DT 350 + GX T-Type + 29x2.25" tire
    const spurLgLow = getFrame('openbikespec.org/frame/transition/spur/v2/lg-low');
    const pike120 = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm');
    const gxTTypeParts = getBundleParts(
      'openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t',
    );
    const valid29SlBuild = evaluateBuildCompatibility(
      [
        pike120,
        rsv30Sl29Dt350,
        ...gxTTypeParts,
        getPart('openbikespec.org/part/hope/floating-rotor-180mm-6-bolt'),
        getPart('openbikespec.org/part/schwalbe/rick-xc-pro-29x2-25'),
      ],
      { frame: spurLgLow },
    );
    expect(valid29SlBuild.status).toBe('compatible');
    expect(valid29SlBuild.mismatches).toEqual([]);
    expect(valid29SlBuild.warnings).toEqual([]);

    // Valid upper tire-width boundary (66 mm = 2.60") on 30|HD 29 e13 Sidekick + Yeti SB140 29 (66 mm clearance)
    const valid26TireBuild = evaluateBuildCompatibility(
      [
        lyrik160,
        rsv30Hd29Sidekick,
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
      ],
      { frame: yetiSb140Md },
    );
    expect(valid26TireBuild.status).toBe('compatible');
    expect(valid26TireBuild.mismatches).toEqual([]);
    expect(valid26TireBuild.warnings).toEqual([]);

    // Invalid: 6-bolt Reserve wheelset rejects Center Lock rotor
    const clRotorMismatch = evaluateBundleCompatibility(
      [rsv30Hd29Dt350, getPart('openbikespec.org/part/magura/mdr-p-cl-203mm')],
      undefined,
    );
    expect(clRotorMismatch.status).toBe('mismatch');
    expect(clRotorMismatch.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);

    // Invalid: XD Reserve wheelset rejects Shimano Micro Spline cassette
    const microSplineMismatch = evaluateBundleCompatibility(
      [rsv30Sl29Dt350, getPart('openbikespec.org/part/shimano/cs-m9101-12-10-51t')],
      undefined,
    );
    expect(microSplineMismatch.status).toBe('mismatch');
    expect(microSplineMismatch.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    // Invalid: 12x148 Boost wheelset rejected on 12x157 Super Boost Pivot Switchblade Gen 3
    const switchbladeMd = getFrame('openbikespec.org/frame/pivot/switchblade/gen3/md-low');
    const superBoostMismatch = evaluateBuildCompatibility([rsv30Hd29Dt350], {
      frame: switchbladeMd,
    });
    expect(superBoostMismatch.status).toBe('mismatch');
    expect(superBoostMismatch.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    // Invalid: 45 mm gravel tire is narrower than Reserve 30|SL's 55 mm (2.2") minimum tire width
    const narrowTireMismatch = evaluateBundleCompatibility(
      [
        rsv30Sl29Dt350,
        getPart('openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x45c'),
      ],
      undefined,
    );
    expect(narrowTireMismatch.status).toBe('mismatch');
    expect(
      narrowTireMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    // Invalid vs valid MX rear wheel size: Stumpjumper 15 S2 (MX-only, 584 mm rear) rejects 29" rear wheelset
    // but accepts 30|HD MX (622 front / 584 rear) paired with a 29" Lyrik 150 mm fork
    const stumpyS2 = getFrame('openbikespec.org/frame/specialized/stumpjumper-15/2025/s2');
    const lyrik150 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-150mm-44mm');
    const stumpyS2With29Wheelset = evaluateBuildCompatibility([lyrik150, rsv30Hd29Dt350], {
      frame: stumpyS2,
    });
    expect(stumpyS2With29Wheelset.status).toBe('mismatch');
    expect(
      stumpyS2With29Wheelset.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd'),
    ).toBe(true);

    const stumpyS2WithMxWheelset = evaluateBuildCompatibility([lyrik150, rsv30HdMxSidekick], {
      frame: stumpyS2,
    });
    expect(stumpyS2WithMxWheelset.status).toBe('compatible');
    expect(stumpyS2WithMxWheelset.mismatches).toEqual([]);
    expect(stumpyS2WithMxWheelset.warnings).toEqual([]);

    // MX wheel-envelope & tire coverage checks on Ibis Ripmo V3 (rear 584 max 63.5 mm) + 29" fork + 30|HD MX:
    const ripmoMd = getFrame('openbikespec.org/frame/ibis/ripmo/v3/md');

    // 1. 27.5x2.60" (66 mm) tire scopes to the MX rear 584 rim and hard-mismatches 63.5 mm rear clearance.
    const mxOversizeRearTire = evaluateBuildCompatibility(
      [
        lyrik160,
        rsv30HdMxDt350,
        getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr'),
      ],
      { frame: ripmoMd },
    );
    expect(mxOversizeRearTire.status).toBe('mismatch');
    expect(
      mxOversizeRearTire.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    // 2. Valid MX build with 29" front + 27.5" rear tires passes cleanly with zero warnings.
    const validMxWithTires = evaluateBuildCompatibility(
      [
        lyrik160,
        rsv30HdMxDt350,
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40'),
      ],
      { frame: ripmoMd },
    );
    expect(validMxWithTires.status).toBe('compatible');
    expect(validMxWithTires.mismatches).toEqual([]);
    expect(validMxWithTires.warnings).toEqual([]);

    // 3. 30|HD MX (622 front / 584 rear) paired with only a 29" tire warns that rear 584 rim is uncovered.
    const mxMissing275Tire = evaluateBuildCompatibility(
      [
        lyrik160,
        rsv30HdMxDt350,
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
      ],
      { frame: ripmoMd },
    );
    expect(mxMissing275Tire.status).toBe('compatible');
    expect(mxMissing275Tire.warnings.map((w) => w.code)).toEqual(['MIXED_WHEEL_TIRE_COVERAGE']);
  });

  it('validates Giant Trance X Advanced Gen 2 frames and stock FOX FLOAT X Factory 185x52.5mm trunnion shock', () => {
    const tranceS = getFrame('openbikespec.org/frame/giant/trance-x-advanced/gen2/s-mid');
    const tranceM = getFrame('openbikespec.org/frame/giant/trance-x-advanced/gen2/m-mid');
    const tranceL = getFrame('openbikespec.org/frame/giant/trance-x-advanced/gen2/l-mid');
    const tranceXl = getFrame('openbikespec.org/frame/giant/trance-x-advanced/gen2/xl-mid');
    const stockShock = getPart('openbikespec.org/part/fox/float-x-factory-185x52-5-trunnion');

    // Frame invariants across all 4 sizes (Mid Maestro 3 setting, 140mm Maestro travel, PF41-92, 185x52.5-trunnion, UDH, 136 kg limit)
    for (const f of [tranceS, tranceM, tranceL, tranceXl]) {
      expect(f.stockShockId).toBe(stockShock.id);
      expect(f.maxSystemWeightKg).toBe(136);
      expect(f.geometry?.rearTravelMm).toBe(140);
      expect(f.geometry?.settingLabel).toBe('Mid');
      expect(f.geometry?.fork?.travelMm).toBe(150);
      expect(f.geometry?.fork?.offsetMm).toBe(44);
      expect(f.drivetrain?.frontDerailleurCompatible).toBe(false);
      expect(f.drivetrain?.maxChainring1xTeeth).toBe(34);
    }

    const pf92DubBb = getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92');
    const x0Crank = getPart('openbikespec.org/part/sram/fc-x0-d1-32t-170mm');
    const x0Rd = getPart('openbikespec.org/part/sram/rd-x0-e-b1');
    const x0Cassette = getPart('openbikespec.org/part/sram/cs-xs-1295-a1-10-52t');
    const x0Chain = getPart('openbikespec.org/part/sram/cn-ttyp-x0-a1');
    const axsPod = getPart('openbikespec.org/part/sram/ec-axs-pod-b1');
    const xtCaliper = getPart('openbikespec.org/part/shimano/br-m8120');
    const xtLever = getPart('openbikespec.org/part/shimano/bl-m8100');
    const rsv30Hd29 = getPart('openbikespec.org/part/reserve/30-hd-carbon-29-boost-dt350-6-bolt-xd');
    const rearTire24 = getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40');
    const transfer309_180 = getPart('openbikespec.org/part/fox/transfer-factory-30-9-180mm');
    const transfer309_150 = getPart('openbikespec.org/part/fox/transfer-factory-30-9-150mm');
    const lyrik150 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-150mm-44mm');

    // Valid Trance X Advanced 0 reference drivetrain, brakes, wheels, tire, dropper, and stock shock on M (without bare-frame fork)
    const validTrance0Core = evaluateBuildCompatibility(
      [
        stockShock,
        pf92DubBb,
        x0Crank,
        x0Rd,
        x0Cassette,
        x0Chain,
        axsPod,
        xtCaliper,
        xtLever,
        rsv30Hd29,
        rearTire24,
        transfer309_180,
      ],
      { frame: tranceM },
    );
    expect(validTrance0Core.status).toBe('compatible');
    expect(validTrance0Core.mismatches).toEqual([]);
    expect(validTrance0Core.warnings.map((w) => w.code)).toEqual([
      'UNCHECKED_FRONT_WITHOUT_FORK',
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);

    // Valid M build with 150 mm tapered fork: clears UNCHECKED_FRONT_WITHOUT_FORK; proprietary Flip Chip - Headset omits SHIS, so fork evaluates unknown (unknownParts: 1)
    const validTrance0WithFork = evaluateBuildCompatibility(
      [
        stockShock,
        lyrik150,
        pf92DubBb,
        x0Crank,
        x0Rd,
        x0Cassette,
        x0Chain,
        axsPod,
        xtCaliper,
        xtLever,
        rsv30Hd29,
        rearTire24,
        transfer309_180,
      ],
      { frame: tranceM },
    );
    expect(validTrance0WithFork.status).toBe('no_known_conflicts');
    expect(validTrance0WithFork.mismatches).toEqual([]);
    expect(validTrance0WithFork.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);
    expect(validTrance0WithFork.unknownParts).toBe(1);

    // Seatpost max insertion depth: 180 mm Transfer (288 mm full insertion) fits M (305 mm) cleanly, warns on S (280 mm); 150 mm Transfer (253 mm) fits S cleanly
    const sWith180Dropper = evaluateBuildCompatibility([transfer309_180], { frame: tranceS });
    expect(sWith180Dropper.status).toBe('compatible');
    expect(sWith180Dropper.warnings.some((w) => w.code === 'SEATPOST_FULL_INSERTION')).toBe(true);

    const sWith150Dropper = evaluateBuildCompatibility([transfer309_150], { frame: tranceS });
    expect(sWith150Dropper.status).toBe('compatible');
    expect(sWith150Dropper.warnings).toEqual([]);

    // Invalid: 185x55-trunnion shock (MY23 Trance X / Trance X SX) rejected on 185x52.5-trunnion Trance X Advanced Gen 2, and vice versa on Trek Fuel EX Gen 6
    const wrongStrokeOnTrance = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/float-x-factory-185x55-trunnion')],
      { frame: tranceM },
    );
    expect(wrongStrokeOnTrance.status).toBe('mismatch');
    expect(wrongStrokeOnTrance.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(
      true,
    );

    const tranceShockOnFuelEx = evaluateBuildCompatibility([stockShock], {
      frame: getFrame('openbikespec.org/frame/trek/fuel-ex-c/gen6/m-low'),
    });
    expect(tranceShockOnFuelEx.status).toBe('mismatch');
    expect(tranceShockOnFuelEx.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(
      true,
    );

    // Invalid: BSA-73 bottom bracket rejected on PF41-92 shell
    const bsaBbMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-bsa-a1')],
      { frame: tranceM },
    );
    expect(bsaBbMismatch.status).toBe('mismatch');
    expect(bsaBbMismatch.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // Invalid: 31.6 mm seatpost rejected on 30.9 mm seat tube
    const wrongSeatpost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/transfer-factory-31-6-150mm')],
      { frame: tranceM },
    );
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // Invalid: front derailleur rejected on 1x-only frame
    const fdMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/fd-r8150')],
      { frame: tranceM },
    );
    expect(fdMismatch.status).toBe('mismatch');
    expect(fdMismatch.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur')).toBe(
      true,
    );

    // Invalid: 29x2.60" (66 mm) tire exceeds 2.5" (63.5 mm) rear tire clearance
    const oversizeRearTire = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr')],
      { frame: tranceM },
    );
    expect(oversizeRearTire.status).toBe('mismatch');
    expect(oversizeRearTire.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    // Invalid: 12x142 gravel wheelset rejected on 12x148 Boost dropouts
    const nonBoostWheelset = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr')],
      { frame: tranceM },
    );
    expect(nonBoostWheelset.status).toBe('mismatch');
    expect(nonBoostWheelset.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    // 1. 52 mm Boost MTB crank emits conservative FRAME_CHAINLINE_RANGE warning on 55 mm Trance X.
    const narrowBoostChainline = evaluateBuildCompatibility(
      [pf92DubBb, getPart('openbikespec.org/part/sram/fc-gx-1-c1-32t-170mm')],
      { frame: tranceM },
    );
    expect(narrowBoostChainline.status).toBe('compatible');
    expect(narrowBoostChainline.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);

    // 2. Straight 1-1/8" fork (crown_race 30) and aftermarket SHIS headset evaluate unknown on bare proprietary-headset frame.
    const straightForkUnknown = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/surly/midnight-special-fork-40mm')],
      { frame: tranceM },
    );
    expect(straightForkUnknown.status).toBe('unknown');

    const shisHeadsetUnknown = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40')],
      { frame: tranceM },
    );
    expect(shisHeadsetUnknown.status).toBe('unknown');
  });

  it('validates Tubus Tara, Logo, and Vega touring racks and documents honest unknown rack-mount status', () => {
    const tara = getPart('openbikespec.org/part/tubus/tara-26-28');
    const logoClassic2628 = getPart('openbikespec.org/part/tubus/logo-classic-26-28');
    const logoClassic29 = getPart('openbikespec.org/part/tubus/logo-classic-29');
    const logoEvo = getPart('openbikespec.org/part/tubus/logo-evo-26-28');
    const vegaClassic = getPart('openbikespec.org/part/tubus/vega-classic-26-28');
    const vegaEvo = getPart('openbikespec.org/part/tubus/vega-evo-26-28');

    const expectedRacks = [
      { part: tara, model: 'Tara', sku: '200001-001', weightGrams: 599 },
      { part: logoClassic2628, model: 'Logo Classic', sku: '80001', weightGrams: 830 },
      { part: logoClassic29, model: 'Logo Classic', sku: '82001', weightGrams: 920 },
      { part: logoEvo, model: 'Logo Evo', sku: '80100', weightGrams: 866 },
      { part: vegaClassic, model: 'Vega Classic', sku: '44000', weightGrams: 628 },
      { part: vegaEvo, model: 'Vega Evo', sku: '44100', weightGrams: 582 },
    ];
    for (const { part, model, sku, weightGrams } of expectedRacks) {
      expect(part.type).toBe('rack');
      expect(part.brand).toBe('Tubus');
      expect(part.model).toBe(model);
      expect(part.sku).toBe(sku);
      expect(part.weightGrams).toBe(weightGrams);
      expect(part.weightSource).toBe('claimed');
      expect(part.interfaces).toBeUndefined();
    }

    // Rack parts currently omit interfaces (first rack brand in catalog; rack-mount compatibility deferred in review-inbox.md Run 56)
    // and therefore evaluate as honest unknown on rack-equipped frames/forks without false passes or false mismatches.
    const topstone56 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/56');
    const topstoneFork = topstone56.stockForkId ? getPart(topstone56.stockForkId) : undefined;
    expect(topstoneFork?.mounts?.some((m) => m.kind === 'rack' && m.maxLoadKg === 18)).toBe(true);

    const taraOnTopstone = evaluateBuildCompatibility([tara], {
      frame: topstone56,
      stockFork: topstoneFork,
    });
    expect(taraOnTopstone.status).toBe('unknown');
    expect(taraOnTopstone.checkedParts).toBe(0);
    expect(taraOnTopstone.unknownParts).toBe(1);
    expect(taraOnTopstone.mismatches).toEqual([]);
    expect(taraOnTopstone.warnings).toEqual([]);

    const haydukeLg = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');
    const forkYeah = getPart('openbikespec.org/part/esker/fork-yeah');
    expect(haydukeLg.mounts?.some((m) => m.kind === 'rack')).toBe(true);
    const logo29OnHayduke = evaluateBuildCompatibility([logoClassic29], {
      frame: haydukeLg,
      stockFork: forkYeah,
    });
    expect(logo29OnHayduke.status).toBe('unknown');
    expect(logo29OnHayduke.unknownParts).toBe(1);
    expect(logo29OnHayduke.mismatches).toEqual([]);

    const checkpointM = getFrame('openbikespec.org/frame/trek/checkpoint-sl/gen3/m');
    const checkpointFork = checkpointM.stockForkId ? getPart(checkpointM.stockForkId) : undefined;
    for (const rearRack of [logoClassic2628, logoEvo, vegaClassic, vegaEvo]) {
      const res = evaluateBuildCompatibility([rearRack], {
        frame: checkpointM,
        stockFork: checkpointFork,
      });
      expect(res.status).toBe('unknown');
      expect(res.unknownParts).toBe(1);
      expect(res.mismatches).toEqual([]);
    }

    // Adding front and rear Tubus racks to a fully compatible bikepacking build preserves zero mismatches
    // and downgrades overall status from compatible to no_known_conflicts with exactly 2 unknown rack parts.
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    const loadedCutthroatBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/sram/fc-gx-d1-32t-170mm'),
        getPart('openbikespec.org/part/sram/rd-gx-e-b1'),
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-ttyp-gx-a1'),
        getPart('openbikespec.org/part/sram/ed-riv-d1'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
        tara,
        logoClassic29,
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(loadedCutthroatBuild.status).toBe('no_known_conflicts');
    expect(loadedCutthroatBuild.mismatches).toEqual([]);
    expect(loadedCutthroatBuild.warnings.map((w) => w.code)).toEqual([
      'CRANK_SPINDLE_SPACER_REQUIRED',
    ]);
    expect(loadedCutthroatBuild.checkedParts).toBe(13);
    expect(loadedCutthroatBuild.unknownParts).toBe(2);

    // Known Layer 3 blind spots tracked in review-inbox.md (Run 56):
    // 1. Lowrider Tara on a suspension fork evaluates unknown (not mismatch) until rack-mount matching exists.
    const taraOnSuspensionFork = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'), tara],
      { frame: haydukeLg },
    );
    expect(taraOnSuspensionFork.status).toBe('no_known_conflicts');
    expect(taraOnSuspensionFork.mismatches).toEqual([]);
    expect(taraOnSuspensionFork.unknownParts).toBe(1);

    // 2. Rear rack on a rack-less road frame evaluates unknown (not mismatch) until rack-mount matching exists.
    const tcrM = getFrame('openbikespec.org/frame/giant/tcr-advanced-pro/gen10/m');
    const logoOnRacklessRoad = evaluateBuildCompatibility([logoClassic2628], { frame: tcrM });
    expect(logoOnRacklessRoad.status).toBe('unknown');
    expect(logoOnRacklessRoad.mismatches).toEqual([]);
    expect(logoOnRacklessRoad.unknownParts).toBe(1);
  });

  it('validates Cane Creek Kitsuma G2 Air shocks and Helm MKII Air 29er forks across MTB builds', () => {
    const kitsuma210x55 = getPart('openbikespec.org/part/cane-creek/kitsuma-g2-air-210x55');
    const kitsuma230x60 = getPart('openbikespec.org/part/cane-creek/kitsuma-g2-air-230x60');
    const kitsuma230x65 = getPart('openbikespec.org/part/cane-creek/kitsuma-g2-air-230x65');
    const kitsuma205Trunnion = getPart(
      'openbikespec.org/part/cane-creek/kitsuma-g2-air-205x60-trunnion',
    );
    const helm150 = getPart('openbikespec.org/part/cane-creek/helm-mkii-air-29-150mm-44mm');
    const helm160 = getPart('openbikespec.org/part/cane-creek/helm-mkii-air-29-160mm-44mm');

    const expectedShocks = [
      { part: kitsuma210x55, sku: 'BCD2004', spec: '210x55', eye: 210, stroke: 55 },
      { part: kitsuma230x60, sku: 'BCD2006', spec: '230x60', eye: 230, stroke: 60 },
      { part: kitsuma230x65, sku: 'BCD2008', spec: '230x65', eye: 230, stroke: 65 },
      { part: kitsuma205Trunnion, sku: 'BCD2018', spec: '205x60-trunnion', eye: 205, stroke: 60 },
    ];
    for (const { part, sku, spec, eye, stroke } of expectedShocks) {
      expect(part.type).toBe('rear_shock');
      expect(part.brand).toBe('Cane Creek');
      expect(part.model).toBe('Kitsuma G2 Air');
      expect(part.sku).toBe(sku);
      expect(part.weightGrams).toBeNull();
      expect(part.weightSource).toBeUndefined();
      expect(part.provenance?.originCountries).toEqual(['US']);
      const shockIface = part.interfaces?.find((i) => i.role === 'rear_shock');
      expect(shockIface?.spec).toBe(spec);
      expect(shockIface?.params).toEqual({ eyeToEyeMm: eye, strokeMm: stroke });
    }

    for (const { part, travelMm, axleToCrownMm } of [
      { part: helm150, travelMm: 150, axleToCrownMm: 563 },
      { part: helm160, travelMm: 160, axleToCrownMm: 573 },
    ]) {
      expect(part.type).toBe('fork');
      expect(part.brand).toBe('Cane Creek');
      expect(part.model).toBe('Helm MKII Air');
      expect(part.weightGrams).toBeNull();
      expect(part.weightSource).toBeUndefined();
      expect(part.provenance?.originCountries).toEqual([]);
      expect(part.fork).toEqual({ offsetMm: 44, axleToCrownMm, travelMm });
      expect(part.mounts?.[0]?.bolts).toBe(3);
      expect(part.clearances).toEqual([
        { bsdMm: 622, position: 'front', maxTireWidthMm: 64, withFendersMm: 63.5 },
        { bsdMm: 584, position: 'front', maxTireWidthMm: 75, withFendersMm: 63.5 },
      ]);
    }

    // Valid build 1: Yeti SB140 29 (LG) with Kitsuma G2 Air 210x55 + Helm MKII Air 29" 160mm + X0 T-Type
    const sb140Lg = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/lg');
    const yetiCaneCreekBuild = evaluateBuildCompatibility(
      [
        kitsuma210x55,
        helm160,
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40'),
      ],
      { frame: sb140Lg },
    );
    expect(yetiCaneCreekBuild.status).toBe('compatible');
    expect(yetiCaneCreekBuild.mismatches).toEqual([]);
    expect(yetiCaneCreekBuild.warnings).toEqual([]);
    expect(yetiCaneCreekBuild.unknownParts).toBe(0);

    // Valid build 2: Ibis Ripmo V3 (MD) with Kitsuma G2 Air 230x60 + Helm MKII Air 29" 160mm + XTR M9100
    const ripmoMd = getFrame('openbikespec.org/frame/ibis/ripmo/v3/md');
    const ripmoCaneCreekBuild = evaluateBuildCompatibility(
      [
        kitsuma230x60,
        helm160,
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/fox/transfer-factory-34-9-180mm'),
        ...getBundleParts('openbikespec.org/bundle/shimano/xtr-m9100-1x12-10-51t'),
        getPart('openbikespec.org/part/shimano/bl-m9120'),
        getPart('openbikespec.org/part/shimano/br-m9120'),
        getPart('openbikespec.org/part/shimano/rt-cl800-203mm'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-micro-spline'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
      ],
      { frame: ripmoMd },
    );
    expect(ripmoCaneCreekBuild.status).toBe('compatible');
    expect(ripmoCaneCreekBuild.mismatches).toEqual([]);
    expect(ripmoCaneCreekBuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(ripmoCaneCreekBuild.unknownParts).toBe(0);

    // Valid build 3: Helm MKII Air 29" 150mm + Kitsuma G2 Air 210x55 on Specialized Stumpjumper 15 (S4)
    const sj15S4 = getFrame('openbikespec.org/frame/specialized/stumpjumper-15/2025/s4');
    const sj15CaneCreekBuild = evaluateBuildCompatibility(
      [
        kitsuma210x55,
        helm150,
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
      ],
      { frame: sj15S4 },
    );
    expect(sj15CaneCreekBuild.status).toBe('compatible');
    expect(sj15CaneCreekBuild.mismatches).toEqual([]);
    expect(sj15CaneCreekBuild.warnings).toEqual([]);
    expect(sj15CaneCreekBuild.unknownParts).toBe(0);

    // Valid dual-wheel clearance: Helm MKII Air 29"/27.5+ (584 -> 75mm) accepts 27.5x2.50" (63mm) cleanly
    const sc5010 = getFrame('openbikespec.org/frame/santa-cruz/5010-cc/v4/m-low');
    const sc5010Shock = sc5010.stockShockId ? getPart(sc5010.stockShockId) : undefined;
    const helm275PlusBuild = evaluateBuildCompatibility(
      [
        helm150,
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd'),
        getPart('openbikespec.org/part/schwalbe/albert-radial-trail-pro-27-5x2-50'),
      ],
      { frame: sc5010, stockShock: sc5010Shock },
    );
    expect(helm275PlusBuild.status).toBe('compatible');
    expect(helm275PlusBuild.mismatches).toEqual([]);
    expect(helm275PlusBuild.warnings).toEqual([]);

    // Invalid shock builds: wrong eye-to-eye/stroke and trunnion vs standard eyelet mismatches
    const wrongShockOnSb140 = evaluateBuildCompatibility([kitsuma230x60], { frame: sb140Lg });
    expect(wrongShockOnSb140.status).toBe('mismatch');
    expect(wrongShockOnSb140.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);

    const longStrokeOnRipmo = evaluateBuildCompatibility([kitsuma230x65], { frame: ripmoMd });
    expect(longStrokeOnRipmo.status).toBe('mismatch');
    expect(longStrokeOnRipmo.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);

    const switchbladeMdLow = getFrame('openbikespec.org/frame/pivot/switchblade/gen3/md-low');
    const wrongTrunnionOnSwitchblade = evaluateBuildCompatibility([kitsuma205Trunnion], {
      frame: switchbladeMdLow,
    });
    expect(wrongTrunnionOnSwitchblade.status).toBe('mismatch');
    expect(
      wrongTrunnionOnSwitchblade.mismatches.some((m) => m.comparison.role === 'rear_shock'),
    ).toBe(true);

    const trunnionOnStandardRipmo = evaluateBuildCompatibility([kitsuma205Trunnion], {
      frame: ripmoMd,
    });
    expect(trunnionOnStandardRipmo.status).toBe('mismatch');
    expect(
      trunnionOnStandardRipmo.mismatches.some((m) => m.comparison.role === 'rear_shock'),
    ).toBe(true);

    // Invalid fork builds: 160mm rotor below 180mm native minimum, 29x2.60" (66mm > 64mm) tire, 12x100 front axle, flat-mount caliper
    const helmSmallRotor = evaluateBuildCompatibility(
      [helm150, getPart('openbikespec.org/part/shimano/rt-cl800-160mm')],
      { frame: sb140Lg },
    );
    expect(helmSmallRotor.status).toBe('mismatch');
    expect(
      helmSmallRotor.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Unpositioned 29x2.60" (66mm) tire fits SB140 rear (66mm) but warns on Helm MKII front (64mm); front-positioned rejects
    const rekon26 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
    const helmWide29TireWarn = evaluateBuildCompatibility(
      [
        helm160,
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
        rekon26,
      ],
      { frame: sb140Lg },
    );
    expect(helmWide29TireWarn.status).toBe('compatible');
    expect(helmWide29TireWarn.warnings.map((w) => w.code)).toContain('TIRE_POSITION_CLEARANCE');

    const frontRekon26: CompatibilityPart = {
      ...rekon26,
      interfaces: (rekon26.interfaces ?? []).map((iface) =>
        iface.role === 'wheel_bsd' ? { ...iface, position: 'front' } : iface,
      ),
    };
    const helmWide29TireMismatch = evaluateBuildCompatibility(
      [
        helm160,
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
        frontRekon26,
      ],
      { frame: sb140Lg },
    );
    expect(helmWide29TireMismatch.status).toBe('mismatch');
    expect(
      helmWide29TireMismatch.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    const helmNonBoostWheel = evaluateBuildCompatibility(
      [helm150, getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr')],
      { frame: sb140Lg },
    );
    expect(helmNonBoostWheel.status).toBe('mismatch');
    expect(helmNonBoostWheel.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);

    const helmFlatMountCaliper = evaluateBuildCompatibility(
      [helm150, getPart('openbikespec.org/part/shimano/br-r8170-f')],
      { frame: sb140Lg },
    );
    expect(helmFlatMountCaliper.status).toBe('mismatch');
    expect(helmFlatMountCaliper.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(
      true,
    );

    // Documented Layer 3 non-goal (Pass B Cut): brand-specific 3D caliper clearance caveat (Hope Tech 4 V4 on 180mm direct post-mount)
    const helmHope180Caveat = evaluateBuildCompatibility(
      [
        helm160,
        getPart('openbikespec.org/part/hope/tech-4-v4'),
        getPart('openbikespec.org/part/hope/floating-rotor-180mm-6-bolt'),
      ],
      { frame: sb140Lg },
    );
    expect(helmHope180Caveat.status).toBe('compatible');
    expect(helmHope180Caveat.mismatches).toEqual([]);
  });

  it('validates Reserve 40|44 GR gravel and 42|49 TA road wheelsets across Crux, Domane, and Endurace builds', () => {
    const rsv4044Hg = getPart('openbikespec.org/part/reserve/40-44-gr-700c-dt350-centerlock-hg-11');
    const rsv4044Xdr = getPart('openbikespec.org/part/reserve/40-44-gr-700c-dt350-centerlock-xdr');
    const rsv4249Hg = getPart('openbikespec.org/part/reserve/42-49-ta-700c-dt350-centerlock-hg-11');
    const rsv4249Xdr = getPart('openbikespec.org/part/reserve/42-49-ta-700c-dt350-centerlock-xdr');

    // Verify asymmetric front/rear internal widths, semi-hooked flag, tire ranges, pressure limits, and honest null weights
    for (const wheelset of [rsv4044Hg, rsv4044Xdr]) {
      expect(wheelset.weightGrams).toBeNull();
      expect(wheelset.weightSource).toBeUndefined();
      const front = wheelset.interfaces?.find(
        (i) => i.role === 'wheel_bsd' && i.position === 'front',
      );
      const rear = wheelset.interfaces?.find(
        (i) => i.role === 'wheel_bsd' && i.position === 'rear',
      );
      expect(front?.spec).toBe('622');
      expect(rear?.spec).toBe('622');
      expect(front?.params).toEqual({
        internalWidthMm: 27.4,
        hookless: false,
        minTireWidthMm: 35,
        maxTireWidthMm: 55,
        maxTirePressureBar: 5.5,
      });
      expect(rear?.params).toEqual({
        internalWidthMm: 27,
        hookless: false,
        minTireWidthMm: 35,
        maxTireWidthMm: 55,
        maxTirePressureBar: 5.5,
      });
    }

    for (const wheelset of [rsv4249Hg, rsv4249Xdr]) {
      expect(wheelset.weightGrams).toBeNull();
      expect(wheelset.weightSource).toBeUndefined();
      const front = wheelset.interfaces?.find(
        (i) => i.role === 'wheel_bsd' && i.position === 'front',
      );
      const rear = wheelset.interfaces?.find(
        (i) => i.role === 'wheel_bsd' && i.position === 'rear',
      );
      expect(front?.spec).toBe('622');
      expect(rear?.spec).toBe('622');
      expect(front?.params).toEqual({
        internalWidthMm: 25.4,
        hookless: false,
        minTireWidthMm: 28,
        maxTireWidthMm: 40,
        maxTirePressureBar: 6.9,
      });
      expect(rear?.params).toEqual({
        internalWidthMm: 24.8,
        hookless: false,
        minTireWidthMm: 28,
        maxTireWidthMm: 40,
        maxTirePressureBar: 6.9,
      });
    }

    // Valid gravel build 1: Specialized S-Works Crux (56) + Reserve 40|44 GR XDR + SRAM Force XPLR AXS 1x13 + 700x45c
    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const cruxFork = crux56.stockForkId ? getPart(crux56.stockForkId) : undefined;
    const validCruxXplrBuild = evaluateBuildCompatibility(
      [
        rsv4044Xdr,
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x45c'),
      ],
      { frame: crux56, stockFork: cruxFork },
    );
    expect(validCruxXplrBuild.status).toBe('compatible');
    expect(validCruxXplrBuild.mismatches).toEqual([]);
    expect(validCruxXplrBuild.warnings).toEqual([]);

    // Valid gravel build 2: Specialized S-Works Crux (56) + Reserve 40|44 GR HG-11 + Shimano GRX RX820 2x12 + 700x40c
    const validCruxGrxBuild = evaluateBuildCompatibility(
      [
        rsv4044Hg,
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/schwalbe/g-one-rs-pro-700x40c'),
      ],
      { frame: crux56, stockFork: cruxFork },
    );
    expect(validCruxGrxBuild.status).toBe('compatible');
    expect(validCruxGrxBuild.mismatches).toEqual([]);
    expect(validCruxGrxBuild.warnings).toEqual([]);

    // Valid endurance road build 1: Trek Domane SL Gen 4 (56) + Reserve 42|49 TA HG-11 + Shimano Ultegra Di2 R8170 + 700x30c
    const domane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const domaneFork = domane56.stockForkId ? getPart(domane56.stockForkId) : undefined;
    const ultegraNoBsa = getBundleParts(
      'openbikespec.org/bundle/shimano/ultegra-di2-r8170-2x12-11-34t',
    ).filter((p) => p.type !== 'bottom_bracket');
    const validDomaneUltegraBuild = evaluateBuildCompatibility(
      [
        rsv4249Hg,
        getPart('openbikespec.org/part/chris-king/threadfit-t47-24i'),
        ...ultegraNoBsa,
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-700x30c'),
      ],
      { frame: domane56, stockFork: domaneFork },
    );
    expect(validDomaneUltegraBuild.status).toBe('compatible');
    expect(validDomaneUltegraBuild.mismatches).toEqual([]);
    expect(validDomaneUltegraBuild.warnings).toEqual([]);

    // Valid endurance road build 2: Canyon Endurace CF R129 (M) + Reserve 42|49 TA XDR + SRAM Force AXS 2x12 + 700x32c
    const enduraceM = getFrame('openbikespec.org/frame/canyon/endurace-cf/r129/m');
    const enduraceFork = enduraceM.stockForkId ? getPart(enduraceM.stockForkId) : undefined;
    const forceRoadNoBsa = getBundleParts(
      'openbikespec.org/bundle/sram/force-axs-2x12-10-33t',
    ).filter((p) => p.type !== 'bottom_bracket');
    const validEnduraceForceBuild = evaluateBuildCompatibility(
      [
        rsv4249Xdr,
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf86-5'),
        ...forceRoadNoBsa,
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c'),
      ],
      { frame: enduraceM, stockFork: enduraceFork },
    );
    expect(validEnduraceForceBuild.status).toBe('compatible');
    expect(validEnduraceForceBuild.mismatches).toEqual([]);
    expect(validEnduraceForceBuild.warnings).toEqual([]);

    // Semi-hooked compatibility (hookless: false): non-hookless clincher tire passes on 42|49 TA and 40|44 GR
    const nonHooklessRoadTire: CompatibilityPart = {
      ...getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-700x30c'),
      name: 'Synthetic Clincher 700x30c (Non-Hookless)',
      tire: {
        widthMm: 30,
        tubelessReady: false,
        hooklessCompatible: false,
      },
    };
    const nonHooklessOn4249 = evaluateBundleCompatibility(
      [rsv4249Hg, nonHooklessRoadTire],
      undefined,
    );
    expect(nonHooklessOn4249.status).toBe('compatible');
    expect(nonHooklessOn4249.mismatches).toEqual([]);

    // Invalid tire-width boundaries: 30c below 40|44 GR min (35mm), 57mm above 40|44 GR max (55mm), 45c above 42|49 TA max (40mm)
    const roadTireOn4044 = evaluateBundleCompatibility(
      [rsv4044Hg, getPart('openbikespec.org/part/pirelli/p-zero-race-tlr-700x30c')],
      undefined,
    );
    expect(roadTireOn4044.status).toBe('mismatch');
    expect(roadTireOn4044.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
      true,
    );

    const mtbTireOn4044 = evaluateBundleCompatibility(
      [rsv4044Xdr, getPart('openbikespec.org/part/schwalbe/rick-xc-pro-29x2-25')],
      undefined,
    );
    expect(mtbTireOn4044.status).toBe('mismatch');
    expect(mtbTireOn4044.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
      true,
    );

    const wideGravelTireOn4249 = evaluateBundleCompatibility(
      [
        rsv4249Xdr,
        getPart('openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x45c'),
      ],
      undefined,
    );
    expect(wideGravelTireOn4249.status).toBe('mismatch');
    expect(
      wideGravelTireOn4249.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    // Invalid freehub pairings and valid HG-11 spacer warning
    const xdrCassetteOnHg4044 = evaluateBundleCompatibility(
      [rsv4044Hg, getPart('openbikespec.org/part/sram/cs-xg-1270-e1-10-33t')],
      undefined,
    );
    expect(xdrCassetteOnHg4044.status).toBe('mismatch');
    expect(xdrCassetteOnHg4044.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const hgCassetteOnXdr4249 = evaluateBundleCompatibility(
      [rsv4249Xdr, getPart('openbikespec.org/part/shimano/cs-r8101-12-11-34t')],
      undefined,
    );
    expect(hgCassetteOnXdr4249.status).toBe('mismatch');
    expect(hgCassetteOnXdr4249.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const hg10SpacerWarning = evaluateBundleCompatibility(
      [rsv4044Hg, getPart('openbikespec.org/part/microshift/cs-g104-11-48t')],
      undefined,
    );
    expect(hg10SpacerWarning.status).toBe('compatible');
    expect(hg10SpacerWarning.warnings.some((w) => w.code === 'FREEHUB_SPACER_REQUIRED')).toBe(true);

    // Invalid rotor mount (6-bolt on Center Lock) and axle spacing (12x142 on 12x148 Boost MTB frame)
    const sixBoltMismatch = evaluateBundleCompatibility(
      [rsv4249Hg, getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt')],
      undefined,
    );
    expect(sixBoltMismatch.status).toBe('mismatch');
    expect(sixBoltMismatch.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);

    const boostAxleMismatch = evaluateBuildCompatibility([rsv4044Xdr], {
      frame: getFrame('openbikespec.org/frame/yeti/sb140-29/2026/md'),
    });
    expect(boostAxleMismatch.status).toBe('mismatch');
    expect(boostAxleMismatch.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    // Staggered front/rear internalWidthMm on 42|49 TA (25.4mm front / 24.8mm rear) reports the
    // exact rear position when only rear 24.8mm falls outside a 25-30mm recommended range.
    const asymmetricRimRangeTire: CompatibilityPart = {
      ...getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x32c'),
      name: 'Synthetic 700x32c Tire (25-30mm Recommended Rim)',
      tire: {
        widthMm: 32,
        tubelessReady: true,
        hooklessCompatible: true,
        recommendedRimWidthMm: { min: 25, max: 30 },
      },
    };
    const asymmetricRimWarning = evaluateBundleCompatibility(
      [rsv4249Hg, asymmetricRimRangeTire],
      undefined,
    );
    expect(asymmetricRimWarning.status).toBe('compatible');
    expect(asymmetricRimWarning.warnings).toHaveLength(1);
    expect(asymmetricRimWarning.warnings[0]?.code).toBe('TIRE_RIM_WIDTH_RECOMMENDATION');
    expect(asymmetricRimWarning.warnings[0]?.message).toContain('rear, 24.8mm');
  });

  it('validates SRAM Eagle 70 mechanical T-Type 1x12 drivetrain and HG splined cassette builds', () => {
    const rd70 = getPart('openbikespec.org/part/sram/rd-70-a1');
    const sl70 = getPart('openbikespec.org/part/sram/sl-70-a1');
    const fc70 = getPart('openbikespec.org/part/sram/fc-70-a1-32t-170mm');
    const cs1270 = getPart('openbikespec.org/part/sram/cs-xs-1270-a1-10-52t');
    const cn70 = getPart('openbikespec.org/part/sram/cn-ttyp-70-a1');

    expect(rd70.weightGrams).toBe(415);
    expect(sl70.weightGrams).toBe(145);
    expect(fc70.weightGrams).toBe(895);
    expect(fc70.crankset?.chainlineMm).toBe(55);
    expect(fc70.crankset?.qFactorMm).toBe(174);
    expect(cs1270.weightGrams).toBe(565);
    expect(cs1270.cassette?.minTeeth).toBe(10);
    expect(cs1270.cassette?.maxTeeth).toBe(52);
    expect(cn70.weightGrams).toBe(270);

    // Valid complete 29" trail build: Yeti SB140 (MD) + Eagle 70 bundle + Industry Nine 1/1 HG Boost wheelset
    const yetiMd = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/md');
    const yetiStockShock = yetiMd.stockShockId ? getPart(yetiMd.stockShockId) : undefined;
    const eagle70Parts = getBundleParts(
      'openbikespec.org/bundle/sram/eagle-70-transmission-1x12-10-52t',
    );
    const i9HgWheelset = getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-hg');

    const validYetiEagle70Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        ...eagle70Parts,
        i9HgWheelset,
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-6-bolt'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40'),
      ],
      { frame: yetiMd, stockShock: yetiStockShock },
    );
    expect(validYetiEagle70Build.status).toBe('compatible');
    expect(validYetiEagle70Build.mismatches).toEqual([]);
    expect(validYetiEagle70Build.warnings).toEqual([]);
    expect(validYetiEagle70Build.unknownParts).toBe(0);

    // Valid cross-tier mechanical T-Type mix (SL-70 <-> RD-90) and FC-70 backward compatibility with Eagle 12s
    const crossTierMech = evaluateBundleCompatibility(
      [sl70, getPart('openbikespec.org/part/sram/rd-90-a1')],
      undefined,
    );
    expect(crossTierMech.status).toBe('compatible');
    expect(crossTierMech.mismatches).toEqual([]);

    const fc70LegacyEagle = evaluateBundleCompatibility(
      [
        fc70,
        getPart('openbikespec.org/part/sram/cn-eagl-gx-a1'),
        getPart('openbikespec.org/part/sram/cs-xg-1275-c1-10-52t'),
        getPart('openbikespec.org/part/sram/rd-gx-1e-a1'),
      ],
      undefined,
    );
    expect(fc70LegacyEagle.status).toBe('compatible');
    expect(fc70LegacyEagle.mismatches).toEqual([]);
    expect(fc70LegacyEagle.warnings).toEqual([]);

    // Warning: CS-XS-1270 (HG splined 8/9/10) on HG-11 road/gravel driver requires 1.85mm spacer
    const cs1270OnHg11 = evaluateBundleCompatibility(
      [cs1270, getPart('openbikespec.org/part/reserve/40-44-gr-700c-dt350-centerlock-hg-11')],
      undefined,
    );
    expect(cs1270OnHg11.status).toBe('compatible');
    expect(cs1270OnHg11.mismatches).toEqual([]);
    expect(cs1270OnHg11.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);

    // Invalid freehubs: CS-XS-1270 (HG) rejects XD and Micro Spline Boost wheelsets
    const cs1270OnXd = evaluateBundleCompatibility(
      [cs1270, getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd')],
      undefined,
    );
    expect(cs1270OnXd.status).toBe('mismatch');
    expect(cs1270OnXd.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const cs1270OnMs = evaluateBundleCompatibility(
      [
        cs1270,
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-micro-spline'),
      ],
      undefined,
    );
    expect(cs1270OnMs.status).toBe('mismatch');
    expect(cs1270OnMs.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    // Invalid hanger: RD-70-A1 Full Mount UDH rejects conventional-hanger frame
    const domane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const domane56Fork = domane56.stockForkId ? getPart(domane56.stockForkId) : undefined;
    const rd70OnConventionalHanger = evaluateBuildCompatibility([rd70], {
      frame: domane56,
      stockFork: domane56Fork,
    });
    expect(rd70OnConventionalHanger.status).toBe('mismatch');
    expect(
      rd70OnConventionalHanger.mismatches.some((m) => m.comparison.role === 'derailleur_hanger'),
    ).toBe(true);

    // Invalid shift actuation: mechanical RD-70 rejects AXS Pod; mechanical SL-70 rejects AXS RD-X0
    const rd70WithAxsPod = evaluateBundleCompatibility(
      [rd70, getPart('openbikespec.org/part/sram/ec-axs-pod-b1')],
      undefined,
    );
    expect(rd70WithAxsPod.status).toBe('mismatch');
    expect(rd70WithAxsPod.mismatches.some((m) => m.comparison.role === 'shift_actuation')).toBe(
      true,
    );

    const sl70WithAxsRd = evaluateBundleCompatibility(
      [sl70, getPart('openbikespec.org/part/sram/rd-x0-e-b1')],
      undefined,
    );
    expect(sl70WithAxsRd.status).toBe('mismatch');
    expect(sl70WithAxsRd.mismatches.some((m) => m.comparison.role === 'shift_actuation')).toBe(true);

    // Invalid control clamp: SL-70 (22.2mm flat bar) rejects 23.8mm drop handlebar
    const sl70OnDropBar = evaluateBundleCompatibility(
      [sl70, getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm')],
      undefined,
    );
    expect(sl70OnDropBar.status).toBe('mismatch');
    expect(sl70OnDropBar.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);

    // Invalid chain profiles: T-Type RD-70/CN-70 reject legacy Eagle and Shimano HG+ cassettes
    const rd70WithLegacyEagle = evaluateBundleCompatibility(
      [rd70, getPart('openbikespec.org/part/sram/cs-xg-1275-c1-10-52t')],
      undefined,
    );
    expect(rd70WithLegacyEagle.status).toBe('mismatch');
    expect(rd70WithLegacyEagle.mismatches.some((m) => m.comparison.role === 'chain_profile')).toBe(
      true,
    );

    const cn70WithShimano = evaluateBundleCompatibility(
      [cn70, getPart('openbikespec.org/part/shimano/cs-m9101-12-10-51t')],
      undefined,
    );
    expect(cn70WithShimano.status).toBe('mismatch');
    expect(cn70WithShimano.mismatches.some((m) => m.comparison.role === 'chain_profile')).toBe(
      true,
    );

    // Invalid spindle width: FC-70-A1 DUB MTB Wide rejects road T47-85.5 DUB BB
    const fc70WithRoadBb = evaluateBundleCompatibility(
      [fc70, getPart('openbikespec.org/part/sram/bb-dub-t47-a1-85-5')],
      undefined,
    );
    expect(fc70WithRoadBb.status).toBe('mismatch');
    expect(fc70WithRoadBb.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(true);

    // Mechanical Eagle 70 Transmission mismatches wireless-only Stumpjumper 15 (mechanicalShiftingCompatible: false).
    const stumpyS4 = getFrame('openbikespec.org/frame/specialized/stumpjumper-15/2025/s4');
    const stumpyS4Shock = stumpyS4.stockShockId ? getPart(stumpyS4.stockShockId) : undefined;
    const eagle70OnWirelessOnlyFrame = evaluateBuildCompatibility(eagle70Parts, {
      frame: stumpyS4,
      stockShock: stumpyS4Shock,
    });
    expect(eagle70OnWirelessOnlyFrame.status).toBe('mismatch');
    expect(
      eagle70OnWirelessOnlyFrame.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::mechanical_shifting',
      ),
    ).toBe(true);
  });

  it('validates Specialized Diverge 4 Carbon frames across 1x/2x gravel builds and Future Shock blind spots', () => {
    const divergeSizes = [
      { size: '49', stackMm: 563, reachMm: 365, maxInsertionMm: 175 },
      { size: '52', stackMm: 579, reachMm: 374, maxInsertionMm: 180 },
      { size: '54', stackMm: 592, reachMm: 387, maxInsertionMm: 200 },
      { size: '56', stackMm: 610, reachMm: 400, maxInsertionMm: 240 },
      { size: '58', stackMm: 635, reachMm: 412, maxInsertionMm: 270 },
      { size: '61', stackMm: 659, reachMm: 425, maxInsertionMm: 300 },
    ];

    for (const { size, stackMm, reachMm, maxInsertionMm } of divergeSizes) {
      const frame = getFrame(`openbikespec.org/frame/specialized/diverge-carbon/gen4/${size}`);
      expect(frame.brand).toBe('Specialized');
      expect(frame.model).toBe('Diverge Carbon');
      expect(frame.revision).toBe('gen4');
      expect(frame.weightGrams).toBeNull();
      expect(frame.weightSource).toBeUndefined();
      expect(frame.maxSystemWeightKg).toBe(125);
      expect(frame.stockForkId).toBeUndefined();
      expect(frame.geometry?.stackMm).toBe(stackMm);
      expect(frame.geometry?.reachMm).toBe(reachMm);
      expect(frame.geometry?.fork).toEqual({ offsetMm: 55, axleToCrownMm: 391, travelMm: 0 });
      expect(frame.clearances).toEqual([{ bsdMm: 622, position: 'rear', maxTireWidthMm: 50 }]);
      expect(frame.drivetrain).toEqual({
        frontDerailleurCompatible: true,
        maxChainring1xTeeth: 48,
        maxChainring2xTeeth: 48,
        chainlineRangeMm: { min: 44.5, max: 49 },
        mechanicalShiftingCompatible: true,
      });
      expect(frame.interfaces?.some((i) => i.role === 'headset')).toBe(false);
      const seatpostIface = frame.interfaces?.find((i) => i.role === 'seatpost');
      expect(seatpostIface?.params).toEqual({
        diameterMm: 27.2,
        minInsertionMm: 75,
        maxInsertionMm,
        dropperRouting: 'internal',
      });
      const rearBrake = frame.interfaces?.find((i) => i.role === 'brake_mount');
      expect(rearBrake?.params).toEqual({ nativeRotorMm: 160, maxRotorMm: 180 });
      expect(frame.mounts?.some((m) => m.location === 'rear_dropout' && m.maxLoadKg === 14)).toBe(
        true,
      );
      const seatstayFender = frame.mounts?.find(
        (m) => m.location === 'seatstay' && m.kind === 'fender',
      );
      if (size === '49') {
        expect(seatstayFender?.note).toContain('Integrated rear fender mount');
      } else {
        expect(seatstayFender?.note).toContain('Removable seatstay bridge');
      }
    }

    const diverge56 = getFrame('openbikespec.org/frame/specialized/diverge-carbon/gen4/56');
    const diverge54 = getFrame('openbikespec.org/frame/specialized/diverge-carbon/gen4/54');

    // Valid build 1: Diverge 4 Carbon 56cm + SRAM Force XPLR AXS 1x13 + Reserve 40|44 GR XDR + 700x45c
    // Emits UNCHECKED_FRONT_WITHOUT_FORK because Future Shock 3.0 stockForkId is honestly omitted.
    const divergeForceXplr = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t'),
        getPart('openbikespec.org/part/reserve/40-44-gr-700c-dt350-centerlock-xdr'),
        getPart('openbikespec.org/part/schwalbe/g-one-overland-pro-700x45c'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm'),
      ],
      { frame: diverge56 },
    );
    expect(divergeForceXplr.status).toBe('compatible');
    expect(divergeForceXplr.mismatches).toEqual([]);
    expect(divergeForceXplr.unknownParts).toBe(0);
    expect(divergeForceXplr.warnings.every((w) => w.code === 'UNCHECKED_FRONT_WITHOUT_FORK')).toBe(
      true,
    );
    expect(divergeForceXplr.warnings.length).toBeGreaterThan(0);

    // Valid build 2: Diverge 4 Carbon 54cm + Shimano GRX RX820 2x12 (48/31T, braze-on FD, BSA-68) + 180mm rotor
    const divergeGrx2x = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t'),
        getPart('openbikespec.org/part/reserve/40-44-gr-700c-dt350-centerlock-hg-11'),
        getPart('openbikespec.org/part/pirelli/cinturato-gravel-m-high-performance-700x45c'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-420mm'),
      ],
      { frame: diverge54 },
    );
    expect(divergeGrx2x.status).toBe('compatible');
    expect(divergeGrx2x.mismatches).toEqual([]);
    expect(divergeGrx2x.unknownParts).toBe(0);
    expect(divergeGrx2x.warnings.every((w) => w.code === 'UNCHECKED_FRONT_WITHOUT_FORK')).toBe(
      true,
    );

    // Invalid: 200mm rotor exceeds 180mm rear flat-mount ceiling
    const rotorTooLarge = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock')],
      { frame: diverge56 },
    );
    expect(rotorTooLarge.status).toBe('mismatch');
    expect(rotorTooLarge.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit')).toBe(
      true,
    );

    // Invalid: 29x2.25" (57mm) MTB tire exceeds 700x50mm rear clearance
    const tireTooWide = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/schwalbe/thunder-burt-super-ground-29x2-25')],
      { frame: diverge56 },
    );
    expect(tireTooWide.status).toBe('mismatch');
    expect(tireTooWide.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(true);

    // Invalid: 12x148 Boost rear wheelset rejects 12x142 rear dropouts
    const boostWheel = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd')],
      { frame: diverge56 },
    );
    expect(boostWheel.status).toBe('mismatch');
    expect(boostWheel.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    // Invalid: PF41-86.5 press-fit BB rejects BSA-68 shell
    const pressfitBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf86-5')],
      { frame: diverge56 },
    );
    expect(pressfitBb.status).toBe('mismatch');
    expect(pressfitBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // Invalid: 31.6mm dropper seatpost rejects 27.2mm seat tube
    const wrongSeatpost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm')],
      { frame: diverge56 },
    );
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // Invalid: 50/34T road 2x crankset exceeds 48T maxChainring2xTeeth
    const crankTooLarge = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/sm-bbr60-bsa'),
        getPart('openbikespec.org/part/shimano/fc-r8100-50-34t-170mm'),
      ],
      { frame: diverge56 },
    );
    expect(crankTooLarge.status).toBe('mismatch');
    expect(
      crankTooLarge.mismatches.some((m) => m.comparison.key === 'drivetrain::frame_chainring_clearance'),
    ).toBe(true);

    // 1. Omitted headset & stockForkId leave an aftermarket fork + SHIS headset honest unknown
    //    instead of falsely marking the headset checked off the fork's crown_race.
    const aftermarketForkAndHeadset = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-rudy-ult-a2-700c-40mm-45mm'),
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
      ],
      { frame: diverge56 },
    );
    expect(aftermarketForkAndHeadset.status).toBe('unknown');
    expect(aftermarketForkAndHeadset.unknownParts).toBe(2);
    expect(aftermarketForkAndHeadset.mismatches).toEqual([]);

    // 2. 52mm MTB crank emits a conservative FRAME_CHAINLINE_RANGE warning on 44.5-49mm Diverge 4.
    const mtbWideCrank = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/sram/fc-gx-1-c1-32t-170mm'),
      ],
      { frame: diverge56 },
    );
    expect(mtbWideCrank.status).toBe('compatible');
    expect(mtbWideCrank.mismatches).toEqual([]);
    expect(mtbWideCrank.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);

    // 3. Brand-split SRAM 2x 48/35T passes maxChainring2xTeeth: 48 (Shimano GRX 48/31T envelope).
    const sram2x4835 = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/sram/fc-frc-e1-48-35t-170mm'),
        getPart('openbikespec.org/part/sram/fd-frc-e-e1'),
      ],
      { frame: diverge56 },
    );
    expect(sram2x4835.status).toBe('compatible');
    expect(sram2x4835.mismatches).toEqual([]);
  });

  it('builds valid and invalid 2026 Esker Japhy steel trail hardtail configurations', () => {
    const japhySm = getFrame('openbikespec.org/frame/esker/japhy/2026/sm');
    const japhyMd = getFrame('openbikespec.org/frame/esker/japhy/2026/md');
    const japhyLg = getFrame('openbikespec.org/frame/esker/japhy/2026/lg');
    const japhyXl = getFrame('openbikespec.org/frame/esker/japhy/2026/xl');

    expect(japhySm.weightGrams).toBeNull();
    expect(japhyMd.weightGrams).toBe(2855);
    expect(japhyLg.weightGrams).toBeNull();
    expect(japhyXl.weightGrams).toBeNull();
    expect(japhyMd.geometry?.chainstayRangeMm).toEqual({ min: 430, max: 444 });
    expect(japhySm.mounts?.some((m) => m.location === 'seat_tube')).toBe(false);
    expect(japhyMd.mounts?.some((m) => m.location === 'seat_tube')).toBe(true);

    // Valid build 1: S1/SM with 120mm Pike Ultimate, ZS44/EC44 tapered headset, X0 Eagle Transmission,
    // Motive Silver + 180mm 6-bolt rotors, I9 1/1 Enduro S, Maxxis Rekon 29x2.6", and 150mm PNW dropper (254<=255mm)
    const japhySmX0Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40'),
        getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm'),
        getPart('openbikespec.org/part/pnw-components/loam-lever-gen2'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-motv-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-180mm-6-bolt'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
      ],
      { frame: japhySm },
    );
    expect(japhySmX0Build.status).toBe('compatible');
    expect(japhySmX0Build.mismatches).toEqual([]);
    expect(japhySmX0Build.warnings).toEqual([]);
    expect(japhySmX0Build.unknownParts).toBe(0);

    // Valid build 2: S4/XL with 120mm SID Ultimate, Eagle 70 mechanical Transmission, and 175mm dropper (279<=305mm)
    const japhyXlEagle70Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-sid-ult3-d1-29-120mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40'),
        getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-175mm'),
        getPart('openbikespec.org/part/pnw-components/loam-lever-gen2'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/eagle-70-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-db8-a1'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-180mm-6-bolt'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
      ],
      { frame: japhyXl },
    );
    expect(japhyXlEagle70Build.status).toBe('compatible');
    expect(japhyXlEagle70Build.mismatches).toEqual([]);
    expect(japhyXlEagle70Build.warnings).toEqual([]);
    expect(japhyXlEagle70Build.unknownParts).toBe(0);

    // Seatpost insertion boundary: MD (240mm max) warns on 150mm Loam (254mm full insertion),
    // and LG (270mm max) warns on 175mm Loam (279mm full insertion)
    const japhyMdDropperWarn = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm')],
      { frame: japhyMd },
    );
    expect(japhyMdDropperWarn.status).toBe('compatible');
    expect(japhyMdDropperWarn.mismatches).toEqual([]);
    expect(japhyMdDropperWarn.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    const japhyLgDropperWarn = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-175mm')],
      { frame: japhyLg },
    );
    expect(japhyLgDropperWarn.status).toBe('compatible');
    expect(japhyLgDropperWarn.mismatches).toEqual([]);
    expect(japhyLgDropperWarn.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    // Invalid: straight 1-1/8" EC44/30 headset mismatches tapered 1.5" Pike crown race
    const straightHeadsetWithTaperedFork = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-30'),
      ],
      { frame: japhyMd },
    );
    expect(straightHeadsetWithTaperedFork.status).toBe('mismatch');
    expect(
      straightHeadsetWithTaperedFork.mismatches.some((m) => m.comparison.role === 'crown_race'),
    ).toBe(true);

    // Invalid: ZS56/40 lower headset rejects straight 44mm head tube (EC44/40 or EC44/30)
    const wrongLowerHeadset = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40')],
      { frame: japhyMd },
    );
    expect(wrongLowerHeadset.status).toBe('mismatch');
    expect(wrongLowerHeadset.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // Invalid: 160mm rotor is below the 180mm native post-mount rear UDH Portage plate
    const rotorTooSmall = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt')],
      { frame: japhyMd },
    );
    expect(rotorTooSmall.status).toBe('mismatch');
    expect(
      rotorTooSmall.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Invalid: 12x142 road/gravel rear hub spacing rejects 12x148 Boost Portage dropouts
    const nonBoostWheel = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr')],
      { frame: japhyMd },
    );
    expect(nonBoostWheel.status).toBe('mismatch');
    expect(nonBoostWheel.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    // Invalid: PF41-92 press-fit BB rejects BSA-73 threaded shell
    const pressfitBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92')],
      { frame: japhyMd },
    );
    expect(pressfitBb.status).toBe('mismatch');
    expect(pressfitBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // Invalid: 34.9mm dropper rejects 31.6mm seat tube
    const wrongSeatpost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-34-9-150mm')],
      { frame: japhyMd },
    );
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // Invalid: 40T 1x chainring exceeds 34T maxChainring1xTeeth
    const chainringTooLarge = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: japhyMd },
    );
    expect(chainringTooLarge.status).toBe('mismatch');
    expect(
      chainringTooLarge.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // Invalid: 180mm ZEB Ultimate exceeds Japhy approved 110-130mm fork travel range.
    const overForkedZeb = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-180mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40'),
      ],
      { frame: japhyMd },
    );
    expect(overForkedZeb.status).toBe('mismatch');
    expect(overForkedZeb.mismatches.map((m) => m.comparison.key)).toEqual(['fork::travel_range']);
  });

  it('evaluates OneUp Dropper Post V3, Remote V3, and flat pedals across gravel and MTB builds', () => {
    const v3_272_90 = getPart('openbikespec.org/part/oneup-components/dropper-post-v3-27-2-90mm');
    const v3_272_120 = getPart('openbikespec.org/part/oneup-components/dropper-post-v3-27-2-120mm');
    const v3_309_150 = getPart('openbikespec.org/part/oneup-components/dropper-post-v3-30-9-150mm');
    const v3_316_150 = getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm');
    const remoteV3 = getPart('openbikespec.org/part/oneup-components/dropper-post-remote-v3');
    const compPedals = getPart('openbikespec.org/part/oneup-components/composite-pedals');
    const aluPedals = getPart('openbikespec.org/part/oneup-components/aluminum-pedals');

    for (const post of [v3_272_90, v3_272_120, v3_309_150, v3_316_150]) {
      expect(post.seatpost?.fullInsertionMm).toBeDefined();
      expect(post.seatpost?.stackHeightMm).toBeDefined();
      expect(post.seatpost?.lengthMm).toBeDefined();
      expect((post.seatpost?.fullInsertionMm ?? 0) + (post.seatpost?.stackHeightMm ?? 0)).toBe(
        post.seatpost?.lengthMm,
      );
    }

    // 27.2mm V3 120mm fits Salsa Cutthroat C 56cm and Specialized Diverge 4 56cm (240mm max) cleanly
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatReport = evaluateBuildCompatibility([v3_272_120], { frame: cutthroat56 });
    expect(cutthroatReport.status).toBe('compatible');
    expect(cutthroatReport.mismatches).toEqual([]);
    expect(cutthroatReport.warnings).toEqual([]);

    const diverge56 = getFrame('openbikespec.org/frame/specialized/diverge-carbon/gen4/56');
    const divergeReport = evaluateBuildCompatibility([v3_272_120], { frame: diverge56 });
    expect(divergeReport.status).toBe('compatible');
    expect(divergeReport.mismatches).toEqual([]);
    expect(divergeReport.warnings).toEqual([]);

    // Specialized S-Works Crux 56cm (200mm max insertion): 90mm slams cleanly, 120mm warns
    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const crux90 = evaluateBuildCompatibility([v3_272_90], { frame: crux56 });
    expect(crux90.status).toBe('compatible');
    expect(crux90.mismatches).toEqual([]);
    expect(crux90.warnings).toEqual([]);

    const crux120 = evaluateBuildCompatibility([v3_272_120], { frame: crux56 });
    expect(crux120.status).toBe('compatible');
    expect(crux120.mismatches).toEqual([]);
    expect(crux120.warnings.some((w) => w.code === 'SEATPOST_FULL_INSERTION')).toBe(true);

    // Cannondale Topstone Carbon Gen 3 56cm (170mm Kingpin-limited insertion): even 90mm (181mm) warns
    const topstone56 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/56');
    const topstone90 = evaluateBuildCompatibility([v3_272_90], { frame: topstone56 });
    expect(topstone90.status).toBe('compatible');
    expect(topstone90.mismatches).toEqual([]);
    expect(topstone90.warnings.some((w) => w.code === 'SEATPOST_FULL_INSERTION')).toBe(true);

    // MTB 30.9mm and 31.6mm V3 150mm (244mm full insertion)
    const tranceMid = getFrame('openbikespec.org/frame/giant/trance-x-advanced/gen2/m-mid');
    const tranceReport = evaluateBuildCompatibility([v3_309_150], { frame: tranceMid });
    expect(tranceReport.status).toBe('compatible');
    expect(tranceReport.mismatches).toEqual([]);
    expect(tranceReport.warnings).toEqual([]);

    const japhyMd = getFrame('openbikespec.org/frame/esker/japhy/2026/md');
    const japhyMdReport = evaluateBuildCompatibility([v3_316_150], { frame: japhyMd });
    expect(japhyMdReport.status).toBe('compatible');
    expect(japhyMdReport.mismatches).toEqual([]);
    expect(japhyMdReport.warnings.some((w) => w.code === 'SEATPOST_FULL_INSERTION')).toBe(true);

    const japhyLg = getFrame('openbikespec.org/frame/esker/japhy/2026/lg');
    const japhyLgReport = evaluateBuildCompatibility([v3_316_150], { frame: japhyLg });
    expect(japhyLgReport.status).toBe('compatible');
    expect(japhyLgReport.mismatches).toEqual([]);
    expect(japhyLgReport.warnings).toEqual([]);

    // Seatpost diameter mismatch: 30.9mm post rejected on 27.2mm Cutthroat C
    const wrongDiameter = evaluateBuildCompatibility([v3_309_150], { frame: cutthroat56 });
    expect(wrongDiameter.status).toBe('mismatch');
    expect(wrongDiameter.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // Dropper Remote V3 (22.2mm control_clamp) fits MTB flat bar and rejects 23.8mm drop bar
    const flatBarRemote = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'), remoteV3],
      undefined,
    );
    expect(flatBarRemote.status).toBe('compatible');
    expect(flatBarRemote.mismatches).toEqual([]);

    const dropBarRemote = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm'), remoteV3],
      undefined,
    );
    expect(dropBarRemote.status).toBe('mismatch');
    expect(dropBarRemote.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);

    // Zero-interface flat pedals evaluate cleanly as unknown alongside other catalog pedals
    expect(compPedals.weightGrams).toBe(355);
    expect(aluPedals.weightGrams).toBe(386);
    const pedalReport = evaluateBuildCompatibility([compPedals, aluPedals], undefined);
    expect(pedalReport.status).toBe('unknown');
    expect(pedalReport.checkedParts).toBe(0);
    expect(pedalReport.mismatches).toEqual([]);
  });

  it('evaluates Wolf Tooth ReMote Pro 22.2mm lever and Waveform Aluminum flat pedals', () => {
    const remotePro = getPart('openbikespec.org/part/wolf-tooth-components/remote-pro-22-2mm');
    const waveformLarge = getPart('openbikespec.org/part/wolf-tooth-components/waveform-aluminum-pedals-large');
    const waveformSmall = getPart('openbikespec.org/part/wolf-tooth-components/waveform-aluminum-pedals-small');

    expect(remotePro.weightGrams).toBe(48.5);
    expect(remotePro.sku).toBe('REMOTE-PRO-CLMP');
    expect(remotePro.provenance?.originCountries).toEqual(['US']);
    expect(waveformLarge.weightGrams).toBe(384);
    expect(waveformSmall.weightGrams).toBe(373);
    expect(waveformLarge.provenance?.originCountries).toEqual(['US']);
    expect(waveformSmall.provenance?.originCountries).toEqual(['US']);

    // Valid: ReMote Pro 22.2mm clamp pairs cleanly with 22.2mm MTB handlebar on Esker Japhy build
    const japhyLg = getFrame('openbikespec.org/frame/esker/japhy/2026/lg');
    const validMtbCockpit = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
        remotePro,
      ],
      { frame: japhyLg },
    );
    expect(validMtbCockpit.status).toBe('compatible');
    expect(validMtbCockpit.mismatches).toEqual([]);
    expect(validMtbCockpit.warnings).toEqual([]);
    expect(validMtbCockpit.unknownParts).toBe(0);

    // Adding zero-interface Waveform flat pedals reports no_known_conflicts with 1 unknown part
    const mtbWithLargePedals = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
        remotePro,
        waveformLarge,
      ],
      { frame: japhyLg },
    );
    expect(mtbWithLargePedals.status).toBe('no_known_conflicts');
    expect(mtbWithLargePedals.mismatches).toEqual([]);
    expect(mtbWithLargePedals.warnings).toEqual([]);
    expect(mtbWithLargePedals.unknownParts).toBe(1);

    const standalonePedals = evaluateBuildCompatibility([waveformLarge, waveformSmall], undefined);
    expect(standalonePedals.status).toBe('unknown');
    expect(standalonePedals.checkedParts).toBe(0);
    expect(standalonePedals.mismatches).toEqual([]);

    // Invalid: 22.2mm ReMote Pro clamp rejects 23.8mm drop bars
    for (const dropBarId of [
      'openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm',
      'openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm',
    ]) {
      const onDropBar = evaluateBundleCompatibility([getPart(dropBarId), remotePro], undefined);
      expect(onDropBar.status).toBe('mismatch');
      expect(onDropBar.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);
    }

    // Known Layer 3 blind spot logged in review-inbox.md: mechanical ReMote Pro currently passes
    // alongside hydraulic RockShox Reverb Stealth until dropper_actuation has 2+ non-cable families
    const cableLeverWithHydraulicPost = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/rockshox/sp-rvb-s-c1-31-6-150mm'),
        remotePro,
      ],
      { frame: japhyLg },
    );
    expect(cableLeverWithHydraulicPost.status).toBe('compatible');
    expect(cableLeverWithHydraulicPost.mismatches).toEqual([]);
  });

  it('evaluates Stan\'s Flow MK4 and Crest MK4 29er rims and M-Pulse Boost wheelsets', () => {
    const flowRim = getPart('openbikespec.org/part/stans/flow-mk4-29-32h');
    const crestRim = getPart('openbikespec.org/part/stans/crest-mk4-29-32h');
    const flowXdr = getPart('openbikespec.org/part/stans/flow-mk4-m-pulse-29-boost-6-bolt-xdr');
    const flowMs = getPart(
      'openbikespec.org/part/stans/flow-mk4-m-pulse-29-boost-6-bolt-micro-spline',
    );
    const crestXdr = getPart('openbikespec.org/part/stans/crest-mk4-m-pulse-29-boost-6-bolt-xdr');
    const crestMs = getPart(
      'openbikespec.org/part/stans/crest-mk4-m-pulse-29-boost-6-bolt-micro-spline',
    );

    expect(flowRim.weightGrams).toBe(521);
    expect(flowRim.sku).toBe('RTF490002');
    expect(crestRim.weightGrams).toBe(399);
    expect(crestRim.sku).toBe('RTC490002');
    expect(flowXdr.weightGrams).toBe(1882);
    expect(flowXdr.maxSystemWeightKg).toBe(136);
    expect(flowXdr.sku).toBeUndefined();
    expect(flowMs.weightGrams).toBe(1882);
    expect(flowMs.maxSystemWeightKg).toBe(136);
    expect(crestXdr.weightGrams).toBe(1638);
    expect(crestXdr.maxSystemWeightKg).toBe(109);
    expect(crestXdr.sku).toBeUndefined();
    expect(crestMs.weightGrams).toBe(1638);
    expect(crestMs.maxSystemWeightKg).toBe(109);

    // Valid custom 32H trail wheel build: Flow MK4 rim + Hope Pro 5 Boost 32H hubs on Esker Japhy
    const japhyLg = getFrame('openbikespec.org/frame/esker/japhy/2026/lg');
    const flowHopeBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm'),
        flowRim,
        getPart('openbikespec.org/part/hope/pro-5-front-15x110-6-bolt-32h'),
        getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-xd'),
        getPart('openbikespec.org/part/hope/floating-rotor-180mm-6-bolt'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: japhyLg },
    );
    expect(flowHopeBuild.status).toBe('compatible');
    expect(flowHopeBuild.mismatches).toEqual([]);
    expect(flowHopeBuild.warnings).toEqual([]);
    expect(flowHopeBuild.unknownParts).toBe(0);

    // Valid custom 32H dynamo bikepacking build: Crest MK4 rim + SON 28 15 110 + Hope Pro 5 MS + Aspen 2.40"
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    const crestSonBuild = evaluateBuildCompatibility(
      [
        crestRim,
        getPart('openbikespec.org/part/son/son-28-15-110-6-bolt-32h'),
        getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-micro-spline'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
        getPart('openbikespec.org/part/maxxis/aspen-29x2-40-maxxspeed-120tpi-exo-tr'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(crestSonBuild.status).toBe('compatible');
    expect(crestSonBuild.mismatches).toEqual([]);
    expect(crestSonBuild.warnings).toEqual([]);
    expect(crestSonBuild.unknownParts).toBe(0);

    // Flow MK4 (30mm inner, no artificial hard minTireWidthMm) accepts 57-622 Vittoria Mezcal 29x2.35"
    const flowMezcal = evaluateBundleCompatibility(
      [flowRim, getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35')],
      undefined,
    );
    expect(flowMezcal.status).toBe('compatible');
    expect(flowMezcal.mismatches).toEqual([]);
    expect(flowMezcal.warnings).toEqual([]);

    // Valid Flow MK4 M-Pulse XDR wheelset + XD MTB Transmission cassette emits FREEHUB_SPACER_REQUIRED (1.85mm)
    const ripmoMd = getFrame('openbikespec.org/frame/ibis/ripmo/v3/md');
    const ripmoShock = ripmoMd.stockShockId ? getPart(ripmoMd.stockShockId) : undefined;
    const flowXdrBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        flowXdr,
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40'),
      ],
      { frame: ripmoMd, stockShock: ripmoShock },
    );
    expect(flowXdrBuild.status).toBe('compatible');
    expect(flowXdrBuild.mismatches).toEqual([]);
    expect(flowXdrBuild.warnings.map((w) => w.code)).toContain('FREEHUB_SPACER_REQUIRED');
    expect(flowXdrBuild.unknownParts).toBe(0);

    // Valid Flow MK4 M-Pulse Micro Spline wheelset + Shimano XTR 1x12 build (zero warnings)
    const spurLgLow = getFrame('openbikespec.org/frame/transition/spur/v2/lg-low');
    const spurShock = spurLgLow.stockShockId ? getPart(spurLgLow.stockShockId) : undefined;
    const flowMsBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        flowMs,
        ...getBundleParts('openbikespec.org/bundle/shimano/xtr-m9100-1x12-10-51t'),
        getPart('openbikespec.org/part/hope/floating-rotor-180mm-6-bolt'),
        getPart('openbikespec.org/part/maxxis/forekaster-29x2-40-maxxterra-exo-tr'),
      ],
      { frame: spurLgLow, stockShock: spurShock },
    );
    expect(flowMsBuild.status).toBe('compatible');
    expect(flowMsBuild.mismatches).toEqual([]);
    expect(flowMsBuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(flowMsBuild.unknownParts).toBe(0);

    // Valid Crest MK4 M-Pulse XDR (native XDR cassette, 0 warnings) and Micro Spline builds on Cutthroat C
    const crestXdrBuild = evaluateBuildCompatibility(
      [
        crestXdr,
        getPart('openbikespec.org/part/sram/cs-xg-1251-d1-10-44t'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
        getPart('openbikespec.org/part/schwalbe/g-one-overland-pro-700x45c'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(crestXdrBuild.status).toBe('compatible');
    expect(crestXdrBuild.mismatches).toEqual([]);
    expect(crestXdrBuild.warnings).toEqual([]);
    expect(crestXdrBuild.unknownParts).toBe(0);

    const crestMsBuild = evaluateBuildCompatibility(
      [
        crestMs,
        getPart('openbikespec.org/part/shimano/cs-m8100-12-10-51t'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
        getPart('openbikespec.org/part/schwalbe/thunder-burt-super-ground-29x2-25'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(crestMsBuild.status).toBe('compatible');
    expect(crestMsBuild.mismatches).toEqual([]);
    expect(crestMsBuild.warnings).toEqual([]);
    expect(crestMsBuild.unknownParts).toBe(0);

    // Warning: 25mm Crest MK4 paired with Maxxis WT Minion DHF (recommended 30-35mm rim width)
    const crestWithWtTire = evaluateBundleCompatibility(
      [crestXdr, getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr')],
      undefined,
    );
    expect(crestWithWtTire.status).toBe('compatible');
    expect(crestWithWtTire.mismatches).toEqual([]);
    expect(crestWithWtTire.warnings.map((w) => w.code)).toContain('TIRE_RIM_WIDTH_RECOMMENDATION');

    // Invalid: 32H rim rejects 28H hub; 30mm Flow rim rejects 28mm road tire & 27.5" tire
    const spokeMismatch = evaluateBundleCompatibility(
      [flowRim, getPart('openbikespec.org/part/industry-nine/1-1-front-15x110-6-bolt-28h')],
      undefined,
    );
    expect(spokeMismatch.status).toBe('mismatch');
    expect(spokeMismatch.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);

    const narrowRoadTireOnFlow = evaluateBundleCompatibility(
      [flowRim, getPart('openbikespec.org/part/continental/grand-prix-5000-s-tr-700x28c')],
      undefined,
    );
    expect(narrowRoadTireOnFlow.status).toBe('mismatch');
    expect(
      narrowRoadTireOnFlow.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    const wrongBsdTireOnFlow = evaluateBundleCompatibility(
      [flowRim, getPart('openbikespec.org/part/maxxis/minion-dhf-27-5x2-50-3c-maxxterra-exo-tr')],
      undefined,
    );
    expect(wrongBsdTireOnFlow.status).toBe('mismatch');
    expect(wrongBsdTireOnFlow.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    // Invalid: freehub, rotor_mount, and non-Boost axle mismatches on M-Pulse wheelsets
    const msCassetteOnXdr = evaluateBundleCompatibility(
      [flowXdr, getPart('openbikespec.org/part/shimano/cs-m9101-12-10-51t')],
      undefined,
    );
    expect(msCassetteOnXdr.status).toBe('mismatch');
    expect(msCassetteOnXdr.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const xdCassetteOnMs = evaluateBundleCompatibility(
      [crestMs, getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t')],
      undefined,
    );
    expect(xdCassetteOnMs.status).toBe('mismatch');
    expect(xdCassetteOnMs.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const clRotorOnSixBolt = evaluateBundleCompatibility(
      [flowMs, getPart('openbikespec.org/part/shimano/rt-cl800-180mm')],
      undefined,
    );
    expect(clRotorOnSixBolt.status).toBe('mismatch');
    expect(clRotorOnSixBolt.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);

    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const stigmataFork = stigmataM.stockForkId ? getPart(stigmataM.stockForkId) : undefined;
    const boostOnGravelFrame = evaluateBuildCompatibility([crestXdr], {
      frame: stigmataM,
      stockFork: stigmataFork,
    });
    expect(boostOnGravelFrame.status).toBe('mismatch');
    expect(boostOnGravelFrame.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
      true,
    );
    expect(boostOnGravelFrame.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);
  });

  it('evaluates Tufo Gravel Thundero, Swampero, and Speedero tires across gravel and road builds', () => {
    const thundero40 = getPart('openbikespec.org/part/tufo/gravel-thundero-700x40c');
    const thundero44 = getPart('openbikespec.org/part/tufo/gravel-thundero-700x44c');
    const swampero40 = getPart('openbikespec.org/part/tufo/gravel-swampero-700x40c');
    const swampero44 = getPart('openbikespec.org/part/tufo/gravel-swampero-700x44c');
    const speedero40 = getPart('openbikespec.org/part/tufo/gravel-speedero-700x40c');

    for (const [tire, expectedWeight, expectedWidth, expectedRecRim] of [
      [thundero40, 430, 40, { min: 19, max: 25 }],
      [thundero44, 450, 44, { min: 21, max: 27 }],
      [swampero40, 430, 40, { min: 19, max: 25 }],
      [swampero44, 450, 44, { min: 21, max: 27 }],
      [speedero40, 430, 40, { min: 19, max: 25 }],
    ] as const) {
      expect(tire.weightGrams).toBe(expectedWeight);
      expect(tire.weightSource).toBe('claimed');
      expect(tire.sku).toBeUndefined();
      expect(tire.provenance?.originCountries).toEqual(['CZ']);
      expect(tire.tire?.bsdMm).toBe(622);
      expect(tire.tire?.widthMm).toBe(expectedWidth);
      expect(tire.tire?.tubelessReady).toBe(true);
      expect(tire.tire?.hooklessCompatible).toBe(true);
      expect(tire.tire?.maxHooklessPressureBar).toBeUndefined();
      expect(tire.tire?.recommendedRimWidthMm).toEqual(expectedRecRim);
    }

    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const stigmataFork = stigmataM.stockForkId ? getPart(stigmataM.stockForkId) : undefined;
    const zipp303s = getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr');
    const dtGrc1400 = getPart('openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-xdr');
    const dtG1800 = getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-hg-11');
    const zipp303Xplr = getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr');
    const reserve4249 = getPart('openbikespec.org/part/reserve/42-49-ta-700c-dt350-centerlock-xdr');
    const dtGr1600650b = getPart(
      'openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-xdr',
    );

    // Valid gravel builds: all 5 Tufo tires pass cleanly on 23mm hookless Zipp 303 S & 24mm DT GRC 1400
    for (const wheelset of [zipp303s, dtGrc1400]) {
      for (const tire of [thundero40, thundero44, swampero40, swampero44, speedero40]) {
        const build = evaluateBuildCompatibility([wheelset, tire], {
          frame: stigmataM,
          stockFork: stigmataFork,
        });
        expect(build.status).toBe('compatible');
        expect(build.mismatches).toEqual([]);
        expect(build.warnings).toEqual([]);
        expect(build.unknownParts).toBe(0);
      }
    }

    // Valid gravel build: 44c tires (21-27mm rec) pass cleanly on 26mm DT Swiss G 1800 SPLINE 20
    for (const tire of [thundero44, swampero44]) {
      const build = evaluateBuildCompatibility([dtG1800, tire], {
        frame: stigmataM,
        stockFork: stigmataFork,
      });
      expect(build.status).toBe('compatible');
      expect(build.mismatches).toEqual([]);
      expect(build.warnings).toEqual([]);
      expect(build.unknownParts).toBe(0);
    }

    // Advisory warning: 40c tires (19-25mm rec, 17-30mm possible) on 26mm DT G 1800 & 32mm Zipp 303 XPLR S
    // Note: 32mm also exceeds Tufo's 30mm possible ceiling for 40c; Layer 3 emits a recommendation warning only.
    for (const wideWheelset of [dtG1800, zipp303Xplr]) {
      const wideResult = evaluateBundleCompatibility([wideWheelset, thundero40], undefined);
      expect(wideResult.status).toBe('compatible');
      expect(wideResult.mismatches).toEqual([]);
      expect(wideResult.warnings.map((w) => w.code)).toContain('TIRE_RIM_WIDTH_RECOMMENDATION');
    }

    // Invalid: 44c tires exceed Reserve 42|49 TA 40mm max tire width
    for (const tire44 of [thundero44, swampero44]) {
      const tooWideForRim = evaluateBundleCompatibility([reserve4249, tire44], undefined);
      expect(tooWideForRim.status).toBe('mismatch');
      expect(tooWideForRim.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
        true,
      );
    }

    // Invalid: 700c (622 BSD) Tufo tire rejected on 650b (584 BSD) DT Swiss GR 1600 wheelset
    const wrongBsd = evaluateBundleCompatibility([dtGr1600650b, speedero40], undefined);
    expect(wrongBsd.status).toBe('mismatch');
    expect(wrongBsd.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    // Invalid: 40c and 44c gravel tires exceed Trek Domane SL Gen 4 38mm road clearance
    const domane54 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/54');
    const domaneFork = domane54.stockForkId ? getPart(domane54.stockForkId) : undefined;
    for (const tire of [speedero40, thundero44]) {
      const clearanceFail = evaluateBuildCompatibility([zipp303s, tire], {
        frame: domane54,
        stockFork: domaneFork,
      });
      expect(clearanceFail.status).toBe('mismatch');
      expect(
        clearanceFail.mismatches.some((m) => m.comparison.role === 'tire_clearance'),
      ).toBe(true);
    }
  });

  it('evaluates White Industries CLD/XMR+ hubs, G30 crankset, and External BSA 30mm BB across gravel and MTB builds', () => {
    const cldFront = getPart('openbikespec.org/part/white-industries/cld-front-12x100-centerlock-32h');
    const cldRearHg11 = getPart(
      'openbikespec.org/part/white-industries/cld-rear-12x142-centerlock-32h-hg-11',
    );
    const cldRearXdr = getPart(
      'openbikespec.org/part/white-industries/cld-rear-12x142-centerlock-32h-xdr',
    );
    const xmrBoostFront = getPart(
      'openbikespec.org/part/white-industries/xmr-boost-front-15x110-6-bolt-32h',
    );
    const xmrBoostRearXdr = getPart(
      'openbikespec.org/part/white-industries/xmr-boost-rear-12x148-6-bolt-32h-xdr',
    );
    const xmrBoostRearMs = getPart(
      'openbikespec.org/part/white-industries/xmr-boost-rear-12x148-6-bolt-32h-micro-spline',
    );
    const g30Crank = getPart('openbikespec.org/part/white-industries/g30-40t-170mm');
    const bsa30Bb = getPart('openbikespec.org/part/white-industries/external-bsa-30mm');

    for (const [part, expectedWeight] of [
      [cldFront, 146],
      [cldRearHg11, 280],
      [cldRearXdr, 280],
      [xmrBoostFront, 180],
      [xmrBoostRearXdr, 306],
      [xmrBoostRearMs, 306],
      [bsa30Bb, 83],
    ] as const) {
      expect(part.weightGrams).toBe(expectedWeight);
      expect(part.weightSource).toBe('claimed');
      expect(part.sku).toBeUndefined();
      expect(part.provenance?.originCountries).toEqual(['US']);
    }

    expect(g30Crank.weightGrams).toBeNull();
    expect(g30Crank.weightSource).toBeUndefined();
    expect(g30Crank.sku).toBeUndefined();
    expect(g30Crank.provenance?.originCountries).toEqual(['US']);
    expect(g30Crank.crankset).toEqual({
      armLengthMm: 170,
      chainrings: [40],
      chainlineMm: 46.5,
      qFactorMm: 171,
    });

    // Valid gravel build (BSA-68 + 12x100/12x142 Center Lock CLD XDR + G30 40T + External BSA 30mm BB)
    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const stigmataFork = stigmataM.stockForkId ? getPart(stigmataM.stockForkId) : undefined;
    const cldXdrGravelBuild = evaluateBuildCompatibility(
      [
        cldFront,
        cldRearXdr,
        bsa30Bb,
        g30Crank,
        getPart('openbikespec.org/part/stans/crest-mk4-29-32h'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/sram/cs-xg-1251-d1-10-44t'),
        getPart('openbikespec.org/part/sram/cn-riv-e1'),
        getPart('openbikespec.org/part/sram/rd-riv1-e-d1'),
        getPart('openbikespec.org/part/sram/ed-riv-d1'),
      ],
      { frame: stigmataM, stockFork: stigmataFork },
    );
    expect(cldXdrGravelBuild.status).toBe('compatible');
    expect(cldXdrGravelBuild.mismatches).toEqual([]);
    expect(cldXdrGravelBuild.warnings).toEqual([]);
    expect(cldXdrGravelBuild.unknownParts).toBe(0);

    // Valid gravel build: CLD Rear HG-11 with 12-speed HG-11 road/gravel cassette + G30 40T + HG+ 12s chain
    const cldHg11Build = evaluateBuildCompatibility(
      [
        cldFront,
        cldRearHg11,
        bsa30Bb,
        g30Crank,
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/shimano/cs-hg710-12-11-36t'),
        getPart('openbikespec.org/part/shimano/cn-m8100'),
      ],
      { frame: stigmataM, stockFork: stigmataFork },
    );
    expect(cldHg11Build.status).toBe('compatible');
    expect(cldHg11Build.mismatches).toEqual([]);
    expect(cldHg11Build.warnings).toEqual([]);
    expect(cldHg11Build.unknownParts).toBe(0);

    // Valid cross-brand 30mm T47-85.5 pairing: Trek Domane SL Gen 4 + Chris King ThreadFit T47 30i + G30 40T
    const domane54 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/54');
    const domaneFork = domane54.stockForkId ? getPart(domane54.stockForkId) : undefined;
    const domaneG30Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/chris-king/threadfit-t47-30i'),
        g30Crank,
        cldFront,
        cldRearHg11,
      ],
      { frame: domane54, stockFork: domaneFork },
    );
    expect(domaneG30Build.status).toBe('compatible');
    expect(domaneG30Build.mismatches).toEqual([]);
    expect(domaneG30Build.warnings).toEqual([]);
    expect(domaneG30Build.unknownParts).toBe(0);

    // Valid Boost MTB/bikepacking build: XMR+ Boost 6-bolt 32H (Micro Spline) + Stan's Flow MK4 32H + XT 10-51T
    const spurLgLow = getFrame('openbikespec.org/frame/transition/spur/v2/lg-low');
    const spurStockShock = spurLgLow.stockShockId ? getPart(spurLgLow.stockShockId) : undefined;
    const xmrMsBoostBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'),
        xmrBoostFront,
        xmrBoostRearMs,
        getPart('openbikespec.org/part/stans/flow-mk4-29-32h'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        getPart('openbikespec.org/part/shimano/cs-m8100-12-10-51t'),
      ],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(xmrMsBoostBuild.status).toBe('compatible');
    expect(xmrMsBoostBuild.mismatches).toEqual([]);
    expect(xmrMsBoostBuild.warnings).toEqual([]);
    expect(xmrMsBoostBuild.unknownParts).toBe(0);

    // Advisory spacer warnings: XD cassette on XMR+ Boost XDR (1.85mm spacer included) & 10s HG on CLD HG-11
    const xmrXdrWithXdCassette = evaluateBundleCompatibility(
      [xmrBoostRearXdr, getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t')],
      undefined,
    );
    expect(xmrXdrWithXdCassette.status).toBe('compatible');
    expect(xmrXdrWithXdCassette.mismatches).toEqual([]);
    expect(xmrXdrWithXdCassette.warnings.map((w) => w.code)).toContain('FREEHUB_SPACER_REQUIRED');

    const cldHg11With10sHg = evaluateBundleCompatibility(
      [cldRearHg11, getPart('openbikespec.org/part/microshift/cs-g104-11-48t')],
      undefined,
    );
    expect(cldHg11With10sHg.status).toBe('compatible');
    expect(cldHg11With10sHg.mismatches).toEqual([]);
    expect(cldHg11With10sHg.warnings.map((w) => w.code)).toContain('FREEHUB_SPACER_REQUIRED');

    // Invalid: G30 road 30mm spindle (91mm OBW) rejected on BSA-73 frame even with External BSA 30mm BB
    const g30OnBsa73 = evaluateBuildCompatibility([bsa30Bb, g30Crank], {
      frame: spurLgLow,
      stockShock: spurStockShock,
    });
    expect(g30OnBsa73.status).toBe('mismatch');
    expect(
      g30OnBsa73.mismatches.some((m) => m.comparison.key === 'crank_spindle::shell_width'),
    ).toBe(true);

    // Invalid: External BSA 30mm BB rejects HTII-24 and DUB-28.99 cranksets; G30 rejects DUB BSA BB
    const bsa30WithHtii = evaluateBundleCompatibility(
      [bsa30Bb, getPart('openbikespec.org/part/shimano/fc-rx820-1-40t-170mm')],
      undefined,
    );
    expect(bsa30WithHtii.status).toBe('mismatch');
    expect(bsa30WithHtii.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(true);

    const bsa30WithDub = evaluateBundleCompatibility(
      [bsa30Bb, getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      undefined,
    );
    expect(bsa30WithDub.status).toBe('mismatch');
    expect(bsa30WithDub.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(true);

    const g30WithDubBb = evaluateBundleCompatibility(
      [g30Crank, getPart('openbikespec.org/part/sram/bb-dub-bsa-a1')],
      undefined,
    );
    expect(g30WithDubBb.status).toBe('mismatch');
    expect(g30WithDubBb.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(true);

    // Invalid: hub axle, rotor_mount, and freehub mismatches across CLD and XMR+ Boost
    const cldOnBoostBike = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm'), cldFront, cldRearXdr],
      { frame: spurLgLow, stockShock: spurStockShock },
    );
    expect(cldOnBoostBike.status).toBe('mismatch');
    expect(cldOnBoostBike.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);
    expect(cldOnBoostBike.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    const xmrBoostOnGravelFrame = evaluateBuildCompatibility([xmrBoostFront, xmrBoostRearXdr], {
      frame: stigmataM,
      stockFork: stigmataFork,
    });
    expect(xmrBoostOnGravelFrame.status).toBe('mismatch');
    expect(xmrBoostOnGravelFrame.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
      true,
    );
    expect(xmrBoostOnGravelFrame.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(
      true,
    );

    const sixBoltRotorOnCld = evaluateBundleCompatibility(
      [cldFront, getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt')],
      undefined,
    );
    expect(sixBoltRotorOnCld.status).toBe('mismatch');
    expect(sixBoltRotorOnCld.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);

    const clRotorOnXmrBoost = evaluateBundleCompatibility(
      [xmrBoostFront, getPart('openbikespec.org/part/shimano/rt-cl800-180mm')],
      undefined,
    );
    expect(clRotorOnXmrBoost.status).toBe('mismatch');
    expect(clRotorOnXmrBoost.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);

    const xdrCassetteOnCldHg11 = evaluateBundleCompatibility(
      [cldRearHg11, getPart('openbikespec.org/part/sram/cs-xg-1251-d1-10-44t')],
      undefined,
    );
    expect(xdrCassetteOnCldHg11.status).toBe('mismatch');
    expect(xdrCassetteOnCldHg11.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const msCassetteOnXmrXdr = evaluateBundleCompatibility(
      [xmrBoostRearXdr, getPart('openbikespec.org/part/shimano/cs-m8100-12-10-51t')],
      undefined,
    );
    expect(msCassetteOnXmrXdr.status).toBe('mismatch');
    expect(msCassetteOnXmrXdr.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const xdCassetteOnXmrMs = evaluateBundleCompatibility(
      [xmrBoostRearMs, getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t')],
      undefined,
    );
    expect(xdCassetteOnXmrMs.status).toBe('mismatch');
    expect(xdCassetteOnXmrMs.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);
  });

  it('evaluates Panaracer GravelKing X1 and EXT TLR tires across 700c, 650b, hookless, and road builds', () => {
    const x1_40 = getPart('openbikespec.org/part/panaracer/gravelking-x1-tlr-700x40c');
    const x1_45 = getPart('openbikespec.org/part/panaracer/gravelking-x1-tlr-700x45c');
    const x1_650b48 = getPart('openbikespec.org/part/panaracer/gravelking-x1-tlr-650bx48');
    const ext_38 = getPart('openbikespec.org/part/panaracer/gravelking-ext-tlr-700x38c');
    const ext_45 = getPart('openbikespec.org/part/panaracer/gravelking-ext-tlr-700x45c');

    for (const [tire, expectedSku, expectedWeight, expectedBsd, expectedWidth, expectedMaxBar] of [
      [x1_40, 'RF740-GKX1-B2', 480, 622, 40, 4],
      [x1_45, 'RF745-GKX1-B2', 560, 622, 45, 4],
      [x1_650b48, 'RF650B48-GKX1-B2', 610, 584, 48, 3.5],
      [ext_38, 'RF738-GKEXT-B2', 450, 622, 40, 4],
      [ext_45, 'RF745-GKEXT-B2', 560, 622, 45, 4],
    ] as const) {
      expect(tire.sku).toBe(expectedSku);
      expect(tire.weightGrams).toBe(expectedWeight);
      expect(tire.weightSource).toBe('claimed');
      expect(tire.provenance?.originCountries).toEqual(['JP']);
      expect(tire.tire).toEqual({
        bsdMm: expectedBsd,
        widthMm: expectedWidth,
        tubelessReady: true,
        hooklessCompatible: true,
        maxHooklessPressureBar: expectedMaxBar,
      });
    }

    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const stigmataFork = stigmataM.stockForkId ? getPart(stigmataM.stockForkId) : undefined;
    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const cruxFork = crux56.stockForkId ? getPart(crux56.stockForkId) : undefined;
    const zipp303Xplr = getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr');
    const reserve4044Gr = getPart('openbikespec.org/part/reserve/40-44-gr-700c-dt350-centerlock-xdr');
    const reserve4249Ta = getPart('openbikespec.org/part/reserve/42-49-ta-700c-dt350-centerlock-xdr');
    const dtGr1600700c = getPart(
      'openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11',
    );
    const dtGr1600650b = getPart(
      'openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-xdr',
    );

    // Valid 700c gravel builds: all four 622 BSD X1/EXT tires pass cleanly on hookless 303 XPLR S & semi-hooked Reserve 40|44 GR
    for (const wheelset of [zipp303Xplr, reserve4044Gr]) {
      for (const tire of [x1_40, x1_45, ext_38, ext_45]) {
        const build = evaluateBuildCompatibility([wheelset, tire], {
          frame: stigmataM,
          stockFork: stigmataFork,
        });
        expect(build.status).toBe('compatible');
        expect(build.mismatches).toEqual([]);
        expect(build.warnings).toEqual([]);
        expect(build.unknownParts).toBe(0);
      }
    }

    // Valid 650b gravel build: GravelKing X1 TLR 650bx48 on Specialized S-Works Crux (650bx53mm clearance)
    const crux650bBuild = evaluateBuildCompatibility([dtGr1600650b, x1_650b48], {
      frame: crux56,
      stockFork: cruxFork,
    });
    expect(crux650bBuild.status).toBe('compatible');
    expect(crux650bBuild.mismatches).toEqual([]);
    expect(crux650bBuild.warnings).toEqual([]);
    expect(crux650bBuild.unknownParts).toBe(0);

    // Invalid: 650b (584 BSD) X1 rejected on 700c (622 BSD) wheelset, and 700c EXT rejected on 650b wheelset
    const bsd650bOn700c = evaluateBundleCompatibility([dtGr1600700c, x1_650b48], undefined);
    expect(bsd650bOn700c.status).toBe('mismatch');
    expect(bsd650bOn700c.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    const bsd700cOn650b = evaluateBundleCompatibility([dtGr1600650b, ext_45], undefined);
    expect(bsd700cOn650b.status).toBe('mismatch');
    expect(bsd700cOn650b.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    // Invalid: 45c X1 and EXT exceed Reserve 42|49 TA road rim 40mm max tire width
    for (const tire45 of [x1_45, ext_45]) {
      const tooWideForRim = evaluateBundleCompatibility([reserve4249Ta, tire45], undefined);
      expect(tooWideForRim.status).toBe('mismatch');
      expect(tooWideForRim.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
        true,
      );
    }

    // Invalid: 40-622 EXT 700x38c (2026 catalog ETRTO) and 45-622 X1 exceed Trek Domane SL Gen 4 38mm road clearance
    const domane54 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/54');
    const domaneFork = domane54.stockForkId ? getPart(domane54.stockForkId) : undefined;
    for (const tire of [ext_38, x1_45]) {
      const clearanceFail = evaluateBuildCompatibility([dtGr1600700c, tire], {
        frame: domane54,
        stockFork: domaneFork,
      });
      expect(clearanceFail.status).toBe('mismatch');
      expect(
        clearanceFail.mismatches.some((m) => m.comparison.role === 'tire_clearance'),
      ).toBe(true);
    }
  });

  it('evaluates Teravail Rutland Gen 2 and Cannonball Gen 2 bikepacking tires across gravel, 29er, rim-width, and hookless builds', () => {
    const rutland40 = getPart('openbikespec.org/part/teravail/rutland-gen-2-700x40c-durable');
    const rutland45 = getPart('openbikespec.org/part/teravail/rutland-gen-2-700x45c-durable');
    const rutland50 = getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable');
    const cannonball40 = getPart('openbikespec.org/part/teravail/cannonball-gen-2-700x40c-durable');
    const cannonball45 = getPart('openbikespec.org/part/teravail/cannonball-gen-2-700x45c-durable');
    const cannonball55 = getPart('openbikespec.org/part/teravail/cannonball-gen-2-700x55c-durable');

    for (const [tire, expectedSku, expectedWeight, expectedWidth, expectedRecRim] of [
      [rutland40, 'TR00041', 545, 40, { min: 22, max: 28 }],
      [rutland45, 'TR00043', 620, 45, { min: 22, max: 28 }],
      [rutland50, 'TR00045', 695, 50, { min: 24, max: 30 }],
      [cannonball40, 'TR00019', 525, 40, { min: 22, max: 28 }],
      [cannonball45, 'TR00023', 600, 45, { min: 22, max: 28 }],
      [cannonball55, 'TR00031', 735, 55, undefined],
    ] as const) {
      expect(tire.sku).toBe(expectedSku);
      expect(tire.weightGrams).toBe(expectedWeight);
      expect(tire.weightSource).toBe('claimed');
      expect(tire.provenance?.originCountries).toEqual([]);
      expect(tire.tire?.bsdMm).toBe(622);
      expect(tire.tire?.widthMm).toBe(expectedWidth);
      expect(tire.tire?.tubelessReady).toBe(true);
      expect(tire.tire?.hooklessCompatible).toBeUndefined();
      expect(tire.tire?.recommendedRimWidthMm).toEqual(expectedRecRim);
    }

    const topstone56 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/56');
    const topstoneFork = topstone56.stockForkId ? getPart(topstone56.stockForkId) : undefined;
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const cruxFork = crux56.stockForkId ? getPart(crux56.stockForkId) : undefined;

    const dtG1800 = getPart(
      'openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr',
    );
    const dtEx1700 = getPart(
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd',
    );
    const dtErc1400 = getPart(
      'openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-xdr',
    );
    const dtGr1600650b = getPart(
      'openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-xdr',
    );
    const reserve4249Ta = getPart(
      'openbikespec.org/part/reserve/42-49-ta-700c-dt350-centerlock-xdr',
    );
    const zipp303S = getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr');
    const zipp303Xplr = getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr');

    // Valid gravel builds: 40c, 45c, and 50c Gen 2 tires fit Topstone Carbon (52mm 1x rear / 56mm fork) on 26mm DT G 1800
    for (const tire of [rutland40, rutland45, rutland50, cannonball40, cannonball45]) {
      const build = evaluateBuildCompatibility([dtG1800, tire], {
        frame: topstone56,
        stockFork: topstoneFork,
      });
      expect(build.status).toBe('compatible');
      expect(build.mismatches).toEqual([]);
      expect(build.warnings).toEqual([]);
      expect(build.unknownParts).toBe(0);
    }

    // Valid high-volume bikepacking build: Rutland 700x50c and Cannonball 700x55c on Salsa Cutthroat C with 30mm Boost 29er wheelset
    for (const tire of [rutland50, cannonball55]) {
      const cutthroatBuild = evaluateBuildCompatibility([dtEx1700, tire], {
        frame: cutthroat56,
        stockFork: cutthroatFork,
      });
      expect(cutthroatBuild.status).toBe('compatible');
      expect(cutthroatBuild.mismatches).toEqual([]);
      expect(cutthroatBuild.warnings).toEqual([]);
      expect(cutthroatBuild.unknownParts).toBe(0);
    }

    // Soft rim-width recommendation warnings: 50c (24-30mm rec) on 22mm ERC 1400, and 40c (22-28mm rec) on 32mm Zipp 303 XPLR S
    const narrowRimWarn = evaluateBundleCompatibility([dtErc1400, rutland50], undefined);
    expect(narrowRimWarn.status).toBe('compatible');
    expect(narrowRimWarn.mismatches).toEqual([]);
    expect(narrowRimWarn.warnings.some((w) => w.code === 'TIRE_RIM_WIDTH_RECOMMENDATION')).toBe(
      true,
    );

    const wideRimWarn = evaluateBundleCompatibility([zipp303Xplr, rutland40], undefined);
    expect(wideRimWarn.status).toBe('compatible');
    expect(wideRimWarn.mismatches).toEqual([]);
    expect(wideRimWarn.warnings.some((w) => w.code === 'TIRE_RIM_WIDTH_RECOMMENDATION')).toBe(
      true,
    );

    // Omitted tire.hooklessCompatible emits a conservative warning on hookless rims (Zipp 303 S)
    const unverifiedHooklessWarn = evaluateBundleCompatibility([zipp303S, cannonball45], undefined);
    expect(unverifiedHooklessWarn.status).toBe('compatible');
    expect(unverifiedHooklessWarn.mismatches).toEqual([]);
    expect(unverifiedHooklessWarn.warnings.map((w) => w.code)).toEqual([
      'HOOKLESS_COMPATIBILITY_UNVERIFIED',
    ]);

    // Mixed front/rear clearance warning: 55c Cannonball fits Topstone 56mm fork but exceeds 52mm rear clearance
    const topstone55Warn = evaluateBuildCompatibility([dtG1800, cannonball55], {
      frame: topstone56,
      stockFork: topstoneFork,
    });
    expect(topstone55Warn.status).toBe('compatible');
    expect(topstone55Warn.mismatches).toEqual([]);
    expect(topstone55Warn.warnings.some((w) => w.code === 'TIRE_POSITION_CLEARANCE')).toBe(true);

    // Invalid: 50c Rutland and 55c Cannonball exceed Specialized S-Works Crux 47mm front & rear 700c clearance
    for (const wideTire of [rutland50, cannonball55]) {
      const cruxFail = evaluateBuildCompatibility([dtG1800, wideTire], {
        frame: crux56,
        stockFork: cruxFork,
      });
      expect(cruxFail.status).toBe('mismatch');
      expect(cruxFail.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(true);
    }

    // Invalid: 45c tires exceed Reserve 42|49 TA road rim 40mm max tire width; 700c (622 BSD) rejected on 650b (584 BSD) wheelset
    for (const tire45 of [rutland45, cannonball45]) {
      const rimWidthFail = evaluateBundleCompatibility([reserve4249Ta, tire45], undefined);
      expect(rimWidthFail.status).toBe('mismatch');
      expect(
        rimWidthFail.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
      ).toBe(true);
    }

    const bsdMismatch = evaluateBundleCompatibility([dtGr1600650b, rutland40], undefined);
    expect(bsdMismatch.status).toBe('mismatch');
    expect(bsdMismatch.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);
  });

  it('evaluates Surly Karate Monkey Gen 3 frames (XS-XL) and stock rigid fork across rigid, suspension, Gnot-Boost, and IS-mount builds', () => {
    const kmFork = getPart('openbikespec.org/part/surly/karate-monkey-fork');
    expect(kmFork.sku).toBeUndefined();
    expect(kmFork.weightGrams).toBeNull();
    expect(kmFork.provenance?.originCountries).toEqual([]);
    expect(kmFork.fork).toEqual({ offsetMm: 47, axleToCrownMm: 483, travelMm: 0 });

    for (const [size, expectedSku] of [
      ['xs', 'FM1533'],
      ['s', 'FM1534'],
      ['m', 'FM1535'],
      ['l', 'FM1536'],
      ['xl', 'FM1537'],
    ] as const) {
      const frame = getFrame(`openbikespec.org/frame/surly/karate-monkey/gen3/${size}`);
      expect(frame.sku).toBe(expectedSku);
      expect(frame.weightGrams).toBeNull();
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.stockForkId).toBe(kmFork.id);
      expect(frame.geometry?.fork).toEqual(kmFork.fork);
    }

    const kmM = getFrame('openbikespec.org/frame/surly/karate-monkey/gen3/m');

    // Valid rigid 29er ATB/bikepacking build on stock straight-steerer rigid fork (ZS44/EC44-30, BSA-73, 32T 1x, 30.9 dropper, 29x2.40)
    const rigid29Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-30'),
        getPart('openbikespec.org/part/shimano/bb-mt801'),
        getPart('openbikespec.org/part/shimano/fc-m8100-1-32t-170mm'),
        getPart('openbikespec.org/part/shimano/rd-m8100-sgs'),
        getPart('openbikespec.org/part/shimano/sl-m8100-r'),
        getPart('openbikespec.org/part/shimano/cs-m8100-12-10-51t'),
        getPart('openbikespec.org/part/shimano/cn-m8100'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-30-9-160mm'),
        getPart('openbikespec.org/part/bikeyoke/triggy-alpha-long'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-micro-spline'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
        getPart('openbikespec.org/part/maxxis/forekaster-29x2-40-maxxterra-exo-tr'),
      ],
      { frame: kmM, stockFork: kmFork },
    );
    expect(rigid29Build.status).toBe('compatible');
    expect(rigid29Build.mismatches).toEqual([]);
    expect(rigid29Build.warnings).toEqual([]);
    expect(rigid29Build.unknownParts).toBe(0);

    // Valid 27.5+ suspension fork swap: 140mm tapered Pike (EC44/40) + 27.5 Boost wheelset + 27.5x2.60" tire
    const suspension275Build = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-27-5-140mm-37mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr'),
      ],
      { frame: kmM, stockFork: kmFork },
    );
    expect(suspension275Build.status).toBe('compatible');
    expect(suspension275Build.mismatches).toEqual([]);
    expect(suspension275Build.warnings).toEqual([]);
    expect(suspension275Build.unknownParts).toBe(0);

    // Valid Gnot-Boost multi-spacing rear dropouts: 12x142 thru-axle hub and QR-135 hub (with Surly 10/12 washers)
    const gnotBoost142 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/white-industries/cld-rear-12x142-centerlock-32h-xdr')],
      { frame: kmM, stockFork: kmFork },
    );
    expect(gnotBoost142.status).toBe('compatible');
    expect(gnotBoost142.mismatches).toEqual([]);
    expect(gnotBoost142.warnings).toEqual([]);

    const gnotBoostQr135 = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic QR-135 Rear Hub',
          type: 'hub',
          interfaces: [{ role: 'axle', position: 'rear', spec: 'QR-135' }],
        },
      ],
      { frame: kmM, stockFork: kmFork },
    );
    expect(gnotBoostQr135.status).toBe('compatible');
    expect(gnotBoostQr135.mismatches).toEqual([]);

    // Invalid: tapered EC44/40 headset mismatches straight 1-1/8" stock fork (crown_race 30 vs 40)
    const taperedHeadsetOnStockFork = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40')],
      { frame: kmM, stockFork: kmFork },
    );
    expect(taperedHeadsetOnStockFork.status).toBe('mismatch');
    expect(
      taperedHeadsetOnStockFork.mismatches.some((m) => m.comparison.role === 'crown_race'),
    ).toBe(true);

    // Invalid: SRAM UDH Full Mount derailleur rejected on conventional standard hanger
    const udhRdOnKm = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rd-gx-e-b1')],
      { frame: kmM, stockFork: kmFork },
    );
    expect(udhRdOnKm.status).toBe('mismatch');
    expect(udhRdOnKm.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(true);

    // Invalid: 29x2.60" (66mm) exceeds 29x2.5" (63.5mm) clearance; 27.5x3.25" (82mm) exceeds 27.5x3.0" (76.2mm) clearance
    const rekon29x26OnKm = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr')],
      { frame: kmM, stockFork: kmFork },
    );
    expect(rekon29x26OnKm.status).toBe('mismatch');
    expect(
      rekon29x26OnKm.mismatches.some((m) => m.comparison.role === 'tire_clearance'),
    ).toBe(true);

    const wide275TireOnKm = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic 27.5x3.25 Tire',
          type: 'tire',
          tire: { bsdMm: 584, widthMm: 82 },
          interfaces: [{ role: 'wheel_bsd', spec: '584' }],
        },
      ],
      { frame: kmM, stockFork: kmFork },
    );
    expect(wide275TireOnKm.status).toBe('mismatch');
    expect(
      wide275TireOnKm.mismatches.some((m) => m.comparison.role === 'tire_clearance'),
    ).toBe(true);

    // Invalid: 34T 1x crank exceeds 32T Boost limit, 31.6mm seatpost, PF92 BB, 12x100 front wheel, 220mm rotor, braze-on FD
    const crank34tOnKm = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic 34T Boost MTB Crankset',
          type: 'crankset',
          crankset: { armLengthMm: 170, chainrings: [34], chainlineMm: 52 },
          interfaces: [
            { role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'mtb' } },
          ],
        },
      ],
      { frame: kmM, stockFork: kmFork },
    );
    expect(crank34tOnKm.status).toBe('mismatch');
    expect(
      crank34tOnKm.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    const post316OnKm = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm')],
      { frame: kmM, stockFork: kmFork },
    );
    expect(post316OnKm.status).toBe('mismatch');
    expect(post316OnKm.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const pf92OnKm = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92')],
      { frame: kmM, stockFork: kmFork },
    );
    expect(pf92OnKm.status).toBe('mismatch');
    expect(pf92OnKm.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const gravelFrontWheelOnKm = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11')],
      { frame: kmM, stockFork: kmFork },
    );
    expect(gravelFrontWheelOnKm.status).toBe('mismatch');
    expect(
      gravelFrontWheelOnKm.mismatches.some((m) => m.comparison.key === 'axle::front'),
    ).toBe(true);

    const rotor220OnKm = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic 220mm Rotor',
          type: 'rotor',
          rotor: { diameterMm: 220, thicknessMm: 2.0 },
          interfaces: [{ role: 'rotor_mount', spec: '6-bolt' }],
        },
      ],
      { frame: kmM, stockFork: kmFork },
    );
    expect(rotor220OnKm.status).toBe('mismatch');
    expect(rotor220OnKm.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    const brazeOnFdOnKm = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/fd-r8150')],
      { frame: kmM, stockFork: kmFork },
    );
    expect(brazeOnFdOnKm.status).toBe('mismatch');
    expect(
      brazeOnFdOnKm.mismatches.some((m) => m.comparison.role === 'front_derailleur_mount'),
    ).toBe(true);

    // Documented Layer 3 blind spots:
    // 1. Post-mount caliper directly on stock 51mm IS frame/fork currently hard-mismatches (no IS-to-PM adapter warning rule yet)
    const pmCaliperOnStockIs = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/br-m8120')],
      { frame: kmM, stockFork: kmFork },
    );
    expect(pmCaliperOnStockIs.status).toBe('mismatch');
    expect(pmCaliperOnStockIs.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(
      true,
    );

    // 2. Unpositioned post-mount caliper passes silently once a post-mount suspension fork is installed, ignoring rear IS mount
    const pmCaliperWithPmFork = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-27-5-140mm-37mm'),
        getPart('openbikespec.org/part/shimano/br-m8120'),
      ],
      { frame: kmM, stockFork: kmFork },
    );
    expect(pmCaliperWithPmFork.status).toBe('compatible');
    expect(pmCaliperWithPmFork.mismatches).toEqual([]);
    expect(pmCaliperWithPmFork.warnings).toEqual([]);

    // 3. Oversized 180mm / 596mm A2C fork mismatches Karate Monkey 0-140mm travel / 551mm max A2C limits
    const oversizedForkOnKm = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-180mm-44mm')],
      { frame: kmM, stockFork: kmFork },
    );
    expect(oversizedForkOnKm.status).toBe('mismatch');
    expect(oversizedForkOnKm.mismatches.map((m) => m.comparison.key)).toEqual([
      'fork::travel_range',
      'fork::max_axle_to_crown',
    ]);
    expect(oversizedForkOnKm.warnings).toEqual([]);
  });

  it('validates Santa Cruz Hightower CC v4 frames and FOX FLOAT X Factory 230x57.5mm rear shock', () => {
    const lowIds = [
      'openbikespec.org/frame/santa-cruz/hightower-cc/v4/s-low',
      'openbikespec.org/frame/santa-cruz/hightower-cc/v4/m-low',
      'openbikespec.org/frame/santa-cruz/hightower-cc/v4/l-low',
      'openbikespec.org/frame/santa-cruz/hightower-cc/v4/xl-low',
      'openbikespec.org/frame/santa-cruz/hightower-cc/v4/xxl-low',
    ];
    const mHigh = getFrame('openbikespec.org/frame/santa-cruz/hightower-cc/v4/m-high');
    const stockShock = getPart('openbikespec.org/part/fox/float-x-factory-230x57-5');

    expect(stockShock.type).toBe('rear_shock');
    expect(stockShock.weightGrams).toBeNull();
    expect(stockShock.weightSource).toBeUndefined();
    expect(stockShock.sku).toBeUndefined();
    expect(stockShock.provenance?.originCountries).toEqual([]);

    for (const id of [...lowIds, mHigh.id!]) {
      const f = getFrame(id);
      expect(f.stockShockId).toBe(stockShock.id);
      expect(f.geometry?.rearTravelMm).toBe(150);
      expect(f.geometry?.fork).toEqual({ travelMm: 160, offsetMm: 44, axleToCrownMm: 571 });
      expect(f.weightGrams).toBeNull();
      expect(f.weightSource).toBeUndefined();
      expect(f.maxSystemWeightKg).toBeUndefined();
      expect(f.sku).toBeUndefined();
      expect(f.provenance?.originCountries).toEqual([]);
      expect(f.drivetrain).toEqual({
        frontDerailleurCompatible: false,
        maxChainring1xTeeth: 36,
        chainlineRangeMm: { min: 55, max: 55 },
        mechanicalShiftingCompatible: false,
      });
      expect(f.clearances).toEqual([{ bsdMm: 622, position: 'rear', maxTireWidthMm: 63.5 }]);
    }

    const mLow = getFrame('openbikespec.org/frame/santa-cruz/hightower-cc/v4/m-low');
    expect(mLow.geometry?.settingLabel).toBe('Low');
    expect(mLow.geometry?.headTubeAngleDeg).toBe(63.9);
    expect(mLow.geometry?.seatTubeAngleDeg).toBe(77.6);
    expect(mLow.geometry?.reachMm).toBe(457);
    expect(mLow.geometry?.stackMm).toBe(634);
    expect(mLow.geometry?.bbDropMm).toBe(32);
    expect(mLow.geometry?.bbHeightMm).toBe(341);

    expect(mHigh.geometry?.settingLabel).toBe('High');
    expect(mHigh.geometry?.headTubeAngleDeg).toBe(64.2);
    expect(mHigh.geometry?.seatTubeAngleDeg).toBe(77.9);
    expect(mHigh.geometry?.reachMm).toBe(460);
    expect(mHigh.geometry?.stackMm).toBe(632);
    expect(mHigh.geometry?.bbDropMm).toBe(29);
    expect(mHigh.geometry?.bbHeightMm).toBe(344);

    // Valid complete Hightower CC v4 X0 AXS RSV 29er build with stock FOX FLOAT X Factory 230x57.5 shock
    const validBuild = evaluateBuildCompatibility(
      [
        stockShock,
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/chris-king/dropset-3'),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/sram/fc-x0-d1-32t-170mm'),
        getPart('openbikespec.org/part/sram/rd-x0-e-b1'),
        getPart('openbikespec.org/part/sram/ec-axs-pod-b1'),
        getPart('openbikespec.org/part/sram/cs-xs-1295-a1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-ttyp-x0-a1'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-6-bolt'),
        getPart('openbikespec.org/part/fox/transfer-factory-31-6-180mm'),
        getPart('openbikespec.org/part/wolf-tooth-components/remote-pro-22-2mm'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/reserve/30-hd-carbon-29-boost-dt350-6-bolt-xd'),
        getPart('openbikespec.org/part/maxxis/forekaster-29x2-40-maxxterra-exo-tr'),
      ],
      { frame: mLow, stockShock },
    );
    expect(validBuild.status).toBe('compatible');
    expect(validBuild.mismatches).toEqual([]);
    expect(validBuild.warnings).toEqual([]);
    expect(validBuild.unknownParts).toBe(0);

    // Invalid: wrong rear shock length/stroke (230x60mm or 210x55mm vs 230x57.5mm)
    const wrongStrokeShock = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/float-x2-factory-230x60')],
      { frame: mLow, stockShock },
    );
    expect(wrongStrokeShock.status).toBe('mismatch');
    expect(wrongStrokeShock.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);

    // Invalid: IS42/28.6 upper headset mismatches IS41/28.6 head tube
    const wrongHeadset = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/chris-king/dropset-2')],
      { frame: mLow, stockShock },
    );
    expect(wrongHeadset.status).toBe('mismatch');
    expect(wrongHeadset.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(true);

    // Invalid: PF92 bottom bracket mismatches BSA-73 threaded shell
    const wrongBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92')],
      { frame: mLow, stockShock },
    );
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // Invalid: 34.9mm dropper post mismatches 31.6mm seat tube
    const wrongSeatpost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/fox/transfer-factory-34-9-180mm')],
      { frame: mLow, stockShock },
    );
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // Invalid: 29x2.60" (66mm) exceeds 29x2.5" (63.5mm) rear tire clearance
    const oversizedTire = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr')],
      { frame: mLow, stockShock },
    );
    expect(oversizedTire.status).toBe('mismatch');
    expect(oversizedTire.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(true);

    // Warning: 27.5" rear tire/wheel on 29er-only frame triggers UNDECLARED_WHEEL_SIZE warning
    const rear275Tire = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd'),
        getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40'),
      ],
      { frame: mLow, stockShock },
    );
    expect(rear275Tire.status).toBe('compatible');
    expect(rear275Tire.mismatches).toEqual([]);
    expect(rear275Tire.warnings.some((w) => w.code === 'UNDECLARED_WHEEL_SIZE')).toBe(true);

    // Invalid: front derailleur on 1x-only frame, >36T 1x ring, 160mm (<180mm native) & 223mm (>220mm max) rotors, 12x142 rear hub
    const fdOnHightower = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/fd-r8150')],
      { frame: mLow, stockShock },
    );
    expect(fdOnHightower.status).toBe('mismatch');
    expect(
      fdOnHightower.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur'),
    ).toBe(true);

    const crank38tOnHightower = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic 38T MTB Wide Crankset',
          type: 'crankset',
          crankset: { armLengthMm: 170, chainrings: [38], chainlineMm: 55 },
          interfaces: [
            { role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'mtb_wide' } },
          ],
        },
      ],
      { frame: mLow, stockShock },
    );
    expect(crank38tOnHightower.status).toBe('mismatch');
    expect(
      crank38tOnHightower.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    const rotor160Rear = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt')],
      { frame: mLow, stockShock },
    );
    expect(rotor160Rear.status).toBe('mismatch');
    expect(rotor160Rear.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    const rotor223Rear = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic 223mm Rotor',
          type: 'rotor',
          rotor: { diameterMm: 223, thicknessMm: 2.0 },
          interfaces: [{ role: 'rotor_mount', spec: '6-bolt' }],
        },
      ],
      { frame: mLow, stockShock },
    );
    expect(rotor223Rear.status).toBe('mismatch');
    expect(rotor223Rear.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    const rear142Hub = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/white-industries/cld-rear-12x142-centerlock-32h-xdr')],
      { frame: mLow, stockShock },
    );
    expect(rear142Hub.status).toBe('mismatch');
    expect(rear142Hub.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // 1. Mechanical shifting rejected on wireless-only Carbon CC frame (mechanicalShiftingCompatible: false)
    const mechShiftOnCc = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/rd-m8100-sgs'),
        getPart('openbikespec.org/part/shimano/sl-m8100-r'),
      ],
      { frame: mLow, stockShock },
    );
    expect(mechShiftOnCc.status).toBe('mismatch');
    expect(
      mechShiftOnCc.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::mechanical_shifting',
      ),
    ).toBe(true);

    // 2. 52mm Boost MTB crank emits conservative FRAME_CHAINLINE_RANGE warning on 55mm Hightower CC
    const crank52mmOnHightower = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/bb-mt801'),
        getPart('openbikespec.org/part/shimano/fc-m8100-1-32t-170mm'),
      ],
      { frame: mLow, stockShock },
    );
    expect(crank52mmOnHightower.status).toBe('compatible');
    expect(crank52mmOnHightower.mismatches).toEqual([]);
    expect(crank52mmOnHightower.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);

    // 3. Schwalbe 29x2.50" Radial tire passes <=63.5mm width check despite Santa Cruz FAQ #10 diameter exclusion
    const radial25TireOnHightower = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/schwalbe/albert-radial-trail-pro-29x2-50')],
      { frame: mLow, stockShock },
    );
    expect(radial25TireOnHightower.status).toBe('compatible');
    expect(radial25TireOnHightower.mismatches).toEqual([]);
    expect(radial25TireOnHightower.warnings).toEqual([]);
  });

  it('exercises Tumbleweed Stargazer Gen 2 frameset, stock steel fork, and flat-mount Boost bikepacking checks', () => {
    const sizeIds = [
      'openbikespec.org/frame/tumbleweed/stargazer/gen2/s',
      'openbikespec.org/frame/tumbleweed/stargazer/gen2/m',
      'openbikespec.org/frame/tumbleweed/stargazer/gen2/xm',
      'openbikespec.org/frame/tumbleweed/stargazer/gen2/l',
      'openbikespec.org/frame/tumbleweed/stargazer/gen2/xl',
    ];
    const stockFork = getPart('openbikespec.org/part/tumbleweed/stargazer-fork');

    expect(stockFork.type).toBe('fork');
    expect(stockFork.fork).toEqual({ offsetMm: 55, axleToCrownMm: 440, travelMm: 0 });
    expect(stockFork.weightGrams).toBeNull();
    expect(stockFork.weightSource).toBeUndefined();
    expect(stockFork.sku).toBeUndefined();
    expect(stockFork.provenance?.originCountries).toEqual([]);
    expect(stockFork.clearances).toEqual([
      { bsdMm: 622, position: 'front', maxTireWidthMm: 63.5 },
      { bsdMm: 584, position: 'front', maxTireWidthMm: 76.2 },
    ]);

    for (const id of sizeIds) {
      const f = getFrame(id);
      expect(f.stockForkId).toBe(stockFork.id);
      expect(f.geometry?.fork).toEqual({ offsetMm: 55, axleToCrownMm: 440, travelMm: 0 });
      expect(f.geometry?.bbDropMm).toBe(63.5);
      expect(f.geometry?.chainstayLengthMm).toBe(450);
      expect(f.weightGrams).toBeNull();
      expect(f.weightSource).toBeUndefined();
      expect(f.maxSystemWeightKg).toBeUndefined();
      expect(f.sku).toBeUndefined();
      expect(f.provenance?.originCountries).toEqual([]);
      expect(f.drivetrain).toEqual({ frontDerailleurCompatible: false, maxChainring1xTeeth: 38 });
      expect(f.clearances).toEqual([
        { bsdMm: 622, position: 'rear', maxTireWidthMm: 63.5 },
        { bsdMm: 584, position: 'rear', maxTireWidthMm: 76.2 },
      ]);
    }

    const stargazerM = getFrame('openbikespec.org/frame/tumbleweed/stargazer/gen2/m');
    expect(stargazerM.geometry?.stackMm).toBe(597);
    expect(stargazerM.geometry?.reachMm).toBe(382);
    expect(stargazerM.geometry?.effectiveTopTubeMm).toBe(565);
    expect(stargazerM.geometry?.seatTubeLengthCtMm).toBe(430);
    expect(stargazerM.geometry?.wheelbaseMm).toBe(1091);

    // Valid complete drop-bar MTB AXS mullet 29er bikepacking build with stock straight-steerer fork
    const valid29erMulletBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-30'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/sram/ed-riv-e1'),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/sram/fc-gx-d1-32t-170mm'),
        getPart('openbikespec.org/part/sram/rd-gx-e-b1'),
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-ttyp-gx-a1'),
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-180mm-centerlock'),
        getPart('openbikespec.org/part/maxxis/forekaster-29x2-40-maxxterra-exo-tr'),
      ],
      { frame: stargazerM, stockFork },
    );
    expect(valid29erMulletBuild.status).toBe('compatible');
    expect(valid29erMulletBuild.mismatches).toEqual([]);
    expect(valid29erMulletBuild.warnings).toEqual([]);
    expect(valid29erMulletBuild.unknownParts).toBe(0);

    // Valid 27.5+ wheel/tire build and mechanical flat-mount + Boost dynamo hub build
    const stargazerXm = getFrame('openbikespec.org/frame/tumbleweed/stargazer/gen2/xm');
    const valid275PlusBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd'),
        getPart('openbikespec.org/part/schwalbe/albert-radial-trail-pro-27-5x2-50'),
        getPart('openbikespec.org/part/paul-component/klamper-flat-mount-short-pull'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: stargazerXm, stockFork },
    );
    expect(valid275PlusBuild.status).toBe('compatible');
    expect(valid275PlusBuild.mismatches).toEqual([]);
    expect(valid275PlusBuild.warnings).toEqual([]);
    expect(valid275PlusBuild.unknownParts).toBe(0);

    const validDynamoFront = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/son/son-28-15-110-centerlock-32h'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: stargazerXm, stockFork },
    );
    expect(validDynamoFront.status).toBe('compatible');
    expect(validDynamoFront.mismatches).toEqual([]);
    expect(validDynamoFront.warnings).toEqual([]);

    // Invalid: tapered EC44/40 headset mismatches stock fork 30mm crown race
    const wrongCrownRaceHeadset = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40')],
      { frame: stargazerM, stockFork },
    );
    expect(wrongCrownRaceHeadset.status).toBe('mismatch');
    expect(wrongCrownRaceHeadset.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
      true,
    );

    // Invalid: 200mm rotor exceeds 180mm max flat-mount rotor limit front and rear
    const oversizedRotor = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-cln-a2-200mm-centerlock')],
      { frame: stargazerM, stockFork },
    );
    expect(oversizedRotor.status).toBe('mismatch');
    expect(oversizedRotor.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    // Invalid: post-mount caliper mismatches flat-mount frame and fork
    const postMountCaliper = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/paul-component/klamper-post-mount-short-pull')],
      { frame: stargazerM, stockFork },
    );
    expect(postMountCaliper.status).toBe('mismatch');
    expect(postMountCaliper.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    // Invalid: 12x100 / 12x142 non-Boost gravel wheelset mismatches 15x110 / 12x148 Boost dropouts
    const nonBoostWheels = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr')],
      { frame: stargazerM, stockFork },
    );
    expect(nonBoostWheels.status).toBe('mismatch');
    expect(nonBoostWheels.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);
    expect(nonBoostWheels.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // Invalid: 29x2.60" (66mm) exceeds conservative Specs-table 29x2.5" (63.5mm) clearance
    const oversized29Tire = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr')],
      { frame: stargazerM, stockFork },
    );
    expect(oversized29Tire.status).toBe('mismatch');
    expect(oversized29Tire.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(
      true,
    );

    // Invalid: front derailleur on 1x-only frame, >38T road-spindle crank, 30.9mm post, and PF92 BB
    const fdOnStargazer = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/fd-rx820')],
      { frame: stargazerM, stockFork },
    );
    expect(fdOnStargazer.status).toBe('mismatch');
    expect(
      fdOnStargazer.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur'),
    ).toBe(true);

    const crank40tRoadOnStargazer = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/white-industries/g30-40t-170mm')],
      { frame: stargazerM, stockFork },
    );
    expect(crank40tRoadOnStargazer.status).toBe('mismatch');
    expect(
      crank40tRoadOnStargazer.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    const wrongSeatpost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/oneup-components/dropper-post-v3-30-9-150mm')],
      { frame: stargazerM, stockFork },
    );
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const wrongBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92')],
      { frame: stargazerM, stockFork },
    );
    expect(wrongBb.status).toBe('mismatch');
    expect(wrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    // Invalid: suspension fork rejected on rigid-only Stargazer (forkTravelRangeMm: { min: 0, max: 0 })
    const suspensionForkOnRigidOnly = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40'),
        getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm'),
      ],
      { frame: stargazerM, stockFork },
    );
    expect(suspensionForkOnRigidOnly.status).toBe('mismatch');
    expect(suspensionForkOnRigidOnly.mismatches.map((m) => m.comparison.key)).toEqual([
      'fork::travel_range',
    ]);
    expect(suspensionForkOnRigidOnly.warnings).toEqual([]);
  });

  it('exercises ENVE Adventure Fork flip-chip settings and Gravel IN-Route Handlebar compatibility', () => {
    const fork49 = getPart('openbikespec.org/part/enve/adventure-fork-49mm');
    const fork55 = getPart('openbikespec.org/part/enve/adventure-fork-55-5mm');
    const bar420 = getPart('openbikespec.org/part/enve/gravel-in-route-handlebar-31-8mm-420mm');
    const bar440 = getPart('openbikespec.org/part/enve/gravel-in-route-handlebar-31-8mm-440mm');

    expect(fork49.model).toBe('Adventure Fork');
    expect(fork55.model).toBe('Adventure Fork');
    expect(fork49.sku).toBe('200-2010-001');
    expect(fork55.sku).toBe('200-2010-001');
    expect(fork49.weightGrams).toBe(575);
    expect(fork55.weightGrams).toBe(575);
    expect(fork49.fork).toEqual({ offsetMm: 49, axleToCrownMm: 398, travelMm: 0 });
    expect(fork55.fork).toEqual({ offsetMm: 55.5, axleToCrownMm: 406, travelMm: 0 });
    expect(fork49.clearances).toEqual([
      { bsdMm: 622, position: 'front', maxTireWidthMm: 53 },
      { bsdMm: 584, position: 'front', maxTireWidthMm: 61 },
    ]);
    expect(fork55.clearances).toEqual([
      { bsdMm: 622, position: 'front', maxTireWidthMm: 58 },
      { bsdMm: 584, position: 'front', maxTireWidthMm: 66 },
    ]);
    expect(fork49.provenance?.originCountries).toEqual([]);
    expect(fork55.provenance?.originCountries).toEqual([]);

    expect(bar420.model).toBe('Gravel IN-Route Handlebar');
    expect(bar440.model).toBe('Gravel IN-Route Handlebar');
    expect(bar420.sku).toBe('300-1025-005');
    expect(bar440.sku).toBe('300-1025-006');
    expect(bar420.weightGrams).toBe(246);
    expect(bar440.weightGrams).toBe(261);
    expect(bar420.handlebar).toEqual({
      barStyle: 'drop-bar',
      widthMm: 420,
      widthMeasuredAt: 'hoods',
      reachMm: 80,
      dropMm: 120,
    });
    expect(bar440.handlebar).toEqual({
      barStyle: 'drop-bar',
      widthMm: 440,
      widthMeasuredAt: 'hoods',
      reachMm: 80,
      dropMm: 120,
    });
    expect(bar420.provenance?.originCountries).toEqual([]);
    expect(bar440.provenance?.originCountries).toEqual([]);

    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const stem90 = getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-90mm');
    const dropLevers = getPart('openbikespec.org/part/sram/ed-riv-e1');
    const dynamoFront = getPart('openbikespec.org/part/son/sondelux-12-12x100-centerlock-32h');
    const flatMountCaliper = getPart(
      'openbikespec.org/part/paul-component/klamper-flat-mount-short-pull',
    );
    const rotor160 = getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock');
    const rotor180 = getPart('openbikespec.org/part/sram/rt-cln-a2-180mm-centerlock');
    const rotor200 = getPart('openbikespec.org/part/sram/rt-cln-a2-200mm-centerlock');
    const rotor140: Part = {
      name: 'Synthetic 140mm Center Lock Rotor',
      type: 'rotor',
      rotor: { diameterMm: 140, thicknessMm: 1.8 },
      interfaces: [{ role: 'rotor_mount', spec: 'centerlock' }],
    };

    const tire700x50 = getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable');
    const tire700x55 = getPart('openbikespec.org/part/teravail/cannonball-gen-2-700x55c-durable');
    const tire29x225 = getPart('openbikespec.org/part/schwalbe/thunder-burt-super-ground-29x2-25');
    const tire29x240 = getPart('openbikespec.org/part/maxxis/aspen-29x2-40-maxxspeed-120tpi-exo-tr');
    const tire275x240 = getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr');
    const tire275x260 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');

    // Valid full bikepacking cockpit + fork swap on Santa Cruz Stigmata 4 (49mm setting with 160mm rotor & 700x50c)
    const valid49Build = evaluateBuildCompatibility(
      [
        fork49,
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        stem90,
        bar420,
        dropLevers,
        dynamoFront,
        rotor160,
        tire700x50,
      ],
      { frame: stigmataM },
    );
    expect(valid49Build.status).toBe('compatible');
    expect(valid49Build.mismatches).toEqual([]);
    expect(valid49Build.warnings).toEqual([]);
    expect(valid49Build.unknownParts).toBe(0);

    // Valid 55.5mm flip-chip build with 440mm Gravel IN-Route bar, 180mm rotor, and flat-mount mechanical caliper
    const valid55Build = evaluateBuildCompatibility(
      [
        fork55,
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        stem90,
        bar440,
        getPart('openbikespec.org/part/microshift/sb-g7000-b'),
        flatMountCaliper,
        dynamoFront,
        rotor180,
      ],
      { frame: stigmataM },
    );
    expect(valid55Build.status).toBe('compatible');
    expect(valid55Build.mismatches).toEqual([]);
    expect(valid55Build.warnings).toEqual([]);
    expect(valid55Build.unknownParts).toBe(0);

    // Flip-chip rotor boundaries: 140mm fits 49mm (140/160) only; 180mm fits 55.5mm (160/180) only; 200mm fails both
    const rotor140On49 = evaluateBuildCompatibility([rotor140], { stockFork: fork49 });
    expect(rotor140On49.status).toBe('compatible');
    expect(rotor140On49.mismatches).toEqual([]);

    const rotor140On55 = evaluateBuildCompatibility([rotor140], { stockFork: fork55 });
    expect(rotor140On55.status).toBe('mismatch');
    expect(rotor140On55.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit')).toBe(
      true,
    );

    const rotor180On49 = evaluateBuildCompatibility([rotor180], { stockFork: fork49 });
    expect(rotor180On49.status).toBe('mismatch');
    expect(rotor180On49.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit')).toBe(
      true,
    );

    const rotor180On55 = evaluateBuildCompatibility([rotor180], { stockFork: fork55 });
    expect(rotor180On55.status).toBe('compatible');
    expect(rotor180On55.mismatches).toEqual([]);

    for (const fork of [fork49, fork55]) {
      const rotor200Check = evaluateBuildCompatibility([rotor200], { stockFork: fork });
      expect(rotor200Check.status).toBe('mismatch');
      expect(
        rotor200Check.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
      ).toBe(true);
    }

    // Flip-chip 700c/29" tire clearance boundaries: 55mm & 57mm fail 49mm (53mm max) but pass 55.5mm (58mm max); 61mm fails both
    for (const wide700 of [tire700x55, tire29x225]) {
      const on49 = evaluateBuildCompatibility([wide700], { stockFork: fork49 });
      expect(on49.status).toBe('mismatch');
      expect(on49.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(true);

      const on55 = evaluateBuildCompatibility([wide700], { stockFork: fork55 });
      expect(on55.status).toBe('compatible');
      expect(on55.mismatches).toEqual([]);
    }

    for (const fork of [fork49, fork55]) {
      const on61 = evaluateBuildCompatibility([tire29x240], { stockFork: fork });
      expect(on61.status).toBe('mismatch');
      expect(on61.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(true);
    }

    // Flip-chip 27.5"/650b tire clearance boundaries: 2.4" (61mm) passes both; 2.6" (66mm) fails 49mm (61mm) but passes 55.5mm (66mm)
    expect(evaluateBuildCompatibility([tire275x240], { stockFork: fork49 }).status).toBe(
      'compatible',
    );
    expect(evaluateBuildCompatibility([tire275x240], { stockFork: fork55 }).status).toBe(
      'compatible',
    );

    const tire275x260On49 = evaluateBuildCompatibility([tire275x260], { stockFork: fork49 });
    expect(tire275x260On49.status).toBe('mismatch');
    expect(tire275x260On49.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(
      true,
    );

    const tire275x260On55 = evaluateBuildCompatibility([tire275x260], { stockFork: fork55 });
    expect(tire275x260On55.status).toBe('compatible');
    expect(tire275x260On55.mismatches).toEqual([]);

    // Invalid fork pairings: Boost 15x110 hub, post-mount caliper, and straight 30mm crown-race headset
    const boostHubOnAdventure = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/son/son-28-15-110-centerlock-32h')],
      { stockFork: fork55 },
    );
    expect(boostHubOnAdventure.status).toBe('mismatch');
    expect(boostHubOnAdventure.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
      true,
    );

    const postMountOnAdventure = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/paul-component/klamper-post-mount-short-pull')],
      { stockFork: fork49 },
    );
    expect(postMountOnAdventure.status).toBe('mismatch');
    expect(postMountOnAdventure.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(
      true,
    );

    const straightCrownRaceOnAdventure = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-30')],
      { stockFork: fork49 },
    );
    expect(straightCrownRaceOnAdventure.status).toBe('mismatch');
    expect(
      straightCrownRaceOnAdventure.mismatches.some((m) => m.comparison.role === 'crown_race'),
    ).toBe(true);

    // Invalid handlebar pairings: 35.0mm MTB stem and 22.2mm flat-bar shifter reject 31.8mm/23.8mm drop bar
    for (const bar of [bar420, bar440]) {
      const stem35Mismatch = evaluateBundleCompatibility(
        [bar, getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm')],
        undefined,
      );
      expect(stem35Mismatch.status).toBe('mismatch');
      expect(
        stem35Mismatch.mismatches.some((m) => m.comparison.role === 'handlebar_clamp'),
      ).toBe(true);

      const flatControlMismatch = evaluateBundleCompatibility(
        [bar, getPart('openbikespec.org/part/shimano/sl-m8100-r')],
        undefined,
      );
      expect(flatControlMismatch.status).toBe('mismatch');
      expect(
        flatControlMismatch.mismatches.some((m) => m.comparison.role === 'control_clamp'),
      ).toBe(true);
    }
  });

  it('validates Otso Waheela C (gen1) frames and Lithic Hiili 420mm stock fork compatibility', () => {
    const waheelaS = getFrame('openbikespec.org/frame/otso/waheela-c/gen1/s');
    const waheelaM = getFrame('openbikespec.org/frame/otso/waheela-c/gen1/m');
    const waheelaL = getFrame('openbikespec.org/frame/otso/waheela-c/gen1/l');
    const waheelaXl = getFrame('openbikespec.org/frame/otso/waheela-c/gen1/xl');
    const hiiliFork = waheelaL.stockForkId ? getPart(waheelaL.stockForkId) : undefined;

    expect(hiiliFork?.id).toBe('openbikespec.org/part/lithic/hiili-420mm-triple-mounts');
    expect(hiiliFork?.weightGrams).toBe(515);
    expect(hiiliFork?.fork).toEqual({ offsetMm: 47, axleToCrownMm: 420, travelMm: 0 });
    expect(waheelaS.weightGrams).toBeNull();
    expect(waheelaM.weightGrams).toBeNull();
    expect(waheelaL.weightGrams).toBe(1140.5);
    expect(waheelaXl.weightGrams).toBeNull();
    expect(waheelaL.provenance?.originCountries).toEqual(['TW']);
    expect(waheelaL.geometry?.chainstayRangeMm).toEqual({ min: 420, max: 440 });

    // Valid 2x12 Shimano GRX RX820 gravel build on Waheela C (L) with ZS44/ZS56 headset, 30.9mm dropper, and 700x50c tires
    const grx2xBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-30-9-160mm'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-90mm'),
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-440mm'),
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t'),
        getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable'),
      ],
      { frame: waheelaL, stockFork: hiiliFork },
    );
    expect(grx2xBuild.status).toBe('compatible');
    expect(grx2xBuild.mismatches).toEqual([]);
    expect(grx2xBuild.warnings).toEqual([]);
    expect(grx2xBuild.unknownParts).toBe(0);

    // Valid 1x12 SRAM Rival XPLR AXS build on Waheela C (M) with OneUp V3 30.9x150mm dropper and 700x45c tires
    const rival1xBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-30-9-150mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t'),
        getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/teravail/rutland-gen-2-700x45c-durable'),
      ],
      { frame: waheelaM, stockFork: hiiliFork },
    );
    expect(rival1xBuild.status).toBe('compatible');
    expect(rival1xBuild.mismatches).toEqual([]);
    expect(rival1xBuild.warnings).toEqual([]);
    expect(rival1xBuild.unknownParts).toBe(0);

    // 30.9mm dropper insertion across frame sizes (S: 250mm, M: 290mm, L: 320mm, XL: 310mm)
    const oneup309OnS = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/oneup-components/dropper-post-v3-30-9-150mm')],
      { frame: waheelaS, stockFork: hiiliFork },
    );
    expect(oneup309OnS.status).toBe('compatible');
    expect(oneup309OnS.warnings).toEqual([]);

    const bikeyoke309OnS = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-30-9-160mm')],
      { frame: waheelaS, stockFork: hiiliFork },
    );
    expect(bikeyoke309OnS.status).toBe('compatible');
    expect(bikeyoke309OnS.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    for (const frame of [waheelaM, waheelaL, waheelaXl]) {
      const fox180Dropper = evaluateBuildCompatibility(
        [getPart('openbikespec.org/part/fox/transfer-factory-30-9-180mm')],
        { frame, stockFork: hiiliFork },
      );
      expect(fox180Dropper.status).toBe('compatible');
      expect(fox180Dropper.warnings).toEqual([]);
    }

    const wrongDiameterPost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm')],
      { frame: waheelaL, stockFork: hiiliFork },
    );
    expect(wrongDiameterPost.status).toBe('mismatch');
    expect(wrongDiameterPost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // ZS44/ZS56 head tube + 40mm crown race rejects IS and EC44 headsets and straight 30mm crown race
    for (const badHeadsetId of [
      'openbikespec.org/part/cane-creek/40-is41-is52-40',
      'openbikespec.org/part/cane-creek/40-zs44-ec44-40',
      'openbikespec.org/part/cane-creek/40-zs44-ec44-30',
    ]) {
      const headsetCheck = evaluateBuildCompatibility([getPart(badHeadsetId)], {
        frame: waheelaL,
        stockFork: hiiliFork,
      });
      expect(headsetCheck.status).toBe('mismatch');
      expect(headsetCheck.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);
    }

    // Non-UDH proprietary Tuning Chip hanger rejects SRAM Transmission and 13-speed XPLR Full Mount RDs
    for (const udhRdId of [
      'openbikespec.org/part/sram/rd-x0-e-b1',
      'openbikespec.org/part/sram/rd-frc-1e-e1',
    ]) {
      const udhCheck = evaluateBuildCompatibility([getPart(udhRdId)], {
        frame: waheelaL,
        stockFork: hiiliFork,
      });
      expect(udhCheck.status).toBe('mismatch');
      expect(udhCheck.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(true);
    }

    const eagle70OnWaheela = evaluateBuildCompatibility(
      getBundleParts('openbikespec.org/bundle/sram/eagle-70-transmission-1x12-10-52t'),
      { frame: waheelaL, stockFork: hiiliFork },
    );
    expect(eagle70OnWaheela.status).toBe('mismatch');
    expect(
      eagle70OnWaheela.mismatches.some((m) => m.comparison.role === 'derailleur_hanger'),
    ).toBe(true);

    // Size-dependent rear tire clearance: S (50mm) vs M/L/XL (53mm) with Lithic Hiili front (54mm)
    const rutland50OnS = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable')],
      { frame: waheelaS, stockFork: hiiliFork },
    );
    expect(rutland50OnS.status).toBe('compatible');
    expect(rutland50OnS.mismatches).toEqual([]);
    expect(rutland50OnS.warnings).toEqual([]);

    const synthetic700x52Tire: CompatibilityPart = {
      name: 'Synthetic 700x52mm Gravel Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 52, tubelessReady: true },
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
    };
    const tire52OnL = evaluateBuildCompatibility([synthetic700x52Tire], {
      frame: waheelaL,
      stockFork: hiiliFork,
    });
    expect(tire52OnL.status).toBe('compatible');
    expect(tire52OnL.mismatches).toEqual([]);
    expect(tire52OnL.warnings).toEqual([]);

    const tire52OnS = evaluateBuildCompatibility([synthetic700x52Tire], {
      frame: waheelaS,
      stockFork: hiiliFork,
    });
    expect(tire52OnS.status).toBe('compatible');
    expect(tire52OnS.warnings.map((w) => w.code)).toContain('TIRE_POSITION_CLEARANCE');

    const tire52RearOnS = evaluateBuildCompatibility(
      [
        {
          ...synthetic700x52Tire,
          interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '622' }],
        },
      ],
      { frame: waheelaS, stockFork: hiiliFork },
    );
    expect(tire52RearOnS.status).toBe('mismatch');
    expect(tire52RearOnS.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(true);

    for (const frame of [waheelaS, waheelaL]) {
      const tire55Check = evaluateBuildCompatibility(
        [getPart('openbikespec.org/part/teravail/cannonball-gen-2-700x55c-durable')],
        { frame, stockFork: hiiliFork },
      );
      expect(tire55Check.status).toBe('mismatch');
      expect(tire55Check.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(true);
    }

    // Invalid axle, bottom bracket, and brake mount pairings
    const boostWheelOnWaheela = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd')],
      { frame: waheelaL, stockFork: hiiliFork },
    );
    expect(boostWheelOnWaheela.status).toBe('mismatch');
    expect(boostWheelOnWaheela.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
      true,
    );
    expect(boostWheelOnWaheela.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(
      true,
    );

    const pressfitAndPostMountOnWaheela = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf86-5'),
        getPart('openbikespec.org/part/paul-component/klamper-post-mount-short-pull'),
      ],
      { frame: waheelaL, stockFork: hiiliFork },
    );
    expect(pressfitAndPostMountOnWaheela.status).toBe('mismatch');
    expect(
      pressfitAndPostMountOnWaheela.mismatches.some((m) => m.comparison.role === 'bottom_bracket'),
    ).toBe(true);
    expect(
      pressfitAndPostMountOnWaheela.mismatches.some((m) => m.comparison.role === 'brake_mount'),
    ).toBe(true);

    // When the rear declares 584 (53mm max) and the stock fork omits unpublished 584 clearance,
    // an unpositioned 27.5x2.40" (60mm) tire emits both TIRE_POSITION_CLEARANCE and
    // UNDECLARED_WHEEL_SIZE, while an explicitly rear-positioned 60mm tire mismatches cleanly.
    const conti275 = getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40');
    const unpositioned275OnWaheela = evaluateBuildCompatibility([conti275], {
      frame: waheelaM,
      stockFork: hiiliFork,
    });
    expect(unpositioned275OnWaheela.status).toBe('compatible');
    expect(unpositioned275OnWaheela.warnings.map((w) => w.code)).toEqual([
      'TIRE_POSITION_CLEARANCE',
      'UNDECLARED_WHEEL_SIZE',
    ]);

    const rearPositioned275OnWaheela = evaluateBuildCompatibility(
      [
        {
          ...conti275,
          interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '584' }],
        },
      ],
      { frame: waheelaM, stockFork: hiiliFork },
    );
    expect(rearPositioned275OnWaheela.status).toBe('mismatch');
    expect(
      rearPositioned275OnWaheela.mismatches.some((m) => m.comparison.role === 'tire_clearance'),
    ).toBe(true);
  });

  it('validates TRP Spyre and Spyke dual-piston mechanical disc brake calipers across flat-mount and post-mount builds', () => {
    const spyreFm = getPart('openbikespec.org/part/trp/spyre-flat-mount');
    const spyrePm = getPart('openbikespec.org/part/trp/spyre-post-mount');
    const spykePm = getPart('openbikespec.org/part/trp/spyke-post-mount');

    expect(spyreFm.model).toBe('Spyre');
    expect(spyreFm.sku).toBe('ABMD000033');
    expect(spyreFm.weightGrams).toBe(154);
    expect(spyrePm.model).toBe('Spyre');
    expect(spyrePm.sku).toBe('ABMD000014');
    expect(spyrePm.weightGrams).toBe(154);
    expect(spykePm.model).toBe('Spyke');
    expect(spykePm.sku).toBe('ABMD000055');
    expect(spykePm.weightGrams).toBe(169);

    for (const caliper of [spyreFm, spyrePm, spykePm]) {
      expect(caliper.type).toBe('brake_caliper');
      expect(caliper.brake).toEqual({ pistons: 2, recommendedRotorThicknessMm: 1.8 });
      expect(caliper.provenance?.originCountries).toEqual([]);
    }

    const swordBundleParts = getBundleParts('openbikespec.org/bundle/microshift/sword-1x10-11-48t');
    const swordLevers = getPart('openbikespec.org/part/microshift/sb-g7000-b');
    const swordRd = getPart('openbikespec.org/part/microshift/rd-g7005m');
    const stargazerM = getFrame('openbikespec.org/frame/tumbleweed/stargazer/gen2/m');
    const stargazerFork = stargazerM.stockForkId ? getPart(stargazerM.stockForkId) : undefined;
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    const waheelaL = getFrame('openbikespec.org/frame/otso/waheela-c/gen1/l');
    const waheelaFork = waheelaL.stockForkId ? getPart(waheelaL.stockForkId) : undefined;
    const japhyMd = getFrame('openbikespec.org/frame/esker/japhy/2026/md');
    const pike120 = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-120mm-44mm');

    // Valid: Tumbleweed Stargazer Gen 2 (M) + microSHIFT Sword + TRP Spyre Flat Mount + 1.85mm rotor
    const spyreStargazerBuild = evaluateBuildCompatibility(
      [
        swordLevers,
        spyreFm,
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
      ],
      { frame: stargazerM, stockFork: stargazerFork },
    );
    expect(spyreStargazerBuild.status).toBe('compatible');
    expect(spyreStargazerBuild.mismatches).toEqual([]);
    expect(spyreStargazerBuild.warnings).toEqual([]);
    expect(spyreStargazerBuild.unknownParts).toBe(0);

    // Valid: Salsa Cutthroat C (56) + microSHIFT Sword + TRP Spyre Flat Mount + Shimano 1.75mm rotor
    const spyreCutthroatBuild = evaluateBuildCompatibility(
      [
        swordLevers,
        swordRd,
        spyreFm,
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/shimano/sm-rt86-160mm'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(spyreCutthroatBuild.status).toBe('compatible');
    expect(spyreCutthroatBuild.mismatches).toEqual([]);
    expect(spyreCutthroatBuild.warnings).toEqual([]);
    expect(spyreCutthroatBuild.unknownParts).toBe(0);

    // Valid: Otso Waheela C (L) + full Sword 1x10 bundle + TRP Spyre Flat Mount + RT-CL800 1.75mm rotor
    const spyreWaheelaBuild = evaluateBuildCompatibility(
      [
        ...swordBundleParts,
        getPart('openbikespec.org/part/shimano/sm-bbr60-bsa'),
        spyreFm,
        getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-440mm'),
        getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
      ],
      { frame: waheelaL, stockFork: waheelaFork },
    );
    expect(spyreWaheelaBuild.status).toBe('compatible');
    expect(spyreWaheelaBuild.mismatches).toEqual([]);
    expect(spyreWaheelaBuild.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);
    expect(spyreWaheelaBuild.unknownParts).toBe(0);

    // Valid: Esker Japhy (MD) + Pike 120mm + TRP Spyke Post Mount + Hope 1.8mm 180mm rotor
    const spykeJaphyBuild = evaluateBuildCompatibility(
      [pike120, spykePm, getPart('openbikespec.org/part/hope/floating-rotor-180mm-6-bolt')],
      { frame: japhyMd },
    );
    expect(spykeJaphyBuild.status).toBe('compatible');
    expect(spykeJaphyBuild.mismatches).toEqual([]);
    expect(spykeJaphyBuild.warnings).toEqual([]);
    expect(spykeJaphyBuild.unknownParts).toBe(0);

    // Valid: Esker Japhy (MD) drop-bar MTB build with microSHIFT Sword + TRP Spyre Post Mount + 1.85mm rotor
    const spyrePmJaphyBuild = evaluateBuildCompatibility(
      [
        pike120,
        swordLevers,
        spyrePm,
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-180mm-6-bolt'),
      ],
      { frame: japhyMd },
    );
    expect(spyrePmJaphyBuild.status).toBe('compatible');
    expect(spyrePmJaphyBuild.mismatches).toEqual([]);
    expect(spyrePmJaphyBuild.warnings).toEqual([]);
    expect(spyrePmJaphyBuild.unknownParts).toBe(0);

    // Advisory rotor-thickness warning (no hard mismatch) when pairing 1.8mm-intended TRP calipers
    // with 2.0mm MTB rotors or a 2.3mm tandem rotor
    const spyrePmWithHs2 = evaluateBundleCompatibility(
      [spyrePm, getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt')],
      undefined,
    );
    expect(spyrePmWithHs2.status).toBe('compatible');
    expect(spyrePmWithHs2.mismatches).toEqual([]);
    expect(spyrePmWithHs2.warnings.map((w) => w.code)).toEqual(['ROTOR_THICKNESS_RECOMMENDATION']);

    const spykePmWithStormHc = evaluateBundleCompatibility(
      [spykePm, getPart('openbikespec.org/part/magura/storm-hc-180mm-6-bolt')],
      undefined,
    );
    expect(spykePmWithStormHc.status).toBe('compatible');
    expect(spykePmWithStormHc.mismatches).toEqual([]);
    expect(spykePmWithStormHc.warnings.map((w) => w.code)).toEqual([
      'ROTOR_THICKNESS_RECOMMENDATION',
    ]);

    const spyreFmWithTandemRotor = evaluateBundleCompatibility(
      [
        spyreFm,
        {
          name: 'Synthetic 2.3mm Tandem Rotor',
          type: 'rotor',
          rotor: { diameterMm: 203, thicknessMm: 2.3 },
          interfaces: [{ role: 'rotor_mount', spec: '6-bolt' }],
        },
      ],
      undefined,
    );
    expect(spyreFmWithTandemRotor.status).toBe('compatible');
    expect(spyreFmWithTandemRotor.mismatches).toEqual([]);
    expect(spyreFmWithTandemRotor.warnings.map((w) => w.code)).toEqual([
      'ROTOR_THICKNESS_RECOMMENDATION',
    ]);

    // Invalid: all three TRP mechanical calipers reject Shimano mineral-oil and SRAM DOT hydraulic levers
    for (const caliper of [spyreFm, spyrePm, spykePm]) {
      for (const hydroLeverId of [
        'openbikespec.org/part/shimano/st-rx820-r',
        'openbikespec.org/part/sram/ed-riv-e1',
        'openbikespec.org/part/shimano/bl-m9120',
      ]) {
        const res = evaluateBundleCompatibility([caliper, getPart(hydroLeverId)], undefined);
        expect(res.status).toBe('mismatch');
        expect(res.mismatches.some((m) => m.comparison.role === 'brake_actuation')).toBe(true);
      }
    }

    // Invalid: long-pull TRP Spyke rejects short-pull microSHIFT Sword levers
    const spykeWithShortLever = evaluateBundleCompatibility([spykePm, swordLevers], undefined);
    expect(spykeWithShortLever.status).toBe('mismatch');
    expect(
      spykeWithShortLever.mismatches.some((m) => m.comparison.role === 'brake_actuation'),
    ).toBe(true);

    // Invalid: brake_mount mismatches (post-mount TRP calipers on flat-mount frames; flat-mount Spyre on post-mount MTB)
    for (const pmCaliper of [spyrePm, spykePm]) {
      for (const target of [
        { frame: stargazerM, stockFork: stargazerFork },
        { frame: cutthroat56, stockFork: cutthroatFork },
        { frame: waheelaL, stockFork: waheelaFork },
      ]) {
        const res = evaluateBuildCompatibility([pmCaliper], target);
        expect(res.status).toBe('mismatch');
        expect(res.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);
      }
    }

    const spyreFmOnJaphy = evaluateBuildCompatibility([pike120, spyreFm], { frame: japhyMd });
    expect(spyreFmOnJaphy.status).toBe('mismatch');
    expect(spyreFmOnJaphy.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    // 1) Standalone passing brake+rotor thickness check marks both parts checked and compatible.
    const standalonePassingRotor = evaluateBundleCompatibility(
      [spyreFm, getPart('openbikespec.org/part/shimano/rt-cl800-160mm')],
      undefined,
    );
    expect(standalonePassingRotor.status).toBe('compatible');
    expect(standalonePassingRotor.checkedParts).toBe(2);
    expect(standalonePassingRotor.mismatches).toEqual([]);
    expect(standalonePassingRotor.warnings).toEqual([]);

    // 2) Unpositioned flat_mount caliper passes silently on a mixed-mount bike (post_mount rear + flat_mount fork).
    const mixedMountBike = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/enve/adventure-fork-49mm'),
        spyreFm,
      ],
      { frame: getFrame('openbikespec.org/frame/transition/spur/v2/lg-low') },
    );
    expect(mixedMountBike.status).toBe('compatible');
    expect(mixedMountBike.mismatches).toEqual([]);
    expect(mixedMountBike.warnings.map((w) => w.code)).toEqual(['FORK_TRAVEL_BELOW_MIN']);
  });

  it('validates Hayes Dominion A4 4-piston DOT hydraulic brake and D-Series 1.95mm 6-bolt rotors', () => {
    const dominionA4 = getPart('openbikespec.org/part/hayes/dominion-a4');
    const dSeries180 = getPart('openbikespec.org/part/hayes/d-series-180mm-6-bolt');
    const dSeries203 = getPart('openbikespec.org/part/hayes/d-series-203mm-6-bolt');

    expect(dominionA4.type).toBe('brake');
    expect(dominionA4.model).toBe('Dominion A4');
    expect(dominionA4.sku).toBeUndefined();
    expect(dominionA4.weightGrams).toBe(310);
    expect(dominionA4.weightSource).toBe('claimed');
    expect(dominionA4.brake).toEqual({ pistons: 4, recommendedRotorThicknessMm: 1.95 });
    expect(dominionA4.provenance?.originCountries).toEqual([]);

    expect(dSeries180.type).toBe('rotor');
    expect(dSeries180.model).toBe('D-Series');
    expect(dSeries180.sku).toBe('98-36153-K002');
    expect(dSeries180.weightGrams).toBeNull();
    expect(dSeries180.weightSource).toBeUndefined();
    expect(dSeries180.rotor).toEqual({ diameterMm: 180, thicknessMm: 1.95 });
    expect(dSeries180.provenance?.originCountries).toEqual([]);

    expect(dSeries203.type).toBe('rotor');
    expect(dSeries203.model).toBe('D-Series');
    expect(dSeries203.sku).toBe('98-36153-K001');
    expect(dSeries203.weightGrams).toBeNull();
    expect(dSeries203.weightSource).toBeUndefined();
    expect(dSeries203.rotor).toEqual({ diameterMm: 203, thicknessMm: 1.95 });
    expect(dSeries203.provenance?.originCountries).toEqual([]);

    const yetiLg = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/lg');
    const yetiShock = yetiLg.stockShockId ? getPart(yetiLg.stockShockId) : undefined;
    const spurLgLow = getFrame('openbikespec.org/frame/transition/spur/v2/lg-low');
    const spurShock = spurLgLow.stockShockId ? getPart(spurLgLow.stockShockId) : undefined;
    const lyrik160 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');
    const pike130 = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm');
    const reserve30HdXd = getPart('openbikespec.org/part/reserve/30-hd-carbon-29-boost-dt350-6-bolt-xd');
    const loamBar = getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm');

    // Valid enduro build: Yeti SB140 (2026, LG) + Lyrik 160 + Reserve 30|HD 6-bolt + Dominion A4 + D-Series 203mm
    const yetiHayesBuild = evaluateBuildCompatibility(
      [
        lyrik160,
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        loamBar,
        reserve30HdXd,
        dominionA4,
        dSeries203,
      ],
      { frame: yetiLg, stockShock: yetiShock },
    );
    expect(yetiHayesBuild.status).toBe('compatible');
    expect(yetiHayesBuild.mismatches).toEqual([]);
    expect(yetiHayesBuild.warnings).toEqual([]);
    expect(yetiHayesBuild.unknownParts).toBe(0);

    // Valid downcountry build: Transition Spur V2 (LG, Low; 200mm max rear rotor) + Dominion A4 + D-Series 180mm
    const spurHayes180Build = evaluateBuildCompatibility(
      [
        pike130,
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        loamBar,
        reserve30HdXd,
        dominionA4,
        dSeries180,
      ],
      { frame: spurLgLow, stockShock: spurShock },
    );
    expect(spurHayes180Build.status).toBe('compatible');
    expect(spurHayes180Build.mismatches).toEqual([]);
    expect(spurHayes180Build.warnings).toEqual([]);
    expect(spurHayes180Build.unknownParts).toBe(0);

    // Valid cross-brand rotor thickness compatibility (diff < 0.15mm):
    // Dominion A4 (1.95mm rec) + Magura Storm HC 203mm (2.0mm) & SRAM CenterLine 180mm (1.85mm)
    for (const rotorId of [
      'openbikespec.org/part/magura/storm-hc-203mm-6-bolt',
      'openbikespec.org/part/sram/rt-cln-a2-180mm-6-bolt',
    ]) {
      const res = evaluateBuildCompatibility(
        [lyrik160, loamBar, reserve30HdXd, dominionA4, getPart(rotorId)],
        { frame: yetiLg, stockShock: yetiShock },
      );
      expect(res.status).toBe('compatible');
      expect(res.mismatches).toEqual([]);
      expect(res.warnings).toEqual([]);
    }

    // Valid cross-brand brake compatibility with 1.95mm D-Series rotor: SRAM Maven (1.85-2.0mm) & Hope Tech 4 V4 (max 3.3mm)
    for (const brakeId of [
      'openbikespec.org/part/sram/db-mvn-slv-a1',
      'openbikespec.org/part/hope/tech-4-v4',
    ]) {
      const res = evaluateBuildCompatibility(
        [lyrik160, loamBar, reserve30HdXd, getPart(brakeId), dSeries203],
        { frame: yetiLg, stockShock: yetiShock },
      );
      expect(res.status).toBe('compatible');
      expect(res.mismatches).toEqual([]);
      expect(res.warnings).toEqual([]);
    }

    // Advisory rotor-thickness warnings (diff >= 0.15mm):
    // Dominion A4 (1.95mm rec) + Hope Floating 180mm (1.80mm) or Shimano SM-RT86 180mm (1.75mm)
    for (const thinRotorId of [
      'openbikespec.org/part/hope/floating-rotor-180mm-6-bolt',
      'openbikespec.org/part/shimano/sm-rt86-180mm',
    ]) {
      const res = evaluateBundleCompatibility([dominionA4, getPart(thinRotorId)], undefined);
      expect(res.status).toBe('compatible');
      expect(res.mismatches).toEqual([]);
      expect(res.warnings.map((w) => w.code)).toEqual(['ROTOR_THICKNESS_RECOMMENDATION']);
    }

    // Advisory rotor-thickness warning: D-Series 180mm (1.95mm) + Shimano BR-M8120 (1.80mm rec)
    const dSeriesWithBrM8120 = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/shimano/br-m8120'), dSeries180],
      undefined,
    );
    expect(dSeriesWithBrM8120.status).toBe('compatible');
    expect(dSeriesWithBrM8120.mismatches).toEqual([]);
    expect(dSeriesWithBrM8120.warnings.map((w) => w.code)).toEqual([
      'ROTOR_THICKNESS_RECOMMENDATION',
    ]);

    // Invalid: DOT 5.1 Dominion A4 rejects Shimano mineral-oil, Shimano LV mineral-oil, and mechanical short-pull levers
    for (const leverId of [
      'openbikespec.org/part/shimano/bl-m9120',
      'openbikespec.org/part/shimano/bl-m8200',
      'openbikespec.org/part/microshift/sb-g7000-b',
    ]) {
      const res = evaluateBundleCompatibility([dominionA4, getPart(leverId)], undefined);
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'brake_actuation')).toBe(true);
    }

    // Invalid: 22.2mm MTB bar clamp rejects 23.8mm drop bar
    const dominionOnDropBar = evaluateBundleCompatibility(
      [dominionA4, getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm')],
      undefined,
    );
    expect(dominionOnDropBar.status).toBe('mismatch');
    expect(dominionOnDropBar.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(
      true,
    );

    // Invalid: post-mount Dominion A4 rejects flat-mount gravel frames/forks
    const waheelaL = getFrame('openbikespec.org/frame/otso/waheela-c/gen1/l');
    const waheelaFork = waheelaL.stockForkId ? getPart(waheelaL.stockForkId) : undefined;
    const dominionOnFlatMount = evaluateBuildCompatibility([dominionA4], {
      frame: waheelaL,
      stockFork: waheelaFork,
    });
    expect(dominionOnFlatMount.status).toBe('mismatch');
    expect(dominionOnFlatMount.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(
      true,
    );

    // Invalid: 6-bolt D-Series 180mm and 203mm rotors reject Center Lock wheelset
    const ex1700Cl = getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd');
    for (const rotor of [dSeries180, dSeries203]) {
      const res = evaluateBundleCompatibility([ex1700Cl, rotor], undefined);
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);
    }

    // Invalid: 203mm D-Series rotor exceeds 200mm max rotor limits on Transition Spur V2 + SID SL Ultimate
    const dSeries203OnSpur = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/rockshox/fs-sids-ult3-d1-29-110mm-44mm'), dSeries203],
      {
        frame: spurLgLow,
        stockShock: spurShock,
      },
    );
    expect(dSeries203OnSpur.status).toBe('mismatch');
    expect(dSeries203OnSpur.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    // Standalone passing brake+rotor thickness check marks both parts checked and compatible.
    const standalonePassing = evaluateBundleCompatibility([dominionA4, dSeries203], undefined);
    expect(standalonePassing.status).toBe('compatible');
    expect(standalonePassing.checkedParts).toBe(2);
    expect(standalonePassing.mismatches).toEqual([]);
    expect(standalonePassing.warnings).toEqual([]);
  });

  it('validates Evil Offering LS 29er Super Boost trail builds across Low and X-Low flip-chip settings', () => {
    const offeringSizes = [
      's-low',
      'm-low',
      'l-low',
      'xl-low',
      's-x-low',
      'm-x-low',
      'l-x-low',
      'xl-x-low',
    ];
    for (const slug of offeringSizes) {
      const f = getFrame(`openbikespec.org/frame/evil/offering/ls/${slug}`);
      expect(f.weightGrams).toBeNull();
      expect(f.stockShockId).toBeUndefined();
      expect(f.provenance?.originCountries).toEqual([]);
      expect(f.geometry?.rearTravelMm).toBe(141);
    }

    const sLow = getFrame('openbikespec.org/frame/evil/offering/ls/s-low');
    const mLow = getFrame('openbikespec.org/frame/evil/offering/ls/m-low');
    const mXLow = getFrame('openbikespec.org/frame/evil/offering/ls/m-x-low');
    const xlLow = getFrame('openbikespec.org/frame/evil/offering/ls/xl-low');

    expect(sLow.geometry?.reachMm).toBe(448);
    expect(mLow.geometry?.headTubeAngleDeg).toBe(66.4);
    expect(mLow.geometry?.bbDropMm).toBe(26);
    expect(mLow.geometry?.chainstayLengthMm).toBe(430);
    expect(mXLow.geometry?.headTubeAngleDeg).toBe(65.8);
    expect(mXLow.geometry?.bbDropMm).toBe(34);
    expect(mXLow.geometry?.chainstayLengthMm).toBe(432);

    const floatX185x55 = getPart('openbikespec.org/part/fox/float-x-factory-185x55-trunnion');
    const lyrik150 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-150mm-44mm');
    const dubBsa = getPart('openbikespec.org/part/sram/bb-dub-bsa-a1');
    const x0Rd = getPart('openbikespec.org/part/sram/rd-x0-e-b1');
    const axsPod = getPart('openbikespec.org/part/sram/ec-axs-pod-b1');
    const x0Cassette = getPart('openbikespec.org/part/sram/cs-xs-1295-a1-10-52t');
    const x0Chain = getPart('openbikespec.org/part/sram/cn-ttyp-x0-a1');
    const oneUp309 = getPart('openbikespec.org/part/oneup-components/dropper-post-v3-30-9-150mm');
    const dominionA4 = getPart('openbikespec.org/part/hayes/dominion-a4');
    const dSeries203 = getPart('openbikespec.org/part/hayes/d-series-203mm-6-bolt');
    const rekon29x26 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
    const loamBar = getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm');

    // Valid full 29er trail build on M Low and M X-Low (185x55 trunnion, 150mm tapered fork, BSA-73,
    // UDH Transmission, 30.9x150mm dropper within 250mm max insertion, 203mm max rear rotor, 29x2.6 tire)
    for (const frame of [mLow, mXLow]) {
      const validBuild = evaluateBuildCompatibility(
        [
          lyrik150,
          floatX185x55,
          dubBsa,
          x0Rd,
          axsPod,
          x0Cassette,
          x0Chain,
          oneUp309,
          loamBar,
          dominionA4,
          dSeries203,
          rekon29x26,
        ],
        { frame },
      );
      expect(validBuild.status).toBe('compatible');
      expect(validBuild.mismatches).toEqual([]);
      expect(validBuild.warnings).toEqual([]);
      expect(validBuild.unknownParts).toBe(0);
    }

    // Invalid: standard 12x148 Boost rear wheelset rejected by Super Boost 12x157 dropouts
    const boostWheelset = getPart(
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd',
    );
    const boostWheelOnOffering = evaluateBuildCompatibility([lyrik150, boostWheelset], {
      frame: mLow,
    });
    expect(boostWheelOnOffering.status).toBe('mismatch');
    expect(boostWheelOnOffering.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    // Invalid: wrong-stroke trunnion (185x52.5) and non-trunnion (210x55) shocks rejected on rear_shock
    for (const badShockId of [
      'openbikespec.org/part/fox/float-x-factory-185x52-5-trunnion',
      'openbikespec.org/part/rockshox/rs-sdlx-ult-d1-210x55',
    ]) {
      const res = evaluateBuildCompatibility([getPart(badShockId)], { frame: mLow });
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);
    }

    // Invalid: standard ZS44/ZS56 headset rejected by oversize ZS62/40 lower head tube bore
    const zs56Headset = getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40');
    const zs56OnOffering = evaluateBuildCompatibility([zs56Headset], { frame: mLow });
    expect(zs56OnOffering.status).toBe('mismatch');
    expect(zs56OnOffering.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    // Invalid: PF41-92 press-fit bottom bracket rejected by BSA-73 threaded shell
    const pf92Bb = getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92');
    const pf92OnOffering = evaluateBuildCompatibility([pf92Bb], { frame: mLow });
    expect(pf92OnOffering.status).toBe('mismatch');
    expect(pf92OnOffering.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(
      true,
    );

    // Invalid: 31.6mm seatpost rejected by 30.9mm seat tube
    const transfer316 = getPart('openbikespec.org/part/fox/transfer-factory-31-6-150mm');
    const post316OnOffering = evaluateBuildCompatibility([transfer316], { frame: mLow });
    expect(post316OnOffering.status).toBe('mismatch');
    expect(post316OnOffering.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // Advisory seatpost insertion warnings: OneUp V3 30.9x150mm (244mm full insertion) exceeds S (210mm),
    // and Fox Transfer 30.9x180mm (288mm full insertion) exceeds XL (285mm)
    const oneUpOnS = evaluateBuildCompatibility([oneUp309], { frame: sLow });
    expect(oneUpOnS.status).toBe('compatible');
    expect(oneUpOnS.warnings.map((w) => w.code)).toEqual(['SEATPOST_FULL_INSERTION']);

    const transfer309x180 = getPart('openbikespec.org/part/fox/transfer-factory-30-9-180mm');
    const transfer180OnXl = evaluateBuildCompatibility([transfer309x180], { frame: xlLow });
    expect(transfer180OnXl.status).toBe('compatible');
    expect(transfer180OnXl.warnings.map((w) => w.code)).toEqual(['SEATPOST_FULL_INSERTION']);

    // Invalid: 1x-only frame rejects front derailleur and 38T 1x crankset (>36T maxChainring1xTeeth)
    const grxFd = getPart('openbikespec.org/part/shimano/fd-rx820');
    const fdOnOffering = evaluateBuildCompatibility([grxFd], { frame: mLow });
    expect(fdOnOffering.status).toBe('mismatch');

    const crank38t = getPart('openbikespec.org/part/shimano/fc-rx610-1-38t-170mm');
    const crank38tOnOffering = evaluateBuildCompatibility([crank38t], { frame: mLow });
    expect(crank38tOnOffering.status).toBe('mismatch');

    // Advisory warning: 27.5" tire on 29er-only Offering LS triggers UNDECLARED_WHEEL_SIZE warning
    const rekon275 = getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr');
    const tire275OnOffering = evaluateBuildCompatibility([lyrik150, rekon275], { frame: mLow });
    expect(tire275OnOffering.status).toBe('compatible');
    expect(tire275OnOffering.warnings.some((w) => w.code === 'UNDECLARED_WHEEL_SIZE')).toBe(true);

    // 1. 55mm Boost crank warns on 56.5mm SuperBoost Offering LS chainline
    const boostCrank55 = getPart('openbikespec.org/part/sram/fc-x0-d1-32t-170mm');
    const boostCrankOnOffering = evaluateBuildCompatibility([dubBsa, boostCrank55], {
      frame: mLow,
    });
    expect(boostCrankOnOffering.status).toBe('compatible');
    expect(boostCrankOnOffering.mismatches).toEqual([]);
    expect(boostCrankOnOffering.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);

    // 2. 180mm ZEB mismatches 150-160mm approved Offering LS fork travel range
    const zeb180 = getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-180mm-44mm');
    const zebOnOffering = evaluateBuildCompatibility([zeb180], { frame: mLow });
    expect(zebOnOffering.status).toBe('mismatch');
    expect(zebOnOffering.mismatches.map((m) => m.comparison.key)).toEqual(['fork::travel_range']);
  });

  it('validates Race Face Turbine Stem, Era 35 Handlebar, and Turbine 30 Boost 6-bolt wheelset builds', () => {
    const turbineStem40 = getPart('openbikespec.org/part/race-face/turbine-stem-35mm-40mm');
    const turbineStem50 = getPart('openbikespec.org/part/race-face/turbine-stem-35mm-50mm');
    const eraBar = getPart('openbikespec.org/part/race-face/era-handlebar-35mm-20mm-800mm');
    const turbine30Xd = getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-xd');
    const turbine30Ms = getPart(
      'openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-micro-spline',
    );

    // Core provenance, weight, SKU, and system-limit assertions
    expect(turbineStem40.weightGrams).toBe(125);
    expect(turbineStem40.maxSystemWeightKg).toBe(150);
    expect(turbineStem40.sku).toBeUndefined();
    expect(turbineStem50.weightGrams).toBe(135);
    expect(turbineStem50.maxSystemWeightKg).toBe(150);
    expect(eraBar.weightGrams).toBeNull();
    expect(eraBar.weightSource).toBeUndefined();
    expect(eraBar.maxSystemWeightKg).toBeUndefined();
    expect(turbine30Xd.weightGrams).toBe(1865);
    expect(turbine30Xd.maxSystemWeightKg).toBe(140);
    expect(turbine30Ms.weightGrams).toBe(1865);
    expect(turbine30Ms.maxSystemWeightKg).toBe(140);
    for (const part of [turbineStem40, turbineStem50, eraBar, turbine30Xd, turbine30Ms]) {
      expect(part.provenance?.originCountries).toEqual([]);
      expect(part.sku).toBeUndefined();
    }

    const sb140Md = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/md');
    const sb140Shock = sb140Md.stockShockId ? getPart(sb140Md.stockShockId) : undefined;
    const lyrik160 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');
    const hs2200SixBolt = getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-6-bolt');
    const dhr29x24 = getPart(
      'openbikespec.org/part/maxxis/minion-dhr-ii-29x2-40-wt-3c-maxxterra-exo-tr',
    );
    const rekon29x26 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
    const dominionA4 = getPart('openbikespec.org/part/hayes/dominion-a4');

    // Valid full 29er Boost XD trail build (Turbine Stem 40mm + Era 35 bar + Turbine 30 XD + X0 Transmission)
    const validXdBuild = evaluateBuildCompatibility(
      [
        lyrik160,
        turbineStem40,
        eraBar,
        turbine30Xd,
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t', {
          includeOptional: true,
        }),
        dominionA4,
        hs2200SixBolt,
        dhr29x24,
      ],
      { frame: sb140Md, stockShock: sb140Shock },
    );
    expect(validXdBuild.status).toBe('compatible');
    expect(validXdBuild.mismatches).toEqual([]);
    expect(validXdBuild.warnings).toEqual([]);
    expect(validXdBuild.unknownParts).toBe(0);

    // Valid full 29er Boost Micro Spline trail build (Turbine Stem 50mm + Era 35 bar + Turbine 30 MS + XTR M9100)
    const validMsBuild = evaluateBuildCompatibility(
      [
        lyrik160,
        turbineStem50,
        eraBar,
        turbine30Ms,
        ...getBundleParts('openbikespec.org/bundle/shimano/xtr-m9100-1x12-10-51t', {
          includeOptional: true,
        }),
        hs2200SixBolt,
        rekon29x26,
      ],
      { frame: sb140Md, stockShock: sb140Shock },
    );
    expect(validMsBuild.status).toBe('compatible');
    expect(validMsBuild.mismatches).toEqual([]);
    expect(validMsBuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(validMsBuild.unknownParts).toBe(0);

    // Invalid: 35.0mm Turbine Stem rejects 31.8mm handlebar, and 31.8mm stem rejects 35.0mm Era Handlebar
    const bar318 = getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm');
    const stem318 = getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm');
    const stem35WithBar318 = evaluateBundleCompatibility([turbineStem40, bar318], undefined);
    expect(stem35WithBar318.status).toBe('mismatch');
    expect(
      stem35WithBar318.mismatches.some((m) => m.comparison.role === 'handlebar_clamp'),
    ).toBe(true);

    const stem318WithEra = evaluateBundleCompatibility([stem318, eraBar], undefined);
    expect(stem318WithEra.status).toBe('mismatch');
    expect(stem318WithEra.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
      true,
    );

    // Era Handlebar 60mm max stem clamp width passes 58mm PNW Loam Stem and rejects 64mm direct-mount stem
    const pnwLoamStem = getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm');
    const eraWithPnw = evaluateBundleCompatibility([pnwLoamStem, eraBar], undefined);
    expect(eraWithPnw.status).toBe('compatible');
    expect(eraWithPnw.mismatches).toEqual([]);

    const wideDirectMountStem: CompatibilityPart = {
      name: 'Synthetic 64mm Direct-Mount Stem',
      type: 'stem',
      interfaces: [
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'handlebar_clamp', spec: '35.0', params: { clampWidthMm: 64 } },
      ],
    };
    const eraWithWideStem = evaluateBundleCompatibility([wideDirectMountStem, eraBar], undefined);
    expect(eraWithWideStem.status).toBe('mismatch');
    expect(eraWithWideStem.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
      true,
    );

    // Invalid: 1-1/8" Turbine Stem rejects 1-1/4" (31.8_threadless) Canyon Endurace CF FK0154 fork steerer
    const enduraceM = getFrame('openbikespec.org/frame/canyon/endurace-cf/r129/m');
    const canyon125Fork = enduraceM.stockForkId ? getPart(enduraceM.stockForkId) : undefined;
    const turbineStemOn125Fork = evaluateBuildCompatibility([turbineStem50], {
      frame: enduraceM,
      stockFork: canyon125Fork,
    });
    expect(turbineStemOn125Fork.status).toBe('mismatch');
    expect(turbineStemOn125Fork.mismatches.some((m) => m.comparison.role === 'steerer')).toBe(true);

    // Invalid: Era Handlebar 22.2mm MTB control clamp rejects 23.8mm drop-bar levers
    const grxLever = getPart('openbikespec.org/part/shimano/st-rx820-r');
    const eraWithDropLever = evaluateBundleCompatibility([eraBar, grxLever], undefined);
    expect(eraWithDropLever.status).toBe('mismatch');
    expect(eraWithDropLever.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(
      true,
    );

    // Invalid: XD vs Micro Spline freehub mismatches
    const xtrMsCassette = getPart('openbikespec.org/part/shimano/cs-m9101-12-10-51t');
    const x0XdCassette = getPart('openbikespec.org/part/sram/cs-xs-1295-a1-10-52t');
    const xdWheelWithMs = evaluateBundleCompatibility([turbine30Xd, xtrMsCassette], undefined);
    expect(xdWheelWithMs.status).toBe('mismatch');
    expect(xdWheelWithMs.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    const msWheelWithXd = evaluateBundleCompatibility([turbine30Ms, x0XdCassette], undefined);
    expect(msWheelWithXd.status).toBe('mismatch');
    expect(msWheelWithXd.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);

    // Invalid: 6-bolt Turbine 30 rejects Center Lock rotor
    const clRotor = getPart('openbikespec.org/part/shimano/rt-cl800-180mm');
    for (const wheelset of [turbine30Xd, turbine30Ms]) {
      const res = evaluateBundleCompatibility([wheelset, clRotor], undefined);
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);
    }

    // Invalid: Boost 15x110 / 12x148 Turbine 30 rejected by Super Boost 12x157 frame and 12x100/12x142 gravel frameset
    const offeringMLow = getFrame('openbikespec.org/frame/evil/offering/ls/m-low');
    const turbineOnSuperBoost = evaluateBuildCompatibility([lyrik160, turbine30Xd], {
      frame: offeringMLow,
    });
    expect(turbineOnSuperBoost.status).toBe('mismatch');
    expect(turbineOnSuperBoost.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(
      true,
    );

    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const cruxFork = crux56.stockForkId ? getPart(crux56.stockForkId) : undefined;
    const turbineOnGravel = evaluateBuildCompatibility([turbine30Ms], {
      frame: crux56,
      stockFork: cruxFork,
    });
    expect(turbineOnGravel.status).toBe('mismatch');
    expect(turbineOnGravel.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);
    expect(turbineOnGravel.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // Invalid: 29" (622) Turbine 30 rejects 27.5" (584) tire on wheel_bsd
    const conti275 = getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40');
    const turbineWith275 = evaluateBundleCompatibility([turbine30Xd, conti275], undefined);
    expect(turbineWith275.status).toBe('mismatch');
    expect(turbineWith275.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);
  });

  it('validates Brooks Cambium C17, C17 Carved, and B17 saddles in bikepacking and touring builds', () => {
    const c17 = getPart('openbikespec.org/part/brooks-england/cambium-c17');
    const c17Carved = getPart('openbikespec.org/part/brooks-england/cambium-c17-carved');
    const b17 = getPart('openbikespec.org/part/brooks-england/b17');

    const expectedSaddles = [
      { part: c17, model: 'Cambium C17', weightGrams: 464, origin: ['IT'] },
      { part: c17Carved, model: 'Cambium C17 Carved', weightGrams: 446, origin: ['IT'] },
      { part: b17, model: 'B17', weightGrams: 520, origin: ['GB'] },
    ];
    for (const { part, model, weightGrams, origin } of expectedSaddles) {
      expect(part.type).toBe('saddle');
      expect(part.brand).toBe('Brooks England');
      expect(part.model).toBe(model);
      expect(part.sku).toBeUndefined();
      expect(part.weightGrams).toBe(weightGrams);
      expect(part.weightSource).toBe('claimed');
      expect(part.maxSystemWeightKg).toBeUndefined();
      expect(part.interfaces).toBeUndefined();
      expect(part.provenance?.originCountries).toEqual(origin);
    }

    // Saddles currently omit interfaces (matching WTB Silverado and Ergon SMC; Brooks omits
    // verbatim mm rail dimensions and no saddle_rail role or oval-rail saddle exists in catalog,
    // tracked in review-inbox.md Run 88) and evaluate as honest unknown without false passes.
    const thomson272 = getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm');
    const revive316 = getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm');
    for (const saddle of [c17, c17Carved, b17]) {
      const standalone = evaluateBuildCompatibility([saddle], undefined);
      expect(standalone.status).toBe('unknown');
      expect(standalone.checkedParts).toBe(0);
      expect(standalone.unknownParts).toBe(1);
      expect(standalone.mismatches).toEqual([]);
      expect(standalone.warnings).toEqual([]);

      const withPostOnly = evaluateBundleCompatibility([thomson272, saddle], undefined);
      expect(withPostOnly.status).toBe('unknown');
      expect(withPostOnly.checkedParts).toBe(0);
      expect(withPostOnly.unknownParts).toBe(2);
      expect(withPostOnly.mismatches).toEqual([]);
    }

    // Valid bikepacking build: Salsa Cutthroat C 56 (27.2mm seatpost) with Thomson Elite + each Brooks saddle
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    for (const saddle of [c17, c17Carved, b17]) {
      const cutthroatBuild = evaluateBuildCompatibility(
        [
          getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
          getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
          getPart('openbikespec.org/part/sram/fc-gx-d1-32t-170mm'),
          getPart('openbikespec.org/part/sram/rd-gx-e-b1'),
          getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
          getPart('openbikespec.org/part/sram/cn-ttyp-gx-a1'),
          getPart('openbikespec.org/part/sram/ed-riv-d1'),
          getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
          getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
          thomson272,
          getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
          getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
          getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
          saddle,
        ],
        { frame: cutthroat56, stockFork: cutthroatFork },
      );
      expect(cutthroatBuild.status).toBe('no_known_conflicts');
      expect(cutthroatBuild.mismatches).toEqual([]);
      expect(cutthroatBuild.warnings.map((w) => w.code)).toEqual([
        'CRANK_SPINDLE_SPACER_REQUIRED',
      ]);
      expect(cutthroatBuild.checkedParts).toBe(13);
      expect(cutthroatBuild.unknownParts).toBe(1);
    }

    // Valid touring/dropper build: Tumbleweed Stargazer Gen 2 M (31.6mm) with BikeYoke Revive 3.0 + Brooks B17
    const stargazerM = getFrame('openbikespec.org/frame/tumbleweed/stargazer/gen2/m');
    const stargazerFork = stargazerM.stockForkId ? getPart(stargazerM.stockForkId) : undefined;
    const stargazerSeating = evaluateBuildCompatibility([revive316, b17], {
      frame: stargazerM,
      stockFork: stargazerFork,
    });
    expect(stargazerSeating.status).toBe('no_known_conflicts');
    expect(stargazerSeating.mismatches).toEqual([]);
    expect(stargazerSeating.warnings).toEqual([]);
    expect(stargazerSeating.checkedParts).toBe(1);
    expect(stargazerSeating.unknownParts).toBe(1);

    // Invalid seatpost diameter mismatches are still caught when paired with Brooks saddles
    const wrongPostOnCutthroat = evaluateBuildCompatibility([revive316, c17], {
      frame: cutthroat56,
      stockFork: cutthroatFork,
    });
    expect(wrongPostOnCutthroat.status).toBe('mismatch');
    expect(wrongPostOnCutthroat.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(
      true,
    );

    const wrongPostOnStargazer = evaluateBuildCompatibility([thomson272, c17Carved], {
      frame: stargazerM,
      stockFork: stargazerFork,
    });
    expect(wrongPostOnStargazer.status).toBe('mismatch');
    expect(wrongPostOnStargazer.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(
      true,
    );
  });

  it('validates Kona Sutra LTD (2026) steel bikepacking frames and stock Project Two fork', () => {
    const sutraFork = getPart('openbikespec.org/part/kona/project-two-cromoly-disc-touring');
    expect(sutraFork.type).toBe('fork');
    expect(sutraFork.brand).toBe('Kona');
    expect(sutraFork.sku).toBeUndefined();
    expect(sutraFork.weightGrams).toBeNull();
    expect(sutraFork.provenance?.originCountries).toEqual([]);
    expect(sutraFork.fork).toEqual({ offsetMm: 55, axleToCrownMm: 430, travelMm: 0 });
    expect(sutraFork.clearances).toEqual([
      { bsdMm: 622, position: 'front', maxTireWidthMm: 57.2 },
    ]);

    const expectedSizes = [
      { size: '48', sku: 'F36SULWHFA48', reachMm: 380, stackMm: 568, bbDropMm: 74 },
      { size: '50', sku: 'F36SULWHFA50', reachMm: 385, stackMm: 578, bbDropMm: 74 },
      { size: '52', sku: 'F36SULWHFA52', reachMm: 390, stackMm: 592, bbDropMm: 74 },
      { size: '54', sku: 'F36SULWHFA54', reachMm: 395, stackMm: 609, bbDropMm: 72 },
      { size: '56', sku: 'F36SULWHFA56', reachMm: 400, stackMm: 627, bbDropMm: 72 },
      { size: '58', sku: 'F36SULWHFA58', reachMm: 405, stackMm: 660, bbDropMm: 72 },
    ] as const;

    for (const { size, sku, reachMm, stackMm, bbDropMm } of expectedSizes) {
      const frame = getFrame(`openbikespec.org/frame/kona/sutra-ltd/2026/${size}`);
      expect(frame.brand).toBe('Kona');
      expect(frame.model).toBe('Sutra LTD');
      expect(frame.modelYear).toBe(2026);
      expect(frame.sku).toBe(sku);
      expect(frame.weightGrams).toBeNull();
      expect(frame.maxSystemWeightKg).toBeUndefined();
      expect(frame.stockForkId).toBe(sutraFork.id);
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.drivetrain).toBeUndefined();
      expect(frame.interfaces?.some((i) => i.role === 'headset')).toBe(false);
      expect(frame.geometry?.reachMm).toBe(reachMm);
      expect(frame.geometry?.stackMm).toBe(stackMm);
      expect(frame.geometry?.bbDropMm).toBe(bbDropMm);
      expect(frame.geometry?.fork).toEqual({ offsetMm: 55, axleToCrownMm: 430, travelMm: 0 });
      expect(frame.clearances).toEqual([{ bsdMm: 622, position: 'rear', maxTireWidthMm: 57.2 }]);
    }

    const sutra54 = getFrame('openbikespec.org/frame/kona/sutra-ltd/2026/54');

    // Valid build 1: Shimano GRX 1x12 + Deore BSA-73 crank, 12x100/12x142 wheels, 180mm rotors,
    // 29x2.25" (57mm) tires, and 31.6mm internal dropper post
    const sutraShimanoBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/bb-mt801'),
        getPart('openbikespec.org/part/shimano/fc-m6100-1-32t-170mm'),
        getPart('openbikespec.org/part/shimano/rd-rx822-sgs'),
        getPart('openbikespec.org/part/shimano/cs-m8100-12-10-51t'),
        getPart('openbikespec.org/part/shimano/cn-m8100'),
        getPart('openbikespec.org/part/shimano/st-rx820-r'),
        getPart('openbikespec.org/part/shimano/bl-rx820-l'),
        getPart('openbikespec.org/part/shimano/br-rx820-f'),
        getPart('openbikespec.org/part/shimano/br-rx820-r'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
        getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-micro-spline'),
        getPart('openbikespec.org/part/schwalbe/thunder-burt-super-ground-29x2-25'),
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/ritchey/wcs-beacon-31-8mm-440mm'),
      ],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(sutraShimanoBuild.status).toBe('compatible');
    expect(sutraShimanoBuild.mismatches).toEqual([]);
    expect(sutraShimanoBuild.warnings).toEqual([]);
    expect(sutraShimanoBuild.unknownParts).toBe(0);

    // Valid build 2: SRAM Rival XPLR AXS 1x12 with DUB Wide BSA-73 crank, 160mm rotors, and 29x2.25" tire
    const sutraSramBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm'),
        getPart('openbikespec.org/part/sram/rd-riv1-e-d1'),
        getPart('openbikespec.org/part/sram/ed-riv-d1'),
        getPart('openbikespec.org/part/sram/cs-xg-1251-d1-10-44t'),
        getPart('openbikespec.org/part/sram/cn-riv-e1'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/schwalbe/rick-xc-pro-29x2-25'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
      ],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(sutraSramBuild.status).toBe('compatible');
    expect(sutraSramBuild.mismatches).toEqual([]);
    expect(sutraSramBuild.warnings).toEqual([]);
    expect(sutraSramBuild.unknownParts).toBe(0);

    // Invalid: BSA-68 road BB and road-spindle GRX crankset rejected on BSA-73 shell
    const bsa68Bb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/sm-bbr60-bsa')],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(bsa68Bb.status).toBe('mismatch');
    expect(bsa68Bb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const roadSpindleOn73 = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/bb-mt801'),
        getPart('openbikespec.org/part/shimano/fc-rx820-1-40t-170mm'),
      ],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(roadSpindleOn73.status).toBe('mismatch');
    expect(
      roadSpindleOn73.mismatches.some((m) => m.comparison.key === 'crank_spindle::shell_width'),
    ).toBe(true);

    // Invalid: UDH-only SRAM Transmission rear derailleur rejected on non-UDH standard hanger
    const transmissionOnSutra = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rd-gx-e-b1')],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(transmissionOnSutra.status).toBe('mismatch');
    expect(
      transmissionOnSutra.mismatches.some((m) => m.comparison.role === 'derailleur_hanger'),
    ).toBe(true);

    // Invalid: Boost 15x110 / 12x148 wheelset rejected on 12x100 / 12x142 frameset
    const boostWheelsOnSutra = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd')],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(boostWheelsOnSutra.status).toBe('mismatch');
    expect(boostWheelsOnSutra.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
      true,
    );
    expect(boostWheelsOnSutra.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // Invalid: Post-mount caliper and 203mm rotor rejected on 160/180mm flat-mount frame/fork
    const postMountOnSutra = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/br-m8120')],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(postMountOnSutra.status).toBe('mismatch');
    expect(postMountOnSutra.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    const oversizedRotorOnSutra = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/rt-cl800-203mm')],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(oversizedRotorOnSutra.status).toBe('mismatch');
    expect(
      oversizedRotorOnSutra.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Invalid: 30.9mm seatpost rejected on 31.6mm seat tube
    const wrongPostOnSutra = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/oneup-components/dropper-post-v3-30-9-150mm')],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(wrongPostOnSutra.status).toBe('mismatch');
    expect(wrongPostOnSutra.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // Invalid: 29x2.4" (61mm) tire exceeds 29x2.25" (57.2mm) clearance; 650b warns UNDECLARED_WHEEL_SIZE
    const wideTireOnSutra = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40')],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(wideTireOnSutra.status).toBe('mismatch');
    expect(wideTireOnSutra.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    const tire650bOnSutra = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/minion-dhr-ii-27-5x2-40-wt-exo-tr')],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(tire650bOnSutra.warnings.map((w) => w.code)).toContain('UNDECLARED_WHEEL_SIZE');

    // Tapered 40mm crown-race headset rejected against straight 30mm stock fork
    const taperedHeadsetOnSutra = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40')],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(taperedHeadsetOnSutra.status).toBe('mismatch');
    expect(taperedHeadsetOnSutra.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
      true,
    );

    // When a frame omits unpublished SHIS headset interfaces while its stockFork declares crown_race,
    // a headset sharing that crown_race stays honest unknown instead of false-passing head-tube fit.
    const unverifiedHeadsetOnSutra = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-30')],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(unverifiedHeadsetOnSutra.status).toBe('unknown');
    expect(unverifiedHeadsetOnSutra.checkedParts).toBe(0);
    expect(unverifiedHeadsetOnSutra.mismatches).toEqual([]);
    expect(unverifiedHeadsetOnSutra.warnings).toEqual([]);
  });

  it('validates PNW Coast Suspension Dropper (Internal/External), Coast Handlebar Gen 2, and Drop Bar Lever Kit', () => {
    const coastInternal = getPart(
      'openbikespec.org/part/pnw-components/coast-suspension-dropper-27-2-100mm-internal',
    );
    const coastExternal = getPart(
      'openbikespec.org/part/pnw-components/coast-suspension-dropper-27-2-100mm-external',
    );
    const coastBar = getPart('openbikespec.org/part/pnw-components/coast-handlebar-gen2-31-8mm-480mm');
    const dropBarLever = getPart('openbikespec.org/part/pnw-components/drop-bar-lever-kit-24mm');

    expect(coastInternal.sku).toBe('CSDP272100IS');
    expect(coastInternal.weightGrams).toBe(596);
    expect(coastInternal.weightSource).toBe('claimed');
    expect(coastInternal.maxSystemWeightKg).toBeUndefined();
    expect(coastInternal.provenance?.originCountries).toEqual([]);
    expect(coastInternal.seatpost).toEqual({
      travelMm: 100,
      lengthMm: 385,
      minInsertionMm: 145,
      fullInsertionMm: 215,
      stackHeightMm: 170,
      dropperRouting: 'internal',
    });

    expect(coastExternal.sku).toBe('CSDP272100ES');
    expect(coastExternal.weightGrams).toBe(622);
    expect(coastExternal.weightSource).toBe('claimed');
    expect(coastExternal.maxSystemWeightKg).toBeUndefined();
    expect(coastExternal.provenance?.originCountries).toEqual([]);
    expect(coastExternal.seatpost).toEqual({
      travelMm: 100,
      lengthMm: 380,
      minInsertionMm: 122,
      fullInsertionMm: 200,
      stackHeightMm: 180,
      dropperRouting: 'external',
    });

    expect(coastBar.sku).toBe('CHB480318G2');
    expect(coastBar.weightGrams).toBe(324);
    expect(coastBar.weightSource).toBe('claimed');
    expect(coastBar.provenance?.originCountries).toEqual([]);
    expect(coastBar.handlebar).toEqual({
      barStyle: 'drop-bar',
      widthMm: 480,
      widthMeasuredAt: 'hoods',
      reachMm: 65,
      dropMm: 105,
      flareDeg: 20,
    });

    expect(dropBarLever.sku).toBe('RAINIERCXLEVER');
    expect(dropBarLever.weightGrams).toBeNull();
    expect(dropBarLever.weightSource).toBeUndefined();
    expect(dropBarLever.provenance?.originCountries).toEqual([]);

    const toyonStem = getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm');

    // Valid gravel build on Specialized Diverge 4 Carbon 56cm (27.2mm internal, 240mm max insertion):
    // Coast Internal (145mm min / 215mm full) slams cleanly with zero seatpost warnings.
    const diverge56 = getFrame('openbikespec.org/frame/specialized/diverge-carbon/gen4/56');
    const divergeCoastBuild = evaluateBuildCompatibility(
      [
        coastInternal,
        coastBar,
        dropBarLever,
        toyonStem,
        getPart('openbikespec.org/part/shimano/st-rx820-r'),
        getPart('openbikespec.org/part/shimano/bl-rx820-l'),
      ],
      { frame: diverge56 },
    );
    expect(divergeCoastBuild.status).toBe('compatible');
    expect(divergeCoastBuild.mismatches).toEqual([]);
    expect(divergeCoastBuild.warnings.map((w) => w.code)).toEqual(['UNCHECKED_FRONT_WITHOUT_FORK']);

    // Valid with SEATPOST_FULL_INSERTION warning on Cannondale Topstone Carbon Gen 3 56cm (170mm max insertion):
    // Coast Internal (145mm min <= 170mm, 215mm full > 170mm) installs but cannot slam completely.
    const topstone56 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/56');
    const topstoneFork = topstone56.stockForkId ? getPart(topstone56.stockForkId) : undefined;
    const topstone56Coast = evaluateBuildCompatibility(
      [
        coastInternal,
        coastBar,
        dropBarLever,
        toyonStem,
        getPart('openbikespec.org/part/shimano/st-rx820-r'),
      ],
      { frame: topstone56, stockFork: topstoneFork },
    );
    expect(topstone56Coast.status).toBe('compatible');
    expect(topstone56Coast.mismatches).toEqual([]);
    expect(topstone56Coast.warnings.map((w) => w.code)).toEqual(['SEATPOST_FULL_INSERTION']);
    expect(topstone56Coast.unknownParts).toBe(0);

    // Invalid insertion on Cannondale Topstone Carbon Gen 3 47cm (135mm max insertion):
    // Coast Internal min insertion (145mm) exceeds frame max insertion (135mm).
    const topstone47 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/47');
    const topstone47Coast = evaluateBuildCompatibility([coastInternal], {
      frame: topstone47,
      stockFork: topstoneFork,
    });
    expect(topstone47Coast.status).toBe('mismatch');
    expect(
      topstone47Coast.mismatches.some((m) => m.comparison.key === 'seatpost::insertion'),
    ).toBe(true);

    // Valid external-dropper steel touring build on Surly Midnight Special 54cm (27.2mm, no internal-only lock)
    const midnightSpecial54 = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const midnightSpecialFork = midnightSpecial54.stockForkId
      ? getPart(midnightSpecial54.stockForkId)
      : undefined;
    const surlyExternalBuild = evaluateBuildCompatibility(
      [
        coastExternal,
        coastBar,
        dropBarLever,
        toyonStem,
        getPart('openbikespec.org/part/microshift/sb-g7000-b'),
      ],
      { frame: midnightSpecial54, stockFork: midnightSpecialFork },
    );
    expect(surlyExternalBuild.status).toBe('compatible');
    expect(surlyExternalBuild.mismatches).toEqual([]);
    expect(surlyExternalBuild.warnings).toEqual([]);
    expect(surlyExternalBuild.unknownParts).toBe(0);

    // Valid cross-brand drop-bar lever pairing on sibling 23.8mm flared drop bars
    for (const barId of [
      'openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-440mm',
      'openbikespec.org/part/enve/gravel-in-route-handlebar-31-8mm-440mm',
    ]) {
      const pairing = evaluateBundleCompatibility([getPart(barId), dropBarLever], undefined);
      expect(pairing.status).toBe('compatible');
      expect(pairing.mismatches).toEqual([]);
      expect(pairing.warnings).toEqual([]);
    }

    // Invalid: 35mm stem rejected on 31.8mm Coast Handlebar Gen 2
    const stem35OnCoastBar = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'), coastBar],
      undefined,
    );
    expect(stem35OnCoastBar.status).toBe('mismatch');
    expect(stem35OnCoastBar.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
      true,
    );

    // Invalid: 22.2mm MTB dropper levers rejected on 23.8mm Coast Handlebar Gen 2,
    // and 23.8mm Drop Bar Lever Kit rejected on 22.2mm flat bar
    const mtbLeverOnCoastBar = evaluateBundleCompatibility(
      [coastBar, getPart('openbikespec.org/part/pnw-components/loam-lever-gen2')],
      undefined,
    );
    expect(mtbLeverOnCoastBar.status).toBe('mismatch');
    expect(
      mtbLeverOnCoastBar.mismatches.some((m) => m.comparison.role === 'control_clamp'),
    ).toBe(true);

    const dropLeverOnFlatBar = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/pnw-components/range-handlebar-gen4-35mm-38mm'), dropBarLever],
      undefined,
    );
    expect(dropLeverOnFlatBar.status).toBe('mismatch');
    expect(
      dropLeverOnFlatBar.mismatches.some((m) => m.comparison.role === 'control_clamp'),
    ).toBe(true);

    // Invalid: 27.2mm Coast droppers rejected on 31.6mm Kona Sutra LTD frame
    const sutra54 = getFrame('openbikespec.org/frame/kona/sutra-ltd/2026/54');
    for (const post of [coastInternal, coastExternal]) {
      const wrongDiameter = evaluateBuildCompatibility([post], { frame: sutra54 });
      expect(wrongDiameter.status).toBe('mismatch');
      expect(wrongDiameter.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);
    }

    // 1. External-routed dropper emits a conservative warning on internal-routed frames.
    const externalOnInternalFrame = evaluateBuildCompatibility([coastExternal], {
      frame: topstone56,
      stockFork: topstoneFork,
    });
    expect(externalOnInternalFrame.status).toBe('compatible');
    expect(externalOnInternalFrame.mismatches).toEqual([]);
    expect(externalOnInternalFrame.warnings.map((w) => w.code)).toContain(
      'DROPPER_EXTERNAL_ON_INTERNAL',
    );

    // 2. No dropper_lever <-> seatpost actuation rule exists yet, so pairing mechanical cable
    //    Drop Bar Lever Kit with hydraulic RockShox Reverb Stealth C1 does not flag a mismatch.
    const cableLeverWithHydraulicPost = evaluateBundleCompatibility(
      [
        coastBar,
        dropBarLever,
        getPart('openbikespec.org/part/rockshox/sp-rvb-s-c1-31-6-150mm'),
      ],
      undefined,
    );
    expect(cableLeverWithHydraulicPost.status).toBe('no_known_conflicts');
    expect(cableLeverWithHydraulicPost.mismatches).toEqual([]);
  });

  it('validates TRP RS01E 6-bolt and RC04E Center Lock 2.3mm disc rotors', () => {
    const rs01e180 = getPart('openbikespec.org/part/trp/rs01e-180mm-6-bolt');
    const rs01e203 = getPart('openbikespec.org/part/trp/rs01e-203mm-6-bolt');
    const rc04e180 = getPart('openbikespec.org/part/trp/rc04e-180mm-centerlock');
    const rc04e203 = getPart('openbikespec.org/part/trp/rc04e-203mm-centerlock');

    expect(rs01e180.type).toBe('rotor');
    expect(rs01e180.model).toBe('RS01E');
    expect(rs01e180.sku).toBe('ABRT000163');
    expect(rs01e180.weightGrams).toBe(187);
    expect(rs01e180.weightSource).toBe('claimed');
    expect(rs01e180.rotor).toEqual({ diameterMm: 180, thicknessMm: 2.3 });
    expect(rs01e180.provenance?.originCountries).toEqual([]);

    expect(rs01e203.type).toBe('rotor');
    expect(rs01e203.model).toBe('RS01E');
    expect(rs01e203.sku).toBe('ABRT000161');
    expect(rs01e203.weightGrams).toBe(238);
    expect(rs01e203.weightSource).toBe('claimed');
    expect(rs01e203.rotor).toEqual({ diameterMm: 203, thicknessMm: 2.3 });
    expect(rs01e203.provenance?.originCountries).toEqual([]);

    expect(rc04e180.type).toBe('rotor');
    expect(rc04e180.model).toBe('RC04E');
    expect(rc04e180.sku).toBe('ABRT000199');
    expect(rc04e180.weightGrams).toBeNull();
    expect(rc04e180.weightSource).toBeUndefined();
    expect(rc04e180.rotor).toEqual({ diameterMm: 180, thicknessMm: 2.3 });
    expect(rc04e180.provenance?.originCountries).toEqual([]);

    expect(rc04e203.type).toBe('rotor');
    expect(rc04e203.model).toBe('RC04E');
    expect(rc04e203.sku).toBe('ABRT000198');
    expect(rc04e203.weightGrams).toBeNull();
    expect(rc04e203.weightSource).toBeUndefined();
    expect(rc04e203.rotor).toEqual({ diameterMm: 203, thicknessMm: 2.3 });
    expect(rc04e203.provenance?.originCountries).toEqual([]);

    const yetiLg = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/lg');
    const yetiShock = yetiLg.stockShockId ? getPart(yetiLg.stockShockId) : undefined;
    const spurLgLow = getFrame('openbikespec.org/frame/transition/spur/v2/lg-low');
    const spurShock = spurLgLow.stockShockId ? getPart(spurLgLow.stockShockId) : undefined;
    const lyrik160 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');
    const pike130 = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm');
    const loamBar = getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm');
    const reserve30Hd6Bolt = getPart(
      'openbikespec.org/part/reserve/30-hd-carbon-29-boost-dt350-6-bolt-xd',
    );
    const ex1700Cl = getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd');
    const hopeV4 = getPart('openbikespec.org/part/hope/tech-4-v4');

    // Valid 6-bolt gravity build: Hope Tech 4 V4 (3.3mm max) + TRP RS01E 203mm (2.3mm) on Yeti SB140
    const yeti6BoltBuild = evaluateBuildCompatibility(
      [
        lyrik160,
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        loamBar,
        reserve30Hd6Bolt,
        hopeV4,
        rs01e203,
      ],
      { frame: yetiLg, stockShock: yetiShock },
    );
    expect(yeti6BoltBuild.status).toBe('compatible');
    expect(yeti6BoltBuild.mismatches).toEqual([]);
    expect(yeti6BoltBuild.warnings).toEqual([]);
    expect(yeti6BoltBuild.unknownParts).toBe(0);

    // Valid Center Lock build: Hope Tech 4 V4 (3.3mm max) + TRP RC04E 180mm (2.3mm) on Transition Spur V2
    const spurCenterlockBuild = evaluateBuildCompatibility(
      [
        pike130,
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        loamBar,
        ex1700Cl,
        hopeV4,
        rc04e180,
      ],
      { frame: spurLgLow, stockShock: spurShock },
    );
    expect(spurCenterlockBuild.status).toBe('compatible');
    expect(spurCenterlockBuild.mismatches).toEqual([]);
    expect(spurCenterlockBuild.warnings).toEqual([]);
    expect(spurCenterlockBuild.unknownParts).toBe(0);

    // Invalid thickness (hard mismatch): SRAM Maven Silver (2.0mm max) rejects 2.3mm TRP rotors
    const mavenSilver = getPart('openbikespec.org/part/sram/db-mvn-slv-a1');
    for (const rotor of [rs01e180, rs01e203, rc04e180, rc04e203]) {
      const res = evaluateBundleCompatibility([mavenSilver, rotor], undefined);
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.key === 'brake_rotor::thickness')).toBe(true);
    }

    // Advisory rotor-thickness warnings (diff >= 0.15mm, no hard mismatch):
    // 2.3mm TRP rotors paired with 1.8mm Shimano/TRP Spyre/Spyke and 1.95mm Hayes Dominion A4
    for (const [brakeId, rotor] of [
      ['openbikespec.org/part/shimano/br-m8120', rs01e180],
      ['openbikespec.org/part/shimano/br-m8120', rc04e203],
      ['openbikespec.org/part/trp/spyre-post-mount', rs01e180],
      ['openbikespec.org/part/trp/spyre-flat-mount', rc04e180],
      ['openbikespec.org/part/trp/spyke-post-mount', rs01e203],
      ['openbikespec.org/part/hayes/dominion-a4', rs01e203],
      ['openbikespec.org/part/hayes/dominion-a4', rc04e180],
    ] as const) {
      const res = evaluateBundleCompatibility([getPart(brakeId), rotor], undefined);
      expect(res.status).toBe('compatible');
      expect(res.mismatches).toEqual([]);
      expect(res.warnings.map((w) => w.code)).toEqual(['ROTOR_THICKNESS_RECOMMENDATION']);
    }

    // Hub rotor_mount checks: 6-bolt RS01E passes 6-bolt & rejects Center Lock; Center Lock RC04E vice versa
    for (const rotor of [rs01e180, rs01e203]) {
      const matching = evaluateBundleCompatibility([reserve30Hd6Bolt, rotor], undefined);
      expect(matching.status).toBe('compatible');
      expect(matching.mismatches).toEqual([]);

      const mismatched = evaluateBundleCompatibility([ex1700Cl, rotor], undefined);
      expect(mismatched.status).toBe('mismatch');
      expect(mismatched.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);
    }

    for (const rotor of [rc04e180, rc04e203]) {
      const matching = evaluateBundleCompatibility([ex1700Cl, rotor], undefined);
      expect(matching.status).toBe('compatible');
      expect(matching.mismatches).toEqual([]);

      const mismatched = evaluateBundleCompatibility([reserve30Hd6Bolt, rotor], undefined);
      expect(mismatched.status).toBe('mismatch');
      expect(mismatched.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);
    }

    // Invalid diameter: 203mm RS01E and RC04E exceed 200mm max rotor limits on Transition Spur V2 + SID SL
    const sidSl110 = getPart('openbikespec.org/part/rockshox/fs-sids-ult3-d1-29-110mm-44mm');
    for (const rotor of [rs01e203, rc04e203]) {
      const res = evaluateBuildCompatibility([sidSl110, rotor], {
        frame: spurLgLow,
        stockShock: spurShock,
      });
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit')).toBe(
        true,
      );
    }

    // Standalone passing brake+rotor thickness check marks both parts checked and compatible.
    const standalonePassing = evaluateBundleCompatibility([hopeV4, rs01e203], undefined);
    expect(standalonePassing.status).toBe('compatible');
    expect(standalonePassing.checkedParts).toBe(2);
    expect(standalonePassing.mismatches).toEqual([]);
    expect(standalonePassing.warnings).toEqual([]);
  });

  it('validates Industry Nine Hydra2 Classic Boost 32H hubs and Triad Aluminum Classic 29er wheelsets', () => {
    const hydra2Front = getPart(
      'openbikespec.org/part/industry-nine/hydra2-classic-front-15x110-6-bolt-32h',
    );
    const hydra2RearXd = getPart(
      'openbikespec.org/part/industry-nine/hydra2-classic-rear-12x148-6-bolt-32h-xd',
    );
    const hydra2RearMs = getPart(
      'openbikespec.org/part/industry-nine/hydra2-classic-rear-12x148-6-bolt-32h-micro-spline',
    );
    const triadAlXd = getPart(
      'openbikespec.org/part/industry-nine/triad-al-classic-29-boost-6-bolt-xd',
    );
    const triadAlMs = getPart(
      'openbikespec.org/part/industry-nine/triad-al-classic-29-boost-6-bolt-micro-spline',
    );

    expect(hydra2Front.type).toBe('hub');
    expect(hydra2Front.model).toBe('Hydra2 Classic Front Hub');
    expect(hydra2Front.sku).toBeUndefined();
    expect(hydra2Front.weightGrams).toBeNull();
    expect(hydra2Front.weightSource).toBeUndefined();
    expect(hydra2Front.provenance?.originCountries).toEqual(['US']);

    for (const rearHub of [hydra2RearXd, hydra2RearMs]) {
      expect(rearHub.type).toBe('hub');
      expect(rearHub.model).toBe('Hydra2 Classic Rear Hub');
      expect(rearHub.sku).toBeUndefined();
      expect(rearHub.weightGrams).toBeNull();
      expect(rearHub.weightSource).toBeUndefined();
      expect(rearHub.provenance?.originCountries).toEqual(['US']);
    }

    for (const wheelset of [triadAlXd, triadAlMs]) {
      expect(wheelset.type).toBe('wheelset');
      expect(wheelset.model).toBe('Triad Aluminum Classic');
      expect(wheelset.sku).toBeUndefined();
      expect(wheelset.weightGrams).toBe(2000);
      expect(wheelset.weightSource).toBe('claimed');
      expect(wheelset.maxSystemWeightKg).toBeUndefined();
      expect(wheelset.provenance?.originCountries).toEqual([]);
      const bsdEntries = (wheelset.interfaces ?? []).filter((entry) => entry.role === 'wheel_bsd');
      expect(bsdEntries).toHaveLength(2);
      for (const bsd of bsdEntries) {
        expect(bsd.spec).toBe('622');
        expect(bsd.params).toEqual({
          internalWidthMm: 30,
          minTireWidthMm: 55,
          maxTireWidthMm: 66,
          maxTirePressureBar: 2.41,
        });
      }
    }

    const yetiLg = getFrame('openbikespec.org/frame/yeti/sb140-29/2026/lg');
    const yetiShock = yetiLg.stockShockId ? getPart(yetiLg.stockShockId) : undefined;
    const spurLgLow = getFrame('openbikespec.org/frame/transition/spur/v2/lg-low');
    const spurShock = spurLgLow.stockShockId ? getPart(spurLgLow.stockShockId) : undefined;
    const switchbladeMdLow = getFrame('openbikespec.org/frame/pivot/switchblade/gen3/md-low');
    const switchbladeShock = switchbladeMdLow.stockShockId
      ? getPart(switchbladeMdLow.stockShockId)
      : undefined;
    const offeringMLow = getFrame('openbikespec.org/frame/evil/offering/ls/m-low');
    const domane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const domaneFork = domane56.stockForkId ? getPart(domane56.stockForkId) : undefined;

    const lyrik160 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');
    const pike130 = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm');
    const flowMk4Rim32h = getPart('openbikespec.org/part/stans/flow-mk4-29-32h');
    const hopeRotor200 = getPart('openbikespec.org/part/hope/floating-rotor-200mm-6-bolt');
    const hopeRotor180 = getPart('openbikespec.org/part/hope/floating-rotor-180mm-6-bolt');
    const clRotor180 = getPart('openbikespec.org/part/shimano/rt-cl800-180mm');
    const xdCassette = getPart('openbikespec.org/part/sram/cs-xs-1295-a1-10-52t');
    const msCassette = getPart('openbikespec.org/part/shimano/cs-m9101-12-10-51t');
    const kryptotalF = getPart('openbikespec.org/part/continental/kryptotal-fr-enduro-soft-29x2-40');
    const kryptotalR = getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-29x2-40');
    const thunderBurt = getPart('openbikespec.org/part/schwalbe/thunder-burt-super-ground-29x2-25');

    // Valid custom 32H wheelbuild: Hydra2 Classic Front + Rear XD + Stan's Flow MK4 32H rim on Yeti SB140
    const hydra2XdWheelbuild = evaluateBuildCompatibility(
      [
        lyrik160,
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        hydra2Front,
        hydra2RearXd,
        flowMk4Rim32h,
        hopeRotor200,
        kryptotalF,
        kryptotalR,
      ],
      { frame: yetiLg, stockShock: yetiShock },
    );
    expect(hydra2XdWheelbuild.status).toBe('compatible');
    expect(hydra2XdWheelbuild.mismatches).toEqual([]);
    expect(hydra2XdWheelbuild.warnings).toEqual([]);
    expect(hydra2XdWheelbuild.unknownParts).toBe(0);

    // Valid custom 32H wheelbuild: Hydra2 Classic Front + Rear Micro Spline + Stan's Flow MK4 32H rim on Transition Spur V2
    const hydra2MsWheelbuild = evaluateBuildCompatibility(
      [
        pike130,
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        ...getBundleParts('openbikespec.org/bundle/shimano/xtr-m9100-1x12-10-51t'),
        hydra2Front,
        hydra2RearMs,
        flowMk4Rim32h,
        hopeRotor180,
        thunderBurt,
      ],
      { frame: spurLgLow, stockShock: spurShock },
    );
    expect(hydra2MsWheelbuild.status).toBe('compatible');
    expect(hydra2MsWheelbuild.mismatches).toEqual([]);
    expect(hydra2MsWheelbuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(hydra2MsWheelbuild.unknownParts).toBe(0);

    // Valid complete wheelset builds: Triad Aluminum Classic 29" Boost XD & Micro Spline
    const triadXdBuild = evaluateBuildCompatibility(
      [
        lyrik160,
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        triadAlXd,
        hopeRotor200,
        kryptotalF,
        kryptotalR,
      ],
      { frame: yetiLg, stockShock: yetiShock },
    );
    expect(triadXdBuild.status).toBe('compatible');
    expect(triadXdBuild.mismatches).toEqual([]);
    expect(triadXdBuild.warnings).toEqual([]);
    expect(triadXdBuild.unknownParts).toBe(0);

    const triadMsBuild = evaluateBuildCompatibility(
      [
        pike130,
        getPart('openbikespec.org/part/cane-creek/40-is42-is52-40'),
        ...getBundleParts('openbikespec.org/bundle/shimano/xtr-m9100-1x12-10-51t'),
        triadAlMs,
        hopeRotor180,
        thunderBurt,
      ],
      { frame: spurLgLow, stockShock: spurShock },
    );
    expect(triadMsBuild.status).toBe('compatible');
    expect(triadMsBuild.mismatches).toEqual([]);
    expect(triadMsBuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(triadMsBuild.unknownParts).toBe(0);

    // Valid tire width boundaries on Triad Aluminum Classic: 55-622 (2.2") lower bound and 66-622 (2.6") upper bound
    for (const tireId of [
      'openbikespec.org/part/teravail/cannonball-gen-2-700x55c-durable',
      'openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr',
    ]) {
      const tireFit = evaluateBundleCompatibility([triadAlXd, getPart(tireId)], undefined);
      expect(tireFit.status).toBe('compatible');
      expect(tireFit.mismatches).toEqual([]);
      expect(tireFit.warnings).toEqual([]);
    }

    // Invalid spoke-hole count: 32H Hydra2 Classic front and rear hubs reject 28H rim
    const synthetic28hRim: CompatibilityPart = {
      ...flowMk4Rim32h,
      name: 'Synthetic 29" 28H MTB Rim',
      interfaces: [
        { role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 30 } },
        { role: 'spoke_holes', spec: '28' },
      ],
    };
    for (const hub of [hydra2Front, hydra2RearXd, hydra2RearMs]) {
      const holeMismatch = evaluateBundleCompatibility([hub, synthetic28hRim], undefined);
      expect(holeMismatch.status).toBe('mismatch');
      expect(holeMismatch.mismatches.some((m) => m.comparison.role === 'spoke_holes')).toBe(true);
    }

    // Invalid rotor mount: 6-bolt Hydra2 hubs and Triad AL wheelsets reject Center Lock rotor
    for (const part of [hydra2Front, hydra2RearXd, hydra2RearMs, triadAlXd, triadAlMs]) {
      const rotorMismatch = evaluateBundleCompatibility([part, clRotor180], undefined);
      expect(rotorMismatch.status).toBe('mismatch');
      expect(rotorMismatch.mismatches.some((m) => m.comparison.role === 'rotor_mount')).toBe(true);
    }

    // Invalid freehub pairings: XD rejects Micro Spline cassette and Micro Spline rejects XD cassette
    for (const xdPart of [hydra2RearXd, triadAlXd]) {
      const res = evaluateBundleCompatibility([xdPart, msCassette], undefined);
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);
    }
    for (const msPart of [hydra2RearMs, triadAlMs]) {
      const res = evaluateBundleCompatibility([msPart, xdCassette], undefined);
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);
    }

    // Invalid axle spacing: 12x148 Boost hubs and wheelsets rejected on 12x157 Super Boost frames
    for (const [frame, shock] of [
      [switchbladeMdLow, switchbladeShock],
      [offeringMLow, undefined],
    ] as const) {
      for (const rearPart of [hydra2RearXd, hydra2RearMs, triadAlXd, triadAlMs]) {
        const res = evaluateBuildCompatibility([rearPart], { frame, stockShock: shock });
        expect(res.status).toBe('mismatch');
        expect(res.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);
      }
    }

    // Invalid axle spacing: 15x110 / 12x148 Boost rejected on 12x100 / 12x142 road frame + fork
    const boostHubsOnRoad = evaluateBuildCompatibility([hydra2Front, hydra2RearXd], {
      frame: domane56,
      stockFork: domaneFork,
    });
    expect(boostHubsOnRoad.status).toBe('mismatch');
    expect(boostHubsOnRoad.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);
    expect(boostHubsOnRoad.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    const triadOnRoad = evaluateBuildCompatibility([triadAlXd], {
      frame: domane56,
      stockFork: domaneFork,
    });
    expect(triadOnRoad.status).toBe('mismatch');
    expect(triadOnRoad.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);
    expect(triadOnRoad.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // Invalid tire widths on Triad Aluminum Classic: 50-622 (< 55mm min) and 71-622 (> 66mm max) rejected
    const narrowTire = evaluateBundleCompatibility(
      [triadAlXd, getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable')],
      undefined,
    );
    expect(narrowTire.status).toBe('mismatch');
    expect(narrowTire.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
      true,
    );

    const syntheticPlusTire: CompatibilityPart = {
      ...kryptotalF,
      name: 'Synthetic 29x2.8" Plus MTB Tire',
      tire: {
        bsdMm: 622,
        widthMm: 71,
        tubelessReady: true,
        hooklessCompatible: true,
      },
    };
    const wideTire = evaluateBundleCompatibility([triadAlMs, syntheticPlusTire], undefined);
    expect(wideTire.status).toBe('mismatch');
    expect(wideTire.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
      true,
    );

    // Omitted hookless boolean avoids false mismatches with non-hookless MTB tires, and Layer 3 does
    // not false-mismatch maxTirePressureBar (2.41 bar / 35 psi) against higher-ceiling MTB tires.
    const nonHooklessMtbTire: CompatibilityPart = {
      ...kryptotalF,
      name: 'Synthetic Non-Hookless 29x2.4" MTB Tire',
      tire: {
        bsdMm: 622,
        widthMm: 60,
        tubelessReady: false,
        hooklessCompatible: false,
      },
    };
    const nonHooklessOnTriad = evaluateBundleCompatibility(
      [triadAlXd, nonHooklessMtbTire],
      undefined,
    );
    expect(nonHooklessOnTriad.status).toBe('compatible');
    expect(nonHooklessOnTriad.mismatches).toEqual([]);
  });

  it('evaluates WTB Raddler, Resolute, Venture, and Ranger SG2 bikepacking tires across 700c, 650b, 29er, rim-width, and hookless builds', () => {
    const raddler44 = getPart('openbikespec.org/part/wtb/raddler-700x44-tcs-light-fast-rolling-sg2');
    const resolute42 = getPart(
      'openbikespec.org/part/wtb/resolute-700x42-tcs-light-fast-rolling-sg2',
    );
    const venture47 = getPart('openbikespec.org/part/wtb/venture-650x47-tcs-light-fast-rolling-sg2');
    const ranger225 = getPart(
      'openbikespec.org/part/wtb/ranger-29x2-25-tcs-light-fast-rolling-sg2',
    );

    for (const [
      tire,
      expectedModel,
      expectedSku,
      expectedWeight,
      expectedBsd,
      expectedWidth,
      expectedRecRim,
    ] of [
      [raddler44, 'Raddler', 'W010-0851', 547, 622, 44, { min: 19, max: 25 }],
      [resolute42, 'Resolute', 'W010-0848', 565, 622, 42, { min: 19, max: 25 }],
      [venture47, 'Venture', 'W010-0843', 617, 584, 44, { min: 19, max: 25 }],
      [ranger225, 'Ranger', 'W010-0877', 832, 622, 55, { min: 25, max: 35 }],
    ] as const) {
      expect(tire.type).toBe('tire');
      expect(tire.brand).toBe('WTB');
      expect(tire.model).toBe(expectedModel);
      expect(tire.sku).toBe(expectedSku);
      expect(tire.weightGrams).toBe(expectedWeight);
      expect(tire.weightSource).toBe('claimed');
      expect(tire.provenance?.originCountries).toEqual([]);
      expect(tire.tire?.bsdMm).toBe(expectedBsd);
      expect(tire.tire?.widthMm).toBe(expectedWidth);
      expect(tire.tire?.tubelessReady).toBe(true);
      expect(tire.tire?.hooklessCompatible).toBeUndefined();
      expect(tire.tire?.maxHooklessPressureBar).toBeUndefined();
      expect(tire.tire?.recommendedRimWidthMm).toEqual(expectedRecRim);
    }

    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const cruxFork = crux56.stockForkId ? getPart(crux56.stockForkId) : undefined;
    const midnight54 = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const midnightFork = midnight54.stockForkId ? getPart(midnight54.stockForkId) : undefined;
    const aspero56 = getFrame('openbikespec.org/frame/cervelo/aspero/mk1/56-fwd');
    const asperoFork = aspero56.stockForkId ? getPart(aspero56.stockForkId) : undefined;
    const sutra54 = getFrame('openbikespec.org/frame/kona/sutra-ltd/2026/54');
    const sutraFork = sutra54.stockForkId ? getPart(sutra54.stockForkId) : undefined;
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    const domane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const domaneFork = domane56.stockForkId ? getPart(domane56.stockForkId) : undefined;
    const topstone56 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/56');
    const topstoneFork = topstone56.stockForkId ? getPart(topstone56.stockForkId) : undefined;

    const dtGr1600700c = getPart(
      'openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr',
    );
    const dtGr1600650b = getPart(
      'openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-xdr',
    );
    const dtG1800700c = getPart(
      'openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr',
    );
    const dtEx170029 = getPart(
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd',
    );
    const dtEx1700275 = getPart(
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd',
    );
    const dtXm1700275 = getPart(
      'openbikespec.org/part/dt-swiss/xm-1700-spline-30-27-5-boost-centerlock-xd',
    );
    const dtXmc150029 = getPart(
      'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
    );
    const reserve4249Ta = getPart(
      'openbikespec.org/part/reserve/42-49-ta-700c-dt350-centerlock-xdr',
    );
    const zipp303S = getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr');
    const zipp303Xplr = getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr');

    // Valid 700c gravel builds: Raddler 700x44 & Resolute 700x42 on S-Works Crux (47mm) + 24mm GR 1600
    for (const tire of [raddler44, resolute42]) {
      const cruxBuild = evaluateBuildCompatibility([dtGr1600700c, tire], {
        frame: crux56,
        stockFork: cruxFork,
      });
      expect(cruxBuild.status).toBe('compatible');
      expect(cruxBuild.mismatches).toEqual([]);
      expect(cruxBuild.warnings).toEqual([]);
      expect(cruxBuild.unknownParts).toBe(0);
    }

    // Valid 700c boundary build: Resolute 700x42 fits Surly Midnight Special (42mm 700c max)
    const midnightResolute = evaluateBuildCompatibility([dtGr1600700c, resolute42], {
      frame: midnight54,
      stockFork: midnightFork,
    });
    expect(midnightResolute.status).toBe('compatible');
    expect(midnightResolute.mismatches).toEqual([]);
    expect(midnightResolute.warnings).toEqual([]);

    // Valid 650b bikepacking/gravel builds: Venture 650x47 (44-584) on Midnight Special & Aspero + 24mm 650b GR 1600
    for (const [frame, stockFork] of [
      [midnight54, midnightFork],
      [aspero56, asperoFork],
    ] as const) {
      const build650b = evaluateBuildCompatibility([dtGr1600650b, venture47], {
        frame,
        stockFork,
      });
      expect(build650b.status).toBe('compatible');
      expect(build650b.mismatches).toEqual([]);
      expect(build650b.warnings).toEqual([]);
      expect(build650b.unknownParts).toBe(0);
    }

    // Valid 29er bikepacking builds: Ranger 29x2.25" (55-622) on Kona Sutra LTD (57.2mm) & Salsa Cutthroat C (61mm)
    const sutraRanger = evaluateBuildCompatibility([dtG1800700c, ranger225], {
      frame: sutra54,
      stockFork: sutraFork,
    });
    expect(sutraRanger.status).toBe('compatible');
    expect(sutraRanger.mismatches).toEqual([]);
    expect(sutraRanger.warnings).toEqual([]);
    expect(sutraRanger.unknownParts).toBe(0);

    const cutthroatRanger = evaluateBuildCompatibility([dtEx170029, ranger225], {
      frame: cutthroat56,
      stockFork: cutthroatFork,
    });
    expect(cutthroatRanger.status).toBe('compatible');
    expect(cutthroatRanger.mismatches).toEqual([]);
    expect(cutthroatRanger.warnings).toEqual([]);
    expect(cutthroatRanger.unknownParts).toBe(0);

    // Invalid wheel BSD mismatches: Venture 650x47 (584) rejected on 700c wheelset; 700c/29" WTB tires rejected on 650b
    const ventureOn700c = evaluateBundleCompatibility([dtGr1600700c, venture47], undefined);
    expect(ventureOn700c.status).toBe('mismatch');
    expect(ventureOn700c.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    for (const tire622 of [raddler44, resolute42, ranger225]) {
      const bsd622On650b = evaluateBundleCompatibility([dtGr1600650b, tire622], undefined);
      expect(bsd622On650b.status).toBe('mismatch');
      expect(bsd622On650b.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);
    }

    // Invalid frame clearances: Raddler 44mm exceeds Midnight Special 42mm 700c; Ranger 55mm exceeds Domane 38mm & Crux 47mm
    const raddlerOnMidnight = evaluateBuildCompatibility([dtGr1600700c, raddler44], {
      frame: midnight54,
      stockFork: midnightFork,
    });
    expect(raddlerOnMidnight.status).toBe('mismatch');
    expect(raddlerOnMidnight.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(
      true,
    );

    for (const [frame, stockFork] of [
      [domane56, domaneFork],
      [crux56, cruxFork],
    ] as const) {
      const rangerTooWide = evaluateBuildCompatibility([dtG1800700c, ranger225], {
        frame,
        stockFork,
      });
      expect(rangerTooWide.status).toBe('mismatch');
      expect(rangerTooWide.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(
        true,
      );
    }

    // Mixed front/rear clearance warning: Ranger 55mm fits Topstone Carbon 56mm fork but exceeds 52mm rear clearance
    const rangerOnTopstone = evaluateBuildCompatibility([dtG1800700c, ranger225], {
      frame: topstone56,
      stockFork: topstoneFork,
    });
    expect(rangerOnTopstone.status).toBe('compatible');
    expect(rangerOnTopstone.mismatches).toEqual([]);
    expect(rangerOnTopstone.warnings.some((w) => w.code === 'TIRE_POSITION_CLEARANCE')).toBe(true);

    // Invalid rim tire-width bounds: Raddler 44mm / Resolute 42mm exceed Reserve 42|49 TA 40mm max;
    // Venture 44-584 is below DT EX 1700 27.5" 47mm min
    for (const tire of [raddler44, resolute42]) {
      const roadRimFail = evaluateBundleCompatibility([reserve4249Ta, tire], undefined);
      expect(roadRimFail.status).toBe('mismatch');
      expect(roadRimFail.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width')).toBe(
        true,
      );
    }

    const ventureOnEx1700275 = evaluateBundleCompatibility([dtEx1700275, venture47], undefined);
    expect(ventureOnEx1700275.status).toBe('mismatch');
    expect(
      ventureOnEx1700275.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    // Advisory rim-width recommendation warnings (never hard mismatches):
    // Raddler (19-25mm) on 26mm G 1800 & 32mm 303 XPLR S; Venture (19-25mm) on 30mm XM 1700; Ranger (25-35mm) on 24mm GR 1600
    for (const [wheel, tire] of [
      [dtG1800700c, raddler44],
      [zipp303Xplr, raddler44],
      [dtXm1700275, venture47],
      [dtGr1600700c, ranger225],
    ] as const) {
      const rimRecWarn = evaluateBundleCompatibility([wheel, tire], undefined);
      expect(rimRecWarn.status).toBe('compatible');
      expect(rimRecWarn.mismatches).toEqual([]);
      expect(rimRecWarn.warnings.map((w) => w.code)).toContain('TIRE_RIM_WIDTH_RECOMMENDATION');
    }

    // Omitted tire.hooklessCompatible emits a conservative warning on hookless rims
    for (const [hooklessWheel, tire] of [
      [zipp303S, raddler44],
      [dtXmc150029, ranger225],
      [zipp303Xplr, ranger225],
    ] as const) {
      const hooklessUnverifiedWarn = evaluateBundleCompatibility([hooklessWheel, tire], undefined);
      expect(hooklessUnverifiedWarn.status).toBe('compatible');
      expect(hooklessUnverifiedWarn.mismatches).toEqual([]);
      expect(hooklessUnverifiedWarn.warnings.map((w) => w.code)).toEqual([
        'HOOKLESS_COMPATIBILITY_UNVERIFIED',
      ]);
    }
  });

  it('validates Redshift ShockStop Suspension Stem, Endurance Seatpost, and Kitchen Sink Handlebars', () => {
    const shockstopStem = getPart(
      'openbikespec.org/part/redshift-sports/shockstop-suspension-stem-31-8mm-90mm',
    );
    const shockstopPost = getPart(
      'openbikespec.org/part/redshift-sports/shockstop-endurance-seatpost-27-2-350mm',
    );
    const kitchenSink = getPart(
      'openbikespec.org/part/redshift-sports/kitchen-sink-handlebar-31-8mm-440mm',
    );
    const kitchenSinkLoop = getPart(
      'openbikespec.org/part/redshift-sports/kitchen-sink-handlebar-loop-31-8mm-440mm',
    );

    expect(shockstopStem.sku).toBe('RS-40-01');
    expect(shockstopStem.weightGrams).toBe(266);
    expect(shockstopStem.weightSource).toBe('claimed');
    expect(shockstopStem.maxSystemWeightKg).toBeUndefined();
    expect(shockstopStem.provenance?.originCountries).toEqual([]);
    expect(shockstopStem.stem).toEqual({
      lengthMm: 90,
      angleDeg: 6,
      reversible: true,
      stackHeightMm: 40,
    });

    expect(shockstopPost.sku).toBe('RS-50-01');
    expect(shockstopPost.weightGrams).toBe(547);
    expect(shockstopPost.weightSource).toBe('claimed');
    expect(shockstopPost.maxSystemWeightKg).toBeUndefined();
    expect(shockstopPost.provenance?.originCountries).toEqual([]);
    expect(shockstopPost.seatpost).toEqual({
      lengthMm: 350,
      minInsertionMm: 75,
      fullInsertionMm: 260,
      stackHeightMm: 90,
    });
    expect(shockstopPost.seatpost?.travelMm).toBeUndefined();
    expect(
      (shockstopPost.seatpost?.fullInsertionMm ?? 0) + (shockstopPost.seatpost?.stackHeightMm ?? 0),
    ).toBe(shockstopPost.seatpost?.lengthMm);

    expect(kitchenSink.sku).toBe('RS-60-01');
    expect(kitchenSink.weightGrams).toBe(362);
    expect(kitchenSinkLoop.sku).toBe('RS-60-04');
    expect(kitchenSinkLoop.weightGrams).toBe(472);
    expect((kitchenSinkLoop.weightGrams ?? 0) - (kitchenSink.weightGrams ?? 0)).toBe(110);
    for (const bar of [kitchenSink, kitchenSinkLoop]) {
      expect(bar.model).toBe('Kitchen Sink Handlebar');
      expect(bar.weightSource).toBe('claimed');
      expect(bar.provenance?.originCountries).toEqual([]);
      expect(bar.handlebar).toEqual({
        barStyle: 'drop-bar',
        widthMm: 440,
        widthMeasuredAt: 'hoods',
        riseMm: 20,
        backsweepDeg: 7,
        reachMm: 70,
        dropMm: 110,
        flareDeg: 25,
      });
    }

    const grxRight = getPart('openbikespec.org/part/shimano/st-rx820-r');
    const grxLeft = getPart('openbikespec.org/part/shimano/bl-rx820-l');

    // Valid full Redshift cockpit builds on Salsa Cutthroat C 56cm (27.2mm seat tube, 28.6_threadless stock fork)
    const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
    const cutthroatFork = cutthroat56.stockForkId ? getPart(cutthroat56.stockForkId) : undefined;
    for (const bar of [kitchenSink, kitchenSinkLoop]) {
      const cutthroatBuild = evaluateBuildCompatibility(
        [shockstopStem, shockstopPost, bar, grxRight, grxLeft],
        { frame: cutthroat56, stockFork: cutthroatFork },
      );
      expect(cutthroatBuild.status).toBe('compatible');
      expect(cutthroatBuild.mismatches).toEqual([]);
      expect(cutthroatBuild.warnings).toEqual([]);
      expect(cutthroatBuild.unknownParts).toBe(0);
    }

    // Valid with SEATPOST_FULL_INSERTION warning on Cannondale Topstone Carbon Gen 3 56cm (170mm max insertion)
    // and Specialized S-Works Crux 56cm (200mm max insertion): 75mm min fits, 260mm full cannot slam completely.
    const topstone56 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/56');
    const topstoneFork = topstone56.stockForkId ? getPart(topstone56.stockForkId) : undefined;
    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const cruxFork = crux56.stockForkId ? getPart(crux56.stockForkId) : undefined;
    for (const [frame, stockFork] of [
      [topstone56, topstoneFork],
      [crux56, cruxFork],
    ] as const) {
      const gravelBuild = evaluateBuildCompatibility(
        [shockstopStem, shockstopPost, kitchenSink, grxRight, grxLeft],
        { frame, stockFork },
      );
      expect(gravelBuild.status).toBe('compatible');
      expect(gravelBuild.mismatches).toEqual([]);
      expect(gravelBuild.warnings.map((w) => w.code)).toEqual(['SEATPOST_FULL_INSERTION']);
      expect(gravelBuild.unknownParts).toBe(0);
    }

    // Invalid steerer clamp: 28.6_threadless ShockStop Stem rejected on 31.8_threadless Canyon Endurace CF fork
    // (while 27.2mm ShockStop Endurance Seatpost fits Endurace CF cleanly).
    const enduraceM = getFrame('openbikespec.org/frame/canyon/endurace-cf/r129/m');
    const enduraceFork = enduraceM.stockForkId ? getPart(enduraceM.stockForkId) : undefined;
    const stemOnEndurace = evaluateBuildCompatibility([shockstopStem, kitchenSink], {
      frame: enduraceM,
      stockFork: enduraceFork,
    });
    expect(stemOnEndurace.status).toBe('mismatch');
    expect(stemOnEndurace.mismatches.some((m) => m.comparison.role === 'steerer')).toBe(true);

    const postOnEndurace = evaluateBuildCompatibility([shockstopPost], {
      frame: enduraceM,
      stockFork: enduraceFork,
    });
    expect(postOnEndurace.status).toBe('compatible');
    expect(postOnEndurace.mismatches).toEqual([]);
    expect(postOnEndurace.warnings).toEqual([]);

    // Invalid handlebar clamp: 31.8mm ShockStop Stem rejected with 35.0mm Race Face Era bar,
    // and 31.8mm Kitchen Sink bars rejected with 35.0mm Race Face Turbine stem.
    const shockstopWith35Bar = evaluateBundleCompatibility(
      [shockstopStem, getPart('openbikespec.org/part/race-face/era-handlebar-35mm-20mm-800mm')],
      undefined,
    );
    expect(shockstopWith35Bar.status).toBe('mismatch');
    expect(
      shockstopWith35Bar.mismatches.some((m) => m.comparison.role === 'handlebar_clamp'),
    ).toBe(true);

    const turbineStem35 = getPart('openbikespec.org/part/race-face/turbine-stem-35mm-50mm');
    const mtbShifter = getPart('openbikespec.org/part/shimano/sl-m8100-r');
    for (const bar of [kitchenSink, kitchenSinkLoop]) {
      const stem35Mismatch = evaluateBundleCompatibility([turbineStem35, bar], undefined);
      expect(stem35Mismatch.status).toBe('mismatch');
      expect(
        stem35Mismatch.mismatches.some((m) => m.comparison.role === 'handlebar_clamp'),
      ).toBe(true);

      const mtbControlMismatch = evaluateBundleCompatibility([bar, mtbShifter], undefined);
      expect(mtbControlMismatch.status).toBe('mismatch');
      expect(
        mtbControlMismatch.mismatches.some((m) => m.comparison.role === 'control_clamp'),
      ).toBe(true);
    }

    // Invalid seatpost diameter: 27.2mm ShockStop Endurance Seatpost rejected on 31.6mm Kona Sutra LTD frame
    const sutra54 = getFrame('openbikespec.org/frame/kona/sutra-ltd/2026/54');
    const postOn316Frame = evaluateBuildCompatibility([shockstopPost], { frame: sutra54 });
    expect(postOn316Frame.status).toBe('mismatch');
    expect(postOn316Frame.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);
  });

  it('evaluates Surly Bridge Club Gen 1 frames (XS-XL) and 420mm Cocktail Fork across QR, EC34, IS, clearance, and blind-spot checks', () => {
    const cocktailFork = getPart('openbikespec.org/part/surly/cocktail-fork-420mm');
    expect(cocktailFork.sku).toBe('FK1181');
    expect(cocktailFork.weightGrams).toBeNull();
    expect(cocktailFork.provenance?.originCountries).toEqual([]);
    expect(cocktailFork.fork).toEqual({ offsetMm: 45, axleToCrownMm: 420, travelMm: 0 });
    expect(
      cocktailFork.mounts?.some(
        (m) => m.location === 'fork_blade' && m.kind === 'boss' && m.bolts === 4 && m.count === 2,
      ),
    ).toBe(true);

    for (const [size, expectedSku, hasSeatTubeBoss] of [
      ['xs', 'FM3796', false],
      ['s', 'FM3797', true],
      ['m', 'FM3798', true],
      ['l', 'FM3799', true],
      ['xl', 'FM3728', true],
    ] as const) {
      const frame = getFrame(`openbikespec.org/frame/surly/bridge-club/gen1/${size}`);
      expect(frame.sku).toBe(expectedSku);
      expect(frame.weightGrams).toBeNull();
      expect(frame.maxSystemWeightKg).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.stockForkId).toBe(cocktailFork.id);
      expect(frame.geometry?.fork).toEqual(cocktailFork.fork);
      expect(frame.mounts?.some((m) => m.location === 'seat_tube' && m.kind === 'boss')).toBe(
        hasSeatTubeBoss,
      );
    }

    const bcM = getFrame('openbikespec.org/frame/surly/bridge-club/gen1/m');

    const ec34Headset = {
      name: 'Synthetic EC34/28.6 EC34/30 Headset',
      type: 'headset',
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'EC34/28.6' },
        { role: 'headset', position: 'lower' as const, spec: 'EC34/30' },
        { role: 'crown_race', spec: '30' },
      ],
    };
    const qr275Wheelset = {
      name: 'Synthetic 27.5 QR-100/QR-135 Wheelset',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'front' as const, spec: 'QR-100' },
        { role: 'axle', position: 'rear' as const, spec: 'QR-135' },
        { role: 'wheel_bsd', spec: '584' },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'Micro Spline' },
      ],
    };
    const qr700Wheelset = {
      name: 'Synthetic 700c QR-100/QR-135 Wheelset',
      type: 'wheelset',
      interfaces: [
        { role: 'axle', position: 'front' as const, spec: 'QR-100' },
        { role: 'axle', position: 'rear' as const, spec: 'QR-135' },
        { role: 'wheel_bsd', spec: '622' },
        { role: 'rotor_mount', spec: 'centerlock' },
        { role: 'freehub', spec: 'Micro Spline' },
      ],
    };

    // Valid 27.5+ rigid touring build: EC34/28.6+EC34/30 headset, QR-100/QR-135 wheels, BSA-73, 1x12, 27.2mm seatpost, 180mm rotor, 27.5x2.8" max tire
    const rigid275Build = evaluateBuildCompatibility(
      [
        ec34Headset,
        qr275Wheelset,
        getPart('openbikespec.org/part/shimano/bb-mt801'),
        getPart('openbikespec.org/part/shimano/fc-m8100-1-32t-170mm'),
        getPart('openbikespec.org/part/shimano/rd-m8100-sgs'),
        getPart('openbikespec.org/part/shimano/sl-m8100-r'),
        getPart('openbikespec.org/part/shimano/cs-m8100-12-10-51t'),
        getPart('openbikespec.org/part/shimano/cn-m8100'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
        {
          name: 'Synthetic 27.5x2.80 Tire',
          type: 'tire',
          tire: { bsdMm: 584, widthMm: 71.1 },
          interfaces: [{ role: 'wheel_bsd', spec: '584' }],
        },
      ],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(rigid275Build.status).toBe('compatible');
    expect(rigid275Build.mismatches).toEqual([]);
    expect(rigid275Build.warnings).toEqual([]);
    expect(rigid275Build.unknownParts).toBe(0);

    // Valid 700c touring build with 27.2mm suspension seatpost and 700x47mm max tire
    const touring700Build = evaluateBuildCompatibility(
      [
        ec34Headset,
        qr700Wheelset,
        getPart('openbikespec.org/part/redshift-sports/shockstop-endurance-seatpost-27-2-350mm'),
        {
          name: 'Synthetic 700x47mm Tire',
          type: 'tire',
          tire: { bsdMm: 622, widthMm: 47 },
          interfaces: [{ role: 'wheel_bsd', spec: '622' }],
        },
      ],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(touring700Build.status).toBe('compatible');
    expect(touring700Build.mismatches).toEqual([]);
    expect(touring700Build.warnings).toEqual([]);
    expect(touring700Build.unknownParts).toBe(0);

    // Invalid: tapered 40mm crown-race fork rejected on EC34/30 straight 1-1/8" head tube
    const taperedForkOnBc = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/enve/adventure-fork-49mm')],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(taperedForkOnBc.status).toBe('mismatch');
    expect(taperedForkOnBc.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    // Invalid: 15x110 / 12x148 Boost thru-axle wheelset rejected on QR-100 / QR-135 dropouts
    const boostTaWheelsOnBc = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd')],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(boostTaWheelsOnBc.status).toBe('mismatch');
    expect(boostTaWheelsOnBc.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
      true,
    );
    expect(boostTaWheelsOnBc.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // Invalid: 30.9mm seatpost rejected on 27.2mm seat tube
    const post309OnBc = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-30-9-160mm')],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(post309OnBc.status).toBe('mismatch');
    expect(post309OnBc.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    // Invalid: 700x50mm tire exceeds 700x47mm max clearance
    const tire700x50OnBc = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable')],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(tire700x50OnBc.status).toBe('mismatch');
    expect(tire700x50OnBc.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(
      true,
    );

    // Warning: 203mm unpositioned rotor exceeds 180mm rear max (while fitting 203mm front max on Cocktail Fork)
    const rotor203OnBc = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/trp/rs01e-203mm-6-bolt')],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(rotor203OnBc.status).toBe('compatible');
    expect(rotor203OnBc.warnings.some((w) => w.code === 'ROTOR_POSITION_LIMIT')).toBe(true);

    // Invalid: SRAM UDH Full Mount Transmission derailleur rejected on integrated standard hanger
    const udhRdOnBc = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rd-gx-e-b1')],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(udhRdOnBc.status).toBe('mismatch');
    expect(udhRdOnBc.mismatches.some((m) => m.comparison.role === 'derailleur_hanger')).toBe(true);

    // Invalid: 42T 1x crankset exceeds 40T 1x Boost chainring clearance
    const crank42tOnBc = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic 42T 1x Crankset',
          type: 'crankset',
          crankset: { armLengthMm: 170, chainrings: [42], chainlineMm: 52 },
          interfaces: [
            { role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'mtb' } },
          ],
        },
      ],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(crank42tOnBc.status).toBe('mismatch');
    expect(
      crank42tOnBc.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // Pinned Layer 3 blind spot #1: 27.2mm internal dropper currently passes silently when frame omits dropperRouting
    // (despite Surly stating Dropper Post Compatible: No).
    const internalDropperOnBc = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/oneup-components/dropper-post-v3-27-2-90mm')],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(internalDropperOnBc.status).toBe('compatible');
    expect(internalDropperOnBc.warnings).toEqual([]);

    // Pinned Layer 3 blind spot #2: post_mount calipers currently hard-mismatch IS mounts without an adapter warning.
    const spykeOnBc = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/trp/spyke-post-mount')],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(spykeOnBc.status).toBe('mismatch');
    expect(spykeOnBc.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    // Pinned Layer 3 blind spot #3: 47.5mm road_wide 40T crank currently passes on BSA-73 without a chainline warning
    // (40T 1x on Bridge Club requires Boost chainline; non-Boost Mtn max is 34T).
    const roadWide40tOnBc = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: bcM, stockFork: cocktailFork },
    );
    expect(roadWide40tOnBc.status).toBe('compatible');
    expect(roadWide40tOnBc.warnings).toEqual([]);
  });

  it('evaluates Chromag Rootdown Series VI frames (S-XL), OSX 35 bar, and Dagga/Scarab pedals across cockpit, UDH, dropper insertion, rotor, and clearance checks', () => {
    const osxBar = getPart('openbikespec.org/part/chromag/osx-35-25mm-800mm');
    const dagga = getPart('openbikespec.org/part/chromag/dagga');
    const scarab = getPart('openbikespec.org/part/chromag/scarab');

    expect(osxBar.weightGrams).toBeNull();
    expect(osxBar.weightSource).toBeUndefined();
    expect(osxBar.provenance?.originCountries).toEqual([]);
    expect(osxBar.handlebar).toEqual({
      barStyle: 'flat-bar',
      widthMm: 800,
      riseMm: 25,
      backsweepDeg: 8,
      upsweepDeg: 5,
    });
    expect(dagga.weightGrams).toBe(480);
    expect(dagga.weightSource).toBe('claimed');
    expect(dagga.provenance?.originCountries).toEqual([]);
    expect(scarab.weightGrams).toBe(430);
    expect(scarab.weightSource).toBe('claimed');
    expect(scarab.provenance?.originCountries).toEqual([]);

    for (const [size, expectedWeight, expectedInsertion] of [
      ['s', null, 188],
      ['m', null, 226],
      ['m-l', 3234, 251],
      ['l', null, 276],
      ['xl', null, 314],
    ] as const) {
      const frame = getFrame(`openbikespec.org/frame/chromag/rootdown/series-vi/${size}`);
      expect(frame.weightGrams).toBe(expectedWeight);
      expect(frame.weightSource).toBe(expectedWeight === null ? undefined : 'claimed');
      expect(frame.maxSystemWeightKg).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual(['TW']);
      expect(frame.geometry?.fork).toEqual({ travelMm: 160 });
      const seatpostIface = frame.interfaces?.find((i) => i.role === 'seatpost');
      expect(seatpostIface?.params?.maxInsertionMm).toBe(expectedInsertion);
    }

    const rootdownS = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/s');
    const rootdownM = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/m');
    const rootdownMl = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/m-l');
    const rootdownL = getFrame('openbikespec.org/frame/chromag/rootdown/series-vi/l');

    // Valid 160mm steel trail hardtail build on Rootdown Series VI (L): Lyrik 160mm Boost fork,
    // Cane Creek 40 ZS44/ZS56 headset, Race Face Turbine 35mm stem + Chromag OSX 35 bar,
    // OneUp V3 31.6x150mm dropper + Wolf Tooth ReMote Pro, GX Eagle Transmission (UDH + BSA-73),
    // Race Face Turbine 30 29" Boost 6-bolt XD wheelset, SRAM Maven Silver + HS2 180mm 6-bolt rotors,
    // and Maxxis Minion DHF 29x2.5" tire
    const validTrailBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40'),
        getPart('openbikespec.org/part/race-face/turbine-stem-35mm-40mm'),
        osxBar,
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
        getPart('openbikespec.org/part/wolf-tooth-components/remote-pro-22-2mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: rootdownL },
    );
    expect(validTrailBuild.status).toBe('compatible');
    expect(validTrailBuild.mismatches).toEqual([]);
    expect(validTrailBuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(validTrailBuild.unknownParts).toBe(0);

    // Adding zero-interface Chromag Dagga or Scarab flat pedals yields no_known_conflicts and marks only the pedal unknown
    for (const pedal of [dagga, scarab]) {
      const withPedal = evaluateBuildCompatibility(
        [
          getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm'),
          getPart('openbikespec.org/part/race-face/turbine-stem-35mm-40mm'),
          osxBar,
          pedal,
        ],
        { frame: rootdownMl },
      );
      expect(withPedal.status).toBe('no_known_conflicts');
      expect(withPedal.mismatches).toEqual([]);
      expect(withPedal.warnings).toEqual([]);
      expect(withPedal.unknownParts).toBe(1);
    }

    // Valid 27.5+ rear clearance: 27.5x2.8" (71.1mm) clears 584 rear max while 27.5x3.0" (76.2mm) is rejected
    const plus275Fit = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-27-5-160mm-37mm'),
        {
          name: 'Synthetic 27.5x2.80 Tire',
          type: 'tire',
          tire: { bsdMm: 584, widthMm: 71.1 },
          interfaces: [{ role: 'wheel_bsd', spec: '584' }],
        },
      ],
      { frame: rootdownMl },
    );
    expect(plus275Fit.status).toBe('compatible');
    expect(plus275Fit.mismatches).toEqual([]);

    const plus275TooWide = evaluateBuildCompatibility(
      [
        {
          name: 'Synthetic 27.5x3.00 Tire',
          type: 'tire',
          tire: { bsdMm: 584, widthMm: 76.2 },
          interfaces: [{ role: 'wheel_bsd', spec: '584' }],
        },
      ],
      { frame: rootdownMl },
    );
    expect(plus275TooWide.status).toBe('mismatch');
    expect(plus275TooWide.mismatches.some((m) => m.comparison.role === 'tire_clearance')).toBe(
      true,
    );

    // Invalid: 29x2.6" (66mm) exceeds Rootdown 29x2.5" (63.5mm) rear clearance
    const tire29x26OnRootdown = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr')],
      { frame: rootdownL },
    );
    expect(tire29x26OnRootdown.status).toBe('mismatch');
    expect(
      tire29x26OnRootdown.mismatches.some((m) => m.comparison.role === 'tire_clearance'),
    ).toBe(true);

    // Cockpit clamp checks: OSX 35 bar (35.0mm) rejected by 31.8mm stem, and 23.8mm drop-bar lever rejected by 22.2mm control zone
    const osxOn318Stem = evaluateBundleCompatibility(
      [osxBar, getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm')],
      undefined,
    );
    expect(osxOn318Stem.status).toBe('mismatch');
    expect(osxOn318Stem.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(true);

    const dropLeverOnOsx = evaluateBundleCompatibility(
      [osxBar, getPart('openbikespec.org/part/pnw-components/drop-bar-lever-kit-24mm')],
      undefined,
    );
    expect(dropLeverOnOsx.status).toBe('mismatch');
    expect(dropLeverOnOsx.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);

    // Size-specific seatpost max insertion: OneUp V3 31.6x150mm (244mm full insertion) warns on S (188mm)
    // and M (226mm) but clears M/L (251mm) and L (276mm) with zero warnings
    const oneUp150 = getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm');
    for (const smallFrame of [rootdownS, rootdownM]) {
      const warnResult = evaluateBuildCompatibility([oneUp150], { frame: smallFrame });
      expect(warnResult.status).toBe('compatible');
      expect(warnResult.mismatches).toEqual([]);
      expect(warnResult.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');
    }
    for (const largerFrame of [rootdownMl, rootdownL]) {
      const cleanResult = evaluateBuildCompatibility([oneUp150], { frame: largerFrame });
      expect(cleanResult.status).toBe('compatible');
      expect(cleanResult.mismatches).toEqual([]);
      expect(cleanResult.warnings).toEqual([]);
    }

    // Invalid: 160mm rotor rejected on Rootdown's 180mm native post_mount rear brake mount
    const rotor160OnRootdown = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt')],
      { frame: rootdownL },
    );
    expect(rotor160OnRootdown.status).toBe('mismatch');
    expect(
      rotor160OnRootdown.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Invalid: PF41-92 BB, IS41/IS52 headset, front derailleur, and 40T 1x crankset rejected on Rootdown
    const invalidStandardsOnRootdown = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        getPart('openbikespec.org/part/shimano/fd-rx820'),
        getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm'),
      ],
      { frame: rootdownL },
    );
    expect(invalidStandardsOnRootdown.status).toBe('mismatch');
    expect(
      invalidStandardsOnRootdown.mismatches.some((m) => m.comparison.role === 'bottom_bracket'),
    ).toBe(true);
    expect(
      invalidStandardsOnRootdown.mismatches.some((m) => m.comparison.role === 'headset'),
    ).toBe(true);
    expect(
      invalidStandardsOnRootdown.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::front_derailleur',
      ),
    ).toBe(true);
    expect(
      invalidStandardsOnRootdown.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // Invalid: 180mm ZEB fork exceeds Rootdown approved 150-170mm fork travel range
    const zeb180OnRootdown = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-180mm-44mm')],
      { frame: rootdownL },
    );
    expect(zeb180OnRootdown.status).toBe('mismatch');
    expect(zeb180OnRootdown.mismatches.map((m) => m.comparison.key)).toEqual(['fork::travel_range']);
  });

  it('validates Vittoria Terreno T30/T50 gravel and Corsa N.EXT TLR road tires across hookless, rim-width, and frame clearance checks', () => {
    const t30_37 = getPart('openbikespec.org/part/vittoria/terreno-t30-gravel-endurance-700x37c');
    const t30_45 = getPart('openbikespec.org/part/vittoria/terreno-t30-gravel-endurance-700x45c');
    const t50_40 = getPart('openbikespec.org/part/vittoria/terreno-t50-gravel-endurance-700x40c');
    const corsa28 = getPart('openbikespec.org/part/vittoria/corsa-n-ext-tlr-700x28c');
    const corsa30 = getPart('openbikespec.org/part/vittoria/corsa-n-ext-tlr-700x30c');

    for (const [tire, expectedSku, expectedWeight, expectedWidth, expectedRec] of [
      [t30_37, '11A00804', 480, 37, { min: 17, max: 27 }],
      [t30_45, '11A00808', 560, 45, { min: 17, max: 27 }],
      [t50_40, '11A00609', 530, 40, { min: 17, max: 27 }],
      [corsa28, '11A00400', 305, 28, { min: 15, max: 23 }],
      [corsa30, '11A00401', 320, 30, { min: 16, max: 25 }],
    ] as const) {
      expect(tire.sku).toBe(expectedSku);
      expect(tire.weightGrams).toBe(expectedWeight);
      expect(tire.provenance?.originCountries).toEqual([]);
      expect(tire.tire?.bsdMm).toBe(622);
      expect(tire.tire?.widthMm).toBe(expectedWidth);
      expect(tire.tire?.tubelessReady).toBe(true);
      expect(tire.tire?.hooklessCompatible).toBe(true);
      expect(tire.tire?.maxHooklessPressureBar).toBeUndefined();
      expect(tire.tire?.recommendedRimWidthMm).toEqual(expectedRec);
    }

    const caledonia54 = getFrame('openbikespec.org/frame/cervelo/caledonia/gen2/54');
    const caledoniaFork = caledonia54.stockForkId ? getPart(caledonia54.stockForkId) : undefined;
    const domane56 = getFrame('openbikespec.org/frame/trek/domane-sl/gen4/56');
    const domaneFork = domane56.stockForkId ? getPart(domane56.stockForkId) : undefined;
    const crux56 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/56');
    const cruxFork = crux56.stockForkId ? getPart(crux56.stockForkId) : undefined;
    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const stigmataFork = stigmataM.stockForkId ? getPart(stigmataM.stockForkId) : undefined;
    const midnightSpecial = getFrame('openbikespec.org/frame/surly/midnight-special/gen1/54');
    const midnightFork = midnightSpecial.stockForkId
      ? getPart(midnightSpecial.stockForkId)
      : undefined;

    const zipp303S = getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr');
    const zipp303Xplr = getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr');
    const erc1400 = getPart('openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-hg-11');
    const gr1600_700 = getPart(
      'openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11',
    );
    const gr1600_650 = getPart(
      'openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-hg-11',
    );
    const g1800 = getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr');
    const reserve4249 = getPart(
      'openbikespec.org/part/reserve/42-49-ta-700c-dt350-centerlock-xdr',
    );
    const reserve4044 = getPart(
      'openbikespec.org/part/reserve/40-44-gr-700c-dt350-centerlock-xdr',
    );

    // Valid road builds: Corsa N.EXT TLR 28c & 30c pass cleanly on hookless Zipp 303 S (23mm inner)
    // and hooked DT Swiss ERC 1400 DICUT 45 (22mm inner)
    for (const roadTire of [corsa28, corsa30]) {
      for (const roadWheel of [zipp303S, erc1400]) {
        const roadBuild = evaluateBuildCompatibility([roadWheel, roadTire], {
          frame: caledonia54,
          stockFork: caledoniaFork,
        });
        expect(roadBuild.status).toBe('compatible');
        expect(roadBuild.mismatches).toEqual([]);
        expect(roadBuild.warnings).toEqual([]);
        expect(roadBuild.unknownParts).toBe(0);
      }
    }

    // Rim inner-width recommendation checks on Corsa N.EXT TLR:
    // 28c (15-23mm) warns on 24mm GR 1600 and 25.4/24.8mm Reserve 42|49 TA, while 30c (16-25mm)
    // clears 24mm GR 1600 with zero warnings and warns on 25.4mm front Reserve 42|49 TA
    const corsa28OnReserve = evaluateBuildCompatibility([reserve4249, corsa28], {
      frame: domane56,
      stockFork: domaneFork,
    });
    expect(corsa28OnReserve.status).toBe('compatible');
    expect(corsa28OnReserve.mismatches).toEqual([]);
    expect(corsa28OnReserve.warnings.map((w) => w.code)).toEqual([
      'TIRE_RIM_WIDTH_RECOMMENDATION',
      'TIRE_RIM_WIDTH_RECOMMENDATION',
    ]);
    expect(corsa28OnReserve.warnings[0]?.message).toContain('front, 25.4mm');
    expect(corsa28OnReserve.warnings[1]?.message).toContain('rear, 24.8mm');

    const corsa28OnGr1600 = evaluateBundleCompatibility([gr1600_700, corsa28], undefined);
    expect(corsa28OnGr1600.status).toBe('compatible');
    expect(corsa28OnGr1600.mismatches).toEqual([]);
    expect(corsa28OnGr1600.warnings.map((w) => w.code)).toEqual(['TIRE_RIM_WIDTH_RECOMMENDATION']);

    const corsa30OnGr1600 = evaluateBundleCompatibility([gr1600_700, corsa30], undefined);
    expect(corsa30OnGr1600.status).toBe('compatible');
    expect(corsa30OnGr1600.mismatches).toEqual([]);
    expect(corsa30OnGr1600.warnings).toEqual([]);

    const corsa30OnReserve = evaluateBuildCompatibility([reserve4249, corsa30], {
      frame: domane56,
      stockFork: domaneFork,
    });
    expect(corsa30OnReserve.status).toBe('compatible');
    expect(corsa30OnReserve.mismatches).toEqual([]);
    expect(corsa30OnReserve.warnings.map((w) => w.code)).toEqual(['TIRE_RIM_WIDTH_RECOMMENDATION']);

    // Valid gravel builds: Terreno T30 37c/45c & T50 40c on Specialized Crux + DT Swiss G 1800 (26mm)
    // and hookless Zipp 303 S (23mm) pass cleanly with zero warnings
    for (const gravelTire of [t30_37, t30_45, t50_40]) {
      for (const gravelWheel of [g1800, zipp303S]) {
        const gravelBuild = evaluateBuildCompatibility([gravelWheel, gravelTire], {
          frame: crux56,
          stockFork: cruxFork,
        });
        expect(gravelBuild.status).toBe('compatible');
        expect(gravelBuild.mismatches).toEqual([]);
        expect(gravelBuild.warnings).toEqual([]);
        expect(gravelBuild.unknownParts).toBe(0);
      }
    }

    // Hookless wide gravel rim (Zipp 303 XPLR S, 32mm inner, 40-61mm): T50 40c & T30 45c pass with
    // TIRE_RIM_WIDTH_RECOMMENDATION (32mm > ETRTO 27mm max), while T30 37c & Corsa 28c/30c hard-mismatch
    for (const wideGravelTire of [t50_40, t30_45]) {
      const xplrBuild = evaluateBuildCompatibility([zipp303Xplr, wideGravelTire], {
        frame: stigmataM,
        stockFork: stigmataFork,
      });
      expect(xplrBuild.status).toBe('compatible');
      expect(xplrBuild.mismatches).toEqual([]);
      expect(xplrBuild.warnings.map((w) => w.code)).toEqual(['TIRE_RIM_WIDTH_RECOMMENDATION']);
    }

    for (const tooNarrowForXplr of [t30_37, corsa28, corsa30]) {
      const xplrRejected = evaluateBundleCompatibility([zipp303Xplr, tooNarrowForXplr], undefined);
      expect(xplrRejected.status).toBe('mismatch');
      expect(
        xplrRejected.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
      ).toBe(true);
    }

    // Staggered wide gravel rim (Reserve 40|44 GR, 27.4mm front / 27mm rear) warns on 27mm ETRTO max
    const t50OnReserveGr = evaluateBuildCompatibility([reserve4044, t50_40], {
      frame: stigmataM,
      stockFork: stigmataFork,
    });
    expect(t50OnReserveGr.status).toBe('compatible');
    expect(t50OnReserveGr.mismatches).toEqual([]);
    expect(t50OnReserveGr.warnings.map((w) => w.code)).toEqual(['TIRE_RIM_WIDTH_RECOMMENDATION']);

    // Invalid rim/frame clearance & wheel BSD pairings:
    // T30 45c exceeds Reserve 42|49 TA (40mm rim max), Midnight Special (42mm 700c), and Caledonia (34mm)
    const t30_45OnReserveTa = evaluateBundleCompatibility([reserve4249, t30_45], undefined);
    expect(t30_45OnReserveTa.status).toBe('mismatch');
    expect(
      t30_45OnReserveTa.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    const t30_45OnMidnight = evaluateBuildCompatibility([gr1600_700, t30_45], {
      frame: midnightSpecial,
      stockFork: midnightFork,
    });
    expect(t30_45OnMidnight.status).toBe('mismatch');
    expect(t30_45OnMidnight.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    const t50_40OnDomane = evaluateBuildCompatibility([erc1400, t50_40], {
      frame: domane56,
      stockFork: domaneFork,
    });
    expect(t50_40OnDomane.status).toBe('mismatch');
    expect(t50_40OnDomane.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 700c Vittoria tire rejected on 650b wheelset
    const t50On650b = evaluateBundleCompatibility([gr1600_650, t50_40], undefined);
    expect(t50On650b.status).toBe('mismatch');
    expect(t50On650b.mismatches.some((m) => m.comparison.key === 'wheel_bsd')).toBe(true);
  });

  it('validates 2026 Salsa Fargo Steel frameset + Cutthroat Carbon Fork builds, size-specific clearances, and Alternator compatibility', () => {
    const cutthroatFork = getPart('openbikespec.org/part/salsa/cutthroat-carbon-fork');
    expect(cutthroatFork.sku).toBe('FK1528');
    expect(cutthroatFork.weightGrams).toBe(730);
    expect(cutthroatFork.fork).toEqual({ axleToCrownMm: 483, offsetMm: 51, travelMm: 0 });
    expect(cutthroatFork.clearances?.map((c) => c.bsdMm).sort((a, b) => a - b)).toEqual([
      559, 584, 622,
    ]);
    expect(
      cutthroatFork.interfaces?.find((i) => i.role === 'axle' && i.position === 'front')?.params
        ?.threadPitchMm,
    ).toBe(1.5);
    expect(
      cutthroatFork.mounts?.some(
        (m) => m.location === 'fork_blade' && m.kind === 'boss' && m.maxLoadKg === 3,
      ),
    ).toBe(true);
    expect(
      cutthroatFork.mounts?.some((m) => m.location === 'fork_blade' && m.kind === 'fender'),
    ).toBe(true);

    for (const [size, expectedSku, expected29MaxMm, hasSeatTubeBoss] of [
      ['xs', 'FM2802', 66, false],
      ['s', 'FM2803', 76.2, true],
      ['m', 'FM2804', 76.2, true],
      ['l', 'FM2805', 76.2, true],
      ['xl', 'FM2806', 76.2, true],
    ] as const) {
      const frame = getFrame(`openbikespec.org/frame/salsa/fargo/2026/${size}`);
      expect(frame.sku).toBe(expectedSku);
      expect(frame.weightGrams).toBeNull();
      expect(frame.maxSystemWeightKg).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.stockForkId).toBe(cutthroatFork.id);
      expect(
        frame.clearances?.find((c) => c.bsdMm === 622 && c.position === 'rear')?.maxTireWidthMm,
      ).toBe(expected29MaxMm);
      expect(frame.mounts?.some((m) => m.location === 'seat_tube' && m.kind === 'boss')).toBe(
        hasSeatTubeBoss,
      );
      expect(frame.mounts?.some((m) => m.location === 'top_tube')).toBe(false);
    }

    const fargoXs = getFrame('openbikespec.org/frame/salsa/fargo/2026/xs');
    const fargoM = getFrame('openbikespec.org/frame/salsa/fargo/2026/m');

    // Valid complete 2026 Salsa Fargo (M) UDH Eagle Transmission drop-bar bikepacking build
    const validFargoM = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40'),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/sram/fc-gx-d1-32t-170mm'),
        getPart('openbikespec.org/part/sram/rd-gx-e-b1'),
        getPart('openbikespec.org/part/sram/cs-xs-1275-a1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-ttyp-gx-a1'),
        getPart('openbikespec.org/part/sram/ed-apx-d1'),
        getPart('openbikespec.org/part/salsa/cowchipper-31-8mm-440mm'),
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
      ],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(validFargoM.status).toBe('compatible');
    expect(validFargoM.mismatches).toEqual([]);
    expect(validFargoM.warnings).toEqual([]);
    expect(validFargoM.unknownParts).toBe(0);

    // Valid 27.5+ build on Fargo (M) + enriched Cutthroat Carbon Fork (584 x 76.2mm clearance)
    const validFargo275 = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/rekon-27-5x2-60-dual-exo-tr'),
      ],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(validFargo275.status).toBe('compatible');
    expect(validFargo275.mismatches).toEqual([]);
    expect(validFargo275.warnings).toEqual([]);
    expect(validFargo275.unknownParts).toBe(0);

    // Valid Alternator multi-axle rear reduction plate compatibility (15x110 front + 12x142 rear)
    const validFargo142Rear = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/white-industries/xmr-boost-front-15x110-6-bolt-32h'),
        getPart('openbikespec.org/part/white-industries/cld-rear-12x142-centerlock-32h-xdr'),
      ],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(validFargo142Rear.status).toBe('compatible');
    expect(validFargo142Rear.mismatches).toEqual([]);
    expect(validFargo142Rear.warnings).toEqual([]);
    expect(validFargo142Rear.unknownParts).toBe(0);

    // Non-Boost 12x100 front wheel is rejected by stock 15x110 Boost Cutthroat Carbon Fork
    const fargoNonBoostFront = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr')],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(fargoNonBoostFront.status).toBe('mismatch');
    expect(fargoNonBoostFront.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(
      true,
    );

    // Size-specific rear 29er clearance: XS accepts 29x2.6" (66mm) but rejects 29x2.8" (71.1mm),
    // while M accepts 29x2.8" cleanly (up to 76.2mm / 29x3.0")
    const rekon29x26 = getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr');
    const fargoXsAtLimit = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/industry-nine/1-1-enduro-s-29-boost-6-bolt-xd'),
        rekon29x26,
      ],
      { frame: fargoXs, stockFork: cutthroatFork },
    );
    expect(fargoXsAtLimit.status).toBe('compatible');
    expect(fargoXsAtLimit.mismatches).toEqual([]);

    const rear29x28: CompatibilityPart = {
      name: 'Synthetic 29x2.8 Rear Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 71.1 },
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '622' }],
    };
    const fargoXsOversized = evaluateBuildCompatibility([rear29x28], {
      frame: fargoXs,
      stockFork: cutthroatFork,
    });
    expect(fargoXsOversized.status).toBe('mismatch');
    expect(fargoXsOversized.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    const fargoMWideTire = evaluateBuildCompatibility([rear29x28], {
      frame: fargoM,
      stockFork: cutthroatFork,
    });
    expect(fargoMWideTire.status).toBe('compatible');
    expect(fargoMWideTire.mismatches).toEqual([]);

    // Brake rotor & mount limits: front 180mm passes on fork (160-180mm), rear 180mm fails on
    // Fargo's 140-160mm Alternator 1.0 Flat Mount rear dropout, and post-mount caliper mismatches
    const rotor180 = getPart('openbikespec.org/part/sram/rt-cln-a2-180mm-6-bolt');
    const front180: CompatibilityPart = {
      ...rotor180,
      interfaces: (rotor180.interfaces ?? []).map((iface) =>
        iface.role === 'rotor_mount' ? { ...iface, position: 'front' } : iface,
      ),
    };
    const rear180: CompatibilityPart = {
      ...rotor180,
      interfaces: (rotor180.interfaces ?? []).map((iface) =>
        iface.role === 'rotor_mount' ? { ...iface, position: 'rear' } : iface,
      ),
    };
    const fargoFront180 = evaluateBuildCompatibility([front180], {
      frame: fargoM,
      stockFork: cutthroatFork,
    });
    expect(fargoFront180.status).toBe('compatible');
    expect(fargoFront180.mismatches).toEqual([]);

    const fargoRear180 = evaluateBuildCompatibility([rear180], {
      frame: fargoM,
      stockFork: cutthroatFork,
    });
    expect(fargoRear180.status).toBe('mismatch');
    expect(fargoRear180.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    const fargoPostMount = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/br-m8120')],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(fargoPostMount.status).toBe('mismatch');
    expect(fargoPostMount.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    // Headset, BB, seatpost, FD mount, and 1x chainring mismatches
    const fargoWrongHeadset = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-30')],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(fargoWrongHeadset.status).toBe('mismatch');
    expect(fargoWrongHeadset.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(
      true,
    );

    const fargoWrongBb = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92')],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(fargoWrongBb.status).toBe('mismatch');
    expect(fargoWrongBb.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const fargoWrongSeatpost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-30-9-160mm')],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(fargoWrongSeatpost.status).toBe('mismatch');
    expect(fargoWrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const fargoWrongFdMount = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fd-frc-e-e1')],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(fargoWrongFdMount.status).toBe('mismatch');
    expect(
      fargoWrongFdMount.mismatches.some((m) => m.comparison.role === 'front_derailleur_mount'),
    ).toBe(true);

    const fargoOversized1x = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm'),
      ],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(fargoOversized1x.status).toBe('mismatch');
    expect(
      fargoOversized1x.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // Active-evidence blind spots (logged in review-inbox.md Pass B):
    // 1) Fargo omits dropperRouting (Dropper Post Compatible: No without negative sentinel), so
    //    internal 27.2mm droppers currently pass silently.
    const fargoDropperBlindSpot = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/oneup-components/dropper-post-v3-27-2-90mm')],
      { frame: fargoM, stockFork: cutthroatFork },
    );
    expect(fargoDropperBlindSpot.status).toBe('compatible');
    expect(fargoDropperBlindSpot.warnings).toEqual([]);

    // 2) Fargo approves up to 100mm travel / 511mm max A2C suspension forks, so a 120mm / 531mm
    //    Boost fork mismatches both forkTravelRangeMm and maxForkAxleToCrownMm.
    const fargoOverForkMismatch = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/rockshox/fs-sid-ult3-d1-29-120mm-44mm'),
        getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40'),
      ],
      { frame: fargoM },
    );
    expect(fargoOverForkMismatch.status).toBe('mismatch');
    expect(fargoOverForkMismatch.mismatches.map((m) => m.comparison.key)).toEqual([
      'fork::travel_range',
      'fork::max_axle_to_crown',
    ]);
  });

  it('validates Transition Sentinel V3 Carbon 29 and MX frames across 205x60/205x65 trunnion shocks, dropper insertion, rotor, and wheel-size limits', () => {
    const vivid205x60 = getPart('openbikespec.org/part/rockshox/rs-vivd-ult-d1-205x60-trunnion');
    const kitsuma205x60 = getPart(
      'openbikespec.org/part/cane-creek/kitsuma-g2-air-205x60-trunnion',
    );
    const lyrik160 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');
    const zs44Zs56 = getPart('openbikespec.org/part/cane-creek/40-zs44-zs56-40');

    for (const [size, expectedInsertion] of [
      ['sm', 245],
      ['md', 275],
      ['lg', 315],
      ['xl', 345],
    ] as const) {
      const f29 = getFrame(`openbikespec.org/frame/transition/sentinel/v3/${size}-29`);
      const fMx = getFrame(`openbikespec.org/frame/transition/sentinel/v3/${size}-mx`);

      for (const [frame, expectedSetting, expectedBsd, expectedBbDrop, expectedBbHeight] of [
        [f29, '29', 622, 25, 350],
        [fMx, 'MX', 584, 31, 344],
      ] as const) {
        expect(frame.material).toBe('carbon');
        expect(frame.weightGrams).toBeNull();
        expect(frame.stockShockId).toBeUndefined();
        expect(frame.maxSystemWeightKg).toBeUndefined();
        expect(frame.sku).toBeUndefined();
        expect(frame.provenance?.originCountries).toEqual([]);
        expect(frame.geometry?.rearTravelMm).toBe(150);
        expect(frame.geometry?.settingLabel).toBe(expectedSetting);
        expect(frame.geometry?.bbDropMm).toBe(expectedBbDrop);
        expect(frame.geometry?.bbHeightMm).toBe(expectedBbHeight);
        expect(frame.geometry?.fork).toEqual({
          travelMm: 160,
          axleToCrownMm: 578,
          offsetMm: 44,
        });
        expect(frame.clearances).toEqual([
          { bsdMm: expectedBsd, position: 'rear', maxTireWidthMm: 63.5 },
        ]);
        expect(frame.drivetrain).toEqual({
          frontDerailleurCompatible: false,
          maxChainring1xTeeth: 34,
          chainlineRangeMm: { min: 52, max: 55 },
        });
        expect(
          frame.interfaces?.find((i) => i.role === 'seatpost')?.params?.maxInsertionMm,
        ).toBe(expectedInsertion);
        expect(frame.interfaces?.find((i) => i.role === 'brake_mount')?.params).toEqual({
          nativeRotorMm: 180,
          maxRotorMm: 223,
        });
        expect(
          frame.interfaces
            ?.filter((i) => i.role === 'rear_shock')
            .map((i) => i.spec)
            .sort(),
        ).toEqual(['205x60-trunnion', '205x65-trunnion']);
      }
    }

    const sentinelSm29 = getFrame('openbikespec.org/frame/transition/sentinel/v3/sm-29');
    const sentinelSmMx = getFrame('openbikespec.org/frame/transition/sentinel/v3/sm-mx');
    const sentinelMd29 = getFrame('openbikespec.org/frame/transition/sentinel/v3/md-29');
    const sentinelLg29 = getFrame('openbikespec.org/frame/transition/sentinel/v3/lg-29');
    const sentinelXl29 = getFrame('openbikespec.org/frame/transition/sentinel/v3/xl-29');

    // Valid complete 29" all-mountain build on MD (29): Vivid 205x60-trunnion, Lyrik 160mm,
    // ZS44/ZS56, BSA-73 UDH X0 Eagle Transmission, Maven Silver + 200mm CL rotor, EX 1700 29" Boost,
    // 29x2.50" (63mm <= 63.5mm) Radial tire, OneUp V3 31.6x150mm dropper
    const validMd29Build = evaluateBuildCompatibility(
      [
        vivid205x60,
        lyrik160,
        zs44Zs56,
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-centerlock'),
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/schwalbe/magic-mary-radial-trail-pro-29x2-50'),
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
      ],
      { frame: sentinelMd29 },
    );
    expect(validMd29Build.status).toBe('compatible');
    expect(validMd29Build.mismatches).toEqual([]);
    expect(validMd29Build.warnings).toEqual([]);
    expect(validMd29Build.unknownParts).toBe(0);

    // Valid MX build on SM (MX) with Cane Creek Kitsuma G2 Air 205x60-trunnion and Reserve 30|HD MX
    const validSmMxBuild = evaluateBuildCompatibility(
      [
        kitsuma205x60,
        lyrik160,
        zs44Zs56,
        getPart('openbikespec.org/part/reserve/30-hd-carbon-mx-boost-dt350-6-bolt-xd'),
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
      ],
      { frame: sentinelSmMx },
    );
    expect(validSmMxBuild.status).toBe('compatible');
    expect(validSmMxBuild.mismatches).toEqual([]);
    expect(validSmMxBuild.warnings).toEqual([]);
    expect(validSmMxBuild.unknownParts).toBe(0);

    // Valid optional OEM-approved 205x65-trunnion shock (160mm rear travel)
    const shock205x65: CompatibilityPart = {
      name: 'Synthetic 205x65mm Trunnion Rear Shock',
      type: 'rear_shock',
      interfaces: [
        {
          role: 'rear_shock',
          spec: '205x65-trunnion',
          params: { eyeToEyeMm: 205, strokeMm: 65 },
        },
      ],
    };
    const validLongStrokeShock = evaluateBuildCompatibility([shock205x65], {
      frame: sentinelMd29,
    });
    expect(validLongStrokeShock.status).toBe('compatible');
    expect(validLongStrokeShock.mismatches).toEqual([]);

    // Invalid shock rejections: 210x55 standard eyelet and 185x55-trunnion
    for (const wrongShockId of [
      'openbikespec.org/part/fox/float-x-factory-210x55',
      'openbikespec.org/part/fox/float-x-factory-185x55-trunnion',
    ]) {
      const shockRes = evaluateBuildCompatibility([getPart(wrongShockId)], {
        frame: sentinelMd29,
      });
      expect(shockRes.status).toBe('mismatch');
      expect(shockRes.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);
    }

    // Size-specific dropper insertion: Fox Transfer 31.6x180mm (288mm full insertion) warns on
    // SM (245mm) and MD (275mm), but clears LG (315mm) and XL (345mm) cleanly
    const transfer316_180 = getPart('openbikespec.org/part/fox/transfer-factory-31-6-180mm');
    for (const shortSeatTubeFrame of [sentinelSm29, sentinelMd29]) {
      const res = evaluateBuildCompatibility([transfer316_180], { frame: shortSeatTubeFrame });
      expect(res.status).toBe('compatible');
      expect(res.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');
    }
    for (const tallSeatTubeFrame of [sentinelLg29, sentinelXl29]) {
      const res = evaluateBuildCompatibility([transfer316_180], { frame: tallSeatTubeFrame });
      expect(res.status).toBe('compatible');
      expect(res.warnings).toEqual([]);
    }

    // OneUp V3 31.6x150mm (244mm full insertion) fits SM (245mm) cleanly with zero warnings
    const smOneUp150 = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm')],
      { frame: sentinelSm29 },
    );
    expect(smOneUp150.status).toBe('compatible');
    expect(smOneUp150.warnings).toEqual([]);

    // Rear post-mount rotor bounds: 180mm native minimum, 223mm maximum
    const rotor160Mismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt')],
      { frame: sentinelMd29 },
    );
    expect(rotor160Mismatch.status).toBe('mismatch');
    expect(
      rotor160Mismatch.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    const rearRotor223: CompatibilityPart = {
      name: 'Synthetic 223mm Rear Rotor',
      type: 'rotor',
      rotor: { diameterMm: 223, thicknessMm: 2.0 },
      interfaces: [{ role: 'rotor_mount', position: 'rear', spec: '6-bolt' }],
    };
    const rearRotor223Pass = evaluateBuildCompatibility([rearRotor223], { frame: sentinelMd29 });
    expect(rearRotor223Pass.status).toBe('compatible');
    expect(rearRotor223Pass.mismatches).toEqual([]);

    const rearRotor225: CompatibilityPart = {
      name: 'Synthetic 225mm Rear Rotor',
      type: 'rotor',
      rotor: { diameterMm: 225, thicknessMm: 2.0 },
      interfaces: [{ role: 'rotor_mount', position: 'rear', spec: '6-bolt' }],
    };
    const rearRotor225Mismatch = evaluateBuildCompatibility([rearRotor225], {
      frame: sentinelMd29,
    });
    expect(rearRotor225Mismatch.status).toBe('mismatch');
    expect(
      rearRotor225Mismatch.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Wheel-size and tire-clearance checks:
    // 1) MX setting (584mm rear) rejects 29" full wheelset (622mm rear)
    const mxRejects29Wheelset = evaluateBuildCompatibility(
      [lyrik160, getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd')],
      { frame: sentinelSmMx },
    );
    expect(mxRejects29Wheelset.status).toBe('mismatch');
    expect(
      mxRejects29Wheelset.mismatches.some((m) => m.comparison.key === 'wheel_envelope::bsd'),
    ).toBe(true);

    // 2) 29x2.60" (66mm) exceeds 29x2.5" (63.5mm) rear tire clearance
    const oversizeRearTire = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr')],
      { frame: sentinelMd29 },
    );
    expect(oversizeRearTire.status).toBe('mismatch');
    expect(oversizeRearTire.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(
      true,
    );

    // Core interface mismatches: PF92 BB, IS41/IS52 headset, 30.9mm seatpost, 12x142 axle, FD, >34T 1x ring
    const pfBbMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92')],
      { frame: sentinelMd29 },
    );
    expect(pfBbMismatch.status).toBe('mismatch');
    expect(pfBbMismatch.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const isHeadsetMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/cane-creek/40-is41-is52-40')],
      { frame: sentinelMd29 },
    );
    expect(isHeadsetMismatch.status).toBe('mismatch');
    expect(isHeadsetMismatch.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);

    const wrongSeatpost = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-3-0-30-9-160mm')],
      { frame: sentinelMd29 },
    );
    expect(wrongSeatpost.status).toBe('mismatch');
    expect(wrongSeatpost.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const nonBoostAxle = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-xdr')],
      { frame: sentinelMd29 },
    );
    expect(nonBoostAxle.status).toBe('mismatch');
    expect(nonBoostAxle.mismatches.some((m) => m.comparison.role === 'axle')).toBe(true);

    const fdMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/fd-r8150')],
      { frame: sentinelMd29 },
    );
    expect(fdMismatch.status).toBe('mismatch');
    expect(
      fdMismatch.mismatches.some((m) => m.comparison.key === 'drivetrain::front_derailleur'),
    ).toBe(true);

    const oversizeRingMismatch = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm'),
      ],
      { frame: sentinelMd29 },
    );
    expect(oversizeRingMismatch.status).toBe('mismatch');
    expect(
      oversizeRingMismatch.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // Invalid: 180mm RockShox ZEB Ultimate exceeds Sentinel V3's 150-170mm approved fork travel range
    const overForkMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-180mm-44mm'), zs44Zs56],
      { frame: sentinelMd29 },
    );
    expect(overForkMismatch.status).toBe('mismatch');
    expect(overForkMismatch.mismatches.map((m) => m.comparison.key)).toEqual(['fork::travel_range']);
  });

  it('validates Vittoria Mazza Enduro, Martello Enduro/Trail, and Syerra Trail 29x2.4 MTB tires across rim-width, hookless, wheel-size, and frame clearance checks', () => {
    const mazzaEnduro = getPart('openbikespec.org/part/vittoria/mazza-enduro-29x2-4');
    const martelloEnduro = getPart('openbikespec.org/part/vittoria/martello-enduro-29x2-4');
    const martelloTrail = getPart('openbikespec.org/part/vittoria/martello-trail-29x2-4');
    const syerraTrail = getPart('openbikespec.org/part/vittoria/syerra-trail-29x2-4');

    for (const [tire, expectedSku, expectedWeight, expectsTpi] of [
      [mazzaEnduro, '11A00280', 1375, true],
      [martelloEnduro, '11A00421', 1265, true],
      [martelloTrail, '11A00785', 1100, false],
      [syerraTrail, '11A00775', 860, false],
    ] as const) {
      expect(tire.sku).toBe(expectedSku);
      expect(tire.weightGrams).toBe(expectedWeight);
      expect(tire.weightSource).toBe('claimed');
      expect(tire.provenance?.originCountries).toEqual([]);
      expect(tire.tire).toEqual({
        bsdMm: 622,
        widthMm: 60,
        tubelessReady: true,
        hooklessCompatible: true,
        recommendedRimWidthMm: { min: 21, max: 35 },
      });
      if (expectsTpi) {
        expect(tire.specs).toContain('120 TPI');
      } else {
        expect(tire.specs).not.toMatch(/TPI/i);
      }
    }

    const sentinelMd29 = getFrame('openbikespec.org/frame/transition/sentinel/v3/md-29');
    const hightowerL = getFrame('openbikespec.org/frame/santa-cruz/hightower-cc/v4/l-low');
    const spurMd = getFrame('openbikespec.org/frame/transition/spur/v2/md-low');
    const japhyMd = getFrame('openbikespec.org/frame/esker/japhy/2026/md');
    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const stigmataFork = stigmataM.stockForkId ? getPart(stigmataM.stockForkId) : undefined;

    const turbine30 = getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-xd');
    const triadAl = getPart(
      'openbikespec.org/part/industry-nine/triad-al-classic-29-boost-6-bolt-xd',
    );
    const hawk30Hookless = getPart('openbikespec.org/part/berd/hawk30-talon-29-boost-xd');
    const crestMk4 = getPart(
      'openbikespec.org/part/stans/crest-mk4-m-pulse-29-boost-6-bolt-micro-spline',
    );
    const xmc1500Hookless = getPart(
      'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-micro-spline',
    );
    const ex1700_275 = getPart(
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-27-5-boost-centerlock-xd',
    );
    const zipp303S = getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr');
    const gr1600_700 = getPart(
      'openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11',
    );

    const lyrik160 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');
    const sid120 = getPart('openbikespec.org/part/rockshox/fs-sid-ult3-d1-29-120mm-44mm');

    // Valid Enduro/Trail builds on 30mm hooked & hookless Boost 29er wheels (Sentinel V3 & Hightower v4)
    for (const frame of [sentinelMd29, hightowerL]) {
      for (const wheelset of [turbine30, triadAl, hawk30Hookless]) {
        for (const tire of [mazzaEnduro, martelloEnduro, martelloTrail]) {
          const enduroBuild = evaluateBuildCompatibility([lyrik160, wheelset, tire], { frame });
          expect(enduroBuild.status).toBe('compatible');
          expect(enduroBuild.mismatches).toEqual([]);
          expect(enduroBuild.warnings).toEqual([]);
          expect(enduroBuild.unknownParts).toBe(0);
        }
      }
    }

    // Valid Downcountry / XC-Trail builds with Syerra Trail 29x2.4 (60-622) on 25mm & 30mm hookless rims
    for (const frame of [spurMd, japhyMd]) {
      for (const wheelset of [crestMk4, xmc1500Hookless]) {
        const dcBuild = evaluateBuildCompatibility([sid120, wheelset, syerraTrail], { frame });
        expect(dcBuild.status).toBe('compatible');
        expect(dcBuild.mismatches).toEqual([]);
        expect(dcBuild.warnings).toEqual([]);
        expect(dcBuild.unknownParts).toBe(0);
      }
    }

    // Narrow (<21mm) and extra-wide (>35mm) 622 rims trigger TIRE_RIM_WIDTH_RECOMMENDATION warnings
    const narrow19Rim: CompatibilityPart = {
      name: 'Synthetic 19mm 622 Rim',
      type: 'rim',
      interfaces: [{ role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 19 } }],
    };
    const wide38Rim: CompatibilityPart = {
      name: 'Synthetic 38mm 622 Rim',
      type: 'rim',
      interfaces: [{ role: 'wheel_bsd', spec: '622', params: { internalWidthMm: 38 } }],
    };
    for (const tire of [mazzaEnduro, martelloEnduro, martelloTrail, syerraTrail]) {
      for (const rim of [narrow19Rim, wide38Rim]) {
        const outOfRange = evaluateBundleCompatibility([rim, tire], undefined);
        expect(outOfRange.status).toBe('compatible');
        expect(outOfRange.mismatches).toEqual([]);
        expect(outOfRange.warnings.map((w) => w.code)).toEqual(['TIRE_RIM_WIDTH_RECOMMENDATION']);
      }
    }

    // 29er (622) Vittoria MTB tires rejected on 27.5" (584) Boost wheelset
    for (const tire of [mazzaEnduro, martelloEnduro, martelloTrail, syerraTrail]) {
      const bsdMismatch = evaluateBundleCompatibility([ex1700_275, tire], undefined);
      expect(bsdMismatch.status).toBe('mismatch');
      expect(bsdMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd')).toBe(true);
    }

    // 60mm MTB tire rejected by rim maxTireWidthMm (Zipp 303 S 50mm max) and gravel frame clearance (Stigmata 50mm max)
    const rimMaxWidthMismatch = evaluateBundleCompatibility([zipp303S, syerraTrail], undefined);
    expect(rimMaxWidthMismatch.status).toBe('mismatch');
    expect(
      rimMaxWidthMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    const frameClearanceMismatch = evaluateBuildCompatibility([gr1600_700, syerraTrail], {
      frame: stigmataM,
      stockFork: stigmataFork,
    });
    expect(frameClearanceMismatch.status).toBe('mismatch');
    expect(
      frameClearanceMismatch.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);
  });

  it('validates Revel Rascal V2 Carbon 29er trail frames across IS42/IS52 headsets, BSA-73, UDH, 12x148 Boost, 210x50 shocks, 31.6mm droppers, 180-200mm rotors, and 29x2.6 clearance', () => {
    const rascalS = getFrame('openbikespec.org/frame/revel/rascal/v2/s');
    const rascalM = getFrame('openbikespec.org/frame/revel/rascal/v2/m');
    const rascalL = getFrame('openbikespec.org/frame/revel/rascal/v2/l');
    const rascalXl = getFrame('openbikespec.org/frame/revel/rascal/v2/xl');
    const rascalXxl = getFrame('openbikespec.org/frame/revel/rascal/v2/xxl');

    for (const [frame, expectedHt, expectedStack, expectedReach, expectedMounts] of [
      [rascalS, 95, 604, 431, 2],
      [rascalM, 101, 610, 451, 2],
      [rascalL, 110, 618, 471, 2],
      [rascalXl, 129, 635, 498, 2],
      [rascalXxl, 145, 650, 528, 3],
    ] as const) {
      expect(frame.material).toBe('carbon');
      expect(frame.weightGrams).toBeNull();
      expect(frame.weightSource).toBeUndefined();
      expect(frame.sku).toBeUndefined();
      expect(frame.stockShockId).toBeUndefined();
      expect(frame.provenance?.originCountries).toEqual([]);
      expect(frame.geometry?.rearTravelMm).toBe(130);
      expect(frame.geometry?.headTubeLengthMm).toBe(expectedHt);
      expect(frame.geometry?.stackMm).toBe(expectedStack);
      expect(frame.geometry?.reachMm).toBe(expectedReach);
      expect(frame.mounts).toHaveLength(expectedMounts);
    }
    expect(rascalXxl.mounts?.map((m) => m.location)).toEqual([
      'down_tube',
      'down_tube_underside',
      'top_tube',
    ]);

    const pike140 = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm');
    const dropSet2 = getPart('openbikespec.org/part/chris-king/dropset-2');
    const caneCreekIs42Is52 = getPart('openbikespec.org/part/cane-creek/40-is42-is52-40');
    const sdlx210x50 = getPart('openbikespec.org/part/rockshox/rs-sdlx-ult-b2-210x50');
    const floatX210x50 = getPart('openbikespec.org/part/fox/float-x-factory-210x50');

    // Valid full 29er trail build on Rascal V2 M: IS42/IS52 Chris King DropSet 2, BSA-73 + UDH
    // SRAM X0 Eagle Transmission, 12x148 Boost 29er wheelset, 210x50 RockShox shock, 31.6mm
    // internal dropper (<=300mm insertion), 200mm HS2 rotors, and 29x2.50" tire (<=66mm)
    const rascalMTransmissionBuild = evaluateBuildCompatibility(
      [
        pike140,
        dropSet2,
        sdlx210x50,
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm'),
        getPart('openbikespec.org/part/bikeyoke/triggy-alpha-long'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-200mm-6-bolt'),
        getPart('openbikespec.org/part/industry-nine/triad-al-classic-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
      ],
      { frame: rascalM },
    );
    expect(rascalMTransmissionBuild.status).toBe('compatible');
    expect(rascalMTransmissionBuild.mismatches).toEqual([]);
    expect(rascalMTransmissionBuild.warnings).toEqual([]);
    expect(rascalMTransmissionBuild.unknownParts).toBe(0);

    // Valid Shimano XT 1x12 (standard hanger) + FOX FLOAT X 210x50 + Cane Creek 40 IS42/IS52 +
    // OneUp V3 31.6x150mm + 180mm Center Lock rotor + 29x2.6" (66mm) clearance on Rascal V2 XXL
    const synthetic29x26Tire: CompatibilityPart = {
      name: 'Synthetic 29x2.60 Rear Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 66, tubelessReady: true, hooklessCompatible: true },
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '622' }],
    };
    const rascalXxlShimanoBuild = evaluateBuildCompatibility(
      [
        pike140,
        caneCreekIs42Is52,
        floatX210x50,
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
        ...getBundleParts('openbikespec.org/bundle/shimano/deore-xt-m8100-1x12-10-51t'),
        getPart('openbikespec.org/part/shimano/rt-cl800-180mm'),
        getPart(
          'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-micro-spline',
        ),
        synthetic29x26Tire,
      ],
      { frame: rascalXxl },
    );
    expect(rascalXxlShimanoBuild.status).toBe('compatible');
    expect(rascalXxlShimanoBuild.mismatches).toEqual([]);
    expect(rascalXxlShimanoBuild.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
    expect(rascalXxlShimanoBuild.unknownParts).toBe(0);

    // Rejects ZS44/ZS56 and IS41/IS52 headsets
    for (const badHeadsetId of [
      'openbikespec.org/part/cane-creek/40-zs44-zs56-40',
      'openbikespec.org/part/chris-king/dropset-3',
    ]) {
      const headsetMismatch = evaluateBuildCompatibility([getPart(badHeadsetId)], {
        frame: rascalM,
      });
      expect(headsetMismatch.status).toBe('mismatch');
      expect(headsetMismatch.mismatches.some((m) => m.comparison.role === 'headset')).toBe(true);
    }

    // Rejects 12x157 Super Boost and 12x142 non-Boost rear hubs
    const syntheticSuperBoostHub: CompatibilityPart = {
      name: 'Synthetic 12x157 Super Boost Rear Hub',
      type: 'hub',
      interfaces: [
        { role: 'axle', position: 'rear', spec: '12x157' },
        { role: 'freehub', spec: 'XD' },
      ],
    };
    for (const badRearHub of [
      syntheticSuperBoostHub,
      getPart('openbikespec.org/part/white-industries/cld-rear-12x142-centerlock-32h-xdr'),
    ]) {
      const axleMismatch = evaluateBuildCompatibility([badRearHub], { frame: rascalM });
      expect(axleMismatch.status).toBe('mismatch');
      expect(axleMismatch.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);
    }

    // Rejects 210x55 and 205x60-trunnion rear shocks
    for (const badShockId of [
      'openbikespec.org/part/rockshox/rs-sdlx-ult-d1-210x55',
      'openbikespec.org/part/fox/float-x-factory-210x55',
      'openbikespec.org/part/rockshox/rs-vivd-ult-d1-205x60-trunnion',
    ]) {
      const shockMismatch = evaluateBuildCompatibility([getPart(badShockId)], { frame: rascalM });
      expect(shockMismatch.status).toBe('mismatch');
      expect(shockMismatch.mismatches.some((m) => m.comparison.role === 'rear_shock')).toBe(true);
    }

    // Rejects PF92 BB, non-31.6mm seatposts, and warns when 31.6mm dropper full insertion > 300mm
    const pf92Mismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92')],
      { frame: rascalM },
    );
    expect(pf92Mismatch.status).toBe('mismatch');
    expect(pf92Mismatch.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);

    const post349Mismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/bikeyoke/revive-max-3-0-34-9-160mm')],
      { frame: rascalM },
    );
    expect(post349Mismatch.status).toBe('mismatch');
    expect(post349Mismatch.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);

    const syntheticLongDropper: CompatibilityPart = {
      name: 'Synthetic 31.6mm 240mm Dropper (320mm Full Insertion)',
      type: 'seatpost',
      seatpost: {
        travelMm: 240,
        lengthMm: 590,
        minInsertionMm: 100,
        fullInsertionMm: 320,
        dropperRouting: 'internal',
      },
      interfaces: [
        { role: 'seatpost', spec: '31.6', params: { diameterMm: 31.6, dropperRouting: 'internal' } },
      ],
    };
    const deepDropperWarn = evaluateBuildCompatibility([syntheticLongDropper], { frame: rascalS });
    expect(deepDropperWarn.status).toBe('compatible');
    expect(deepDropperWarn.mismatches).toEqual([]);
    expect(deepDropperWarn.warnings.map((w) => w.code)).toContain('SEATPOST_FULL_INSERTION');

    // Conservative 180-200mm rear post mount rejects 160mm (below native) and 203mm (above 200mm PDF max)
    for (const badRotorId of [
      'openbikespec.org/part/sram/rt-cln-a2-160mm-6-bolt',
      'openbikespec.org/part/shimano/rt-cl800-203mm',
    ]) {
      const rotorMismatch = evaluateBuildCompatibility([getPart(badRotorId)], { frame: rascalM });
      expect(rotorMismatch.status).toBe('mismatch');
      expect(
        rotorMismatch.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
      ).toBe(true);
    }

    // Rejects >29x2.6" rear tire (>66mm), warns on 27.5" rear tire (29er-only), and rejects >36T 1x ring
    const wideRearTire: CompatibilityPart = {
      name: 'Synthetic 29x2.80 Rear Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 71 },
      interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '622' }],
    };
    const tireClearanceMismatch = evaluateBuildCompatibility([wideRearTire], { frame: rascalM });
    expect(tireClearanceMismatch.status).toBe('mismatch');
    expect(
      tireClearanceMismatch.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    const rear275Warn = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/continental/kryptotal-re-enduro-soft-27-5x2-40')],
      { frame: rascalM },
    );
    expect(rear275Warn.status).toBe('compatible');
    expect(rear275Warn.mismatches).toEqual([]);
    expect(rear275Warn.warnings.map((w) => w.code)).toContain('UNDECLARED_WHEEL_SIZE');

    const overChainringMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/fc-apx-1w-d1-40t-170mm')],
      { frame: rascalM },
    );
    expect(overChainringMismatch.status).toBe('mismatch');
    expect(
      overChainringMismatch.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::frame_chainring_clearance',
      ),
    ).toBe(true);

    // 170mm ZEB Ultimate (586mm A2C) mismatches 140-150mm / 561mm max A2C, and 52mm Boost crank
    // emits a conservative FRAME_CHAINLINE_RANGE warning on the 55mm chainline Rascal V2.
    const overForkMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/rockshox/fs-zeb-ult-a3-29-170mm-44mm'), dropSet2],
      { frame: rascalM },
    );
    expect(overForkMismatch.status).toBe('mismatch');
    expect(overForkMismatch.mismatches.map((m) => m.comparison.key)).toEqual([
      'fork::travel_range',
      'fork::max_axle_to_crown',
    ]);

    const narrowChainlineWarn = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/shimano/bb-mt801'),
        getPart('openbikespec.org/part/shimano/fc-m8100-1-32t-170mm'),
      ],
      { frame: rascalM },
    );
    expect(narrowChainlineWarn.status).toBe('compatible');
    expect(narrowChainlineWarn.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);
  });

  it('evaluates 2027 Cervélo Soloist (SN161) road frames with T47A-79, UDH, and electronic 2x12 builds', () => {
    const soloist48 = getFrame('openbikespec.org/frame/cervelo/soloist/2027/48');
    const soloist51 = getFrame('openbikespec.org/frame/cervelo/soloist/2027/51');
    const soloist54 = getFrame('openbikespec.org/frame/cervelo/soloist/2027/54');
    const soloist56 = getFrame('openbikespec.org/frame/cervelo/soloist/2027/56');
    const soloist58 = getFrame('openbikespec.org/frame/cervelo/soloist/2027/58');
    const soloist61 = getFrame('openbikespec.org/frame/cervelo/soloist/2027/61');

    for (const frame of [soloist48, soloist51, soloist54, soloist56, soloist58, soloist61]) {
      expect(frame.modelYear).toBe(2027);
      expect(frame.weightGrams).toBeNull();
      expect(frame.maxSystemWeightKg).toBe(100);
      expect(frame.stockForkId).toBeUndefined();
      expect(frame.geometry?.fork?.axleToCrownMm).toBe(373);
      expect(frame.geometry?.chainstayLengthMm).toBe(410);
      expect(frame.clearances).toEqual([{ bsdMm: 622, position: 'rear', maxTireWidthMm: 36 }]);
      expect(frame.drivetrain).toEqual({
        frontDerailleurCompatible: true,
        maxChainring1xTeeth: 68,
        maxChainring2xTeeth: 56,
        mechanicalShiftingCompatible: false,
      });
      expect(frame.mounts?.length).toBe(2);
    }

    // Authoritative SN161 PDF decimals and size-split fork offsets
    expect(soloist48.geometry?.reachMm).toBe(368.7);
    expect(soloist48.geometry?.stackMm).toBe(496.1);
    expect(soloist48.geometry?.seatTubeAngleDeg).toBe(74.5);
    expect(soloist48.geometry?.fork?.offsetMm).toBe(57.5);
    expect(soloist51.geometry?.fork?.offsetMm).toBe(51.5);
    expect(soloist54.geometry?.reachMm).toBe(383.3);
    expect(soloist54.geometry?.stackMm).toBe(544.6);
    expect(soloist54.geometry?.seatTubeAngleDeg).toBe(73.5);
    expect(soloist54.geometry?.fork?.offsetMm).toBe(45.5);
    expect(soloist61.geometry?.reachMm).toBe(408.3);
    expect(soloist61.geometry?.stackMm).toBe(610.7);
    expect(soloist61.geometry?.fork?.offsetMm).toBe(45.5);

    const t47aHtiiBb = getPart('openbikespec.org/part/wheels-manufacturing/bb-t47a-24mm');
    const t47aDubBb = getPart('openbikespec.org/part/sram/bb-dub-t47-a1-t47a-79');

    // Valid: 2x12 Shimano Ultegra Di2 R8170 + T47A-79 HTII BB + ERC 1400 HG-11 + 160mm rotor + Corsa N.EXT 28c
    const ultegraBuild = evaluateBuildCompatibility(
      [
        t47aHtiiBb,
        ...getBundleParts('openbikespec.org/bundle/shimano/ultegra-di2-r8170-2x12-11-34t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-hg-11'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/vittoria/corsa-n-ext-tlr-700x28c'),
      ],
      { frame: soloist54 },
    );
    expect(ultegraBuild.status).toBe('compatible');
    expect(ultegraBuild.mismatches).toEqual([]);
    expect(ultegraBuild.unknownParts).toBe(0);
    expect(ultegraBuild.warnings.length).toBeGreaterThan(0);
    expect(ultegraBuild.warnings.every((w) => w.code === 'UNCHECKED_FRONT_WITHOUT_FORK')).toBe(
      true,
    );

    // Valid: 2x12 SRAM Force AXS E1 & Rival AXS E1 + T47A-79 DUB BB + ERC 1400 XDR + Corsa N.EXT 30c
    for (const [frame, bundleId] of [
      [soloist56, 'openbikespec.org/bundle/sram/force-axs-2x12-10-33t'],
      [soloist51, 'openbikespec.org/bundle/sram/rival-axs-2x12-10-36t'],
    ] as const) {
      const axsBuild = evaluateBuildCompatibility(
        [
          t47aDubBb,
          ...getBundleParts(bundleId, { includeOptional: false }),
          getPart('openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-xdr'),
          getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
          getPart('openbikespec.org/part/vittoria/corsa-n-ext-tlr-700x30c'),
        ],
        { frame },
      );
      expect(axsBuild.status).toBe('compatible');
      expect(axsBuild.mismatches).toEqual([]);
      expect(axsBuild.unknownParts).toBe(0);
      expect(axsBuild.warnings.every((w) => w.code === 'UNCHECKED_FRONT_WITHOUT_FORK')).toBe(true);
    }

    // Valid: SRAM UDH rear dropout accepts Full Mount Force XPLR AXS 1x13 rear derailleur
    const udhXplrBuild = evaluateBuildCompatibility(
      [
        t47aDubBb,
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t', {
          includeOptional: false,
        }),
        getPart('openbikespec.org/part/dt-swiss/erc-1400-dicut-45-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/vittoria/corsa-n-ext-tlr-700x30c'),
      ],
      { frame: soloist54 },
    );
    expect(udhXplrBuild.status).toBe('compatible');
    expect(udhXplrBuild.mismatches).toEqual([]);
    expect(udhXplrBuild.unknownParts).toBe(0);

    // Invalid: T47A-79 shell rejects BSA-68, PF41-86.5, T47-85.5, and BBright-79 bottom brackets
    for (const badBbId of [
      'openbikespec.org/part/shimano/sm-bbr60-bsa',
      'openbikespec.org/part/shimano/sm-bb72-41b',
      'openbikespec.org/part/sram/bb-dub-t47-a1-85-5',
      'openbikespec.org/part/sram/bb-dub-pf30-a1-bbright',
    ]) {
      const bbMismatch = evaluateBuildCompatibility([getPart(badBbId)], { frame: soloist54 });
      expect(bbMismatch.status).toBe('mismatch');
      expect(bbMismatch.mismatches.some((m) => m.comparison.role === 'bottom_bracket')).toBe(true);
    }

    // Invalid: 140-160mm rear flat mount rejects 180mm rotor and post-mount caliper
    const rotorMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/shimano/rt-cl800-180mm')],
      { frame: soloist54 },
    );
    expect(rotorMismatch.status).toBe('mismatch');
    expect(
      rotorMismatch.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    const postMountMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/sram/db-mvn-slv-a1')],
      { frame: soloist54 },
    );
    expect(postMountMismatch.status).toBe('mismatch');
    expect(postMountMismatch.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(
      true,
    );

    // Invalid: 36mm rear tire clearance rejects 40mm gravel tire; 12x142 rejects 12x148 Boost wheelset
    const gravelTireMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/vittoria/terreno-t50-gravel-endurance-700x40c')],
      { frame: soloist54 },
    );
    expect(gravelTireMismatch.status).toBe('mismatch');
    expect(
      gravelTireMismatch.mismatches.some((m) => m.comparison.key === 'tire_clearance'),
    ).toBe(true);

    const boostWheelMismatch = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd')],
      { frame: soloist54 },
    );
    expect(boostWheelMismatch.status).toBe('mismatch');
    expect(boostWheelMismatch.mismatches.some((m) => m.comparison.key === 'axle::rear')).toBe(true);

    // Omitted proprietary interfaces: round 27.2mm post and standard SHIS headset return unknown
    // rather than falsely matching SP27 D-shaped seatpost or non-SHIS HS-082 upper headset.
    const roundPostUnknown = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm')],
      { frame: soloist54 },
    );
    expect(roundPostUnknown.status).toBe('unknown');
    expect(roundPostUnknown.unknownParts).toBe(1);

    const shisHeadsetUnknown = evaluateBuildCompatibility(
      [getPart('openbikespec.org/part/chris-king/dropset-3')],
      { frame: soloist54 },
    );
    expect(shisHeadsetUnknown.status).toBe('unknown');
    expect(shisHeadsetUnknown.unknownParts).toBe(1);

    // 2027 Soloist (SN161) supports electronic/wireless shifting only, rejecting mechanical 105 R7100.
    const mechShiftMismatch = evaluateBuildCompatibility(
      [
        t47aHtiiBb,
        ...getBundleParts('openbikespec.org/bundle/shimano/105-r7100-2x12-11-34t', {
          includeOptional: false,
        }),
      ],
      { frame: soloist54 },
    );
    expect(mechShiftMismatch.status).toBe('mismatch');
    expect(
      mechShiftMismatch.mismatches.some(
        (m) => m.comparison.key === 'drivetrain::mechanical_shifting',
      ),
    ).toBe(true);
  });

  it('validates Cane Creek Invert Gravel CS/SL forks, eeSilk+ seatpost, and eeSilk Stem CS', () => {
    const invertCs40 = getPart('openbikespec.org/part/cane-creek/invert-cs-40mm');
    const invertSl30 = getPart('openbikespec.org/part/cane-creek/invert-sl-30mm');
    const eeSilkPlus = getPart('openbikespec.org/part/cane-creek/eesilk-plus-alloy-27-2mm');
    const eeSilkStem = getPart('openbikespec.org/part/cane-creek/eesilk-stem-cs-90mm');

    // Verify metadata, honest weight omission on non-variant-specific Invert & eeSilk Stem, and Fletcher US origin
    expect(invertCs40.sku).toBe('BBG0005');
    expect(invertCs40.fork).toEqual({ offsetMm: 45, axleToCrownMm: 435, travelMm: 40 });
    expect(invertCs40.weightGrams).toBeNull();
    expect(invertCs40.weightSource).toBeUndefined();
    expect(invertCs40.provenance?.originCountries).toEqual(['US']);

    expect(invertSl30.sku).toBe('BBG0004');
    expect(invertSl30.fork).toEqual({ offsetMm: 45, axleToCrownMm: 425, travelMm: 30 });
    expect(invertSl30.weightGrams).toBeNull();
    expect(invertSl30.weightSource).toBeUndefined();
    expect(invertSl30.provenance?.originCountries).toEqual(['US']);

    expect(eeSilkPlus.sku).toBe('SP8A272');
    expect(eeSilkPlus.weightGrams).toBe(373);
    expect(eeSilkPlus.weightSource).toBe('claimed');
    expect(eeSilkPlus.seatpost).toEqual({ lengthMm: 387, setbackMm: 12 });
    expect(eeSilkPlus.seatpost?.travelMm).toBeUndefined();
    expect(eeSilkPlus.provenance?.originCountries).toEqual([]);

    expect(eeSilkStem.sku).toBe('BAJ0070');
    expect(eeSilkStem.weightGrams).toBeNull();
    expect(eeSilkStem.weightSource).toBeUndefined();
    expect(eeSilkStem.stem).toEqual({
      lengthMm: 90,
      angleDeg: -6,
      reversible: false,
      stackHeightMm: 49,
    });
    expect(eeSilkStem.provenance?.originCountries).toEqual([]);

    const topstone54 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/54');
    const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
    const crux54 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/54');
    const waheelaM = getFrame('openbikespec.org/frame/otso/waheela-c/gen1/m');
    const sutra54 = getFrame('openbikespec.org/frame/kona/sutra-ltd/2026/54');
    const gravelWheelset = getPart(
      'openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr',
    );
    const gravelBar = getPart(
      'openbikespec.org/part/enve/gravel-in-route-handlebar-31-8mm-440mm',
    );
    const tire50 = getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable');
    const tire45 = getPart('openbikespec.org/part/teravail/rutland-gen-2-700x45c-durable');
    const tire55 = getPart('openbikespec.org/part/teravail/cannonball-gen-2-700x55c-durable');

    // Valid: Full Cane Creek Invert CS 40mm + eeSilk+ + eeSilk Stem CS build on Topstone Carbon Gen 3
    // with 12x100/12x142 wheelset, flat-mount 180mm rotor, 700x50mm tire, and 31.8mm flared drop bar.
    const topstoneInvertBuild = evaluateBuildCompatibility(
      [
        invertCs40,
        eeSilkPlus,
        eeSilkStem,
        gravelBar,
        gravelWheelset,
        ...getBundleParts('openbikespec.org/bundle/sram/force-xplr-axs-1x13-10-46t', {
          includeOptional: true,
        }),
        getPart('openbikespec.org/part/sram/rt-cln-a2-180mm-centerlock'),
        tire50,
      ],
      { frame: topstone54 },
    );
    expect(topstoneInvertBuild.status).toBe('compatible');
    expect(topstoneInvertBuild.mismatches).toEqual([]);
    expect(topstoneInvertBuild.unknownParts).toBe(0);

    // Valid: Invert CS 40mm + 36-deg Chris King DropSet 3 + eeSilk cockpit on Stigmata CC v4 (IS41/IS52)
    const stigmataInvertBuild = evaluateBuildCompatibility(
      [
        invertCs40,
        getPart('openbikespec.org/part/chris-king/dropset-3'),
        eeSilkPlus,
        eeSilkStem,
        gravelBar,
        gravelWheelset,
        getPart('openbikespec.org/part/trp/spyre-flat-mount'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        tire50,
      ],
      { frame: stigmataM },
    );
    expect(stigmataInvertBuild.status).toBe('compatible');
    expect(stigmataInvertBuild.mismatches).toEqual([]);
    expect(stigmataInvertBuild.unknownParts).toBe(0);

    // Valid: Invert SL 30mm + eeSilk+ + eeSilk Stem CS on Specialized S-Works Crux (700x45mm tire)
    const cruxInvertSlBuild = evaluateBuildCompatibility(
      [
        invertSl30,
        eeSilkPlus,
        eeSilkStem,
        gravelBar,
        gravelWheelset,
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        tire45,
      ],
      { frame: crux54 },
    );
    expect(cruxInvertSlBuild.status).toBe('compatible');
    expect(cruxInvertSlBuild.mismatches).toEqual([]);
    expect(cruxInvertSlBuild.unknownParts).toBe(0);

    // Invalid: Invert 700x50mm front clearance rejects 700x55mm tire (even on 52-53mm frames)
    for (const fork of [invertCs40, invertSl30]) {
      const tireMismatch = evaluateBuildCompatibility([fork, gravelWheelset, tire55], {
        frame: waheelaM,
      });
      expect(tireMismatch.status).toBe('mismatch');
      expect(tireMismatch.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);
    }

    // Invalid: Invert 12x100 front axle rejects 15x110 Boost wheelset
    const boostAxleMismatch = evaluateBuildCompatibility(
      [
        invertCs40,
        getPart('openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd'),
      ],
      { frame: topstone54 },
    );
    expect(boostAxleMismatch.status).toBe('mismatch');
    expect(boostAxleMismatch.mismatches.some((m) => m.comparison.key === 'axle::front')).toBe(true);

    // Invalid: Invert flat_mount 160-180mm rejects post-mount brake caliper and 203mm rotor
    const postMountMismatch = evaluateBuildCompatibility(
      [invertCs40, getPart('openbikespec.org/part/sram/db-mvn-slv-a1')],
      { frame: topstone54 },
    );
    expect(postMountMismatch.status).toBe('mismatch');
    expect(postMountMismatch.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(
      true,
    );

    const rotorMismatch = evaluateBuildCompatibility(
      [invertSl30, getPart('openbikespec.org/part/shimano/rt-cl800-203mm')],
      { frame: topstone54 },
    );
    expect(rotorMismatch.status).toBe('mismatch');
    expect(
      rotorMismatch.mismatches.some((m) => m.comparison.key === 'brake_mount::rotor_limit'),
    ).toBe(true);

    // Invalid: Tapered SHIS 40 Invert crown race rejected by straight 1-1/8" EC34/30 head tube
    const straightHeadTubeMismatch = evaluateBuildCompatibility([invertCs40], {
      frame: getFrame('openbikespec.org/frame/surly/bridge-club/gen1/m'),
    });
    expect(straightHeadTubeMismatch.status).toBe('mismatch');
    expect(
      straightHeadTubeMismatch.mismatches.some((m) => m.comparison.role === 'crown_race'),
    ).toBe(true);

    // Invalid: eeSilk+ Alloy 27.2mm seatpost rejected by 31.6mm (Sutra LTD) and 30.9mm (Waheela C) frames
    for (const badFrame of [sutra54, waheelaM]) {
      const seatpostMismatch = evaluateBuildCompatibility([eeSilkPlus], { frame: badFrame });
      expect(seatpostMismatch.status).toBe('mismatch');
      expect(seatpostMismatch.mismatches.some((m) => m.comparison.role === 'seatpost')).toBe(true);
    }

    // Invalid: eeSilk Stem CS 31.8mm bar clamp rejects 35.0mm MTB handlebar
    const barClampMismatch = evaluateBuildCompatibility(
      [
        invertCs40,
        eeSilkStem,
        getPart('openbikespec.org/part/race-face/era-handlebar-35mm-20mm-800mm'),
      ],
      { frame: topstone54 },
    );
    expect(barClampMismatch.status).toBe('mismatch');
    expect(barClampMismatch.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
      true,
    );

    // Integrated 36-deg SHIS 40 crown race rejects Chris King DropSet 2 (45-deg lower bearing)
    // and accepts Cane Creek 40 IS42/IS52 (36-deg lower bearing) on IS42/IS52 frames.
    const rascalM = getFrame('openbikespec.org/frame/revel/rascal/v2/m');
    const crownRaceAngleMismatch = evaluateBuildCompatibility(
      [invertCs40, getPart('openbikespec.org/part/chris-king/dropset-2')],
      { frame: rascalM },
    );
    expect(crownRaceAngleMismatch.status).toBe('mismatch');
    const crownRaceMismatch = crownRaceAngleMismatch.mismatches.find(
      (m) => m.comparison.role === 'crown_race',
    );
    expect(crownRaceMismatch?.comparison.reason).toContain('36 deg');
    expect(crownRaceMismatch?.comparison.reason).toContain('45 deg');

    const crownRaceAngleMatch = evaluateBuildCompatibility(
      [invertCs40, getPart('openbikespec.org/part/cane-creek/40-is42-is52-40')],
      { frame: rascalM },
    );
    expect(crownRaceAngleMatch.status).toBe('compatible');
    expect(crownRaceAngleMatch.mismatches).toEqual([]);
  });

  it('validates Shimano CUES U6000/U8000 1x11 LINKGLIDE parts and bundles across bikepacking and MTB builds', () => {
    const slU6000 = getPart('openbikespec.org/part/shimano/sl-u6000-11r');
    const slU8000 = getPart('openbikespec.org/part/shimano/sl-u8000-11r');
    const rdU6000 = getPart('openbikespec.org/part/shimano/rd-u6000');
    const rdU8000 = getPart('openbikespec.org/part/shimano/rd-u8000');
    const csLg400 = getPart('openbikespec.org/part/shimano/cs-lg400-11-11-50t');
    const csLg700 = getPart('openbikespec.org/part/shimano/cs-lg700-11-11-50t');
    const cnLg500 = getPart('openbikespec.org/part/shimano/cn-lg500');
    const fcU6000_32_52 = getPart('openbikespec.org/part/shimano/fc-u6000-1-32t-52mm-170mm');
    const fcU6000_32_55 = getPart('openbikespec.org/part/shimano/fc-u6000-1-32t-55mm-170mm');
    const fcU6000_40_50 = getPart('openbikespec.org/part/shimano/fc-u6000-1-40t-50mm-170mm');
    const fcU8000_40_50 = getPart('openbikespec.org/part/shimano/fc-u8000-1-40t-50mm-170mm');

    expect(slU6000.weightGrams).toBeNull();
    expect(slU8000.weightGrams).toBe(120);
    expect(csLg400.weightGrams).toBeNull();
    expect(csLg700.weightGrams).toBe(609);
    expect(cnLg500.weightGrams).toBe(257);
    expect(rdU6000.rearDerailleur).toEqual({
      speeds: 11,
      maxCogTeeth: 50,
      minLowCogTeeth: 48,
      minCogTeeth: 11,
      totalCapacityTeeth: 39,
      maxFrontChainrings: 1,
    });
    expect(rdU8000.rearDerailleur).toEqual({
      speeds: 11,
      maxCogTeeth: 50,
      minLowCogTeeth: 50,
      minCogTeeth: 11,
      totalCapacityTeeth: 39,
      maxFrontChainrings: 1,
    });
    expect(fcU6000_32_52.crankset).toEqual({
      armLengthMm: 170,
      chainrings: [32],
      chainlineMm: 52,
      qFactorMm: 180,
    });
    expect(fcU6000_32_55.crankset?.chainlineMm).toBe(55);
    expect(fcU6000_40_50.crankset).toEqual({
      armLengthMm: 170,
      chainrings: [40],
      chainlineMm: 50,
      qFactorMm: 180,
    });
    expect(fcU8000_40_50.crankset).toEqual({
      armLengthMm: 170,
      chainrings: [40],
      chainlineMm: 50,
      qFactorMm: 180,
    });

    // Valid: CUES U6000 1x11 bundle on Surly Bridge Club (BSA-73, standard hanger) with flat bar
    const bridgeClubM = getFrame('openbikespec.org/frame/surly/bridge-club/gen1/m');
    const bridgeClubFork = bridgeClubM.stockForkId ? getPart(bridgeClubM.stockForkId) : undefined;
    const cuesU6000BridgeBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/cues-u6000-1x11-11-50t'),
        getPart('openbikespec.org/part/race-face/era-handlebar-35mm-20mm-800mm'),
      ],
      { frame: bridgeClubM, stockFork: bridgeClubFork },
    );
    expect(cuesU6000BridgeBuild.status).toBe('compatible');
    expect(cuesU6000BridgeBuild.mismatches).toEqual([]);
    expect(cuesU6000BridgeBuild.warnings).toEqual([]);
    expect(cuesU6000BridgeBuild.unknownParts).toBe(0);

    // Valid: CUES U8000 1x11 bundle on Kona Sutra LTD (BSA-73, 12x142) + HG-11 wheelset emits 1.85mm spacer warning
    const sutra54 = getFrame('openbikespec.org/frame/kona/sutra-ltd/2026/54');
    const sutraFork = sutra54.stockForkId ? getPart(sutra54.stockForkId) : undefined;
    const cuesU8000SutraBuild = evaluateBuildCompatibility(
      [
        ...getBundleParts('openbikespec.org/bundle/shimano/cues-u8000-1x11-11-50t'),
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-700c-centerlock-hg-11'),
      ],
      { frame: sutra54, stockFork: sutraFork },
    );
    expect(cuesU8000SutraBuild.status).toBe('compatible');
    expect(cuesU8000SutraBuild.mismatches).toEqual([]);
    expect(cuesU8000SutraBuild.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);
    expect(cuesU8000SutraBuild.unknownParts).toBe(0);

    // Valid: 55mm wide-chainline FC-U6000-1 + RD-U6000 passes on UDH BSA-73 Esker Hayduke LVS Ti
    const hayduke = getFrame('openbikespec.org/frame/esker/hayduke-lvs-ti/2026/lg');
    const cuesHaydukeBuild = evaluateBuildCompatibility(
      [
        slU6000,
        rdU6000,
        csLg400,
        cnLg500,
        fcU6000_32_55,
        getPart('openbikespec.org/part/shimano/bb-mt501'),
      ],
      { frame: hayduke },
    );
    expect(cuesHaydukeBuild.status).toBe('compatible');
    expect(cuesHaydukeBuild.mismatches).toEqual([]);
    expect(cuesHaydukeBuild.unknownParts).toBe(0);

    // Valid: White Industries G30 MR30 TSR ring (9-12s) pairs cleanly with 11-speed CN-LG500 chain
    const g30WithCnLg500 = evaluateBundleCompatibility(
      [getPart('openbikespec.org/part/white-industries/g30-40t-170mm'), cnLg500],
      undefined,
    );
    expect(g30WithCnLg500.status).toBe('compatible');
    expect(g30WithCnLg500.mismatches).toEqual([]);

    // Conservative warning: RD-U8000 (minLowCogTeeth: 50) warns on an 11-45T 11-speed LINKGLIDE cassette
    const rdU8000SmallCassette = evaluateBundleCompatibility(
      [
        rdU8000,
        {
          name: 'Synthetic CS-LG700-11 11-45T Cassette',
          type: 'cassette',
          cassette: { speeds: 11, minTeeth: 11, maxTeeth: 45 },
          interfaces: [
            { role: 'freehub', spec: 'HG' },
            { role: 'chain_profile', spec: 'standard_11' },
          ],
        },
      ],
      undefined,
    );
    expect(rdU8000SmallCassette.status).toBe('compatible');
    expect(rdU8000SmallCassette.warnings.map((w) => w.code)).toEqual(['DRIVETRAIN_MIN_LOW_COG']);

    // Invalid: LINKGLIDE 11s shifter mismatches 12s MTB RD on shift_actuation
    const linkglideVs12sRd = evaluateBundleCompatibility(
      [slU6000, getPart('openbikespec.org/part/shimano/rd-m8100-sgs')],
      undefined,
    );
    expect(linkglideVs12sRd.status).toBe('mismatch');
    expect(linkglideVs12sRd.mismatches.some((m) => m.comparison.role === 'shift_actuation')).toBe(
      true,
    );

    // Invalid: CN-LG500 (standard_11) mismatches 12s HG+ cassette on chain_profile
    const cnLg500VsHgPlus = evaluateBundleCompatibility(
      [cnLg500, getPart('openbikespec.org/part/shimano/cs-m8100-12-10-51t')],
      undefined,
    );
    expect(cnLg500VsHgPlus.status).toBe('mismatch');
    expect(cnLg500VsHgPlus.mismatches.some((m) => m.comparison.role === 'chain_profile')).toBe(true);

    // Invalid: CS-LG700-11 (HG) rejected by Micro Spline and XD wheelsets
    for (const badWheelId of [
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-micro-spline',
      'openbikespec.org/part/dt-swiss/ex-1700-classic-30-29-boost-centerlock-xd',
    ]) {
      const freehubFail = evaluateBundleCompatibility([csLg700, getPart(badWheelId)], undefined);
      expect(freehubFail.status).toBe('mismatch');
      expect(freehubFail.mismatches.some((m) => m.comparison.role === 'freehub')).toBe(true);
    }

    // Invalid: 22.2mm CUES shifter mismatches 23.8mm drop bar; MTB HTII crank mismatches road T47A-79 shell
    const dropBarMismatch = evaluateBundleCompatibility(
      [slU8000, getPart('openbikespec.org/part/salsa/cowchipper-31-8mm-440mm')],
      undefined,
    );
    expect(dropBarMismatch.status).toBe('mismatch');
    expect(dropBarMismatch.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(
      true,
    );

    const roadShellMismatch = evaluateBuildCompatibility([fcU8000_40_50], {
      frame: getFrame('openbikespec.org/frame/cervelo/soloist/2027/54'),
    });
    expect(roadShellMismatch.status).toBe('mismatch');
    expect(
      roadShellMismatch.mismatches.some((m) => m.comparison.key === 'crank_spindle::shell_width'),
    ).toBe(true);

    // Invalid: RD-U6000 (39T total capacity) + 11-50T cassette rejects 2x crankset on wrap capacity
    const cues2xWrapFail = evaluateBundleCompatibility(
      [rdU6000, csLg400, getPart('openbikespec.org/part/shimano/fc-rx820-2-48-31t-170mm')],
      undefined,
    );
    expect(cues2xWrapFail.status).toBe('mismatch');
    expect(
      cues2xWrapFail.mismatches.some((m) => m.comparison.key === 'drivetrain::wrap_capacity'),
    ).toBe(true);
  });

  it('validates Magura MT7 Pro, Magura MT5, and TRP DH-R EVO mineral-oil 4-piston disc brakes', () => {
    const mt7Pro = getPart('openbikespec.org/part/magura/mt7-pro');
    const mt5 = getPart('openbikespec.org/part/magura/mt5');
    const dhREvo = getPart('openbikespec.org/part/trp/dh-r-evo');
    const mdrP203 = getPart('openbikespec.org/part/magura/mdr-p-203mm-6-bolt');
    const stormHc180 = getPart('openbikespec.org/part/magura/storm-hc-180mm-6-bolt');
    const rs01e203 = getPart('openbikespec.org/part/trp/rs01e-203mm-6-bolt');
    const rtCl800_180 = getPart('openbikespec.org/part/shimano/rt-cl800-180mm');

    expect(mt7Pro.weightGrams).toBe(255);
    expect(mt7Pro.weightSource).toBe('claimed');
    expect(mt7Pro.sku).toBeUndefined();
    expect(mt7Pro.brake).toEqual({ pistons: 4, recommendedRotorThicknessMm: 2 });

    expect(mt5.weightGrams).toBe(255);
    expect(mt5.weightSource).toBe('claimed');
    expect(mt5.sku).toBeUndefined();
    expect(mt5.brake).toEqual({ pistons: 4, recommendedRotorThicknessMm: 2 });

    expect(dhREvo.weightGrams).toBe(310);
    expect(dhREvo.weightSource).toBe('claimed');
    expect(dhREvo.sku).toBeUndefined();
    expect(dhREvo.brake).toEqual({ pistons: 4, recommendedRotorThicknessMm: 2.3 });

    // Standalone passing brake + rotor thickness pairs evaluate compatible with both parts checked
    for (const [brake, rotor] of [
      [mt7Pro, mdrP203],
      [mt5, stormHc180],
      [dhREvo, rs01e203],
    ] as const) {
      const pair = evaluateBundleCompatibility([brake, rotor], undefined);
      expect(pair.status).toBe('compatible');
      expect(pair.checkedParts).toBe(2);
      expect(pair.mismatches).toEqual([]);
      expect(pair.warnings).toEqual([]);
    }

    // Valid full trail/enduro builds: MT7 Pro + 2.0mm MDR-P and DH-R EVO + 2.3mm RS01E
    const sentinelMd29 = getFrame('openbikespec.org/frame/transition/sentinel/v3/md-29');
    const lyrik160 = getPart('openbikespec.org/part/rockshox/fs-lyrk-ult-d2-29-160mm-44mm');
    const eraBar = getPart('openbikespec.org/part/race-face/era-handlebar-35mm-20mm-800mm');

    const maguraBuild = evaluateBuildCompatibility([lyrik160, eraBar, mt7Pro, mdrP203], {
      frame: sentinelMd29,
    });
    expect(maguraBuild.status).toBe('compatible');
    expect(maguraBuild.mismatches).toEqual([]);
    expect(maguraBuild.warnings).toEqual([]);
    expect(maguraBuild.unknownParts).toBe(0);

    const trpBuild = evaluateBuildCompatibility([lyrik160, eraBar, dhREvo, rs01e203], {
      frame: sentinelMd29,
    });
    expect(trpBuild.status).toBe('compatible');
    expect(trpBuild.mismatches).toEqual([]);
    expect(trpBuild.warnings).toEqual([]);
    expect(trpBuild.unknownParts).toBe(0);

    // Rotor thickness recommendation warnings on thinner non-recommended rotors
    for (const [brake, rotor] of [
      [mt7Pro, rtCl800_180],
      [dhREvo, mdrP203],
      [dhREvo, rtCl800_180],
    ] as const) {
      const warn = evaluateBundleCompatibility([brake, rotor], undefined);
      expect(warn.status).toBe('compatible');
      expect(warn.mismatches).toEqual([]);
      expect(warn.warnings.map((w) => w.code)).toEqual(['ROTOR_THICKNESS_RECOMMENDATION']);
    }

    // Invalid: brand-isolated mineral oil tokens mismatch Shimano mineral and SRAM DOT levers
    for (const brake of [mt7Pro, mt5, dhREvo]) {
      for (const leverId of [
        'openbikespec.org/part/shimano/st-rx820-r',
        'openbikespec.org/part/sram/ed-riv-d1',
      ]) {
        const fluidMismatch = evaluateBundleCompatibility([brake, getPart(leverId)], undefined);
        expect(fluidMismatch.status).toBe('mismatch');
        expect(
          fluidMismatch.mismatches.some((m) => m.comparison.role === 'brake_actuation'),
        ).toBe(true);
      }

      // Invalid: post-mount brakes rejected on flat-mount gravel frame; 22.2mm clamp rejected on 23.8mm drop bar
      const flatMountFail = evaluateBuildCompatibility([brake], {
        frame: getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m'),
      });
      expect(flatMountFail.status).toBe('mismatch');
      expect(flatMountFail.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

      const dropBarFail = evaluateBundleCompatibility(
        [brake, getPart('openbikespec.org/part/salsa/cowchipper-31-8mm-440mm')],
        undefined,
      );
      expect(dropBarFail.status).toBe('mismatch');
      expect(dropBarFail.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);
    }
  });

  it('keeps mixed-end front/rear hub builds compatible without cross-end rotor or spoke mismatches', () => {
    const sonFrontCl = getPart('openbikespec.org/part/son/son-28-15-110-centerlock-32h');
    const hopeRear6Bolt = getPart('openbikespec.org/part/hope/pro-5-rear-12x148-6-bolt-32h-xd');
    const i9Front28 = getPart('openbikespec.org/part/industry-nine/1-1-front-15x110-6-bolt-28h');
    const i9Rear32 = getPart('openbikespec.org/part/industry-nine/1-1-rear-12x148-6-bolt-32h-xd');

    const frontClRotor = {
      name: 'Positioned Front Center Lock Rotor',
      type: 'rotor',
      interfaces: [{ role: 'rotor_mount', position: 'front' as const, spec: 'centerlock' }],
    };
    const rear6BoltRotor = {
      name: 'Positioned Rear 6-Bolt Rotor',
      type: 'rotor',
      interfaces: [{ role: 'rotor_mount', position: 'rear' as const, spec: '6-bolt' }],
    };
    const mixedRotorBuild = evaluateBundleCompatibility(
      [sonFrontCl, hopeRear6Bolt, frontClRotor, rear6BoltRotor],
      undefined,
    );
    expect(mixedRotorBuild.status).toBe('compatible');
    expect(mixedRotorBuild.mismatches).toEqual([]);

    // Swapping front/rear rotor mounts must trigger mismatches
    const swappedRotorBuild = evaluateBundleCompatibility(
      [
        sonFrontCl,
        hopeRear6Bolt,
        {
          name: 'Wrong Rear Center Lock Rotor',
          type: 'rotor',
          interfaces: [{ role: 'rotor_mount', position: 'rear' as const, spec: 'centerlock' }],
        },
        {
          name: 'Wrong Front 6-Bolt Rotor',
          type: 'rotor',
          interfaces: [{ role: 'rotor_mount', position: 'front' as const, spec: '6-bolt' }],
        },
      ],
      undefined,
    );
    expect(swappedRotorBuild.status).toBe('mismatch');
    expect(
      swappedRotorBuild.mismatches.filter((m) => m.comparison.role === 'rotor_mount').length,
    ).toBeGreaterThanOrEqual(2);

    // Mixed spoke drilling (28H front / 32H rear) must match end-for-end
    const mixedSpokeBuild = evaluateBundleCompatibility(
      [
        i9Front28,
        i9Rear32,
        {
          name: 'Front 28H Rim',
          type: 'rim',
          interfaces: [{ role: 'spoke_holes', position: 'front' as const, spec: '28' }],
        },
        {
          name: 'Rear 32H Rim',
          type: 'rim',
          interfaces: [{ role: 'spoke_holes', position: 'rear' as const, spec: '32' }],
        },
      ],
      undefined,
    );
    expect(mixedSpokeBuild.status).toBe('compatible');
    expect(mixedSpokeBuild.mismatches).toEqual([]);
  });
});
