import { describe, expect, it } from 'vitest';
import {
  evaluateBundleCompatibility,
  matchInterfaces,
  resolveBikeInterfaces,
} from '../compatibility.js';
import type { Interface } from '../types.js';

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
});
