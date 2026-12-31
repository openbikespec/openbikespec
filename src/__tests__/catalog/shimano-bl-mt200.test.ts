import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
} from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Shimano BL-MT200 hydraulic brake lever', () => {
  const blMt200 = getPart('openbikespec.org/part/shimano/bl-mt200');

  const sklarPbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
  const sklarPbjFork = getPart(sklarPbjLarge.stockForkId!);
  const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
  const stigmataFork = getPart(stigmataM.stockForkId!);

  const deoreM6100Parts = getBundleParts('openbikespec.org/bundle/shimano/deore-m6100-1x12-10-51t');
  const mtbCalipersPostMount = getPart('openbikespec.org/part/shimano/br-m8120');
  const flatMountFrontCaliper = getPart('openbikespec.org/part/shimano/br-rx410-f');
  const flatMountRearCaliper = getPart('openbikespec.org/part/shimano/br-rx410-r');
  const lvCaliper = getPart('openbikespec.org/part/shimano/br-m8220');
  const sramDb8Brake = getPart('openbikespec.org/part/sram/db-db8-a1');
  const shortPullCaliper = getPart('openbikespec.org/part/trp/spyre-post-mount');
  const longPullCaliper = getPart('openbikespec.org/part/paul-component/klamper-post-mount-long-pull');

  const flatBar222 = getPart('openbikespec.org/part/sklar/pbj-handlebar');
  const dropBar238 = getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm');

  it('publishes verified Shimano BL-MT200 metadata, null weight, and empty provenance', () => {
    expect(blMt200.id).toBe('openbikespec.org/part/shimano/bl-mt200');
    expect(blMt200.name).toBe('BL-MT200 Hydraulic Brake Lever (single side)');
    expect(blMt200.type).toBe('brake_lever');
    expect(blMt200.brand).toBe('Shimano');
    expect(blMt200.model).toBe('BL-MT200');
    expect(blMt200.sku).toBe('BL-MT200');
    expect(blMt200.tags).toEqual(['mtb', 'hydraulic', 'mineral-oil']);
    expect(blMt200.weightGrams).toBeNull();
    expect(blMt200.weightSource).toBeUndefined();
    expect(blMt200.provenance?.originCountries).toEqual([]);
    expect(blMt200.interfaces).toEqual([
      { role: 'brake_actuation', spec: 'hydraulic_mineral_shimano' },
      { role: 'control_clamp', spec: '22.2' },
    ]);
    expect(blMt200.sourceUrl).toBe('https://productinfo.shimano.com/en/product/BL-MT200');
    expect(blMt200.asOf).toBe('2026-12-31');
  });

  it('accepts valid post-mount and flat-mount builds using Shimano mineral-oil actuation and 22.2mm flat bars', () => {
    // 1. Complete rigid ATB/MTB build: Sklar PBJ Large + stock PBJ fork + Deore M6100 1x12 + BL-MT200 + BR-M8120
    const sklarBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sklar/sklar-headset'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        flatBar222,
        blMt200,
        mtbCalipersPostMount,
        ...deoreM6100Parts,
        getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-micro-spline'),
        getPart('openbikespec.org/part/shimano/sm-rt86-180mm'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm'),
      ],
      { frame: sklarPbjLarge, stockFork: sklarPbjFork },
    );
    expect(sklarBuild.status).toBe('compatible');
    expect(sklarBuild.mismatches).toEqual([]);
    expect(sklarBuild.warnings).toEqual([]);
    expect(sklarBuild.unknownParts).toBe(0);

    // 2. Flat-bar gravel build pairing BL-MT200 with flat-mount hydraulic_mineral_shimano calipers
    const flatBarGravelBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        flatBar222,
        blMt200,
        flatMountFrontCaliper,
        flatMountRearCaliper,
        getPart('openbikespec.org/part/shimano/rt-cl700-160mm'),
      ],
      { frame: stigmataM, stockFork: stigmataFork },
    );
    expect(flatBarGravelBuild.status).toBe('compatible');
    expect(flatBarGravelBuild.mismatches).toEqual([]);
    expect(flatBarGravelBuild.warnings).toEqual([]);
    expect(flatBarGravelBuild.unknownParts).toBe(0);
  });

  it('rejects brake_actuation and control_clamp mismatches against incompatible calipers and drop bars', () => {
    // Shimano low-viscosity mineral oil caliper (BR-M8220) mismatches standard Shimano mineral oil lever
    const lvMismatch = evaluateBundleCompatibility([blMt200, lvCaliper], undefined);
    expect(lvMismatch.status).toBe('mismatch');
    expect(lvMismatch.mismatches.some((m) => m.comparison.role === 'brake_actuation')).toBe(true);

    // SRAM mineral oil and mechanical cable calipers mismatch hydraulic_mineral_shimano
    for (const incompatibleBrake of [sramDb8Brake, shortPullCaliper, longPullCaliper]) {
      const res = evaluateBundleCompatibility([blMt200, incompatibleBrake], undefined);
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'brake_actuation')).toBe(true);
    }

    // 23.8mm drop handlebar mismatches 22.2mm BL-MT200 closed clamp band
    const dropBarMismatch = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        dropBar238,
        blMt200,
        flatMountFrontCaliper,
      ],
      { frame: stigmataM, stockFork: stigmataFork },
    );
    expect(dropBarMismatch.status).toBe('mismatch');
    expect(dropBarMismatch.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);
  });
});
