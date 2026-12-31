import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
} from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('Shimano SLX BL-M7100 hydraulic brake lever', () => {
  const blM7100 = getPart('openbikespec.org/part/shimano/bl-m7100');

  const sklarPbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
  const sklarPbjFork = getPart(sklarPbjLarge.stockForkId!);
  const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
  const stigmataFork = getPart(stigmataM.stockForkId!);

  const slxM7100Parts = getBundleParts('openbikespec.org/bundle/shimano/slx-m7100-1x12-10-51t');
  const mtbCalipersPostMount = getPart('openbikespec.org/part/shimano/br-m8120');
  const flatMountFrontCaliper = getPart('openbikespec.org/part/shimano/br-rx820-f');
  const flatMountRearCaliper = getPart('openbikespec.org/part/shimano/br-rx820-r');
  const lvCaliper = getPart('openbikespec.org/part/shimano/br-m8220');
  const sramDb8Brake = getPart('openbikespec.org/part/sram/db-db8-a1');
  const shortPullCaliper = getPart('openbikespec.org/part/trp/spyre-post-mount');
  const longPullCaliper = getPart('openbikespec.org/part/paul-component/klamper-post-mount-long-pull');

  const flatBar222 = getPart('openbikespec.org/part/sklar/pbj-handlebar');
  const dropBar238 = getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm');

  it('publishes verified Shimano SLX BL-M7100 metadata, claimed weight, and empty provenance', () => {
    expect(blM7100.id).toBe('openbikespec.org/part/shimano/bl-m7100');
    expect(blM7100.name).toBe('SLX BL-M7100 Hydraulic Brake Lever (single side)');
    expect(blM7100.type).toBe('brake_lever');
    expect(blM7100.brand).toBe('Shimano');
    expect(blM7100.model).toBe('SLX BL-M7100');
    expect(blM7100.sku).toBe('BL-M7100');
    expect(blM7100.tags).toEqual(['mtb', 'hydraulic', 'mineral-oil']);
    expect(blM7100.weightGrams).toBe(107);
    expect(blM7100.weightSource).toBe('claimed');
    expect(blM7100.provenance?.originCountries).toEqual([]);
    expect(blM7100.interfaces).toEqual([
      { role: 'brake_actuation', spec: 'hydraulic_mineral_shimano' },
      { role: 'control_clamp', spec: '22.2' },
    ]);
    expect(blM7100.sourceUrl).toBe('https://productinfo.shimano.com/en/product/BL-M7100');
    expect(blM7100.asOf).toBe('2026-12-31');
  });

  it('accepts valid post-mount and flat-mount builds using Shimano mineral-oil actuation and 22.2mm flat bars', () => {
    // 1. Complete rigid ATB/MTB build: Sklar PBJ Large + stock PBJ fork + SLX M7100 1x12 + BL-M7100 + BR-M8120
    const sklarBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sklar/sklar-headset'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        flatBar222,
        blM7100,
        mtbCalipersPostMount,
        ...slxM7100Parts,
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

    // 2. Flat-bar gravel build pairing BL-M7100 with flat-mount hydraulic_mineral_shimano calipers
    const flatBarGravelBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        flatBar222,
        blM7100,
        flatMountFrontCaliper,
        flatMountRearCaliper,
        getPart('openbikespec.org/part/shimano/rt-cl800-160mm'),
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
    const lvMismatch = evaluateBundleCompatibility([blM7100, lvCaliper], undefined);
    expect(lvMismatch.status).toBe('mismatch');
    expect(lvMismatch.mismatches.some((m) => m.comparison.role === 'brake_actuation')).toBe(true);

    // SRAM mineral oil and mechanical cable calipers mismatch hydraulic_mineral_shimano
    for (const incompatibleBrake of [sramDb8Brake, shortPullCaliper, longPullCaliper]) {
      const res = evaluateBundleCompatibility([blM7100, incompatibleBrake], undefined);
      expect(res.status).toBe('mismatch');
      expect(res.mismatches.some((m) => m.comparison.role === 'brake_actuation')).toBe(true);
    }

    // 23.8mm drop handlebar mismatches 22.2mm BL-M7100 open clamp band
    const dropBarMismatch = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        dropBar238,
        blM7100,
        flatMountFrontCaliper,
      ],
      { frame: stigmataM, stockFork: stigmataFork },
    );
    expect(dropBarMismatch.status).toBe('mismatch');
    expect(dropBarMismatch.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);
  });
});
