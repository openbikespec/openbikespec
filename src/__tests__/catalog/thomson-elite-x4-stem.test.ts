import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type CompatibilityPart,
} from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Thomson Elite 31.8mm X4 Stem family', () => {
  const zeroDegCases = [
    { lengthMm: 40, sku: 'SM-E174', blockStyle: true },
    { lengthMm: 50, sku: 'SM-E130', blockStyle: true },
    { lengthMm: 60, sku: 'SM-E164', blockStyle: true },
    { lengthMm: 70, sku: 'SM-E131', blockStyle: false },
    { lengthMm: 80, sku: 'SM-E157', blockStyle: false },
    { lengthMm: 90, sku: 'SM-E132', blockStyle: false },
    { lengthMm: 100, sku: 'SM-E133', blockStyle: false },
    { lengthMm: 110, sku: 'SM-E134', blockStyle: false },
    { lengthMm: 120, sku: 'SM-E135', blockStyle: false },
    { lengthMm: 130, sku: 'SM-E136', blockStyle: false },
  ] as const;

  const tenDegCases = [
    { lengthMm: 70, sku: 'SM-E169' },
    { lengthMm: 80, sku: 'SM-E163' },
    { lengthMm: 90, sku: 'SM-E138' },
    { lengthMm: 100, sku: 'SM-E139' },
    { lengthMm: 110, sku: 'SM-E140' },
    { lengthMm: 120, sku: 'SM-E141' },
    { lengthMm: 130, sku: 'SM-E142' },
  ] as const;

  const stem40x0 = getPart('openbikespec.org/part/thomson/elite-x4-stem-31-8mm-40mm-0deg');
  const stem50x0 = getPart('openbikespec.org/part/thomson/elite-x4-stem-31-8mm-50mm-0deg');
  const stem70x0 = getPart('openbikespec.org/part/thomson/elite-x4-stem-31-8mm-70mm-0deg');
  const stem90x0 = getPart('openbikespec.org/part/thomson/elite-x4-stem-31-8mm-90mm-0deg');
  const stem100x10 = getPart('openbikespec.org/part/thomson/elite-x4-stem-31-8mm-100mm-10deg');

  const secan56r = getFrame('openbikespec.org/frame/fairlight/secan/3-0/56r');
  const secan54t = getFrame('openbikespec.org/frame/fairlight/secan/3-0/54t');
  const cempaFork = getPart(secan56r.stockForkId!);

  const supertrampMedium = getFrame('openbikespec.org/frame/wilde/supertramp/gen2/medium');
  const supertrampFork = getPart(supertrampMedium.stockForkId!);

  const enduraceM = getFrame('openbikespec.org/frame/canyon/endurace-cf/r129/m');
  const fk0154Fork = getPart(enduraceM.stockForkId!);

  const headsetZsEc = getPart('openbikespec.org/part/cane-creek/40-zs44-ec44-40');
  const headsetEc34 = getPart('openbikespec.org/part/cane-creek/40-ec34-28-6-30');

  const zippXplrBar318 = getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm');
  const wildeCountryBar318 = getPart('openbikespec.org/part/wilde/country-bar-nitto-b804aa');
  const loamBar35 = getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm');
  const eraBar35 = getPart('openbikespec.org/part/race-face/era-handlebar-35mm-20mm-800mm');

  const grx1xParts = getBundleParts('openbikespec.org/bundle/shimano/grx-rx822-1x12-10-45t');
  const rivalXplrParts = getBundleParts('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t');
  const gxTransmissionParts = getBundleParts(
    'openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t',
  );

  it('expands all 17 verified 1-1/8 in variants with SKUs, geometry, US provenance, and null weight', () => {
    const allCases = [
      ...zeroDegCases.map((entry) => ({ ...entry, angleDeg: 0 as const })),
      ...tenDegCases.map((entry) => ({ ...entry, angleDeg: 10 as const, blockStyle: false })),
    ];

    expect(allCases).toHaveLength(17);

    for (const entry of allCases) {
      const id = `openbikespec.org/part/thomson/elite-x4-stem-31-8mm-${entry.lengthMm}mm-${entry.angleDeg}deg`;
      const part = getPart(id);
      expect(part.brand).toBe('Thomson');
      expect(part.model).toBe('Elite 31.8mm X4 Stem');
      expect(part.type).toBe('stem');
      expect(part.tags).toEqual(['gravel', 'mtb', 'road']);
      expect(part.sku).toBe(entry.sku);
      expect(part.weightGrams).toBeNull();
      expect(part.weightSource).toBeUndefined();
      expect(part.provenance?.originCountries).toEqual(['US']);
      expect(part.stem).toEqual({
        lengthMm: entry.lengthMm,
        angleDeg: entry.angleDeg,
        stackHeightMm: 40.64,
      });
      expect(part.interfaces).toEqual([
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'handlebar_clamp', spec: '31.8' },
      ]);
      expect(part.specs).toContain('40.64mm stack height');
      expect(part.specs).toContain(`${entry.lengthMm}mm length, ${entry.angleDeg} deg angle`);
      if (entry.blockStyle) {
        expect(part.specs).toContain('block-style body');
      }
      expect(part.sourceUrl).toBe('https://bikethomson.com/products/elite-x4-stems');
      expect(part.asOf).toBe('2026-12-31');
    }
  });

  it('accepts valid 31.8mm gravel, road, and ATB/trail builds across 0 deg and 10 deg variants', () => {
    const secanGrxBuild = evaluateBuildCompatibility(
      [
        headsetZsEc,
        stem90x0,
        zippXplrBar318,
        getPart('openbikespec.org/part/dt-swiss/grc-1400-dicut-30-700c-centerlock-micro-spline'),
        getPart('openbikespec.org/part/teravail/rutland-gen-2-700x50c-durable'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/zipp/sp-sc-b2-27-2-350mm-0mm'),
        ...grx1xParts,
      ],
      { frame: secan56r, stockFork: cempaFork },
    );
    expect(secanGrxBuild.status).toBe('compatible');
    expect(secanGrxBuild.mismatches).toEqual([]);
    expect(secanGrxBuild.warnings).toEqual([]);
    expect(secanGrxBuild.unknownParts).toBe(0);

    const secan10DegBuild = evaluateBuildCompatibility(
      [
        headsetZsEc,
        stem100x10,
        zippXplrBar318,
        getPart('openbikespec.org/part/dt-swiss/gr-1600-spline-25-650b-centerlock-xdr'),
        getPart('openbikespec.org/part/wtb/venture-650x47-tcs-light-fast-rolling-sg2'),
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-27-2-90mm'),
        ...rivalXplrParts,
      ],
      { frame: secan54t, stockFork: cempaFork },
    );
    expect(secan10DegBuild.status).toBe('compatible');
    expect(secan10DegBuild.mismatches).toEqual([]);
    expect(secan10DegBuild.warnings).toEqual([]);
    expect(secan10DegBuild.unknownParts).toBe(0);

    const supertrampBuild = evaluateBuildCompatibility(
      [
        headsetEc34,
        stem50x0,
        wildeCountryBar318,
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-160mm'),
        getPart('openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
        getPart('openbikespec.org/part/sram/bb-dub-bsa-a1'),
        ...gxTransmissionParts,
      ],
      { frame: supertrampMedium, stockFork: supertrampFork },
    );
    expect(supertrampBuild.status).toBe('compatible');
    expect(supertrampBuild.mismatches).toEqual([]);
    expect(supertrampBuild.warnings).toEqual([]);
    expect(supertrampBuild.unknownParts).toBe(0);
  });

  it('rejects 35.0mm handlebars and non-28.6mm threadless or quill steerers', () => {
    for (const bar35 of [loamBar35, eraBar35]) {
      const barMismatch = evaluateBundleCompatibility([stem40x0, bar35], undefined);
      expect(barMismatch.status).toBe('mismatch');
      expect(barMismatch.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
        true,
      );
    }

    // Canyon FK0154 uses a 1-1/4 in (31.8_threadless) steerer, rejecting 1-1/8 in (28.6_threadless) X4 stem
    const oversizedSteererMismatch = evaluateBuildCompatibility([stem100x10], {
      frame: enduraceM,
      stockFork: fk0154Fork,
    });
    expect(oversizedSteererMismatch.status).toBe('mismatch');
    expect(
      oversizedSteererMismatch.mismatches.some((m) => m.comparison.role === 'steerer'),
    ).toBe(true);

    // 1 in threaded quill fork (22.2_quill) rejects threadless 28.6_threadless X4 stem
    const quillFork: CompatibilityPart = {
      name: 'Synthetic 1-inch Quill Fork',
      type: 'fork',
      interfaces: [{ role: 'steerer', spec: '22.2_quill' }],
    };
    const quillMismatch = evaluateBuildCompatibility([stem70x0], {
      frame: supertrampMedium,
      stockFork: quillFork,
    });
    expect(quillMismatch.status).toBe('mismatch');
    expect(quillMismatch.mismatches.some((m) => m.comparison.role === 'steerer')).toBe(true);
  });
});
