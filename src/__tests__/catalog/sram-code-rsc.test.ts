import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
} from '../../compatibility.js';
import { getBundleParts, getFrame, getPart } from './helpers.js';

describe('SRAM Code RSC hydraulic disc brake', () => {
  const codeRsc = getPart('openbikespec.org/part/sram/code-rsc-a1');

  const chameleonL = getFrame('openbikespec.org/frame/santa-cruz/chameleon/v8/l');
  const sklarPbjLarge = getFrame('openbikespec.org/frame/sklar/pbj/gen1/large');
  const sklarPbjFork = getPart(sklarPbjLarge.stockForkId!);
  const stigmataM = getFrame('openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m');
  const stigmataFork = getPart(stigmataM.stockForkId!);

  const pike130Fork = getPart('openbikespec.org/part/rockshox/fs-pike-ult-c2-29-130mm-44mm');
  const gxTransmissionParts = getBundleParts(
    'openbikespec.org/bundle/sram/gx-eagle-transmission-1x12-10-52t',
  );
  const deoreM6100Parts = getBundleParts('openbikespec.org/bundle/shimano/deore-m6100-1x12-10-51t');

  const hs2Rotor180Cl = getPart('openbikespec.org/part/sram/rt-hs-2-a1-180mm-centerlock');
  const centerlineRotor180 = getPart('openbikespec.org/part/sram/rt-cln-a2-180mm-6-bolt');
  const shimanoRotor180 = getPart('openbikespec.org/part/shimano/sm-rt86-180mm');
  const trpRotor203 = getPart('openbikespec.org/part/trp/rs01e-203mm-6-bolt');

  const shimanoLeverM6100 = getPart('openbikespec.org/part/shimano/bl-m6100');
  const dropBar238 = getPart('openbikespec.org/part/ritchey/wcs-venturemax-31-8mm-420mm');

  it('publishes verified SRAM Code RSC metadata, null weight, empty provenance, and brake dimensions', () => {
    expect(codeRsc.id).toBe('openbikespec.org/part/sram/code-rsc-a1');
    expect(codeRsc.name).toBe('SRAM Code RSC Hydraulic Disc Brake (single wheel)');
    expect(codeRsc.type).toBe('brake');
    expect(codeRsc.brand).toBe('SRAM');
    expect(codeRsc.model).toBe('Code RSC');
    expect(codeRsc.sku).toBe('DB-CODE-RSC-A1');
    expect(codeRsc.tags).toEqual(['mtb', 'enduro', 'downhill', 'hydraulic', '4-piston', 'dot']);
    expect(codeRsc.weightGrams).toBeNull();
    expect(codeRsc.weightSource).toBeUndefined();
    expect(codeRsc.provenance?.originCountries).toEqual([]);
    expect(codeRsc.interfaces).toEqual([
      { role: 'brake_mount', spec: 'post_mount' },
      { role: 'brake_actuation', spec: 'hydraulic_dot_sram' },
      { role: 'control_clamp', spec: '22.2' },
    ]);
    expect(codeRsc.brake).toEqual({
      pistons: 4,
      minRotorThicknessMm: 1.85,
      maxRotorThicknessMm: 2,
    });
    expect(codeRsc.sourceUrl).toBe('https://www.sram.com/en/service/models/db-code-rsc-a1');
    expect(codeRsc.asOf).toBe('2027-01-01');
  });

  it('accepts valid post-mount MTB builds with 22.2mm bars and 1.85-2.0mm SRAM rotors', () => {
    const chameleonBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/cane-creek/40-is41-is52-40'),
        pike130Fork,
        getPart('openbikespec.org/part/pnw-components/loam-stem-35mm-50mm'),
        getPart('openbikespec.org/part/santa-cruz/riser-carbon-bar-35mm-20mm'),
        getPart('openbikespec.org/part/pnw-components/loam-dropper-gen2-31-6-150mm'),
        getPart('openbikespec.org/part/pnw-components/loam-lever-gen2'),
        getPart('openbikespec.org/part/dt-swiss/xmc-1500-spline-30-29-boost-centerlock-xd'),
        getPart('openbikespec.org/part/maxxis/rekon-29x2-60-dual-exo-tr'),
        codeRsc,
        hs2Rotor180Cl,
        ...gxTransmissionParts,
      ],
      { frame: chameleonL },
    );
    expect(chameleonBuild.status).toBe('compatible');
    expect(chameleonBuild.mismatches).toEqual([]);
    expect(chameleonBuild.warnings).toEqual([]);
    expect(chameleonBuild.unknownParts).toBe(0);

    const sklarBuild = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/sklar/sklar-headset'),
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/sklar/pbj-handlebar'),
        codeRsc,
        centerlineRotor180,
        ...deoreM6100Parts,
        getPart('openbikespec.org/part/race-face/turbine-30-29-boost-6-bolt-micro-spline'),
        getPart('openbikespec.org/part/vittoria/mezcal-xc-trail-29x2-35'),
        getPart('openbikespec.org/part/bikeyoke/revive-3-0-31-6-185mm'),
      ],
      { frame: sklarPbjLarge, stockFork: sklarPbjFork },
    );
    expect(sklarBuild.status).toBe('compatible');
    expect(sklarBuild.mismatches).toEqual([]);
    expect(sklarBuild.warnings).toEqual([]);
    expect(sklarBuild.unknownParts).toBe(0);
  });

  it('rejects brake_mount, control_clamp, brake_actuation, and rotor thickness mismatches', () => {
    // Flat-mount gravel frame and fork mismatch post-mount Code RSC caliper
    const flatMountMismatch = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        getPart('openbikespec.org/part/sklar/pbj-handlebar'),
        codeRsc,
      ],
      { frame: stigmataM, stockFork: stigmataFork },
    );
    expect(flatMountMismatch.status).toBe('mismatch');
    expect(flatMountMismatch.mismatches.some((m) => m.comparison.role === 'brake_mount')).toBe(true);

    // 23.8mm drop bar mismatches 22.2mm Code RSC clamp
    const dropBarMismatch = evaluateBuildCompatibility(
      [
        getPart('openbikespec.org/part/zipp/service-course-stem-31-8mm-100mm'),
        dropBar238,
        codeRsc,
        centerlineRotor180,
      ],
      { frame: sklarPbjLarge, stockFork: sklarPbjFork },
    );
    expect(dropBarMismatch.status).toBe('mismatch');
    expect(dropBarMismatch.mismatches.some((m) => m.comparison.role === 'control_clamp')).toBe(true);

    // Shimano mineral-oil lever mismatches SRAM DOT actuation
    const actuationMismatch = evaluateBundleCompatibility([shimanoLeverM6100, codeRsc], undefined);
    expect(actuationMismatch.status).toBe('mismatch');
    expect(actuationMismatch.mismatches.some((m) => m.comparison.role === 'brake_actuation')).toBe(true);

    // 1.75mm Shimano rotor is below 1.85mm minimum rotor thickness
    const thinRotorMismatch = evaluateBundleCompatibility([codeRsc, shimanoRotor180], undefined);
    expect(thinRotorMismatch.status).toBe('mismatch');
    expect(thinRotorMismatch.mismatches.some((m) => m.comparison.role === 'brake_rotor')).toBe(true);

    // 2.3mm TRP rotor exceeds 2.0mm maximum rotor thickness
    const thickRotorMismatch = evaluateBundleCompatibility([codeRsc, trpRotor203], undefined);
    expect(thickRotorMismatch.status).toBe('mismatch');
    expect(thickRotorMismatch.mismatches.some((m) => m.comparison.role === 'brake_rotor')).toBe(true);
  });
});
