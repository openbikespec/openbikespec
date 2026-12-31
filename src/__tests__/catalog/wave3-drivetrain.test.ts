import { describe, expect, it } from 'vitest';
import { evaluateBundleCompatibility, type CompatibilityPart } from '../../compatibility.js';
import { getPart } from './helpers.js';

describe('Wave 3 drivetrain catalog and compatibility regressions', () => {
  const hg11RearHub: CompatibilityPart = {
    name: 'Synthetic HG-11 Rear Hub',
    type: 'hub',
    interfaces: [
      { role: 'axle', position: 'rear', spec: '12x142' },
      { role: 'rotor_mount', position: 'rear', spec: 'centerlock' },
      { role: 'spoke_holes', position: 'rear', spec: '28' },
      { role: 'freehub', spec: 'HG-11' },
    ],
  };

  it('accepts Shimano 105 2x11 builds with CS-HG700-11 (HG spacer) and CS-R7000 (clean)', () => {
    const stR7020L = getPart('openbikespec.org/part/shimano/st-r7020-l');
    const stR7020R = getPart('openbikespec.org/part/shimano/st-r7020-r');
    const fdR7000F = getPart('openbikespec.org/part/shimano/fd-r7000-f');
    const rdR7000Ss = getPart('openbikespec.org/part/shimano/rd-r7000-ss');
    const rdR7000Gs = getPart('openbikespec.org/part/shimano/rd-r7000-gs');
    const csHg700 = getPart('openbikespec.org/part/shimano/cs-hg700-11-11-34t');
    const csR7000_11_28 = getPart('openbikespec.org/part/shimano/cs-r7000-11-28t');
    const fcR7000_50_34 = getPart('openbikespec.org/part/shimano/fc-r7000-50-34t-170mm');
    const fcR7000_52_36 = getPart('openbikespec.org/part/shimano/fc-r7000-52-36t-170mm');
    const cnLg500 = getPart('openbikespec.org/part/shimano/cn-lg500');

    const hg700Build = evaluateBundleCompatibility(
      [hg11RearHub, stR7020L, stR7020R, fdR7000F, rdR7000Gs, csHg700, fcR7000_50_34, cnLg500],
      undefined,
    );
    expect(hg700Build.status).toBe('compatible');
    expect(hg700Build.mismatches).toEqual([]);
    expect(hg700Build.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);

    const r7000Build = evaluateBundleCompatibility(
      [hg11RearHub, stR7020L, stR7020R, fdR7000F, rdR7000Ss, csR7000_11_28, fcR7000_52_36, cnLg500],
      undefined,
    );
    expect(r7000Build.status).toBe('compatible');
    expect(r7000Build.mismatches).toEqual([]);
    expect(r7000Build.warnings).toEqual([]);
  });

  it('accepts Shimano GRX 2x10 builds and rejects 11-42T cassettes on RD-RX400', () => {
    const stRx400L = getPart('openbikespec.org/part/shimano/st-rx400-l');
    const stRx400R = getPart('openbikespec.org/part/shimano/st-rx400-r');
    const fdRx400F = getPart('openbikespec.org/part/shimano/fd-rx400-f');
    const rdRx400 = getPart('openbikespec.org/part/shimano/rd-rx400');
    const csHg500_11_34 = getPart('openbikespec.org/part/shimano/cs-hg500-10-11-34t');
    const csHg500_11_42 = getPart('openbikespec.org/part/shimano/cs-hg500-10-11-42t');
    const fcRx600 = getPart('openbikespec.org/part/shimano/fc-rx600-10-46-30t-170mm');
    const cnHg54 = getPart('openbikespec.org/part/shimano/cn-hg54');

    const okBuild = evaluateBundleCompatibility(
      [stRx400L, stRx400R, fdRx400F, rdRx400, csHg500_11_34, fcRx600, cnHg54],
      undefined,
    );
    expect(okBuild.status).toBe('compatible');
    expect(okBuild.mismatches).toEqual([]);
    expect(okBuild.warnings).toEqual([]);

    const oversizedCassette = evaluateBundleCompatibility([rdRx400, csHg500_11_42], undefined);
    expect(oversizedCassette.status).toBe('mismatch');
    expect(oversizedCassette.mismatches.map((m) => m.comparison.key)).toContain(
      'drivetrain::max_cog',
    );
  });

  it('accepts Shimano CUES 1x10 and 2x10 builds and warns when RD-U6000 pairs with 11-43T', () => {
    const slU6000_10r = getPart('openbikespec.org/part/shimano/sl-u6000-10r');
    const slU6000L = getPart('openbikespec.org/part/shimano/sl-u6000-l');
    const fdU6000D = getPart('openbikespec.org/part/shimano/fd-u6000-d');
    const rdU6000 = getPart('openbikespec.org/part/shimano/rd-u6000');
    const rdU6020_10 = getPart('openbikespec.org/part/shimano/rd-u6020-10');
    const csLg400_11_39 = getPart('openbikespec.org/part/shimano/cs-lg400-10-11-39t');
    const csLg400_11_43 = getPart('openbikespec.org/part/shimano/cs-lg400-10-11-43t');
    const csLg400_11_48 = getPart('openbikespec.org/part/shimano/cs-lg400-10-11-48t');
    const fcU6000_36_22 = getPart('openbikespec.org/part/shimano/fc-u6000-2-36-22t-170mm');
    const cnLg500 = getPart('openbikespec.org/part/shimano/cn-lg500');

    const cues1x10 = evaluateBundleCompatibility(
      [slU6000_10r, rdU6000, csLg400_11_48, cnLg500],
      undefined,
    );
    expect(cues1x10.status).toBe('compatible');
    expect(cues1x10.mismatches).toEqual([]);
    expect(cues1x10.warnings).toEqual([]);

    const cues1x10LowCog = evaluateBundleCompatibility(
      [slU6000_10r, rdU6000, csLg400_11_43, cnLg500],
      undefined,
    );
    expect(cues1x10LowCog.status).toBe('compatible');
    expect(cues1x10LowCog.mismatches).toEqual([]);
    expect(cues1x10LowCog.warnings.map((w) => w.code)).toEqual(['DRIVETRAIN_MIN_LOW_COG']);

    const cues2x10 = evaluateBundleCompatibility(
      [slU6000_10r, slU6000L, fdU6000D, rdU6020_10, csLg400_11_39, fcU6000_36_22, cnLg500],
      undefined,
    );
    expect(cues2x10.status).toBe('compatible');
    expect(cues2x10.mismatches).toEqual([]);
    expect(cues2x10.warnings).toEqual([]);
  });

  it('rejects cross-system indexing, chain, speed, and front actuation mix-ups', () => {
    const csHg500_10 = getPart('openbikespec.org/part/shimano/cs-hg500-10-11-34t');
    const csLg400_10 = getPart('openbikespec.org/part/shimano/cs-lg400-10-11-39t');
    const csR7000 = getPart('openbikespec.org/part/shimano/cs-r7000-11-28t');
    const cnHg54 = getPart('openbikespec.org/part/shimano/cn-hg54');
    const rdU6020_10 = getPart('openbikespec.org/part/shimano/rd-u6020-10');
    const rdU6000 = getPart('openbikespec.org/part/shimano/rd-u6000');
    const rdU8000 = getPart('openbikespec.org/part/shimano/rd-u8000');
    const slU6000_11r = getPart('openbikespec.org/part/shimano/sl-u6000-11r');
    const stRx400R = getPart('openbikespec.org/part/shimano/st-rx400-r');
    const slU6000L = getPart('openbikespec.org/part/shimano/sl-u6000-l');
    const fdR7000F = getPart('openbikespec.org/part/shimano/fd-r7000-f');

    for (const rd of [rdU6020_10, rdU6000]) {
      const hgOnCues = evaluateBundleCompatibility([csHg500_10, rd], undefined);
      expect(hgOnCues.status, rd.id).toBe('mismatch');
      const roles = hgOnCues.mismatches.map((m) => m.comparison.role);
      expect(roles, rd.id).toContain('cassette_indexing');
      expect(roles, rd.id).toContain('chain_profile');
    }

    const hgChainOnCues = evaluateBundleCompatibility([rdU6020_10, csLg400_10, cnHg54], undefined);
    expect(hgChainOnCues.status).toBe('mismatch');
    expect(hgChainOnCues.mismatches.map((m) => m.comparison.role)).toContain('chain_profile');

    for (const rd of [rdU8000, rdU6000]) {
      const roadOnLinkglide = evaluateBundleCompatibility([csR7000, rd], undefined);
      expect(roadOnLinkglide.status, rd.id).toBe('mismatch');
      expect(roadOnLinkglide.mismatches.map((m) => m.comparison.role), rd.id).toContain(
        'cassette_indexing',
      );
    }

    const shifter11OnCas10 = evaluateBundleCompatibility([slU6000_11r, csLg400_10], undefined);
    expect(shifter11OnCas10.status).toBe('mismatch');
    expect(shifter11OnCas10.mismatches.map((m) => m.comparison.key)).toContain(
      'drivetrain::speeds',
    );

    const grx10On105_11 = evaluateBundleCompatibility([stRx400R, csR7000], undefined);
    expect(grx10On105_11.status).toBe('mismatch');
    expect(grx10On105_11.mismatches.map((m) => m.comparison.key)).toContain('drivetrain::speeds');

    const cuesLeftOnRoadFd = evaluateBundleCompatibility([slU6000L, fdR7000F], undefined);
    expect(cuesLeftOnRoadFd.status).toBe('mismatch');
    expect(cuesLeftOnRoadFd.mismatches.map((m) => m.comparison.role)).toContain('shift_actuation');
  });

  it('backfills shifter.rearSpeeds only on indexed mechanical rear shifters', () => {
    const expected: Record<string, number> = {
      'openbikespec.org/part/microshift/sb-g7000-b': 10,
      'openbikespec.org/part/microshift/sl-m9605-r': 10,
      'openbikespec.org/part/shimano/sl-u6000-11r': 11,
      'openbikespec.org/part/shimano/sl-u8000-11r': 11,
      'openbikespec.org/part/shimano/sl-m6100-r': 12,
      'openbikespec.org/part/shimano/sl-m7100-r': 12,
      'openbikespec.org/part/shimano/sl-m8100-r': 12,
      'openbikespec.org/part/shimano/sl-m8200-r': 12,
      'openbikespec.org/part/shimano/sl-m9100-r': 12,
      'openbikespec.org/part/shimano/st-r7120-r': 12,
      'openbikespec.org/part/shimano/st-rx610-r': 12,
      'openbikespec.org/part/shimano/st-rx820-r': 12,
      'openbikespec.org/part/sram/sl-70-a1': 12,
      'openbikespec.org/part/sram/sl-90-a1': 12,
    };
    for (const [id, speeds] of Object.entries(expected)) {
      expect(getPart(id).shifter?.rearSpeeds, id).toBe(speeds);
    }

    for (const omittedId of [
      'openbikespec.org/part/shimano/st-r7120-l',
      'openbikespec.org/part/shimano/sl-u6000-l',
      'openbikespec.org/part/shimano/st-rx400-l',
      'openbikespec.org/part/shimano/st-r7020-l',
      'openbikespec.org/part/sram/ec-axs-pod-b1',
    ]) {
      expect(getPart(omittedId).shifter?.rearSpeeds, omittedId).toBeUndefined();
    }
  });

  it('allows multi-speed and road/MTB pairings sharing family-only hg cassette_indexing', () => {
    const rdG7005m = getPart('openbikespec.org/part/microshift/rd-g7005m');
    const cas9sHg: CompatibilityPart = {
      name: 'Synthetic 9s HG Cassette',
      type: 'cassette',
      cassette: { speeds: 9, minTeeth: 11, maxTeeth: 42 },
      interfaces: [
        { role: 'freehub', spec: 'HG' },
        { role: 'cassette_indexing', spec: 'hg' },
      ],
    };
    const g7005mOn9s = evaluateBundleCompatibility([rdG7005m, cas9sHg], undefined);
    expect(g7005mOn9s.status).toBe('compatible');
    expect(g7005mOn9s.mismatches).toEqual([]);

    const rdR7000Gs = getPart('openbikespec.org/part/shimano/rd-r7000-gs');
    const cas11sMtbHg: CompatibilityPart = {
      name: 'Synthetic 11s MTB HG Cassette',
      type: 'cassette',
      cassette: { speeds: 11, minTeeth: 11, maxTeeth: 34 },
      interfaces: [
        { role: 'freehub', spec: 'HG' },
        { role: 'chain_profile', spec: 'standard_11' },
        { role: 'cassette_indexing', spec: 'hg' },
      ],
    };
    const r7000OnMtbHg = evaluateBundleCompatibility([rdR7000Gs, cas11sMtbHg], undefined);
    expect(r7000OnMtbHg.status).toBe('compatible');
    expect(r7000OnMtbHg.mismatches).toEqual([]);
  });
});
