import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type CompatibilityPart,
} from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Rene Herse Fleecer Ridge TC 700Cx55 (Standard)', () => {
  const fleecerRidge = getPart('openbikespec.org/part/rene-herse/fleecer-ridge-tc-700x55-standard');

  const seiglaM = getFrame('openbikespec.org/frame/lauf/seigla/gen1/medium');
  const gritFork = getPart(seiglaM.stockForkId!);
  const cutthroat56 = getFrame('openbikespec.org/frame/salsa/cutthroat-c/2026/56');
  const cutthroatFork = getPart(cutthroat56.stockForkId!);
  const grizlM = getFrame('openbikespec.org/frame/canyon/grizl-cf/r126/m');
  const grizlFork = getPart(grizlM.stockForkId!);
  const secan56r = getFrame('openbikespec.org/frame/fairlight/secan/3-0/56r');
  const cempaFork = getPart(secan56r.stockForkId!);

  const dtG1800 = getPart('openbikespec.org/part/dt-swiss/g-1800-spline-20-700c-centerlock-xdr');
  const dtXmc1500 = getPart(
    'openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd',
  );
  const dtGr1600_650b = getPart(
    'openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-xdr',
  );
  const zipp303S = getPart('openbikespec.org/part/zipp/303-s-700c-centerlock-xdr');
  const zipp303XplrS = getPart('openbikespec.org/part/zipp/303-xplr-s-700c-centerlock-xdr');

  const seiglaHeadset = getPart('openbikespec.org/part/chris-king/dropset-2');
  const cutthroatHeadset = getPart('openbikespec.org/part/cane-creek/40-is41-is52-40');
  const rotor160Cl = getPart('openbikespec.org/part/sram/rt-cln-a2-160mm-centerlock');
  const stem = getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm');
  const handlebar = getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm');
  const seatpost272 = getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm');
  const rivalXplr = getBundleParts('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t');

  it('publishes verified 55-622 dimensions, 19-30mm rim range, hookless approval, and Japan provenance', () => {
    expect(fleecerRidge.brand).toBe('Rene Herse');
    expect(fleecerRidge.model).toBe('Fleecer Ridge TC');
    expect(fleecerRidge.type).toBe('tire');
    expect(fleecerRidge.weightGrams).toBe(595);
    expect(fleecerRidge.weightSource).toBe('claimed');
    expect(fleecerRidge.provenance?.originCountries).toEqual(['JP']);
    expect(fleecerRidge.interfaces).toEqual([{ role: 'wheel_bsd', spec: '622' }]);
    expect(fleecerRidge.tire).toEqual({
      bsdMm: 622,
      widthMm: 55,
      tubelessReady: true,
      recommendedRimWidthMm: { min: 19, max: 30 },
      hooklessCompatible: true,
      maxHooklessPressureBar: 3.8,
    });
  });

  it('accepts valid 700c hooked and 29er hookless builds within frame clearance and 19-30mm rim width', () => {
    // 1. Lauf Seigla (57mm 700c clearance) + DT Swiss G 1800 SPLINE 20 (26mm hooked, 35-71mm)
    const seiglaBuild = evaluateBuildCompatibility(
      [
        seiglaHeadset,
        dtG1800,
        fleecerRidge,
        rotor160Cl,
        stem,
        handlebar,
        seatpost272,
        ...rivalXplr,
      ],
      { frame: seiglaM, stockFork: gritFork },
    );
    expect(seiglaBuild.status).toBe('compatible');
    expect(seiglaBuild.mismatches).toEqual([]);
    expect(seiglaBuild.warnings.map((w) => w.code)).toEqual(['FRAME_MIN_SEATPOST_INSERTION']);
    expect(seiglaBuild.unknownParts).toBe(0);

    // 2. Salsa Cutthroat C (61mm 29er clearance) + DT Swiss XMC 1500 SPLINE 30 (30mm hookless, 47-71mm)
    const cutthroatWheelTire = evaluateBuildCompatibility(
      [cutthroatHeadset, dtXmc1500, fleecerRidge, rotor160Cl, stem, handlebar, seatpost272],
      { frame: cutthroat56, stockFork: cutthroatFork },
    );
    expect(cutthroatWheelTire.status).toBe('compatible');
    expect(cutthroatWheelTire.mismatches).toEqual([]);
    expect(cutthroatWheelTire.warnings).toEqual([]);
    expect(cutthroatWheelTire.unknownParts).toBe(0);
  });

  it('rejects insufficient frame clearance, 650b wheelsets, and narrow-max-width rims, and warns outside 19-30mm', () => {
    // 55mm tire exceeds Canyon Grizl CF (54mm 700c clearance) and Fairlight Secan 3.0 (53mm 700c clearance)
    const grizlMismatch = evaluateBuildCompatibility([fleecerRidge], {
      frame: grizlM,
      stockFork: grizlFork,
    });
    expect(grizlMismatch.status).toBe('mismatch');
    expect(grizlMismatch.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    const secanMismatch = evaluateBuildCompatibility([fleecerRidge], {
      frame: secan56r,
      stockFork: cempaFork,
    });
    expect(secanMismatch.status).toBe('mismatch');
    expect(secanMismatch.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    // 622mm tire mismatches 584mm (650b) wheelset
    const bsdMismatch = evaluateBundleCompatibility([dtGr1600_650b, fleecerRidge], undefined);
    expect(bsdMismatch.status).toBe('mismatch');
    expect(bsdMismatch.mismatches.some((m) => m.comparison.role === 'wheel_bsd')).toBe(true);

    // 55mm tire exceeds Zipp 303 S 50mm maxTireWidthMm
    const rimMaxWidthMismatch = evaluateBundleCompatibility([zipp303S, fleecerRidge], undefined);
    expect(rimMaxWidthMismatch.status).toBe('mismatch');
    expect(
      rimMaxWidthMismatch.mismatches.some((m) => m.comparison.key === 'wheel_bsd::tire_width'),
    ).toBe(true);

    // 32mm internal width Zipp 303 XPLR S passes tire width (40-61mm) & hookless, and emits
    // TIRE_RIM_WIDTH_RECOMMENDATION warning against the base 19-30mm range
    const xplrWarning = evaluateBundleCompatibility([zipp303XplrS, fleecerRidge], undefined);
    expect(xplrWarning.status).toBe('compatible');
    expect(xplrWarning.mismatches).toEqual([]);
    expect(xplrWarning.warnings.some((w) => w.code === 'TIRE_RIM_WIDTH_RECOMMENDATION')).toBe(
      true,
    );

    // 17mm internal width rim triggers TIRE_RIM_WIDTH_RECOMMENDATION below 19mm minimum
    const narrow17mmRim: CompatibilityPart = {
      name: 'Synthetic 17mm 700c Rim',
      type: 'rim',
      interfaces: [
        {
          role: 'wheel_bsd',
          spec: '622',
          params: { internalWidthMm: 17, hookless: false },
        },
      ],
    };
    const narrowRimWarning = evaluateBundleCompatibility([narrow17mmRim, fleecerRidge], undefined);
    expect(narrowRimWarning.status).toBe('compatible');
    expect(narrowRimWarning.mismatches).toEqual([]);
    expect(
      narrowRimWarning.warnings.some((w) => w.code === 'TIRE_RIM_WIDTH_RECOMMENDATION'),
    ).toBe(true);
  });
});
