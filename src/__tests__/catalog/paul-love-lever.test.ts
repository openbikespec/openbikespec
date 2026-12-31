import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
} from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Paul Component Love Lever PartFamily', () => {
  const loveLeverCompact = getPart('openbikespec.org/part/paul-component/love-lever-compact');
  const loveLever25 = getPart('openbikespec.org/part/paul-component/love-lever-2-5');

  const sklarPbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
  const sklarPbjFork = getPart(sklarPbjLarge.stockForkId!);

  const slxM7100Parts = getBundleParts('openbikespec.org/bundle/shimano/slx-m7100-1x12-10-51t');
  const klamperLongPull = getPart('openbikespec.org/part/paul-component/klamper-post-mount-long-pull');
  const spykeLongPull = getPart('openbikespec.org/part/trp/spyke-post-mount');

  const klamperShortPull = getPart(
    'openbikespec.org/part/paul-component/klamper-post-mount-short-pull',
  );
  const klamperFlatShortPull = getPart(
    'openbikespec.org/part/paul-component/klamper-flat-mount-short-pull',
  );
  const spyreShortPull = getPart('openbikespec.org/part/trp/spyre-post-mount');
  const shimanoMineralCaliper = getPart('openbikespec.org/part/shimano/br-m8120');
  const sramMineralBrake = getPart('openbikespec.org/part/sram/db-db8-a1');

  const flatBar222 = getPart('openbikespec.org/part/sklar/pbj-handlebar');
  const mtbBar222 = getPart('openbikespec.org/part/chromag/osx-35-25mm-800mm');
  const dropBar238 = getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm');

  it('expands Compact and 2.5 variants with verified weights, interfaces, and US origin', () => {
    expect(loveLeverCompact.id).toBe('openbikespec.org/part/paul-component/love-lever-compact');
    expect(loveLeverCompact.name).toBe('Paul Component Love Lever Compact (Pair)');
    expect(loveLeverCompact.type).toBe('brake_lever');
    expect(loveLeverCompact.brand).toBe('Paul Component');
    expect(loveLeverCompact.model).toBe('Love Lever');
    expect(loveLeverCompact.sku).toBeUndefined();
    expect(loveLeverCompact.tags).toEqual(['bikepacking', 'mtb', 'bmx', 'mechanical', 'long-pull']);
    expect(loveLeverCompact.weightGrams).toBe(125);
    expect(loveLeverCompact.weightSource).toBe('claimed');
    expect(loveLeverCompact.provenance?.originCountries).toEqual(['US']);
    expect(loveLeverCompact.interfaces).toEqual([
      { role: 'brake_actuation', spec: 'cable_long_pull' },
      { role: 'control_clamp', spec: '22.2' },
    ]);
    expect(loveLeverCompact.sourceUrl).toBe(
      'https://www.paulcomp.com/shop/components/brake-levers/long-pull/love-lever/',
    );
    expect(loveLeverCompact.asOf).toBe('2026-12-31');

    expect(loveLever25.id).toBe('openbikespec.org/part/paul-component/love-lever-2-5');
    expect(loveLever25.name).toBe('Paul Component Love Lever 2.5 (Pair)');
    expect(loveLever25.type).toBe('brake_lever');
    expect(loveLever25.brand).toBe('Paul Component');
    expect(loveLever25.model).toBe('Love Lever');
    expect(loveLever25.sku).toBeUndefined();
    expect(loveLever25.weightGrams).toBe(137);
    expect(loveLever25.weightSource).toBe('claimed');
    expect(loveLever25.provenance?.originCountries).toEqual(['US']);
    expect(loveLever25.interfaces).toEqual([
      { role: 'brake_actuation', spec: 'cable_long_pull' },
      { role: 'control_clamp', spec: '22.2' },
    ]);
    expect(loveLever25.sourceUrl).toBe(
      'https://www.paulcomp.com/shop/components/brake-levers/long-pull/love-lever/',
    );
    expect(loveLever25.asOf).toBe('2026-12-31');
  });

  it('accepts valid long-pull mechanical builds on 22.2mm handlebars with Compact and 2.5 levers', () => {
    const klamperBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sklar/sklar-headset'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        flatBar222,
        loveLeverCompact,
        klamperLongPull,
        ...slxM7100Parts,
        getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-micro-spline'),
        getPart('openbikespec.org/part/shimano/sm-rt86-180mm'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm'),
      ],
      { frame: sklarPbjLarge, stockFork: sklarPbjFork },
    );
    expect(klamperBuild.status).toBe('compatible');
    expect(klamperBuild.mismatches).toEqual([]);
    expect(klamperBuild.warnings).toEqual([]);
    expect(klamperBuild.unknownParts).toBe(0);

    const spykeBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sklar/sklar-headset'),
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        mtbBar222,
        loveLever25,
        spykeLongPull,
        getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-micro-spline'),
        getPart('openbikespec.org/part/shimano/sm-rt86-180mm'),
      ],
      { frame: sklarPbjLarge, stockFork: sklarPbjFork },
    );
    expect(spykeBuild.status).toBe('compatible');
    expect(spykeBuild.mismatches).toEqual([]);
    expect(spykeBuild.warnings).toEqual([]);
    expect(spykeBuild.unknownParts).toBe(0);
  });

  it('rejects brake_actuation and control_clamp mismatches against short-pull or hydraulic calipers and 23.8mm drop bars', () => {
    for (const lever of [loveLeverCompact, loveLever25]) {
      for (const incompatibleCaliper of [
        klamperShortPull,
        klamperFlatShortPull,
        spyreShortPull,
        shimanoMineralCaliper,
        sramMineralBrake,
      ]) {
        const res = evaluateBundleCompatibility([lever, incompatibleCaliper], undefined);
        expect(res.status).toBe('mismatch');
        expect(res.mismatches.some((m) => m.comparison.role === 'brake_actuation')).toBe(true);
      }

      const dropBarMismatch = evaluateBuildCompatibility(
        [
          getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
          dropBar238,
          lever,
          klamperLongPull,
        ],
        { frame: sklarPbjLarge, stockFork: sklarPbjFork },
      );
      expect(dropBarMismatch.status).toBe('mismatch');
      expect(dropBarMismatch.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(
        true,
      );
    }
  });
});
