import { describe, expect, it } from 'vitest';
import {
  evaluateBuildCompatibility,
  evaluateBundleCompatibility,
  matchInterfaces,
  resolveBikeInterfaces,
} from '../compatibility.js';
import type { Interface } from '../types.js';
import { getInterfaceRoleDefinition, getShiftActuationType } from '../vocab.js';

describe('interface matching and bundle compatibility', () => {
  const frameInterfaces: Interface[] = [
    { role: 'axle', position: 'front', spec: '12x100' },
    { role: 'axle', position: 'rear', spec: '12x142' },
    { role: 'bottom_bracket', spec: 'BSA-68' },
    { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
    { role: 'headset', position: 'lower', spec: 'EC44/40' },
    { role: 'brake_mount', position: 'front', spec: 'flat_mount' },
    { role: 'brake_mount', position: 'rear', spec: 'flat_mount' },
  ];

  it('matches multi-value interfaces via exact canonical token intersection', () => {
    const dubBb: Interface[] = [
      { role: 'bottom_bracket', spec: 'BSA-68' },
      { role: 'bottom_bracket', spec: 'BSA-73' },
      { role: 'crank_spindle', spec: 'DUB-28.99' },
    ];
    expect(matchInterfaces(dubBb, frameInterfaces).status).toBe('compatible');

    const postMountCaliper: Interface[] = [
      { role: 'brake_mount', position: 'front', spec: 'post_mount' },
    ];
    expect(matchInterfaces(postMountCaliper, frameInterfaces).status).toBe('mismatch');

    const hyphenFlatMount: Interface[] = [
      { role: 'brake_mount', position: 'front', spec: 'flat-mount' },
    ];
    expect(matchInterfaces(hyphenFlatMount, frameInterfaces).status).toBe('mismatch');

    expect(matchInterfaces([{ role: 'headset', position: 'lower', spec: 'EC44/40' }], frameInterfaces).status).toBe(
      'compatible',
    );
    expect(matchInterfaces([{ role: 'headset', position: 'lower', spec: 'ZS56/40' }], frameInterfaces).status).toBe(
      'mismatch',
    );

    // Unpositioned caliper matches any frame position for the same role
    expect(matchInterfaces([{ role: 'brake_mount', spec: 'flat_mount' }], frameInterfaces).status).toBe(
      'compatible',
    );
    expect(matchInterfaces([{ role: 'brake_mount', spec: 'post_mount' }], frameInterfaces).status).toBe(
      'mismatch',
    );

    // Round 3 probe cases: unpositioned part matches if ANY position on the other side overlaps
    expect(matchInterfaces([{ role: 'axle', spec: '12x142' }], frameInterfaces).status).toBe('compatible');
    expect(matchInterfaces([{ role: 'axle', spec: '15x110' }], frameInterfaces).status).toBe('mismatch');
    expect(matchInterfaces(frameInterfaces, [{ role: 'axle', spec: '12x142' }]).status).toBe('compatible');
    expect(matchInterfaces(frameInterfaces, [{ role: 'axle', spec: '15x110' }]).status).toBe('mismatch');

    const mixedBrakeFrame: Interface[] = [
      { role: 'brake_mount', position: 'front', spec: 'flat_mount' },
      { role: 'brake_mount', position: 'rear', spec: 'post_mount' },
    ];
    expect(matchInterfaces([{ role: 'brake_mount', spec: 'flat_mount' }], mixedBrakeFrame).status).toBe(
      'compatible',
    );
    expect(matchInterfaces([{ role: 'brake_mount', spec: 'IS' }], mixedBrakeFrame).status).toBe('mismatch');
    expect(matchInterfaces(mixedBrakeFrame, [{ role: 'brake_mount', spec: 'post_mount' }]).status).toBe(
      'compatible',
    );

    expect(matchInterfaces([{ role: 'headset', spec: 'ZS44/28.6' }], frameInterfaces).status).toBe(
      'compatible',
    );
    expect(matchInterfaces([{ role: 'headset', spec: 'IS42/28.6' }], frameInterfaces).status).toBe(
      'mismatch',
    );
    expect(matchInterfaces(frameInterfaces, [{ role: 'headset', spec: 'EC44/40' }]).status).toBe(
      'compatible',
    );

    // Explicit front vs explicit rear never cross-matches
    expect(
      matchInterfaces(
        [{ role: 'brake_mount', position: 'front', spec: 'flat_mount' }],
        [{ role: 'brake_mount', position: 'rear', spec: 'post_mount' }],
      ).status,
    ).toBe('unknown');
  });

  it('distinguishes compatible, no_known_conflicts, mismatch, and unknown for bundles', () => {
    const allMatch = evaluateBundleCompatibility(
      [
        { name: 'Front Caliper', interfaces: [{ role: 'brake_mount', position: 'front', spec: 'flat_mount' }] },
        { name: 'BB', interfaces: [{ role: 'bottom_bracket', spec: 'BSA-68' }] },
      ],
      frameInterfaces,
    );
    expect(allMatch.status).toBe('compatible');

    const partial = evaluateBundleCompatibility(
      [
        { name: 'Front Caliper', interfaces: [{ role: 'brake_mount', position: 'front', spec: 'flat_mount' }] },
        { name: 'Chain', interfaces: [] },
      ],
      frameInterfaces,
    );
    expect(partial.status).toBe('no_known_conflicts');
    expect(partial.checkedParts).toBe(1);
    expect(partial.unknownParts).toBe(1);

    const conflict = evaluateBundleCompatibility(
      [
        { name: 'Front Caliper', interfaces: [{ role: 'brake_mount', position: 'front', spec: 'post_mount' }] },
      ],
      frameInterfaces,
    );
    expect(conflict.status).toBe('mismatch');

    const unknown = evaluateBundleCompatibility([{ name: 'Chain', interfaces: [] }], frameInterfaces);
    expect(unknown.status).toBe('unknown');
  });

  it('matches crown_race against SHIS lower headset cups in both directions and avoids duplicate checks', () => {
    const surlyFrame: Interface[] = [
      { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
      { role: 'headset', position: 'lower', spec: 'EC44/30' },
      { role: 'headset', position: 'lower', spec: 'EC44/40' },
    ];
    const straightFork: Interface[] = [{ role: 'crown_race', spec: '30' }];
    const taperedFork: Interface[] = [{ role: 'crown_race', spec: '40' }];
    const straightOnlyFrame: Interface[] = [{ role: 'headset', position: 'lower', spec: 'EC34/30' }];

    expect(matchInterfaces(straightFork, surlyFrame).status).toBe('compatible');
    expect(matchInterfaces(surlyFrame, straightFork).status).toBe('compatible');
    expect(matchInterfaces(taperedFork, straightOnlyFrame).status).toBe('mismatch');
    expect(matchInterfaces(straightOnlyFrame, taperedFork).status).toBe('mismatch');

    const twoFrames = matchInterfaces(
      [{ role: 'headset', position: 'lower', spec: 'EC44/30' }],
      [{ role: 'headset', position: 'lower', spec: 'EC44/40' }],
    );
    expect(twoFrames.status).toBe('mismatch');
    expect(twoFrames.mismatched.map((m) => m.key)).toEqual(['headset::lower']);
  });

  it('resolves combined frame and fork interfaces for bundle compatibility checks', () => {
    const bareFrame = {
      interfaces: [
        { role: 'bottom_bracket', spec: 'BSA-68' },
        { role: 'brake_mount', position: 'rear' as const, spec: 'flat_mount' },
      ],
    };
    const stockFork = {
      interfaces: [
        { role: 'brake_mount', position: 'front' as const, spec: 'flat_mount' },
        { role: 'crown_race', spec: '30' },
      ],
    };
    const combined = resolveBikeInterfaces(bareFrame, stockFork);
    const result = evaluateBundleCompatibility(
      [
        { name: 'Front Caliper', interfaces: [{ role: 'brake_mount', position: 'front', spec: 'flat_mount' }] },
        { name: 'Rear Caliper', interfaces: [{ role: 'brake_mount', position: 'rear', spec: 'flat_mount' }] },
        { name: 'BB', interfaces: [{ role: 'bottom_bracket', spec: 'BSA-68' }] },
      ],
      combined,
    );
    expect(result.status).toBe('compatible');
    expect(result.checkedParts).toBe(3);
    expect(result.unknownParts).toBe(0);
  });

  it('evaluates replacement forks against the bare frame and supersedes stockFork for other bundle parts', () => {
    const surlyFrame = {
      interfaces: [
        { role: 'bottom_bracket', spec: 'BSA-68' },
        { role: 'headset', position: 'upper' as const, spec: 'ZS44/28.6' },
        { role: 'headset', position: 'lower' as const, spec: 'EC44/30' },
        { role: 'headset', position: 'lower' as const, spec: 'EC44/40' },
        { role: 'brake_mount', position: 'rear' as const, spec: 'flat_mount' },
      ],
    };
    const stockStraightFork = {
      interfaces: [
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'crown_race', spec: '30' },
        { role: 'brake_mount', position: 'front' as const, spec: 'flat_mount' },
      ],
    };
    const taperedAftermarketFork = {
      name: 'Aftermarket Tapered Fork',
      type: 'fork',
      interfaces: [
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'crown_race', spec: '40' },
        { role: 'brake_mount', position: 'front' as const, spec: 'post_mount' },
      ],
    };

    // Standalone replacement fork checks against bare frame only (compatible with EC44/40).
    const forkSwapOnly = evaluateBundleCompatibility([taperedAftermarketFork], {
      frame: surlyFrame,
      stockFork: stockStraightFork,
    });
    expect(forkSwapOnly.status).toBe('compatible');
    expect(forkSwapOnly.checkedParts).toBe(1);

    // Bundled post-mount front caliper checks against the replacement fork, not stockFork.
    const forkAndPostCaliper = evaluateBundleCompatibility(
      [
        taperedAftermarketFork,
        {
          name: 'Front Post Mount Caliper',
          type: 'brake_caliper',
          interfaces: [{ role: 'brake_mount', position: 'front', spec: 'post_mount' }],
        },
      ],
      { frame: surlyFrame, stockFork: stockStraightFork },
    );
    expect(forkAndPostCaliper.status).toBe('compatible');
    expect(forkAndPostCaliper.checkedParts).toBe(2);

    // Bundled flat-mount front caliper conflicts with the replacement fork.
    const forkAndFlatCaliper = evaluateBundleCompatibility(
      [
        taperedAftermarketFork,
        {
          name: 'Front Flat Mount Caliper',
          type: 'brake_caliper',
          interfaces: [{ role: 'brake_mount', position: 'front', spec: 'flat_mount' }],
        },
      ],
      { frame: surlyFrame, stockFork: stockStraightFork },
    );
    expect(forkAndFlatCaliper.status).toBe('mismatch');

    // Tapered replacement fork still fails against a straight-only EC34/30 frame.
    const straightOnlyFrame = {
      interfaces: [{ role: 'headset', position: 'lower' as const, spec: 'EC34/30' }],
    };
    const badSwap = evaluateBundleCompatibility([taperedAftermarketFork], {
      frame: straightOnlyFrame,
      stockFork: stockStraightFork,
    });
    expect(badSwap.status).toBe('mismatch');

    // Bundle without a fork checks front caliper against stockFork and rear/BB against frame.
    const groupsetResult = evaluateBundleCompatibility(
      [
        {
          name: 'Front Caliper',
          type: 'brake_caliper',
          interfaces: [{ role: 'brake_mount', position: 'front', spec: 'flat_mount' }],
        },
        {
          name: 'Rear Caliper',
          type: 'brake_caliper',
          interfaces: [{ role: 'brake_mount', position: 'rear', spec: 'flat_mount' }],
        },
        {
          name: 'BB',
          type: 'bottom_bracket',
          interfaces: [{ role: 'bottom_bracket', spec: 'BSA-68' }],
        },
      ],
      { frame: surlyFrame, stockFork: stockStraightFork },
    );
    expect(groupsetResult.status).toBe('compatible');
    expect(groupsetResult.checkedParts).toBe(3);
  });

  it('catches non-UDH derailleur_hanger mismatches and accepts standard hangers on UDH frames', () => {
    const nonUdhFrame = [{ role: 'derailleur_hanger', spec: 'standard' }];
    const udhOnlyFrame = [{ role: 'derailleur_hanger', spec: 'UDH' }];
    const tTypeRd = {
      name: 'SRAM GX Eagle Transmission RD',
      type: 'rear_derailleur',
      interfaces: [{ role: 'derailleur_hanger', spec: 'UDH' }],
    };
    const standardRd = {
      name: 'Shimano Deore XT RD-M8100',
      type: 'rear_derailleur',
      interfaces: [{ role: 'derailleur_hanger', spec: 'standard' }],
    };

    // Layer 3 treats UDH-only frames as accepting both UDH Full Mount and standard RDs.
    expect(evaluateBuildCompatibility([tTypeRd], { frame: { interfaces: udhOnlyFrame } }).status).toBe(
      'compatible',
    );
    expect(
      evaluateBuildCompatibility([standardRd], { frame: { interfaces: udhOnlyFrame } }).status,
    ).toBe('compatible');
    expect(evaluateBuildCompatibility([tTypeRd], udhOnlyFrame).status).toBe('compatible');
    expect(evaluateBuildCompatibility([standardRd], udhOnlyFrame).status).toBe('compatible');
    expect(evaluateBuildCompatibility([tTypeRd], { frame: { interfaces: nonUdhFrame } }).status).toBe(
      'mismatch',
    );
    expect(
      evaluateBuildCompatibility([standardRd], { frame: { interfaces: nonUdhFrame } }).status,
    ).toBe('compatible');

    // Low-level matchInterfaces remains symmetric exact-token matching.
    expect(matchInterfaces(tTypeRd.interfaces, nonUdhFrame).status).toBe('mismatch');
    expect(matchInterfaces(tTypeRd.interfaces, udhOnlyFrame).status).toBe('compatible');
    expect(matchInterfaces(standardRd.interfaces, nonUdhFrame).status).toBe('compatible');
    expect(matchInterfaces(standardRd.interfaces, udhOnlyFrame).status).toBe('mismatch');
  });

  it('enforces part-to-part brake_actuation, shift_actuation, and chain_profile mating rules', () => {
    const mismatchedBrakes = evaluateBuildCompatibility(
      [
        {
          name: 'BL-M8100',
          type: 'brake_lever',
          interfaces: [{ role: 'brake_actuation', spec: 'hydraulic_mineral_shimano' }],
        },
        {
          name: 'BR-M8220',
          type: 'brake_caliper',
          interfaces: [{ role: 'brake_actuation', spec: 'hydraulic_mineral_shimano_lv' }],
        },
      ],
      frameInterfaces,
    );
    expect(mismatchedBrakes.status).toBe('mismatch');
    expect(mismatchedBrakes.mismatches[0].peerPartName).toBe('BR-M8220');

    const dotVsMineral = evaluateBuildCompatibility(
      [
        {
          name: 'Rival AXS Lever',
          type: 'shift_brake_lever',
          interfaces: [{ role: 'brake_actuation', spec: 'hydraulic_dot_sram' }],
        },
        {
          name: 'DB8 Brake',
          type: 'brake',
          interfaces: [{ role: 'brake_actuation', spec: 'hydraulic_mineral_sram' }],
        },
      ],
      frameInterfaces,
    );
    expect(dotVsMineral.status).toBe('mismatch');

    const mismatchedShift = evaluateBuildCompatibility(
      [
        {
          name: 'SL-M8100-R',
          type: 'shifter',
          interfaces: [{ role: 'shift_actuation', spec: 'shimano_mtb_12_mech' }],
        },
        {
          name: 'RD-RX822-GS',
          type: 'rear_derailleur',
          interfaces: [{ role: 'shift_actuation', spec: 'shimano_road_12_mech' }],
        },
      ],
      frameInterfaces,
    );
    expect(mismatchedShift.status).toBe('mismatch');

    const axsMullet = evaluateBuildCompatibility(
      [
        {
          name: 'Rival AXS Lever',
          type: 'shift_brake_lever',
          interfaces: [{ role: 'shift_actuation', spec: 'sram_axs' }],
        },
        {
          name: 'GX Eagle AXS RD',
          type: 'rear_derailleur',
          interfaces: [{ role: 'shift_actuation', spec: 'sram_axs' }],
        },
      ],
      frameInterfaces,
    );
    expect(axsMullet.status).toBe('compatible');
    expect(axsMullet.checkedParts).toBe(2);

    const tTypeChainVsEagleCassette = evaluateBuildCompatibility(
      [
        {
          name: 'GX T-Type Chain',
          type: 'chain',
          interfaces: [{ role: 'chain_profile', spec: 'sram_t_type_12' }],
        },
        {
          name: 'XG-1275 Eagle Cassette',
          type: 'cassette',
          interfaces: [{ role: 'chain_profile', spec: 'sram_eagle_12' }],
        },
      ],
      frameInterfaces,
    );
    expect(tTypeChainVsEagleCassette.status).toBe('mismatch');

    const flattopVsHgPlus = evaluateBuildCompatibility(
      [
        {
          name: 'Rival Flattop Chain',
          type: 'chain',
          interfaces: [{ role: 'chain_profile', spec: 'sram_flattop_road' }],
        },
        {
          name: 'XT Cassette',
          type: 'cassette',
          interfaces: [{ role: 'chain_profile', spec: 'shimano_hg_plus_12' }],
        },
      ],
      frameInterfaces,
    );
    expect(flattopVsHgPlus.status).toBe('mismatch');

    // Mullet front/rear tires must not falsely mismatch each other on wheel_bsd.
    const mulletTires = evaluateBuildCompatibility(
      [
        {
          name: 'Front 29er Tire',
          type: 'tire',
          tire: { bsdMm: 622, widthMm: 60 },
          interfaces: [{ role: 'wheel_bsd', position: 'front', spec: '622' }],
        },
        {
          name: 'Rear 27.5 Tire',
          type: 'tire',
          tire: { bsdMm: 584, widthMm: 61 },
          interfaces: [{ role: 'wheel_bsd', position: 'rear', spec: '584' }],
        },
      ],
      {
        frame: { clearances: [{ bsdMm: 584, position: 'rear', maxTireWidthMm: 66 }] },
        stockFork: { clearances: [{ bsdMm: 622, position: 'front', maxTireWidthMm: 66 }] },
      },
    );
    expect(mulletTires.status).toBe('compatible');
    expect(mulletTires.mismatches).toEqual([]);
  });

  it('brand-isolates hydraulic DOT brake actuation between SRAM, Hope, and Hayes', () => {
    const sramVsHope = evaluateBuildCompatibility(
      [
        {
          name: 'Rival AXS Lever',
          type: 'shift_brake_lever',
          interfaces: [{ role: 'brake_actuation', spec: 'hydraulic_dot_sram' }],
        },
        {
          name: 'Tech 4 E4 Brake',
          type: 'brake',
          interfaces: [{ role: 'brake_actuation', spec: 'hydraulic_dot_hope' }],
        },
      ],
      frameInterfaces,
    );
    expect(sramVsHope.status).toBe('mismatch');
    expect(sramVsHope.mismatches[0].peerPartName).toBe('Tech 4 E4 Brake');

    const sramVsHayes = evaluateBuildCompatibility(
      [
        {
          name: 'Rival AXS Lever',
          type: 'shift_brake_lever',
          interfaces: [{ role: 'brake_actuation', spec: 'hydraulic_dot_sram' }],
        },
        {
          name: 'Dominion A4 Brake',
          type: 'brake',
          interfaces: [{ role: 'brake_actuation', spec: 'hydraulic_dot_hayes' }],
        },
      ],
      frameInterfaces,
    );
    expect(sramVsHayes.status).toBe('mismatch');
    expect(sramVsHayes.mismatches[0].peerPartName).toBe('Dominion A4 Brake');
  });

  it('checks Interface.params bounds for handlebar_clamp and axle thread pitch', () => {
    const narrowBar = [{ role: 'handlebar_clamp', spec: '35.0', params: { maxClampWidthMm: 55 } }];
    const wideBar = [{ role: 'handlebar_clamp', spec: '35.0', params: { maxClampWidthMm: 70 } }];
    const stem = [{ role: 'handlebar_clamp', spec: '35.0', params: { clampWidthMm: 58 } }];

    expect(matchInterfaces(stem, wideBar).status).toBe('compatible');
    const clampMismatch = matchInterfaces(stem, narrowBar);
    expect(clampMismatch.status).toBe('mismatch');
    expect(clampMismatch.mismatched[0].reason).toContain('exceeds');

    const frameAxle = [
      { role: 'axle', position: 'rear' as const, spec: '12x148', params: { threadPitchMm: 1 } },
    ];
    const hubNoPitch = [{ role: 'axle', position: 'rear' as const, spec: '12x148' }];
    const wrongPitch = [
      { role: 'axle', position: 'rear' as const, spec: '12x148', params: { threadPitchMm: 1.5 } },
    ];
    expect(matchInterfaces(hubNoPitch, frameAxle).status).toBe('compatible');
    expect(matchInterfaces(wrongPitch, frameAxle).status).toBe('mismatch');
  });

  it('checks rotor diameter limits, tire clearances, and seatpost insertion and routing', () => {
    const rotorTooBig = evaluateBuildCompatibility(
      [
        {
          name: '180mm Rotor',
          type: 'rotor',
          rotor: { diameterMm: 180 },
          interfaces: [{ role: 'rotor_mount', spec: 'centerlock' }],
        },
      ],
      {
        frame: {
          interfaces: [
            { role: 'brake_mount', position: 'rear', spec: 'flat_mount', params: { nativeRotorMm: 140, maxRotorMm: 160 } },
          ],
        },
        stockFork: {
          interfaces: [
            { role: 'brake_mount', position: 'front', spec: 'flat_mount', params: { nativeRotorMm: 140, maxRotorMm: 160 } },
          ],
        },
      },
    );
    expect(rotorTooBig.status).toBe('mismatch');
    expect(rotorTooBig.mismatches[0].comparison.key).toBe('brake_mount::rotor_limit');

    const rotorTooSmall = evaluateBuildCompatibility(
      [
        {
          name: '160mm Rotor',
          type: 'rotor',
          rotor: { diameterMm: 160 },
          interfaces: [{ role: 'rotor_mount', spec: 'centerlock' }],
        },
      ],
      {
        frame: {
          interfaces: [
            { role: 'brake_mount', position: 'rear', spec: 'post_mount', params: { nativeRotorMm: 180 } },
          ],
        },
      },
    );
    expect(rotorTooSmall.status).toBe('mismatch');

    const rotorFrontOnlyOk = evaluateBuildCompatibility(
      [
        {
          name: '180mm Rotor',
          type: 'rotor',
          rotor: { diameterMm: 180 },
          interfaces: [{ role: 'rotor_mount', spec: '6-bolt' }],
        },
      ],
      {
        frame: {
          interfaces: [
            { role: 'brake_mount', position: 'rear', spec: 'flat_mount', params: { nativeRotorMm: 140, maxRotorMm: 160 } },
          ],
        },
        stockFork: {
          interfaces: [
            { role: 'brake_mount', position: 'front', spec: 'post_mount', params: { nativeRotorMm: 180, maxRotorMm: 200 } },
          ],
        },
      },
    );
    expect(rotorFrontOnlyOk.status).toBe('compatible');
    expect(rotorFrontOnlyOk.warnings.map((w) => w.code)).toEqual(['ROTOR_POSITION_LIMIT']);

    const tireTooWide = evaluateBuildCompatibility(
      [
        {
          name: 'Rekon 29x2.6',
          type: 'tire',
          tire: { bsdMm: 622, widthMm: 66 },
          interfaces: [{ role: 'wheel_bsd', spec: '622' }],
        },
      ],
      {
        frame: { clearances: [{ bsdMm: 622, position: 'rear', maxTireWidthMm: 42 }] },
      },
    );
    expect(tireTooWide.status).toBe('mismatch');
    expect(tireTooWide.mismatches[0].comparison.key).toBe('tire_clearance');

    const dropperTarget = {
      frame: {
        interfaces: [
          {
            role: 'seatpost',
            spec: '31.6',
            params: { maxInsertionMm: 260, dropperRouting: 'internal' },
          },
        ],
      },
    };

    const slamWarning = evaluateBuildCompatibility(
      [
        {
          name: 'Loam Dropper 175',
          type: 'seatpost',
          seatpost: { minInsertionMm: 120, fullInsertionMm: 279, dropperRouting: 'internal' },
          interfaces: [{ role: 'seatpost', spec: '31.6' }],
        },
      ],
      dropperTarget,
    );
    expect(slamWarning.status).toBe('compatible');
    expect(slamWarning.warnings.map((w) => w.code)).toEqual(['SEATPOST_FULL_INSERTION']);

    const minInsertMismatch = evaluateBuildCompatibility(
      [
        {
          name: 'Too Deep Dropper',
          type: 'seatpost',
          seatpost: { minInsertionMm: 280, fullInsertionMm: 320, dropperRouting: 'internal' },
          interfaces: [{ role: 'seatpost', spec: '31.6' }],
        },
      ],
      dropperTarget,
    );
    expect(minInsertMismatch.status).toBe('mismatch');
    expect(minInsertMismatch.mismatches.some((m) => m.comparison.key === 'seatpost::insertion')).toBe(true);

    const externalOnInternal = evaluateBuildCompatibility(
      [
        {
          name: 'External Dropper',
          type: 'seatpost',
          seatpost: { dropperRouting: 'external' },
          interfaces: [{ role: 'seatpost', spec: '31.6' }],
        },
      ],
      dropperTarget,
    );
    expect(externalOnInternal.status).toBe('compatible');
    expect(externalOnInternal.mismatches).toEqual([]);
    expect(externalOnInternal.warnings.map((w) => w.code)).toEqual([
      'DROPPER_EXTERNAL_ON_INTERNAL',
    ]);

    const internalOnExternal = evaluateBuildCompatibility(
      [
        {
          name: 'Internal Dropper',
          type: 'seatpost',
          seatpost: { dropperRouting: 'internal' },
          interfaces: [{ role: 'seatpost', spec: '31.6' }],
        },
      ],
      {
        frame: {
          interfaces: [
            {
              role: 'seatpost',
              spec: '31.6',
              params: { dropperRouting: 'external' },
            },
          ],
        },
      },
    );
    expect(internalOnExternal.status).toBe('mismatch');
    expect(internalOnExternal.mismatches.some((m) => m.comparison.key === 'seatpost::routing')).toBe(
      true,
    );

    const wirelessDropper = evaluateBuildCompatibility(
      [
        {
          name: 'Wireless Dropper',
          type: 'seatpost',
          seatpost: { dropperRouting: 'wireless' },
          interfaces: [{ role: 'seatpost', spec: '31.6' }],
        },
      ],
      dropperTarget,
    );
    expect(wirelessDropper.status).toBe('compatible');
    expect(wirelessDropper.warnings).toEqual([]);

    const externalOnFlatInternalTarget = evaluateBuildCompatibility(
      [
        {
          name: 'External Dropper',
          type: 'seatpost',
          seatpost: { dropperRouting: 'external' },
          interfaces: [{ role: 'seatpost', spec: '31.6' }],
        },
      ],
      [{ role: 'seatpost', spec: '31.6', params: { maxInsertionMm: 260, dropperRouting: 'internal' } }],
    );
    expect(externalOnFlatInternalTarget.status).toBe('compatible');
    expect(externalOnFlatInternalTarget.mismatches).toEqual([]);
    expect(externalOnFlatInternalTarget.warnings.map((w) => w.code)).toEqual([
      'DROPPER_EXTERNAL_ON_INTERNAL',
    ]);

    const frameMinTarget = {
      frame: {
        interfaces: [
          { role: 'seatpost', spec: '31.6', params: { minInsertionMm: 100 } },
        ],
      },
    };
    const postBelowFrameMin = evaluateBuildCompatibility(
      [
        {
          name: 'Short Min Insertion Post',
          type: 'seatpost',
          seatpost: { minInsertionMm: 80, lengthMm: 350 },
          interfaces: [{ role: 'seatpost', spec: '31.6' }],
        },
      ],
      frameMinTarget,
    );
    expect(postBelowFrameMin.status).toBe('compatible');
    expect(postBelowFrameMin.mismatches).toEqual([]);
    expect(postBelowFrameMin.warnings.map((w) => w.code)).toEqual([
      'FRAME_MIN_SEATPOST_INSERTION',
    ]);

    const postAtFrameMin = evaluateBuildCompatibility(
      [
        {
          name: 'Exact Min Insertion Post',
          type: 'seatpost',
          seatpost: { minInsertionMm: 100, lengthMm: 350 },
          interfaces: [{ role: 'seatpost', spec: '31.6' }],
        },
      ],
      frameMinTarget,
    );
    expect(postAtFrameMin.status).toBe('compatible');
    expect(postAtFrameMin.mismatches).toEqual([]);
    expect(postAtFrameMin.warnings).toEqual([]);

    const deepFrameMinTarget = {
      frame: {
        interfaces: [
          { role: 'seatpost', spec: '31.6', params: { minInsertionMm: 120 } },
        ],
      },
    };
    const shortFullInsertionPost = evaluateBuildCompatibility(
      [
        {
          name: 'Short Full Insertion Post',
          type: 'seatpost',
          seatpost: { fullInsertionMm: 110, lengthMm: 300 },
          interfaces: [{ role: 'seatpost', spec: '31.6' }],
        },
      ],
      deepFrameMinTarget,
    );
    expect(shortFullInsertionPost.status).toBe('mismatch');
    expect(shortFullInsertionPost.mismatches.map((m) => m.comparison.key)).toEqual([
      'seatpost::frame_min_insertion',
    ]);

    // Rigid lengthMm includes clamp head (~30-50mm), so do not treat it as insertable length
    const shortLengthPost = evaluateBuildCompatibility(
      [
        {
          name: 'Short Total Length Post',
          type: 'seatpost',
          seatpost: { lengthMm: 110 },
          interfaces: [{ role: 'seatpost', spec: '31.6' }],
        },
      ],
      deepFrameMinTarget,
    );
    expect(shortLengthPost.status).toBe('compatible');
    expect(shortLengthPost.mismatches).toEqual([]);
  });

  it('enforces RD speeds/capacity, FD rules, control_clamp, rim-tire, rotor thickness, shell width, and XDR spacers', () => {
    const rdVsCas = evaluateBundleCompatibility(
      [
        {
          name: '12s RD',
          type: 'rear_derailleur',
          rearDerailleur: { supportedSpeeds: [12], maxCogTeeth: 44, minCogTeeth: 10 },
        },
        {
          name: '13s Cassette',
          type: 'cassette',
          cassette: { speeds: 13, minTeeth: 10, maxTeeth: 46 },
        },
      ],
      undefined,
    );
    expect(rdVsCas.status).toBe('mismatch');
    expect(rdVsCas.mismatches.map((m) => m.comparison.key)).toEqual([
      'drivetrain::speeds',
      'drivetrain::max_cog',
    ]);

    const wrapExceeded = evaluateBundleCompatibility(
      [
        {
          name: 'Short RD',
          type: 'rear_derailleur',
          rearDerailleur: {
            supportedSpeeds: [12],
            maxCogTeeth: 40,
            minCogTeeth: 11,
            totalCapacityTeeth: 38,
          },
        },
        {
          name: 'Wide Cassette',
          type: 'cassette',
          cassette: { speeds: 12, minTeeth: 11, maxTeeth: 36 },
        },
        {
          name: '2x Crank',
          type: 'crankset',
          crankset: { chainrings: [50, 34] },
        },
      ],
      undefined,
    );
    expect(wrapExceeded.status).toBe('mismatch');
    expect(wrapExceeded.mismatches.some((m) => m.comparison.key === 'drivetrain::wrap_capacity')).toBe(
      true,
    );

    const fdChecks = evaluateBundleCompatibility(
      [
        {
          name: 'GRX FD',
          type: 'front_derailleur',
          frontDerailleur: {
            supportedSpeeds: [12],
            maxChainringTeeth: 48,
            minTopChainringTeeth: 46,
            maxCapacityTeeth: 17,
            chainlineMm: 47,
          },
        },
        {
          name: 'Road 1x Crank',
          type: 'crankset',
          crankset: { chainrings: [40], chainlineMm: 44.5 },
        },
      ],
      undefined,
    );
    expect(fdChecks.status).toBe('mismatch');
    expect(fdChecks.mismatches.map((m) => m.comparison.key)).toEqual([
      'front_derailleur::chainrings',
    ]);
    expect(fdChecks.warnings.map((w) => w.code)).toEqual(['FRONT_DERAILLEUR_CHAINLINE']);

    const fdChainlineOnly = evaluateBundleCompatibility(
      [
        {
          name: 'GRX FD',
          type: 'front_derailleur',
          frontDerailleur: {
            supportedSpeeds: [12],
            maxChainringTeeth: 48,
            minTopChainringTeeth: 46,
            maxCapacityTeeth: 17,
            chainlineMm: 47,
          },
        },
        {
          name: 'Road 2x Crank',
          type: 'crankset',
          crankset: { chainrings: [48, 32], chainlineMm: 44.5 },
        },
      ],
      undefined,
    );
    expect(fdChainlineOnly.status).toBe('compatible');
    expect(fdChainlineOnly.warnings.map((w) => w.code)).toEqual(['FRONT_DERAILLEUR_CHAINLINE']);

    const controlClampMismatch = evaluateBundleCompatibility(
      [
        {
          name: 'Drop Bar',
          type: 'handlebar',
          interfaces: [{ role: 'control_clamp', spec: '23.8' }],
        },
        {
          name: 'Flat Shifter',
          type: 'shifter',
          interfaces: [{ role: 'control_clamp', spec: '22.2' }],
        },
      ],
      undefined,
    );
    expect(controlClampMismatch.status).toBe('mismatch');
    expect(controlClampMismatch.mismatches[0].comparison.role).toBe('control_clamp');

    const hooklessAndWidth = evaluateBundleCompatibility(
      [
        {
          name: 'Wide Hookless Rim',
          type: 'wheelset',
          interfaces: [
            {
              role: 'wheel_bsd',
              spec: '622',
              params: { internalWidthMm: 32, hookless: true, minTireWidthMm: 40, maxTireWidthMm: 61 },
            },
          ],
        },
        {
          name: 'Narrow Tube Tire',
          type: 'tire',
          tire: { bsdMm: 622, widthMm: 28, tubelessReady: false, recommendedRimWidthMm: { min: 19, max: 25 } },
          interfaces: [{ role: 'wheel_bsd', spec: '622' }],
        },
      ],
      undefined,
    );
    expect(hooklessAndWidth.status).toBe('mismatch');
    expect(hooklessAndWidth.mismatches.map((m) => m.comparison.key)).toEqual([
      'wheel_bsd::hookless',
      'wheel_bsd::tire_width',
    ]);
    expect(hooklessAndWidth.warnings.map((w) => w.code)).toEqual([
      'TIRE_RIM_WIDTH_RECOMMENDATION',
    ]);

    const asymmetricClearance = evaluateBuildCompatibility(
      [
        {
          name: '45mm Tire',
          type: 'tire',
          tire: { bsdMm: 622, widthMm: 45 },
          interfaces: [{ role: 'wheel_bsd', spec: '622' }],
        },
      ],
      {
        frame: { clearances: [{ bsdMm: 622, position: 'rear', maxTireWidthMm: 42 }] },
        stockFork: { clearances: [{ bsdMm: 622, position: 'front', maxTireWidthMm: 50 }] },
      },
    );
    expect(asymmetricClearance.status).toBe('compatible');
    expect(asymmetricClearance.warnings.map((w) => w.code)).toEqual(['TIRE_POSITION_CLEARANCE']);

    const tooThinRotor = evaluateBundleCompatibility(
      [
        {
          name: 'Thick Brake',
          type: 'brake',
          brake: { pistons: 4, minRotorThicknessMm: 1.85, maxRotorThicknessMm: 2 },
        },
        { name: '1.8mm Rotor', type: 'rotor', rotor: { diameterMm: 180, thicknessMm: 1.8 } },
      ],
      undefined,
    );
    expect(tooThinRotor.status).toBe('mismatch');
    expect(tooThinRotor.mismatches[0].comparison.key).toBe('brake_rotor::thickness');

    const recThickness = evaluateBundleCompatibility(
      [
        {
          name: 'Shimano Brake',
          type: 'brake_caliper',
          brake: { pistons: 4, recommendedRotorThicknessMm: 1.8 },
        },
        { name: '2.0mm Rotor', type: 'rotor', rotor: { diameterMm: 180, thicknessMm: 2 } },
      ],
      undefined,
    );
    expect(recThickness.status).toBe('compatible');
    expect(recThickness.warnings.map((w) => w.code)).toEqual(['ROTOR_THICKNESS_RECOMMENDATION']);

    const xdOnXdr = evaluateBundleCompatibility(
      [
        { name: 'XDR Wheel', type: 'wheelset', interfaces: [{ role: 'freehub', spec: 'XDR' }] },
        { name: 'XD Cassette', type: 'cassette', interfaces: [{ role: 'freehub', spec: 'XD' }] },
      ],
      undefined,
    );
    expect(xdOnXdr.status).toBe('compatible');
    expect(xdOnXdr.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);

    const xdrOnXd = evaluateBundleCompatibility(
      [
        { name: 'XD Wheel', type: 'wheelset', interfaces: [{ role: 'freehub', spec: 'XD' }] },
        { name: 'XDR Cassette', type: 'cassette', interfaces: [{ role: 'freehub', spec: 'XDR' }] },
      ],
      undefined,
    );
    expect(xdrOnXd.status).toBe('mismatch');

    const hgOnHg11 = evaluateBundleCompatibility(
      [
        { name: 'HG-11 Wheel', type: 'wheelset', interfaces: [{ role: 'freehub', spec: 'HG-11' }] },
        { name: 'HG Cassette', type: 'cassette', interfaces: [{ role: 'freehub', spec: 'HG' }] },
      ],
      undefined,
    );
    expect(hgOnHg11.status).toBe('compatible');
    expect(hgOnHg11.warnings.map((w) => w.code)).toEqual(['FREEHUB_SPACER_REQUIRED']);

    const hg11OnHg = evaluateBundleCompatibility(
      [
        { name: 'HG Wheel', type: 'wheelset', interfaces: [{ role: 'freehub', spec: 'HG' }] },
        { name: 'HG-11 Cassette', type: 'cassette', interfaces: [{ role: 'freehub', spec: 'HG-11' }] },
      ],
      undefined,
    );
    expect(hg11OnHg.status).toBe('mismatch');

    const roadCrankOnMtbFrame = evaluateBuildCompatibility(
      [
        {
          name: 'Road Crank',
          type: 'crankset',
          interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'road' } }],
        },
      ],
      { frame: { interfaces: [{ role: 'bottom_bracket', spec: 'BSA-73' }] } },
    );
    expect(roadCrankOnMtbFrame.status).toBe('mismatch');
    expect(roadCrankOnMtbFrame.mismatches[0].comparison.key).toBe('crank_spindle::shell_width');
  });

  it('checks rotor thickness on shift_brake_lever HRD kits and respects shifter positions', () => {
    const hrdWarning = evaluateBundleCompatibility(
      [
        {
          name: 'SRAM Force AXS HRD Kit',
          type: 'shift_brake_lever',
          brake: { pistons: 2, recommendedRotorThicknessMm: 1.85 },
        },
        {
          name: '2.0mm Rotor',
          type: 'rotor',
          rotor: { diameterMm: 180, thicknessMm: 2 },
        },
      ],
      undefined,
    );
    expect(hrdWarning.status).toBe('compatible');
    expect(hrdWarning.warnings.map((w) => w.code)).toEqual(['ROTOR_THICKNESS_RECOMMENDATION']);

    const leverOnly = evaluateBundleCompatibility(
      [
        {
          name: 'Shimano GRX Lever Only',
          type: 'shift_brake_lever',
        },
        {
          name: '2.0mm Rotor',
          type: 'rotor',
          rotor: { diameterMm: 180, thicknessMm: 2 },
        },
      ],
      undefined,
    );
    expect(leverOnly.status).toBe('unknown');
    expect(leverOnly.warnings).toEqual([]);

    const frontVsRearMech = evaluateBundleCompatibility(
      [
        {
          name: 'Left Mechanical Shifter',
          type: 'shift_brake_lever',
          interfaces: [{ role: 'shift_actuation', position: 'front', spec: 'shimano_road_12_mech' }],
        },
        {
          name: 'Rear Mechanical Derailleur',
          type: 'rear_derailleur',
          interfaces: [{ role: 'shift_actuation', position: 'rear', spec: 'shimano_road_12_mech' }],
        },
      ],
      undefined,
    );
    expect(frontVsRearMech.status).toBe('unknown');

    const wirelessMatchesFrontAndRear = evaluateBundleCompatibility(
      [
        {
          name: 'Wireless AXS Controller',
          type: 'shift_brake_lever',
          interfaces: [{ role: 'shift_actuation', spec: 'sram_axs' }],
        },
        {
          name: 'Front AXS Derailleur',
          type: 'front_derailleur',
          interfaces: [{ role: 'shift_actuation', position: 'front', spec: 'sram_axs' }],
        },
        {
          name: 'Rear AXS Derailleur',
          type: 'rear_derailleur',
          interfaces: [{ role: 'shift_actuation', position: 'rear', spec: 'sram_axs' }],
        },
      ],
      undefined,
    );
    expect(wirelessMatchesFrontAndRear.status).toBe('compatible');
    expect(wirelessMatchesFrontAndRear.mismatches).toEqual([]);
  });

  it('enforces unified wheel-envelope checks and warns on unchecked front interfaces', () => {
    const frame275 = {
      interfaces: [{ role: 'axle', position: 'rear' as const, spec: '12x148' }],
      clearances: [{ bsdMm: 584, position: 'rear' as const, maxTireWidthMm: 66 }],
    };

    const wheel32OnBare275 = evaluateBuildCompatibility(
      [
        {
          name: '32-inch Boost Wheelset',
          type: 'wheelset',
          interfaces: [
            { role: 'wheel_bsd', position: 'front', spec: '686' },
            { role: 'wheel_bsd', position: 'rear', spec: '686' },
            { role: 'axle', position: 'front', spec: '15x110' },
            { role: 'axle', position: 'rear', spec: '12x148' },
          ],
        },
      ],
      { frame: frame275 },
    );
    expect(wheel32OnBare275.status).toBe('mismatch');
    expect(wheel32OnBare275.mismatches.map((m) => m.comparison.key)).toEqual(['wheel_envelope::bsd']);
    expect(wheel32OnBare275.mismatches[0].comparison.position).toBe('rear');
    expect(wheel32OnBare275.warnings.map((w) => w.code)).toEqual(['UNCHECKED_FRONT_WITHOUT_FORK']);

    const fork275 = {
      name: '27.5 Fork',
      type: 'fork',
      interfaces: [
        { role: 'axle', position: 'front' as const, spec: '15x110' },
        { role: 'steerer', spec: '28.6_threadless' },
      ],
      clearances: [{ bsdMm: 584, position: 'front' as const, maxTireWidthMm: 81 }],
    };

    const tire29On275 = evaluateBuildCompatibility(
      [
        {
          name: '29er Tire',
          type: 'tire',
          tire: { bsdMm: 622, widthMm: 58 },
          interfaces: [{ role: 'wheel_bsd', spec: '622' }],
        },
      ],
      { frame: frame275, stockFork: fork275 },
    );
    expect(tire29On275.status).toBe('mismatch');
    expect(tire29On275.mismatches.map((m) => m.comparison.key)).toEqual(['wheel_envelope::bsd']);

    const frame29 = {
      interfaces: [{ role: 'axle', position: 'rear' as const, spec: '12x148' }],
      clearances: [{ bsdMm: 622, position: 'rear' as const, maxTireWidthMm: 66 }],
    };
    const fork29 = {
      interfaces: [{ role: 'axle', position: 'front' as const, spec: '15x110' }],
      clearances: [{ bsdMm: 622, position: 'front' as const, maxTireWidthMm: 76 }],
    };
    const smallerWheelOn29 = evaluateBuildCompatibility(
      [
        {
          name: '27.5 Boost Wheelset',
          type: 'wheelset',
          interfaces: [
            { role: 'wheel_bsd', position: 'front', spec: '584' },
            { role: 'wheel_bsd', position: 'rear', spec: '584' },
            { role: 'axle', position: 'front', spec: '15x110' },
            { role: 'axle', position: 'rear', spec: '12x148' },
          ],
        },
      ],
      { frame: frame29, stockFork: fork29 },
    );
    expect(smallerWheelOn29.status).toBe('compatible');
    expect(smallerWheelOn29.mismatches).toEqual([]);
    expect(smallerWheelOn29.warnings.map((w) => w.code)).toEqual([
      'UNDECLARED_WHEEL_SIZE',
      'UNDECLARED_WHEEL_SIZE',
    ]);

    const dualFrame = {
      interfaces: [{ role: 'axle', position: 'rear' as const, spec: '12x142' }],
      clearances: [
        { bsdMm: 622, position: 'rear' as const, maxTireWidthMm: 45 },
        { bsdMm: 584, position: 'rear' as const, maxTireWidthMm: 55 },
      ],
    };
    const dualFork = {
      interfaces: [{ role: 'axle', position: 'front' as const, spec: '12x100' }],
      clearances: [
        { bsdMm: 622, position: 'front' as const, maxTireWidthMm: 45 },
        { bsdMm: 584, position: 'front' as const, maxTireWidthMm: 55 },
      ],
    };
    const wheel650bOnDual = evaluateBuildCompatibility(
      [
        {
          name: '650b Gravel Wheelset',
          type: 'wheelset',
          interfaces: [
            { role: 'wheel_bsd', position: 'front', spec: '584' },
            { role: 'wheel_bsd', position: 'rear', spec: '584' },
            { role: 'axle', position: 'front', spec: '12x100' },
            { role: 'axle', position: 'rear', spec: '12x142' },
          ],
        },
      ],
      { frame: dualFrame, stockFork: dualFork },
    );
    expect(wheel650bOnDual.status).toBe('compatible');
    expect(wheel650bOnDual.warnings).toEqual([]);

    const stemWithoutFork = evaluateBuildCompatibility(
      [
        {
          name: 'Trail Stem',
          type: 'stem',
          interfaces: [{ role: 'steerer', spec: '28.6_threadless' }],
        },
      ],
      { frame: frame275 },
    );
    expect(stemWithoutFork.warnings.map((w) => w.code)).toEqual(['UNCHECKED_FRONT_WITHOUT_FORK']);

    const stemWithFork = evaluateBuildCompatibility(
      [
        {
          name: 'Trail Stem',
          type: 'stem',
          interfaces: [{ role: 'steerer', spec: '28.6_threadless' }],
        },
        fork275,
      ],
      { frame: frame275 },
    );
    expect(stemWithFork.warnings).toEqual([]);
  });

  it('enforces withFrontDerailleurMm, Frame.drivetrain limits, and BBright-79 / T47A-79 shells', () => {
    const gravelFrame = {
      interfaces: [
        { role: 'bottom_bracket', spec: 'BSA-68' },
        { role: 'front_derailleur_mount', spec: 'braze_on' },
      ],
      clearances: [
        { bsdMm: 622, position: 'rear' as const, maxTireWidthMm: 50, withFrontDerailleurMm: 45 },
      ],
      drivetrain: {
        frontDerailleurCompatible: true,
        maxChainring1xTeeth: 46,
        maxChainring2xTeeth: 52,
      },
    };
    const gravelFork = {
      interfaces: [{ role: 'steerer', spec: '28.6_threadless' }],
      clearances: [{ bsdMm: 622, position: 'front' as const, maxTireWidthMm: 50 }],
    };
    const tire48 = {
      name: '700x48 Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 48 },
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
    };
    const tire48Rear = {
      name: '700x48 Rear Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 48 },
      interfaces: [{ role: 'wheel_bsd', position: 'rear' as const, spec: '622' }],
    };
    const fd = {
      name: 'GRX FD',
      type: 'front_derailleur',
      interfaces: [{ role: 'front_derailleur_mount', spec: 'braze_on' }],
    };

    const oneX48 = evaluateBuildCompatibility([tire48], { frame: gravelFrame, stockFork: gravelFork });
    expect(oneX48.status).toBe('compatible');
    expect(oneX48.mismatches).toEqual([]);
    expect(oneX48.warnings).toEqual([]);

    const twoX48Unpositioned = evaluateBuildCompatibility([tire48, fd], {
      frame: gravelFrame,
      stockFork: gravelFork,
    });
    expect(twoX48Unpositioned.status).toBe('compatible');
    expect(twoX48Unpositioned.warnings.map((w) => w.code)).toEqual(['TIRE_POSITION_CLEARANCE']);
    expect(twoX48Unpositioned.warnings[0].message).toContain('front derailleur');

    const twoX48Rear = evaluateBuildCompatibility([tire48Rear, fd], {
      frame: gravelFrame,
      stockFork: gravelFork,
    });
    expect(twoX48Rear.status).toBe('mismatch');
    expect(twoX48Rear.mismatches.map((m) => m.comparison.key)).toEqual([
      'tire_clearance::front_derailleur',
    ]);

    const mtb1xFrame = {
      interfaces: [{ role: 'bottom_bracket', spec: 'BSA-73' }],
      drivetrain: {
        frontDerailleurCompatible: false,
        maxChainring1xTeeth: 36,
      },
    };
    const crank34 = {
      name: '34T Crank',
      type: 'crankset',
      crankset: { chainrings: [34] },
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'mtb' } }],
    };
    const crank38 = {
      name: '38T Crank',
      type: 'crankset',
      crankset: { chainrings: [38] },
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'mtb' } }],
    };
    const crank2x = {
      name: '48-31T Crank',
      type: 'crankset',
      crankset: { chainrings: [48, 31] },
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'mtb' } }],
    };
    expect(evaluateBuildCompatibility([crank34], { frame: mtb1xFrame }).status).toBe('compatible');
    expect(
      evaluateBuildCompatibility([crank38], { frame: mtb1xFrame }).mismatches.map(
        (m) => m.comparison.key,
      ),
    ).toEqual(['drivetrain::frame_chainring_clearance']);
    expect(
      evaluateBuildCompatibility([crank2x], { frame: mtb1xFrame }).mismatches.map(
        (m) => m.comparison.key,
      ),
    ).toEqual(['drivetrain::front_derailleur']);
    expect(
      evaluateBuildCompatibility([fd], { frame: mtb1xFrame }).mismatches.map(
        (m) => m.comparison.key,
      ),
    ).toEqual(['drivetrain::front_derailleur']);

    const crank2xTooBig = {
      name: '53-39T Crank',
      type: 'crankset',
      crankset: { chainrings: [53, 39] },
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'road' } }],
    };
    expect(
      evaluateBuildCompatibility([crank2xTooBig], { frame: gravelFrame }).mismatches.map(
        (m) => m.comparison.key,
      ),
    ).toEqual(['drivetrain::frame_chainring_clearance']);

    const roadCrank = {
      name: 'Road DUB Crank',
      type: 'crankset',
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'road' } }],
    };
    const roadWideCrank = {
      name: 'Road Wide DUB Crank',
      type: 'crankset',
      interfaces: [
        { role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'road_wide' } },
      ],
    };
    const mtbCrank = {
      name: 'MTB DUB Crank',
      type: 'crankset',
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'mtb' } }],
    };
    for (const shell of ['BBright-79', 'T47A-79']) {
      const target = { frame: { interfaces: [{ role: 'bottom_bracket', spec: shell }] } };
      expect(evaluateBuildCompatibility([roadCrank], target).status).toBe('compatible');
      expect(evaluateBuildCompatibility([roadWideCrank], target).status).toBe('compatible');
      expect(
        evaluateBuildCompatibility([mtbCrank], target).mismatches.map((m) => m.comparison.key),
      ).toEqual(['crank_spindle::shell_width']);
    }
  });

  it('enforces rotor thickness passes, RD minLowCog, FD speeds, headset frame guard, MX wheel scoping, staggered rims, and unverified hookless warnings', () => {
    // Standalone passing brake + rotor thickness check marks both parts checked
    const passingBrakeRotor = evaluateBundleCompatibility(
      [
        {
          name: '4-Piston Brake',
          type: 'brake',
          brake: { pistons: 4, minRotorThicknessMm: 1.8, maxRotorThicknessMm: 2.3 },
        },
        {
          name: '2.0mm Rotor',
          type: 'rotor',
          rotor: { diameterMm: 200, thicknessMm: 2.0 },
        },
      ],
      undefined,
    );
    expect(passingBrakeRotor.status).toBe('compatible');
    expect(passingBrakeRotor.checkedParts).toBe(2);
    expect(passingBrakeRotor.mismatches).toEqual([]);
    expect(passingBrakeRotor.warnings).toEqual([]);

    // RD minLowCogTeeth warns when cassette large cog is smaller than minimum low cog
    const lowCogWarn = evaluateBundleCompatibility(
      [
        {
          name: 'XPLR RD',
          type: 'rear_derailleur',
          rearDerailleur: { supportedSpeeds: [12], maxCogTeeth: 44, minLowCogTeeth: 36 },
        },
        {
          name: '10-33T Cassette',
          type: 'cassette',
          cassette: { speeds: 12, minTeeth: 10, maxTeeth: 33 },
        },
      ],
      undefined,
    );
    expect(lowCogWarn.status).toBe('compatible');
    expect(lowCogWarn.mismatches).toEqual([]);
    expect(lowCogWarn.warnings.map((w) => w.code)).toEqual(['DRIVETRAIN_MIN_LOW_COG']);

    // FD speeds mismatches cassette.speeds and rearDerailleur.speeds
    const fdSpeedMismatch = evaluateBundleCompatibility(
      [
        {
          name: '12s FD',
          type: 'front_derailleur',
          frontDerailleur: { supportedSpeeds: [12], maxChainringTeeth: 50 },
        },
        {
          name: '13s RD',
          type: 'rear_derailleur',
          rearDerailleur: { supportedSpeeds: [13], maxCogTeeth: 46 },
        },
        {
          name: '13s Cassette',
          type: 'cassette',
          cassette: { speeds: 13, minTeeth: 10, maxTeeth: 46 },
        },
      ],
      undefined,
    );
    expect(fdSpeedMismatch.status).toBe('mismatch');
    expect(
      fdSpeedMismatch.mismatches.filter((m) => m.comparison.key === 'front_derailleur::speeds'),
    ).toHaveLength(2);

    // Headset against frame omitting role "headset" does not false-pass off stockFork crown_race,
    // while still catching mismatched crown_race against stockFork
    const frameNoHeadset = {
      interfaces: [{ role: 'bottom_bracket', spec: 'BSA-68' }],
    };
    const straightFork = {
      interfaces: [{ role: 'crown_race', spec: '30' }],
    };
    const headsetMatchingCrownRace = evaluateBuildCompatibility(
      [
        {
          name: 'ZS44/EC44-30 Headset',
          type: 'headset',
          interfaces: [
            { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
            { role: 'headset', position: 'lower', spec: 'EC44/30' },
          ],
        },
      ],
      { frame: frameNoHeadset, stockFork: straightFork },
    );
    expect(headsetMatchingCrownRace.status).toBe('unknown');
    expect(headsetMatchingCrownRace.checkedParts).toBe(0);
    expect(headsetMatchingCrownRace.mismatches).toEqual([]);

    const headsetWrongCrownRace = evaluateBuildCompatibility(
      [
        {
          name: 'ZS44/EC44-40 Headset',
          type: 'headset',
          interfaces: [
            { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
            { role: 'headset', position: 'lower', spec: 'EC44/40' },
          ],
        },
      ],
      { frame: frameNoHeadset, stockFork: straightFork },
    );
    expect(headsetWrongCrownRace.status).toBe('mismatch');
    expect(headsetWrongCrownRace.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(
      true,
    );

    // MX wheelset scopes unpositioned 584/622 tires to their matching rim positions,
    // catches rear oversize as a hard mismatch, passes valid MX pairs cleanly, and warns when
    // one mixed-wheel position has no matching tire
    const mxFrame = {
      clearances: [
        { bsdMm: 622, position: 'rear' as const, maxTireWidthMm: 66 },
        { bsdMm: 584, position: 'rear' as const, maxTireWidthMm: 63.5 },
      ],
    };
    const fork29 = {
      clearances: [{ bsdMm: 622, position: 'front' as const, maxTireWidthMm: 81 }],
    };
    const mxWheelset = {
      name: 'MX Wheelset',
      type: 'wheelset',
      interfaces: [
        { role: 'wheel_bsd', position: 'front' as const, spec: '622' },
        { role: 'wheel_bsd', position: 'rear' as const, spec: '584' },
      ],
    };
    const tire29x24 = {
      name: '29x2.4 Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 60 },
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
    };
    const tire275x24 = {
      name: '27.5x2.4 Tire',
      type: 'tire',
      tire: { bsdMm: 584, widthMm: 60 },
      interfaces: [{ role: 'wheel_bsd', spec: '584' }],
    };
    const tire275x26 = {
      name: '27.5x2.6 Tire',
      type: 'tire',
      tire: { bsdMm: 584, widthMm: 66 },
      interfaces: [{ role: 'wheel_bsd', spec: '584' }],
    };

    const validMx = evaluateBuildCompatibility([mxWheelset, tire29x24, tire275x24], {
      frame: mxFrame,
      stockFork: fork29,
    });
    expect(validMx.status).toBe('compatible');
    expect(validMx.mismatches).toEqual([]);
    expect(validMx.warnings).toEqual([]);

    const mxRearOversize = evaluateBuildCompatibility([mxWheelset, tire275x26], {
      frame: mxFrame,
      stockFork: fork29,
    });
    expect(mxRearOversize.status).toBe('mismatch');
    expect(mxRearOversize.mismatches.some((m) => m.comparison.key === 'tire_clearance')).toBe(true);

    const mxOneTireOnly = evaluateBuildCompatibility([mxWheelset, tire29x24], {
      frame: mxFrame,
      stockFork: fork29,
    });
    expect(mxOneTireOnly.status).toBe('compatible');
    expect(mxOneTireOnly.warnings.map((w) => w.code)).toEqual(['MIXED_WHEEL_TIRE_COVERAGE']);

    // Without a wheelset, undeclared_smaller at front does not swallow width_mismatch at rear
    const unpositionedNoWheel = evaluateBuildCompatibility([tire275x26], {
      frame: mxFrame,
      stockFork: fork29,
    });
    expect(unpositionedNoWheel.status).toBe('compatible');
    expect(unpositionedNoWheel.warnings.map((w) => w.code)).toEqual([
      'TIRE_POSITION_CLEARANCE',
      'UNDECLARED_WHEEL_SIZE',
    ]);

    // Staggered-width rims preserve both positioned warnings without overwriting front
    const staggeredWheel = {
      name: 'Staggered Road Wheelset',
      type: 'wheelset',
      interfaces: [
        { role: 'wheel_bsd', position: 'front' as const, spec: '622', params: { internalWidthMm: 25.4 } },
        { role: 'wheel_bsd', position: 'rear' as const, spec: '622', params: { internalWidthMm: 24.8 } },
      ],
    };
    const narrowRecTire = {
      name: '28c Road Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 28, recommendedRimWidthMm: { min: 15, max: 23 } },
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
    };
    const staggeredWarn = evaluateBundleCompatibility([staggeredWheel, narrowRecTire], undefined);
    expect(staggeredWarn.status).toBe('compatible');
    expect(staggeredWarn.warnings).toHaveLength(2);
    expect(staggeredWarn.warnings[0].message).toContain('front, 25.4mm');
    expect(staggeredWarn.warnings[1].message).toContain('rear, 24.8mm');

    // Hookless rim warns when tire omits hooklessCompatible
    const hooklessWheel = {
      name: 'Hookless Wheelset',
      type: 'wheelset',
      interfaces: [
        { role: 'wheel_bsd', position: 'front' as const, spec: '622', params: { internalWidthMm: 23, hookless: true } },
        { role: 'wheel_bsd', position: 'rear' as const, spec: '622', params: { internalWidthMm: 23, hookless: true } },
      ],
    };
    const unverifiedTire = {
      name: 'Unverified Tubeless Tire',
      type: 'tire',
      tire: { bsdMm: 622, widthMm: 40, tubelessReady: true },
      interfaces: [{ role: 'wheel_bsd', spec: '622' }],
    };
    const hooklessUnverified = evaluateBundleCompatibility([hooklessWheel, unverifiedTire], undefined);
    expect(hooklessUnverified.status).toBe('compatible');
    expect(hooklessUnverified.mismatches).toEqual([]);
    expect(hooklessUnverified.warnings.map((w) => w.code)).toEqual([
      'HOOKLESS_COMPATIBILITY_UNVERIFIED',
    ]);
  });

  it('enforces forkTravelRangeMm, maxForkAxleToCrownMm, chainlineRangeMm, mechanicalShiftingCompatible, and rearDerailleur.maxFrontChainrings', () => {
    const trailFrame = {
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'IS42/28.6' },
        { role: 'headset', position: 'lower' as const, spec: 'IS52/40' },
        { role: 'bottom_bracket', spec: 'BSA-73' },
      ],
      forkTravelRangeMm: { min: 140, max: 150 },
      maxForkAxleToCrownMm: 561,
      drivetrain: {
        frontDerailleurCompatible: false,
        maxChainring1xTeeth: 36,
        chainlineRangeMm: { min: 55, max: 55 },
        mechanicalShiftingCompatible: false,
      },
    };

    const fork150 = {
      name: '150mm Fork',
      type: 'fork',
      fork: { travelMm: 150, axleToCrownMm: 561, offsetMm: 44 },
      interfaces: [{ role: 'crown_race', spec: '40' }],
    };
    const fork120 = {
      name: '120mm Fork',
      type: 'fork',
      fork: { travelMm: 120, axleToCrownMm: 531, offsetMm: 44 },
      interfaces: [{ role: 'crown_race', spec: '40' }],
    };
    const fork170 = {
      name: '170mm Fork',
      type: 'fork',
      fork: { travelMm: 170, axleToCrownMm: 586, offsetMm: 44 },
      interfaces: [{ role: 'crown_race', spec: '40' }],
    };

    const okFork = evaluateBuildCompatibility([fork150], { frame: trailFrame });
    expect(okFork.status).toBe('compatible');
    expect(okFork.mismatches).toEqual([]);
    expect(okFork.warnings).toEqual([]);

    const shortFork = evaluateBuildCompatibility([fork120], { frame: trailFrame });
    expect(shortFork.status).toBe('compatible');
    expect(shortFork.mismatches).toEqual([]);
    expect(shortFork.warnings.map((w) => w.code)).toEqual(['FORK_TRAVEL_BELOW_MIN']);

    const longFork = evaluateBuildCompatibility([fork170], { frame: trailFrame });
    expect(longFork.status).toBe('mismatch');
    expect(longFork.mismatches.map((m) => m.comparison.key)).toEqual([
      'fork::travel_range',
      'fork::max_axle_to_crown',
    ]);

    // Rigid-only frame ({ min: 0, max: 0 }) accepts 0mm rigid fork and rejects suspension fork
    const rigidFrame = {
      interfaces: [{ role: 'headset', position: 'lower' as const, spec: 'EC44/40' }],
      forkTravelRangeMm: { min: 0, max: 0 },
    };
    const rigidFork = {
      name: 'Rigid Gravel Fork',
      type: 'fork',
      fork: { travelMm: 0, axleToCrownMm: 400, offsetMm: 45 },
      interfaces: [{ role: 'crown_race', spec: '40' }],
    };
    const gravelSuspFork = {
      name: '40mm Gravel Suspension Fork',
      type: 'fork',
      fork: { travelMm: 40, axleToCrownMm: 435, offsetMm: 45 },
      interfaces: [{ role: 'crown_race', spec: '40' }],
    };
    expect(evaluateBuildCompatibility([rigidFork], { frame: rigidFrame }).status).toBe(
      'compatible',
    );
    const suspOnRigid = evaluateBuildCompatibility([gravelSuspFork], { frame: rigidFrame });
    expect(suspOnRigid.status).toBe('mismatch');
    expect(suspOnRigid.mismatches.map((m) => m.comparison.key)).toEqual(['fork::travel_range']);

    // Chainline range emits conservative warning outside >1mm tolerance and passes within tolerance
    const crank55 = {
      name: '55mm Boost Crank',
      type: 'crankset',
      crankset: { chainrings: [32], chainlineMm: 55 },
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'mtb_wide' } }],
    };
    const crank52 = {
      name: '52mm Boost Crank',
      type: 'crankset',
      crankset: { chainrings: [32], chainlineMm: 52 },
      interfaces: [{ role: 'crank_spindle', spec: 'HTII-24', params: { spindleWidth: 'mtb' } }],
    };
    expect(evaluateBuildCompatibility([crank55], { frame: trailFrame }).warnings).toEqual([]);
    const narrowChainline = evaluateBuildCompatibility([crank52], { frame: trailFrame });
    expect(narrowChainline.status).toBe('compatible');
    expect(narrowChainline.warnings.map((w) => w.code)).toEqual(['FRAME_CHAINLINE_RANGE']);

    // Electronic-only frame rejects mechanical shifting and accepts AXS/Di2
    const mechShifter = {
      name: 'Mechanical Shifter',
      type: 'shifter',
      interfaces: [{ role: 'shift_actuation', position: 'rear' as const, spec: 'shimano_mtb_12_mech' }],
    };
    const axsShifter = {
      name: 'AXS Pod',
      type: 'shifter',
      interfaces: [{ role: 'shift_actuation', spec: 'sram_axs' }],
    };
    const mechFail = evaluateBuildCompatibility([mechShifter], { frame: trailFrame });
    expect(mechFail.status).toBe('mismatch');
    expect(mechFail.mismatches.map((m) => m.comparison.key)).toEqual([
      'drivetrain::mechanical_shifting',
    ]);
    expect(evaluateBuildCompatibility([axsShifter], { frame: trailFrame }).status).toBe(
      'compatible',
    );

    // rearDerailleur.maxFrontChainrings = 1 rejects 2x crankset and front derailleur
    const rd1x = {
      name: '1x XPLR RD',
      type: 'rear_derailleur',
      rearDerailleur: { supportedSpeeds: [12], maxCogTeeth: 44, maxFrontChainrings: 1 },
    };
    const crank2x = {
      name: '2x Road Crank',
      type: 'crankset',
      crankset: { chainrings: [48, 35] },
    };
    const fd = {
      name: '12s FD',
      type: 'front_derailleur',
      frontDerailleur: { supportedSpeeds: [12], maxChainringTeeth: 50 },
    };
    const rd1xVs2x = evaluateBundleCompatibility([rd1x, crank2x, fd], undefined);
    expect(rd1xVs2x.status).toBe('mismatch');
    expect(
      rd1xVs2x.mismatches.filter((m) => m.comparison.key === 'drivetrain::rd_front_chainrings'),
    ).toHaveLength(2);
  });

  it('checks crown_race.params.angleDeg only when both sides declare it', () => {
    const race36: Interface[] = [{ role: 'crown_race', spec: '40', params: { angleDeg: 36 } }];
    const race45: Interface[] = [{ role: 'crown_race', spec: '40', params: { angleDeg: 45 } }];
    const raceBare: Interface[] = [{ role: 'crown_race', spec: '40' }];
    const frameIs52: Interface[] = [
      { role: 'headset', position: 'upper', spec: 'IS42/28.6' },
      { role: 'headset', position: 'lower', spec: 'IS52/40' },
    ];

    const conflict = matchInterfaces(race36, race45);
    expect(conflict.status).toBe('mismatch');
    expect(conflict.mismatched[0].role).toBe('crown_race');
    expect(conflict.mismatched[0].reason).toContain('36 deg');
    expect(conflict.mismatched[0].reason).toContain('45 deg');

    expect(matchInterfaces(race36, race36).status).toBe('compatible');
    expect(matchInterfaces(race45, race45).status).toBe('compatible');
    expect(matchInterfaces(raceBare, race45).status).toBe('compatible');
    expect(matchInterfaces(race36, frameIs52).status).toBe('compatible');

    const fork36 = {
      name: 'Integrated 36 deg Fork',
      type: 'fork',
      interfaces: race36,
    };
    const headset45 = {
      name: '45 deg Headset',
      type: 'headset',
      interfaces: [...frameIs52, ...race45],
    };
    const headset36 = {
      name: '36 deg Headset',
      type: 'headset',
      interfaces: [...frameIs52, ...race36],
    };

    const badBuild = evaluateBuildCompatibility([fork36, headset45], {
      frame: { interfaces: frameIs52 },
    });
    expect(badBuild.status).toBe('mismatch');
    expect(badBuild.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);
    expect(
      badBuild.mismatches.find((m) => m.comparison.role === 'crown_race')?.comparison.reason,
    ).toContain('36 deg');
    expect(
      badBuild.mismatches.find((m) => m.comparison.role === 'crown_race')?.comparison.reason,
    ).toContain('45 deg');

    const goodBuild = evaluateBuildCompatibility([fork36, headset36], {
      frame: { interfaces: frameIs52 },
    });
    expect(goodBuild.status).toBe('compatible');
  });

  it('requires every declared headset cup position to match on partial-cup frames', () => {
    const upperOnlyFrame = {
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'IS42/28.6' },
        { role: 'bottom_bracket', spec: 'BSA-68' },
      ],
    };
    const fullHeadsetIs42_36 = {
      name: 'Two-Cup IS42/IS52 Headset (36 deg)',
      type: 'headset',
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'IS42/28.6' },
        { role: 'headset', position: 'lower' as const, spec: 'IS52/40' },
        { role: 'crown_race', spec: '40', params: { angleDeg: 36 } },
      ],
    };
    const fullHeadsetIs42_45 = {
      name: 'Two-Cup IS42/IS52 Headset (45 deg)',
      type: 'headset',
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'IS42/28.6' },
        { role: 'headset', position: 'lower' as const, spec: 'IS52/40' },
        { role: 'crown_race', spec: '40', params: { angleDeg: 45 } },
      ],
    };
    const upperOnlyHeadset = {
      name: 'Upper-Only IS42/28.6 Headset',
      type: 'headset',
      interfaces: [{ role: 'headset', position: 'upper' as const, spec: 'IS42/28.6' }],
    };
    const mismatchUpperHeadset = {
      name: 'ZS44/ZS56 Headset',
      type: 'headset',
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'ZS44/28.6' },
        { role: 'headset', position: 'lower' as const, spec: 'ZS56/40' },
      ],
    };
    const bb = {
      name: 'BSA-68 BB',
      type: 'bottom_bracket',
      interfaces: [{ role: 'bottom_bracket', spec: 'BSA-68' }],
    };
    const fork36 = {
      name: 'Integrated 36 deg Fork',
      type: 'fork',
      interfaces: [{ role: 'crown_race', spec: '40', params: { angleDeg: 36 } }],
    };

    const standalonePartial = evaluateBuildCompatibility([fullHeadsetIs42_36], {
      frame: upperOnlyFrame,
    });
    expect(standalonePartial.status).toBe('unknown');
    expect(standalonePartial.unknownParts).toBe(1);
    expect(standalonePartial.mismatches).toEqual([]);

    const withBbPartial = evaluateBuildCompatibility([fullHeadsetIs42_36, bb], {
      frame: upperOnlyFrame,
    });
    expect(withBbPartial.status).toBe('no_known_conflicts');
    expect(withBbPartial.checkedParts).toBe(1);
    expect(withBbPartial.unknownParts).toBe(1);

    const upperOnlyMatch = evaluateBuildCompatibility([upperOnlyHeadset], {
      frame: upperOnlyFrame,
    });
    expect(upperOnlyMatch.status).toBe('compatible');

    const upperMismatch = evaluateBuildCompatibility([mismatchUpperHeadset], {
      frame: upperOnlyFrame,
    });
    expect(upperMismatch.status).toBe('mismatch');
    expect(upperMismatch.mismatches.some((m) => m.comparison.key === 'headset::upper')).toBe(true);

    const angleConflict = evaluateBuildCompatibility([fullHeadsetIs42_45], {
      frame: upperOnlyFrame,
      stockFork: fork36,
    });
    expect(angleConflict.status).toBe('mismatch');
    expect(angleConflict.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    const angleMatchPartialFrame = evaluateBuildCompatibility([fullHeadsetIs42_36], {
      frame: upperOnlyFrame,
      stockFork: fork36,
    });
    expect(angleMatchPartialFrame.status).toBe('unknown');
    expect(angleMatchPartialFrame.unknownParts).toBe(1);
  });

  it('checks frameless headset-to-fork crown_race pairs without duplicating frame-backed mismatches', () => {
    const headsetEc44_40 = {
      name: 'EC44/40 Headset (45 deg)',
      type: 'headset',
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'ZS44/28.6' },
        { role: 'headset', position: 'lower' as const, spec: 'EC44/40' },
        { role: 'crown_race', spec: '40', params: { angleDeg: 45 } },
      ],
    };
    const headsetShisOnly = {
      name: 'SHIS-Only EC44/40 Headset',
      type: 'headset',
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'ZS44/28.6' },
        { role: 'headset', position: 'lower' as const, spec: 'EC44/40' },
      ],
    };
    const fork30 = {
      name: 'Straight 30mm Fork',
      type: 'fork',
      interfaces: [
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'crown_race', spec: '30' },
      ],
    };
    const fork40_36 = {
      name: 'Tapered 40mm Fork (36 deg)',
      type: 'fork',
      interfaces: [
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'crown_race', spec: '40', params: { angleDeg: 36 } },
      ],
    };
    const fork40_45 = {
      name: 'Tapered 40mm Fork (45 deg)',
      type: 'fork',
      interfaces: [
        { role: 'steerer', spec: '28.6_threadless' },
        { role: 'crown_race', spec: '40', params: { angleDeg: 45 } },
      ],
    };

    const diamMismatch = evaluateBundleCompatibility([headsetEc44_40, fork30], undefined);
    expect(diamMismatch.status).toBe('mismatch');
    expect(diamMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    const shisMismatch = evaluateBundleCompatibility([headsetShisOnly, fork30], undefined);
    expect(shisMismatch.status).toBe('mismatch');
    expect(shisMismatch.mismatches.some((m) => m.comparison.role === 'crown_race')).toBe(true);

    const angleMismatch = evaluateBundleCompatibility([headsetEc44_40, fork40_36], undefined);
    expect(angleMismatch.status).toBe('mismatch');
    expect(angleMismatch.mismatches[0].comparison.role).toBe('crown_race');
    expect(angleMismatch.mismatches[0].comparison.reason).toContain('45 deg');
    expect(angleMismatch.mismatches[0].comparison.reason).toContain('36 deg');

    const matched = evaluateBundleCompatibility([headsetEc44_40, fork40_45], undefined);
    expect(matched.status).toBe('compatible');
    expect(matched.checkedParts).toBe(2);
    expect(matched.unknownParts).toBe(0);

    // Frame-backed build must report exactly one crown_race mismatch (no part-to-part duplicate)
    const frameBacked = evaluateBuildCompatibility([headsetEc44_40, fork40_36], {
      frame: {
        interfaces: [
          { role: 'headset', position: 'upper', spec: 'ZS44/28.6' },
          { role: 'headset', position: 'lower', spec: 'EC44/40' },
        ],
      },
    });
    expect(frameBacked.status).toBe('mismatch');
    expect(frameBacked.mismatches.filter((m) => m.comparison.role === 'crown_race')).toHaveLength(
      1,
    );

    // Frame without SHIS keeps headset unchecked even when a matching fork is present
    const frameNoShis = evaluateBuildCompatibility([headsetEc44_40, fork40_45], {
      frame: { interfaces: [{ role: 'bottom_bracket', spec: 'BSA-68' }] },
    });
    expect(frameNoShis.status).toBe('unknown');
    expect(frameNoShis.unknownParts).toBe(2);
  });

  it('cross-checks upper SHIS threadless steerer OD against fork steerer while skipping threaded/quill', () => {
    const zs44Headset = {
      name: 'ZS44/ZS56 Headset',
      type: 'headset',
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'ZS44/28.6' },
        { role: 'headset', position: 'lower' as const, spec: 'ZS56/40' },
        { role: 'crown_race', spec: '40' },
      ],
    };
    const zs44Frame = {
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'ZS44/28.6' },
        { role: 'headset', position: 'lower' as const, spec: 'ZS56/40' },
      ],
    };
    const fork318 = {
      name: '1-1/4 Tapered Fork',
      type: 'fork',
      interfaces: [
        { role: 'steerer', spec: '31.8_threadless' },
        { role: 'crown_race', spec: '40' },
      ],
    };
    const framelessMismatch = evaluateBundleCompatibility([zs44Headset, fork318], undefined);
    expect(framelessMismatch.status).toBe('mismatch');
    expect(framelessMismatch.mismatches.some((m) => m.comparison.role === 'steerer')).toBe(true);

    const frameHeadsetMismatch = evaluateBuildCompatibility([zs44Headset, fork318], {
      frame: zs44Frame,
    });
    expect(frameHeadsetMismatch.status).toBe('mismatch');
    expect(frameHeadsetMismatch.mismatches.some((m) => m.comparison.role === 'steerer')).toBe(true);

    const replacementForkMismatch = evaluateBuildCompatibility([fork318], { frame: zs44Frame });
    expect(replacementForkMismatch.status).toBe('mismatch');
    expect(replacementForkMismatch.mismatches.some((m) => m.comparison.role === 'steerer')).toBe(
      true,
    );

    // Threaded SHIS (-24tpi) + quill fork must not false-mismatch steerer
    const threadedHeadset = {
      name: 'Threaded 1 in Headset',
      type: 'headset',
      interfaces: [
        { role: 'headset', position: 'upper' as const, spec: 'EC30/25.4-24tpi' },
        { role: 'headset', position: 'lower' as const, spec: 'EC30/26.4' },
      ],
    };
    const quillFork = {
      name: 'Quill 1 in Fork',
      type: 'fork',
      interfaces: [
        { role: 'steerer', spec: '22.2_quill' },
        { role: 'crown_race', spec: '26.4' },
      ],
    };
    const threadedResult = evaluateBundleCompatibility([threadedHeadset, quillFork], undefined);
    expect(threadedResult.status).toBe('compatible');
    expect(threadedResult.mismatches).toEqual([]);

    // Bare frame + stem with no fork must remain unknown and emit UNCHECKED_FRONT_WITHOUT_FORK
    const stemOnly = evaluateBuildCompatibility(
      [
        {
          name: 'Threadless Stem',
          type: 'stem',
          interfaces: [{ role: 'steerer', spec: '28.6_threadless' }],
        },
      ],
      { frame: zs44Frame },
    );
    expect(stemOnly.status).toBe('unknown');
    expect(stemOnly.warnings.some((w) => w.code === 'UNCHECKED_FRONT_WITHOUT_FORK')).toBe(true);
  });

  it('emits CRANK_SPINDLE_SPACER_REQUIRED only for valid SRAM DUB spindle-width spacer pairings', () => {
    const dubBb = (spindleWidth: string) => ({
      name: `DUB ${spindleWidth} BB`,
      type: 'bottom_bracket',
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth } }],
    });
    const dubCrank = (spindleWidth: string) => ({
      name: `DUB ${spindleWidth} Crank`,
      type: 'crankset',
      interfaces: [{ role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth } }],
    });

    // DUB spacer-kit pairings stay compatible and emit CRANK_SPINDLE_SPACER_REQUIRED
    for (const [bbW, crankW] of [
      ['road', 'road_wide'],
      ['mtb', 'mtb_wide'],
    ] as const) {
      const res = evaluateBundleCompatibility([dubBb(bbW), dubCrank(crankW)], undefined);
      expect(res.status).toBe('compatible');
      expect(res.mismatches).toEqual([]);
      expect(res.warnings.map((w) => w.code)).toEqual(['CRANK_SPINDLE_SPACER_REQUIRED']);
      expect(res.warnings[0].partName).toBe(`DUB ${bbW} BB`);
      expect(res.warnings[0].peerPartName).toBe(`DUB ${crankW} Crank`);
    }

    // DUB road_wide crank on mtb BB fits BSA-73 with spacer warning, but still fails PF41-92 shell check
    const roadWideOnBsa73 = evaluateBuildCompatibility([dubBb('mtb'), dubCrank('road_wide')], {
      frame: { interfaces: [{ role: 'bottom_bracket', spec: 'BSA-73' }] },
    });
    expect(roadWideOnBsa73.status).toBe('compatible');
    expect(roadWideOnBsa73.mismatches).toEqual([]);
    expect(roadWideOnBsa73.warnings.map((w) => w.code)).toEqual(['CRANK_SPINDLE_SPACER_REQUIRED']);

    const roadWideOnPf92 = evaluateBuildCompatibility([dubBb('mtb'), dubCrank('road_wide')], {
      frame: { interfaces: [{ role: 'bottom_bracket', spec: 'PF41-92' }] },
    });
    expect(roadWideOnPf92.status).toBe('mismatch');
    expect(roadWideOnPf92.mismatches.map((m) => m.comparison.key)).toEqual([
      'crank_spindle::shell_width',
    ]);

    // Unsupported DUB width cross-pairings remain hard mismatches
    const dubRoadVsMtb = evaluateBundleCompatibility([dubBb('road'), dubCrank('mtb')], undefined);
    expect(dubRoadVsMtb.status).toBe('mismatch');
    expect(dubRoadVsMtb.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(true);
    expect(dubRoadVsMtb.warnings).toEqual([]);

    // Frame-less DUB BBs enforce bottom_bracket shell compatibility before downgrading to a warning
    const pf865RoadWideBb = {
      name: 'PF41-86.5 DUB road_wide BB',
      type: 'bottom_bracket',
      interfaces: [
        { role: 'bottom_bracket', spec: 'PF41-86.5' },
        { role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'road_wide' } },
      ],
    };
    const pf865WithMtbWide = evaluateBundleCompatibility(
      [pf865RoadWideBb, dubCrank('mtb_wide')],
      undefined,
    );
    expect(pf865WithMtbWide.status).toBe('mismatch');
    expect(pf865WithMtbWide.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(
      true,
    );
    expect(pf865WithMtbWide.warnings).toEqual([]);

    const pf92MtbBb = {
      name: 'PF41-92 DUB mtb BB',
      type: 'bottom_bracket',
      interfaces: [
        { role: 'bottom_bracket', spec: 'PF41-92' },
        { role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'mtb' } },
      ],
    };
    const pf92WithRoadWide = evaluateBundleCompatibility(
      [pf92MtbBb, dubCrank('road_wide')],
      undefined,
    );
    expect(pf92WithRoadWide.status).toBe('mismatch');
    expect(pf92WithRoadWide.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(
      true,
    );
    expect(pf92WithRoadWide.warnings).toEqual([]);

    // BSA-68/BSA-73 DUB mtb BB accepts DUB road crank on BSA-68 with spacer warning, rejects on BSA-73
    const bsaMtbBb = {
      name: 'BSA-68/73 DUB mtb BB',
      type: 'bottom_bracket',
      interfaces: [
        { role: 'bottom_bracket', spec: 'BSA-68' },
        { role: 'bottom_bracket', spec: 'BSA-73' },
        { role: 'crank_spindle', spec: 'DUB-28.99', params: { spindleWidth: 'mtb' } },
      ],
    };
    const roadOnBsa68 = evaluateBuildCompatibility([bsaMtbBb, dubCrank('road')], {
      frame: { interfaces: [{ role: 'bottom_bracket', spec: 'BSA-68' }] },
    });
    expect(roadOnBsa68.status).toBe('compatible');
    expect(roadOnBsa68.mismatches).toEqual([]);
    expect(roadOnBsa68.warnings.map((w) => w.code)).toEqual(['CRANK_SPINDLE_SPACER_REQUIRED']);
    expect(roadOnBsa68.warnings[0].message).toContain('DUB spacer/fit kit');

    const roadOnBsa73 = evaluateBuildCompatibility([bsaMtbBb, dubCrank('road')], {
      frame: { interfaces: [{ role: 'bottom_bracket', spec: 'BSA-73' }] },
    });
    expect(roadOnBsa73.status).toBe('mismatch');
    expect(roadOnBsa73.mismatches.map((m) => m.comparison.key)).toEqual([
      'crank_spindle::shell_width',
    ]);

    // Non-DUB specs (HTII-24, 30mm) are not spacer-compatible and remain hard mismatches
    for (const spec of ['HTII-24', '30mm'] as const) {
      const nonDubMismatch = evaluateBundleCompatibility(
        [
          {
            name: `${spec} road BB`,
            type: 'bottom_bracket',
            interfaces: [{ role: 'crank_spindle', spec, params: { spindleWidth: 'road' } }],
          },
          {
            name: `${spec} mtb Crank`,
            type: 'crankset',
            interfaces: [{ role: 'crank_spindle', spec, params: { spindleWidth: 'mtb' } }],
          },
        ],
        undefined,
      );
      expect(nonDubMismatch.status).toBe('mismatch');
      expect(nonDubMismatch.mismatches.some((m) => m.comparison.role === 'crank_spindle')).toBe(
        true,
      );
      expect(nonDubMismatch.warnings).toEqual([]);
    }

    // Exact DUB spindle-width matches stay compatible with zero warnings
    for (const width of ['road', 'mtb_wide'] as const) {
      const exact = evaluateBundleCompatibility([dubBb(width), dubCrank(width)], undefined);
      expect(exact.status).toBe('compatible');
      expect(exact.mismatches).toEqual([]);
      expect(exact.warnings).toEqual([]);
    }
  });

  it('checks derailleur supportedSpeeds, shifter.rearSpeeds, and N-way speed intersection', () => {
    const rd1011 = {
      name: '10/11s RD',
      type: 'rear_derailleur',
      rearDerailleur: { supportedSpeeds: [10, 11] },
    };
    const fd1011 = {
      name: '10/11s FD',
      type: 'front_derailleur',
      frontDerailleur: { supportedSpeeds: [10, 11] },
    };
    const cas10 = { name: '10s Cassette', type: 'cassette', cassette: { speeds: 10 } };
    const cas11 = { name: '11s Cassette', type: 'cassette', cassette: { speeds: 11 } };
    const cas12 = { name: '12s Cassette', type: 'cassette', cassette: { speeds: 12 } };
    const shifter10 = { name: '10s Rear Shifter', type: 'shifter', shifter: { rearSpeeds: 10 } };

    expect(evaluateBundleCompatibility([rd1011, cas10], undefined).status).toBe('compatible');
    expect(evaluateBundleCompatibility([rd1011, cas11], undefined).status).toBe('compatible');
    const rdVs12 = evaluateBundleCompatibility([rd1011, cas12], undefined);
    expect(rdVs12.status).toBe('mismatch');
    expect(rdVs12.mismatches.map((m) => m.comparison.key)).toContain('drivetrain::speeds');

    const ok10 = evaluateBundleCompatibility([fd1011, rd1011, cas10, shifter10], undefined);
    expect(ok10.status).toBe('compatible');
    expect(ok10.mismatches).toEqual([]);

    const badShifterCas = evaluateBundleCompatibility(
      [fd1011, rd1011, cas11, shifter10],
      undefined,
    );
    expect(badShifterCas.status).toBe('mismatch');
    expect(badShifterCas.mismatches.map((m) => m.comparison.key)).toContain('drivetrain::speeds');

    const fd910 = {
      name: '9/10s FD',
      type: 'front_derailleur',
      frontDerailleur: { supportedSpeeds: [9, 10] },
    };
    const fdMismatch = evaluateBundleCompatibility([fd910, rd1011, cas11], undefined);
    expect(fdMismatch.status).toBe('mismatch');
    expect(fdMismatch.mismatches.map((m) => m.comparison.key)).toContain(
      'front_derailleur::speeds',
    );

    // 3-way pairwise-overlapping empty intersection: [9,10] ∩ [10,11] ∩ [9,11] = ∅
    const rd911 = {
      name: '9/11s RD',
      type: 'rear_derailleur',
      rearDerailleur: { supportedSpeeds: [9, 11] },
    };
    const emptyIntersection = evaluateBundleCompatibility([fd910, rd1011, rd911], undefined);
    expect(emptyIntersection.status).toBe('mismatch');
    expect(emptyIntersection.mismatches.map((m) => m.comparison.key)).toContain('drivetrain::speeds');
    expect(emptyIntersection.mismatches[0].comparison.reason).toContain('No common drivetrain speed');

    const axsPod = {
      name: 'AXS Wireless Pod',
      type: 'shifter',
      interfaces: [{ role: 'shift_actuation', spec: 'sram_axs' }],
    };
    const rd13 = {
      name: '13s XPLR RD',
      type: 'rear_derailleur',
      rearDerailleur: { supportedSpeeds: [13] },
      interfaces: [{ role: 'shift_actuation', spec: 'sram_axs' }],
    };
    const cas13 = { name: '13s Cassette', type: 'cassette', cassette: { speeds: 13 } };
    expect(evaluateBundleCompatibility([axsPod, rd13, cas13], undefined).status).toBe('compatible');
  });

  it('mismatches cassette_indexing across shared chain_profile and keeps shift_actuation parity with registry', () => {
    const hgCassette = {
      name: '11s HG Road Cassette',
      type: 'cassette',
      cassette: { speeds: 11 },
      interfaces: [
        { role: 'freehub', spec: 'HG-11' },
        { role: 'chain_profile', spec: 'standard_11' },
        { role: 'cassette_indexing', spec: 'hg' },
      ],
    };
    const linkglideRd = {
      name: 'LINKGLIDE RD',
      type: 'rear_derailleur',
      rearDerailleur: { supportedSpeeds: [11] },
      interfaces: [
        { role: 'derailleur_hanger', spec: 'standard' },
        { role: 'shift_actuation', position: 'rear' as const, spec: 'shimano_linkglide_mech' },
        { role: 'chain_profile', spec: 'standard_11' },
        { role: 'cassette_indexing', spec: 'shimano_linkglide' },
      ],
    };
    const res = evaluateBundleCompatibility([hgCassette, linkglideRd], undefined);
    expect(res.status).toBe('mismatch');
    expect(res.mismatches.map((m) => m.comparison.role)).toEqual(['cassette_indexing']);

    // Registry parity: compatibility.ts mirrors interfaces.json shift_actuation.actuationBySpec
    const shiftDef = getInterfaceRoleDefinition('shift_actuation');
    const canonicalSpecs = shiftDef?.canonicalSpecs ?? [];
    expect(canonicalSpecs.length).toBeGreaterThan(0);
    const electronicOnlyFrame = {
      drivetrain: { mechanicalShiftingCompatible: false },
    };
    for (const spec of canonicalSpecs) {
      const actuation = getShiftActuationType(spec);
      expect(actuation === 'mechanical' || actuation === 'electronic', spec).toBe(true);
      const shifter = {
        name: `Shifter (${spec})`,
        type: 'shifter',
        interfaces: [{ role: 'shift_actuation', spec }],
      };
      const check = evaluateBuildCompatibility([shifter], { frame: electronicOnlyFrame });
      if (actuation === 'mechanical') {
        expect(check.status, spec).toBe('mismatch');
        expect(check.mismatches.map((m) => m.comparison.key), spec).toEqual([
          'drivetrain::mechanical_shifting',
        ]);
      } else {
        expect(check.mismatches, spec).toEqual([]);
      }
    }
  });
});
