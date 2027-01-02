import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  type CompatibilityPart,
} from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('OneUp Components Stem (35mm clamp) family', () => {
  const variants = [
    { lengthMm: 35, sku: '1C0520BLK', weightGrams: 155 },
    { lengthMm: 42, sku: '1C0761BLK', weightGrams: 163 },
    { lengthMm: 50, sku: '1C0524BLK', weightGrams: 173 },
  ] as const;

  const stem35 = getPart('openbikespec.org/part/oneup-components/stem-35mm-35mm');
  const stem42 = getPart('openbikespec.org/part/oneup-components/stem-35mm-42mm');
  const stem50 = getPart('openbikespec.org/part/oneup-components/stem-35mm-50mm');

  const sb120Md = getFrame('openbikespec.org/frame/yeti/sb120/2027/md');
  const sb120StockShock = getPart(sb120Md.stockShockId!);
  const pike140Fork = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-140mm-44mm');
  const headsetIs41Is52 = getPart('openbikespec.org/part/cane-creek/40-is41-is52-40');

  const enduraceM = getFrame('openbikespec.org/frame/canyon/endurace-cf/r129/m');
  const fk0154Fork = getPart(enduraceM.stockForkId!);

  const loamBar35 = getPart('openbikespec.org/part/pnw-components/loam-carbon-handlebar-35mm-38mm');
  const rangeBar35 = getPart('openbikespec.org/part/pnw-components/range-handlebar-gen4-35mm-38mm');
  const eraBar35 = getPart('openbikespec.org/part/race-face/era-handlebar-35mm-20mm-800mm');
  const santaCruzBar35 = getPart('openbikespec.org/part/santa-cruz/riser-carbon-bar-35mm-20mm');
  const zippXplrBar318 = getPart('openbikespec.org/part/zipp/service-course-70-xplr-31-8mm-420mm');
  const wildeCountryBar318 = getPart('openbikespec.org/part/wilde/country-bar-nitto-b804aa');

  const x0TransmissionParts = getBundleParts(
    'openbikespec.org/bundle/sram/x0-eagle-transmission-1x12-10-52t',
  );

  it('expands all 3 published length variants with SKUs, weights, geometry, and interfaces', () => {
    for (const entry of variants) {
      const part = getPart(`openbikespec.org/part/oneup-components/stem-35mm-${entry.lengthMm}mm`);
      expect(part.brand).toBe('OneUp Components');
      expect(part.model).toBe('Stem');
      expect(part.type).toBe('stem');
      expect(part.tags).toEqual(['mtb', 'alloy']);
      expect(part.sku).toBe(entry.sku);
      expect(part.weightGrams).toBe(entry.weightGrams);
      expect(part.weightSource).toBe('claimed');
      expect(part.provenance?.originCountries).toEqual([]);
      expect(part.stem).toEqual({
        lengthMm: entry.lengthMm,
        angleDeg: 0,
        stackHeightMm: 39,
      });
      expect(part.interfaces).toEqual([
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'handlebar_clamp', spec: '35.0', params: { clampWidthMm: 55 } },
      ]);
      expect(part.specs).toContain('6061-T6 aluminum');
      expect(part.specs).toContain(`${entry.lengthMm}mm length`);
      expect(part.specs).toContain('55mm clamp width');
      expect(part.specs).toContain('39mm stack height');
      expect(part.sourceUrl).toBe('https://www.oneupcomponents.com/products/stem');
      expect(part.asOf).toBe('2027-01-01');
    }
  });

  it('accepts valid 35.0mm MTB cockpit pairings and a complete trail bike build', () => {
    for (const stem of [stem35, stem42, stem50]) {
      for (const bar of [loamBar35, rangeBar35, eraBar35, santaCruzBar35]) {
        const bundleResult = evaluateBundleCompatibility([stem, bar], undefined);
        expect(bundleResult.status).toBe('compatible');
        expect(bundleResult.mismatches).toEqual([]);
        expect(bundleResult.warnings).toEqual([]);
      }
    }

    const sb120Build = evaluateBuildCompatibility(
      [
        headsetIs41Is52,
        pike140Fork,
        stem42,
        eraBar35,
        getPart('openbikespec.org/part/oneup-components/dropper-post-v3-31-6-150mm'),
        getPart('openbikespec.org/part/oneup-components/dropper-post-remote-v3'),
        getPart('openbikespec.org/part/reserve/30-sl-carbon-29-boost-dt350-6-bolt-xd'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
        getPart('openbikespec.org/part/sram/db-mvn-slv-a1'),
        getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-6-bolt'),
        ...x0TransmissionParts,
      ],
      { frame: sb120Md, stockShock: sb120StockShock },
    );
    expect(sb120Build.status).toBe('compatible');
    expect(sb120Build.mismatches).toEqual([]);
    expect(sb120Build.warnings).toEqual([]);
    expect(sb120Build.unknownParts).toBe(0);
  });

  it('rejects 31.8mm handlebars, narrow max-clamp bars, and non-28.6mm threadless or quill steerers', () => {
    for (const bar318 of [zippXplrBar318, wildeCountryBar318]) {
      const barMismatch = evaluateBundleCompatibility([stem35, bar318], undefined);
      expect(barMismatch.status).toBe('mismatch');
      expect(barMismatch.mismatches.some((m) => m.comparison.role === 'handlebar_clamp')).toBe(
        true,
      );
    }

    const narrowMaxClampBar: CompatibilityPart = {
      name: 'Synthetic 35.0mm Handlebar (50mm Max Clamp Width)',
      type: 'handlebar',
      interfaces: [{ role: 'handlebar_clamp', spec: '35.0', params: { maxClampWidthMm: 50 } }],
    };
    const clampWidthMismatch = evaluateBundleCompatibility([stem50, narrowMaxClampBar], undefined);
    expect(clampWidthMismatch.status).toBe('mismatch');
    expect(
      clampWidthMismatch.mismatches.some((m) => m.comparison.role === 'handlebar_clamp'),
    ).toBe(true);

    // Canyon FK0154 uses a 1-1/4 in (31.8_threadless) steerer, rejecting 28.6_threadless OneUp Stem
    const oversizedSteererMismatch = evaluateBuildCompatibility([stem42], {
      frame: enduraceM,
      stockFork: fk0154Fork,
    });
    expect(oversizedSteererMismatch.status).toBe('mismatch');
    expect(
      oversizedSteererMismatch.mismatches.some((m) => m.comparison.role === 'steerer'),
    ).toBe(true);

    const quillFork: CompatibilityPart = {
      name: 'Synthetic 1-inch Quill Fork',
      type: 'fork',
      interfaces: [{ role: 'steerer', spec: '22.2_quill' }],
    };
    const quillMismatch = evaluateBuildCompatibility([stem35], {
      frame: sb120Md,
      stockFork: quillFork,
    });
    expect(quillMismatch.status).toBe('mismatch');
    expect(quillMismatch.mismatches.some((m) => m.comparison.role === 'steerer')).toBe(true);
  });
});
