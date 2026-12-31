import { describe, expect, it } from 'vitest';
import { evaluateBuildCompatibility } from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Cane Creek Hellbender 70 headset family, siblings, and HCR Headset', () => {
  const hb70Zs44Ec44 = getPart('openbikespec.org/part/cane-creek/hellbender-70-zs44-ec44-40');
  const hb70Zs44Zs56 = getPart('openbikespec.org/part/cane-creek/hellbender-70-zs44-zs56-40');
  const hb70Zs56Zs56 = getPart('openbikespec.org/part/cane-creek/hellbender-70-zs56-zs56-40');
  const hb70Is41Is52 = getPart('openbikespec.org/part/cane-creek/hellbender-70-is41-is52-40');
  const hb70Is42Is52 = getPart('openbikespec.org/part/cane-creek/hellbender-70-is42-is52-40');
  const hb70Is42Is52Spec = getPart(
    'openbikespec.org/part/cane-creek/hellbender-70-is42-is52-40-specialized',
  );

  const slamZs44Zs56 = getPart('openbikespec.org/part/cane-creek/hellbender-70-slam-zs44-zs56-40');
  const slamIs41Is52 = getPart('openbikespec.org/part/cane-creek/hellbender-70-slam-is41-is52-40');
  const slamIs42Is52 = getPart('openbikespec.org/part/cane-creek/hellbender-70-slam-is42-is52-40');
  const slamZs44Upper = getPart('openbikespec.org/part/cane-creek/hellbender-70-slam-zs44-28-6-upper');
  const slamIs41Upper = getPart('openbikespec.org/part/cane-creek/hellbender-70-slam-is41-28-6-upper');
  const slamIs42Upper = getPart('openbikespec.org/part/cane-creek/hellbender-70-slam-is42-28-6-upper');

  const liteZs44Zs56 = getPart('openbikespec.org/part/cane-creek/hellbender-70-lite-zs44-zs56-40');
  const liteIs41Is52 = getPart('openbikespec.org/part/cane-creek/hellbender-70-lite-is41-is52-40');
  const liteIs42Is52 = getPart('openbikespec.org/part/cane-creek/hellbender-70-lite-is42-is52-40');
  const liteIs41Is47 = getPart('openbikespec.org/part/cane-creek/hellbender-70-lite-is41-is47-33');
  const liteIs42Is47 = getPart('openbikespec.org/part/cane-creek/hellbender-70-lite-is42-is47-33');
  const liteIs42Is495 = getPart('openbikespec.org/part/cane-creek/hellbender-70-lite-is42-is49-5-40');

  const viscoZs44Upper = getPart(
    'openbikespec.org/part/cane-creek/hellbender-70-visco-zs44-28-6-upper',
  );
  const viscoEc34Upper = getPart(
    'openbikespec.org/part/cane-creek/hellbender-70-visco-ec34-28-6-upper',
  );
  const viscoZs56Lower = getPart(
    'openbikespec.org/part/cane-creek/hellbender-70-visco-zs56-40-lower',
  );

  const hcrEc44Ec44 = getPart('openbikespec.org/part/cane-creek/hcr-ec44-ec44-40');
  const hcrIs52Is52 = getPart('openbikespec.org/part/cane-creek/hcr-is52-is52-40');

  const secan56r = getFrame('openbikespec.org/frame/fairlight/secan/3-0/56r');
  const cempaFork = getPart(secan56r.stockForkId!);

  const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
  const cutthroatFork = getPart(cutthroat56.stockForkId!);

  const waheelaL = getFrame('openbikespec.org/frame/otso/waheela-c/gen1/l');
  const hiiliFork = getPart(waheelaL.stockForkId!);

  const spurMdHigh = getFrame('openbikespec.org/frame/transition/spur/v2/md-high');
  const pike130Fork = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm');

  const crux54 = getFrame('openbikespec.org/frame/specialized/s-works-crux/2026/54');
  const cruxFork = getPart(crux54.stockForkId!);

  const topstone54 = getFrame('openbikespec.org/frame/cannondale/topstone-carbon/gen3/54');
  const topstoneFork = getPart(topstone54.stockForkId!);

  const seiglaM = getFrame('openbikespec.org/frame/lauf/seigla/gen1/medium');
  const jafFork = getPart('openbikespec.org/part/lauf/jaf-2nd-gen');

  const bridgeClubM = getFrame('openbikespec.org/frame/surly/bridge-club/gen1/m');
  const cocktailFork = getPart(bridgeClubM.stockForkId!);

  const sklarPbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
  const sklarPbjFork = getPart(sklarPbjLarge.stockForkId!);

  it('expands all 23 variants across Hellbender 70, Slam, Lite, Visco, and HCR families', () => {
    const allParts = [
      hb70Zs44Ec44,
      hb70Zs44Zs56,
      hb70Zs56Zs56,
      hb70Is41Is52,
      hb70Is42Is52,
      hb70Is42Is52Spec,
      slamZs44Zs56,
      slamIs41Is52,
      slamIs42Is52,
      slamZs44Upper,
      slamIs41Upper,
      slamIs42Upper,
      liteZs44Zs56,
      liteIs41Is52,
      liteIs42Is52,
      liteIs41Is47,
      liteIs42Is47,
      liteIs42Is495,
      viscoZs44Upper,
      viscoEc34Upper,
      viscoZs56Lower,
      hcrEc44Ec44,
      hcrIs52Is52,
    ];
    expect(allParts).toHaveLength(23);
    for (const part of allParts) {
      expect(part.brand).toBe('Cane Creek');
      expect(part.type).toBe('headset');
      expect(part.provenance?.originCountries).toEqual([]);
      expect(part.asOf).toBe('2026-12-31');
    }

    expect(hb70Zs44Ec44.sku).toBe('BAA1187K');
    expect(hb70Zs44Ec44.weightGrams).toBeNull();
    expect(hb70Zs44Ec44.weightSource).toBeUndefined();
    expect(hb70Zs44Ec44.interfaces).toEqual([
      { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
      { role: 'headset', position: 'lower', spec: 'EC44/40' },
      { role: 'crown_race', spec: '40', params: { angleDeg: 36 } },
    ]);
    expect(hb70Is42Is52Spec.sku).toBe('BAA2247K');
    expect(hb70Is42Is52Spec.notes).toContain('Specialized Stumpjumper Evo & Levo');

    expect(slamZs44Zs56.sku).toBe('BAA2160K');
    expect(slamZs44Upper.interfaces).toEqual([
      { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
    ]);

    expect(liteZs44Zs56.weightGrams).toBeNull();
    expect(liteZs44Zs56.weightSource).toBeUndefined();
    expect(liteZs44Zs56.notes).toContain('90g');
    expect(liteIs41Is52.weightGrams).toBeNull();
    expect(liteIs41Is52.weightSource).toBeUndefined();
    expect(liteIs41Is52.notes).toContain('54g');
    expect(liteIs42Is52.weightGrams).toBeNull();
    expect(liteIs42Is52.weightSource).toBeUndefined();
    expect(liteIs41Is47.weightGrams).toBeNull();
    expect(liteIs41Is47.weightSource).toBeUndefined();
    expect(liteIs42Is495.sku).toBe('BAA2471');
    expect(liteIs42Is495.interfaces).toEqual([
      { role: 'headset', position: 'upper', spec: 'IS42/28.6' },
      { role: 'headset', position: 'lower', spec: 'IS49.5/40' },
      { role: 'crown_race', spec: '40' },
    ]);

    expect(viscoZs44Upper.sku).toBe('BAA2187K');
    expect(viscoEc34Upper.sku).toBe('BAA2391K');
    expect(viscoZs56Lower.sku).toBeUndefined();
    expect(viscoZs56Lower.interfaces).toEqual([
      { role: 'headset', position: 'lower', spec: 'ZS56/40' },
      { role: 'crown_race', spec: '40' },
    ]);

    expect(hcrEc44Ec44.sku).toBe('BAA2445');
    expect(hcrIs52Is52.sku).toBe('BAA2446');
    expect(hcrIs52Is52.interfaces).toEqual([
      { role: 'headset', position: 'upper', spec: 'IS52/28.6' },
      { role: 'headset', position: 'lower', spec: 'IS52/40' },
      { role: 'crown_race', spec: '40' },
    ]);
  });

  it('accepts valid complete builds for Hellbender 70, Slam, Lite, Visco, and HCR headsets', () => {
    const secanBuild = evaluateBuildCompatibility(
      [
        hb70Zs44Ec44,
        getPart('openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-micro-spline'),
        getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx822-1x12-10-45t'),
      ],
      { frame: secan56r, stockFork: cempaFork },
    );
    expect(secanBuild.status).toBe('compatible');
    expect(secanBuild.mismatches).toEqual([]);
    expect(secanBuild.warnings).toEqual([]);
    expect(secanBuild.unknownParts).toBe(0);

    const cutthroatBuild = evaluateBuildCompatibility(
      [
        hb70Is41Is52,
        getPart('openbikespec.org/part/ritchey/wcs-toyon-stem-31-8mm-80mm'),
        getPart('openbikespec.org/part/salsa/cowchipper-31-8mm-440mm'),
        getPart('openbikespec.org/part/thomson/elite-27-2-330mm-0mm'),
        getPart('openbikespec.org/part/sram/bb-dub-pf-a1-pf92'),
        getPart('openbikespec.org/part/sram/fc-gx-1-c1-32t-170mm'),
        getPart('openbikespec.org/part/sram/rd-gx-1e-a1'),
        getPart('openbikespec.org/part/sram/cs-xg-1275-c1-10-52t'),
        getPart('openbikespec.org/part/sram/cn-eagl-gx-a1'),
        getPart('openbikespec.org/part/sram/ed-apx-d1'),
        getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/vittoria/syerra-trail-29x2-4'),
      ],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(cutthroatBuild.status).toBe('compatible');
    expect(cutthroatBuild.mismatches).toEqual([]);
    expect(cutthroatBuild.warnings).toEqual([]);
    expect(cutthroatBuild.unknownParts).toBe(0);

    const spurBuild = evaluateBuildCompatibility(
      [
        pike130Fork,
        hb70Is42Is52,
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/wolf-tooth-components/remote-pro-22-2mm'),
        ...getBundleParts('openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t'),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-xd'),
        getPart('openbikespec.org/part/maxxis/minion-dhf-29x2-50-wt-3c-maxxterra-exo-tr'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
      ],
      { frame: spurMdHigh },
    );
    expect(spurBuild.status).toBe('compatible');
    expect(spurBuild.mismatches).toEqual([]);
    expect(spurBuild.unknownParts).toBe(0);

    const waheelaSlamBuild = evaluateBuildCompatibility(
      [
        slamZs44Zs56,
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
    expect(waheelaSlamBuild.status).toBe('compatible');
    expect(waheelaSlamBuild.mismatches).toEqual([]);
    expect(waheelaSlamBuild.warnings).toEqual([]);
    expect(waheelaSlamBuild.unknownParts).toBe(0);

    const waheelaViscoSplitBuild = evaluateBuildCompatibility(
      [
        viscoZs44Upper,
        viscoZs56Lower,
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
    expect(waheelaViscoSplitBuild.status).toBe('compatible');
    expect(waheelaViscoSplitBuild.mismatches).toEqual([]);
    expect(waheelaViscoSplitBuild.warnings).toEqual([]);
    expect(waheelaViscoSplitBuild.unknownParts).toBe(0);

    const cruxLiteBuild = evaluateBuildCompatibility(
      [
        liteIs42Is495,
        ...getBundleParts('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t'),
        getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr'),
        getPart('openbikespec.org/part/continental/terra-speed-protection-700x40c'),
        getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
      ],
      { frame: crux54, stockFork: cruxFork },
    );
    expect(cruxLiteBuild.status).toBe('compatible');
    expect(cruxLiteBuild.mismatches).toEqual([]);
    expect(cruxLiteBuild.warnings).toEqual([]);
    expect(cruxLiteBuild.unknownParts).toBe(0);

    const topstoneHcrBuild = evaluateBuildCompatibility(
      [
        hcrIs52Is52,
        ...getBundleParts('openbikespec.org/bundle/shimano/grx-rx822-1x12-10-45t'),
        getPart('openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-micro-spline'),
        getPart('openbikespec.org/part/continental/terra-speed-protection-700x40c'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
      ],
      { frame: topstone54, stockFork: topstoneFork },
    );
    expect(topstoneHcrBuild.status).toBe('compatible');
    expect(topstoneHcrBuild.mismatches).toEqual([]);
    expect(topstoneHcrBuild.unknownParts).toBe(0);

    const viscoEc34Fit = evaluateBuildCompatibility([viscoEc34Upper], {
      frame: bridgeClubM,
      stockFork: cocktailFork,
    });
    expect(viscoEc34Fit.status).toBe('compatible');
    expect(viscoEc34Fit.mismatches).toEqual([]);
    expect(viscoEc34Fit.unknownParts).toBe(0);
  });

  it('rejects SHIS cup mismatches, crown-race diameters, and 36-vs-45 degree bevel conflicts', () => {
    // ZS56/28.6 upper mismatches ZS44/28.6 frame while ZS56/40 lower matches
    const zs56Mismatch = evaluateBuildCompatibility([hb70Zs56Zs56], {
      frame: waheelaL,
      stockFork: hiiliFork,
    });
    expect(zs56Mismatch.status).toBe('mismatch');
    expect(zs56Mismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(true);
    expect(zs56Mismatch.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(false);

    // Hellbender 70 IS42/IS52 (36 deg inner bevel) mismatches Lauf JAF 45 deg integrated crown seat
    const seiglaAngleMismatch = evaluateBuildCompatibility([hb70Is42Is52], {
      frame: seiglaM,
      stockFork: jafFork,
    });
    expect(seiglaAngleMismatch.status).toBe('mismatch');
    expect(seiglaAngleMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
      true,
    );

    // Standard IS42/IS52 mismatches Specialized Crux IS42/IS49.5 lower bore
    const cruxLowerMismatch = evaluateBuildCompatibility([hb70Is42Is52], {
      frame: crux54,
      stockFork: cruxFork,
    });
    expect(cruxLowerMismatch.status).toBe('mismatch');
    expect(cruxLowerMismatch.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(
      true,
    );

    // IS47/33 (33mm crown race) mismatches 40mm tapered forks
    const is47CrownMismatch = evaluateBuildCompatibility([liteIs42Is47], {
      frame: crux54,
      stockFork: cruxFork,
    });
    expect(is47CrownMismatch.status).toBe('mismatch');
    expect(is47CrownMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    // Slam IS41/IS52 mismatches Transition Spur IS42/IS52 upper cup
    const slamUpperMismatch = evaluateBuildCompatibility([slamIs41Is52], {
      frame: spurMdHigh,
    });
    expect(slamUpperMismatch.status).toBe('mismatch');
    expect(slamUpperMismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(
      true,
    );

    // Slam IS41 upper-only mismatches Bridge Club EC34 upper
    const slamTopMismatch = evaluateBuildCompatibility([slamIs41Upper], {
      frame: bridgeClubM,
      stockFork: cocktailFork,
    });
    expect(slamTopMismatch.status).toBe('mismatch');
    expect(slamTopMismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(true);

    // Visco EC34 upper mismatches Waheela ZS44 upper
    const viscoUpperMismatch = evaluateBuildCompatibility([viscoEc34Upper], {
      frame: waheelaL,
      stockFork: hiiliFork,
    });
    expect(viscoUpperMismatch.status).toBe('mismatch');
    expect(viscoUpperMismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(
      true,
    );

    // HCR EC44/EC44 mismatches Sklar PBJ EC34/EC44 upper cup while lower matches
    const hcrUpperMismatch = evaluateBuildCompatibility([hcrEc44Ec44], {
      frame: sklarPbjLarge,
      stockFork: sklarPbjFork,
    });
    expect(hcrUpperMismatch.status).toBe('mismatch');
    expect(hcrUpperMismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(true);
    expect(hcrUpperMismatch.mismatches.some((m) => m.comparison.key === 'headset::lower')).toBe(false);

    // Tapered 40mm crown race rejects straight 1-1/8 in 30mm crown-race fork
    const straightForkMismatch = evaluateBuildCompatibility([hb70Zs44Ec44, cocktailFork], {
      frame: secan56r,
    });
    expect(straightForkMismatch.status).toBe('mismatch');
    expect(straightForkMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
      true,
    );
  });
});
