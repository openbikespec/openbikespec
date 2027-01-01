import type {
  BrakeDimensions,
  CassetteDimensions,
  Clearance,
  CranksetDimensions,
  Fork,
  FrameDrivetrainLimits,
  FrontDerailleurDimensions,
  Interface,
  NumberRange,
  RearDerailleurDimensions,
  RotorDimensions,
  SeatpostDimensions,
  ShifterDimensions,
  TireDimensions,
} from './types.js';

export type InterfaceMatchStatus = 'compatible' | 'mismatch' | 'unknown';
export type BundleCompatibilityStatus =
  | 'compatible'
  | 'no_known_conflicts'
  | 'mismatch'
  | 'unknown';

export const COMPATIBILITY_WARNING_CODES = [
  'ROTOR_POSITION_LIMIT',
  'SEATPOST_FULL_INSERTION',
  'TIRE_POSITION_CLEARANCE',
  'TIRE_RIM_WIDTH_RECOMMENDATION',
  'ROTOR_THICKNESS_RECOMMENDATION',
  'FREEHUB_SPACER_REQUIRED',
  'CRANK_SPINDLE_SPACER_REQUIRED',
  'FRONT_DERAILLEUR_CHAINLINE',
  'UNDECLARED_WHEEL_SIZE',
  'UNCHECKED_FRONT_WITHOUT_FORK',
  'DRIVETRAIN_MIN_LOW_COG',
  'HOOKLESS_COMPATIBILITY_UNVERIFIED',
  'DROPPER_EXTERNAL_ON_INTERNAL',
  'MIXED_WHEEL_TIRE_COVERAGE',
  'FORK_TRAVEL_BELOW_MIN',
  'FRAME_CHAINLINE_RANGE',
  'FRAME_MIN_SEATPOST_INSERTION',
] as const;

export const VERDICT_DESCRIPTIONS: Readonly<Record<BundleCompatibilityStatus, string>> = {
  compatible:
    'Every part matched at least one check with no hard conflicts; warnings may still apply.',
  no_known_conflicts:
    'No hard conflicts, but at least one part had no published interface to check.',
  mismatch:
    'At least one overlapping interface, mating pair, or dimensional limit conflicts.',
  unknown: 'Not enough published interface data to evaluate the build.',
};

export interface InterfaceRoleComparison {
  key: string;
  role: string;
  position?: string;
  specsA: string[];
  specsB: string[];
  status: 'compatible' | 'mismatch';
  reason?: string;
}

export interface InterfaceMatchResult {
  status: InterfaceMatchStatus;
  matched: InterfaceRoleComparison[];
  mismatched: InterfaceRoleComparison[];
}

function groupByRole(interfaces: readonly Interface[]): Map<string, Interface[]> {
  const map = new Map<string, Interface[]>();
  for (const iface of interfaces) {
    const list = map.get(iface.role);
    if (list) {
      list.push(iface);
    } else {
      map.set(iface.role, [iface]);
    }
  }
  return map;
}

function filterEntriesForComparison(
  entries: readonly Interface[],
  position: string | undefined,
  sharedSpecs: ReadonlySet<string>,
): Interface[] {
  return entries.filter((entry) => {
    if (!sharedSpecs.has(entry.spec)) {
      return false;
    }
    if (position === undefined) {
      return true;
    }
    return entry.position === undefined || entry.position === position;
  });
}

const SPACER_COMPATIBLE_SPINDLE_WIDTHS: Readonly<
  Record<
    string,
    ReadonlyArray<{
      widths: readonly [string, string];
      requireExplicitShell?: boolean;
    }>
  >
> = {
  'DUB-28.99': [
    { widths: ['road', 'road_wide'] },
    { widths: ['mtb', 'mtb_wide'] },
    { widths: ['road_wide', 'mtb'] },
    { widths: ['road_wide', 'mtb_wide'] },
    { widths: ['road', 'mtb'], requireExplicitShell: true },
    { widths: ['road', 'mtb_wide'], requireExplicitShell: true },
  ],
};

const SPACER_COMPATIBLE_FREEHUBS: ReadonlyArray<{
  hub: string;
  cassette: string;
  spacerMm: number;
}> = [
  { hub: 'XDR', cassette: 'XD', spacerMm: 1.85 },
  { hub: 'HG-11', cassette: 'HG', spacerMm: 1.85 },
];

function checkMatchedParams(
  role: string,
  entriesA: readonly Interface[],
  entriesB: readonly Interface[],
): string | undefined {
  if (role === 'handlebar_clamp') {
    let sawPair = false;
    let anyFits = false;
    let lastReason: string | undefined;

    for (const a of entriesA) {
      for (const b of entriesB) {
        const aClamp = a.params?.clampWidthMm;
        const bMax = b.params?.maxClampWidthMm;
        if (typeof aClamp === 'number' && typeof bMax === 'number') {
          sawPair = true;
          if (aClamp <= bMax) {
            anyFits = true;
          } else {
            lastReason = `Stem clamp width (${aClamp}mm) exceeds handlebar max clamp width (${bMax}mm).`;
          }
        }
        const bClamp = b.params?.clampWidthMm;
        const aMax = a.params?.maxClampWidthMm;
        if (typeof bClamp === 'number' && typeof aMax === 'number') {
          sawPair = true;
          if (bClamp <= aMax) {
            anyFits = true;
          } else {
            lastReason = `Stem clamp width (${bClamp}mm) exceeds handlebar max clamp width (${aMax}mm).`;
          }
        }
      }
    }
    if (sawPair && !anyFits) {
      return lastReason;
    }
  } else if (role === 'axle') {
    let sawPitchPair = false;
    let anyPitchFits = false;
    let lastPitchReason: string | undefined;

    for (const a of entriesA) {
      for (const b of entriesB) {
        const pA = a.params?.threadPitchMm;
        const pB = b.params?.threadPitchMm;
        if (typeof pA === 'number' && typeof pB === 'number') {
          sawPitchPair = true;
          if (pA === pB) {
            anyPitchFits = true;
          } else {
            lastPitchReason = `Axle thread pitch (${pA}mm) does not match (${pB}mm).`;
          }
        }
      }
    }

    if (sawPitchPair && !anyPitchFits) {
      return lastPitchReason;
    }
  } else if (role === 'crank_spindle') {
    let sawWidthPair = false;
    let anyWidthFits = false;
    let lastWidthReason: string | undefined;

    for (const a of entriesA) {
      for (const b of entriesB) {
        const wA = a.params?.spindleWidth;
        const wB = b.params?.spindleWidth;
        if (typeof wA === 'string' && typeof wB === 'string') {
          sawWidthPair = true;
          if (wA === wB) {
            anyWidthFits = true;
          } else {
            lastWidthReason = `Crank spindle width "${wA}" does not match "${wB}".`;
          }
        }
      }
    }

    if (sawWidthPair && !anyWidthFits) {
      return lastWidthReason;
    }
  } else if (role === 'crown_race') {
    let sawAnglePair = false;
    let anyAngleFits = false;
    let lastAngleReason: string | undefined;

    for (const a of entriesA) {
      for (const b of entriesB) {
        const angleA = a.params?.angleDeg;
        const angleB = b.params?.angleDeg;
        if (typeof angleA === 'number' && typeof angleB === 'number') {
          sawAnglePair = true;
          if (angleA === angleB) {
            anyAngleFits = true;
          } else {
            lastAngleReason = `Crown race bevel angle (${angleA} deg) does not match (${angleB} deg).`;
          }
        }
      }
    }

    if (sawAnglePair && !anyAngleFits) {
      return lastAngleReason;
    }
  }

  return undefined;
}

function compareSpecSets(
  role: string,
  position: string | undefined,
  specsA: Set<string>,
  specsB: Set<string>,
  entriesA: readonly Interface[],
  entriesB: readonly Interface[],
  matched: InterfaceRoleComparison[],
  mismatched: InterfaceRoleComparison[],
): void {
  if (specsA.size === 0 || specsB.size === 0) {
    return;
  }
  const sharedSpecs = new Set<string>();
  for (const spec of specsA) {
    if (specsB.has(spec)) {
      sharedSpecs.add(spec);
    }
  }

  const hasOverlap = sharedSpecs.size > 0;
  let paramReason: string | undefined;
  if (hasOverlap) {
    const matchedA = filterEntriesForComparison(entriesA, position, sharedSpecs);
    const matchedB = filterEntriesForComparison(entriesB, position, sharedSpecs);
    paramReason = checkMatchedParams(role, matchedA, matchedB);
  }

  const compatible = hasOverlap && !paramReason;
  const record: InterfaceRoleComparison = {
    key: position ? `${role}::${position}` : role,
    role,
    ...(position ? { position } : {}),
    specsA: Array.from(specsA),
    specsB: Array.from(specsB),
    status: compatible ? 'compatible' : 'mismatch',
    ...(paramReason ? { reason: paramReason } : {}),
  };
  if (compatible) {
    matched.push(record);
  } else {
    mismatched.push(record);
  }
}

function partitionByPosition(entries: readonly Interface[]): {
  byPosition: Map<string, Set<string>>;
  unpositioned: Set<string>;
  allSpecs: Set<string>;
} {
  const byPosition = new Map<string, Set<string>>();
  const unpositioned = new Set<string>();
  const allSpecs = new Set<string>();

  for (const entry of entries) {
    allSpecs.add(entry.spec);
    if (entry.position) {
      let set = byPosition.get(entry.position);
      if (!set) {
        set = new Set<string>();
        byPosition.set(entry.position, set);
      }
      set.add(entry.spec);
    } else {
      unpositioned.add(entry.spec);
    }
  }

  return { byPosition, unpositioned, allSpecs };
}

function unionSets(a: Set<string> | undefined, b: Set<string>): Set<string> {
  const result = new Set<string>();
  if (a) {
    for (const value of a) {
      result.add(value);
    }
  }
  for (const value of b) {
    result.add(value);
  }
  return result;
}

const SHIS_LOWER_CROWN_RACE_RE = /^(?:EC|ZS|IS)\d{2}(?:\.\d)?\/(\d{2}(?:\.\d)?)$/;
const SHIS_UPPER_THREADLESS_STEERER_RE = /^(?:EC|ZS|IS)\d{2}(?:\.\d)?\/(\d{2}(?:\.\d)?)$/;

function extractShisCrownRaces(entries: readonly Interface[]): Interface[] {
  const derived: Interface[] = [];
  for (const entry of entries) {
    if (entry.role === 'headset' && entry.position === 'lower') {
      const match = SHIS_LOWER_CROWN_RACE_RE.exec(entry.spec);
      if (match) {
        derived.push({ role: 'crown_race', spec: match[1] });
      }
    }
  }
  return derived;
}

function extractShisUpperThreadlessSteerers(entries: readonly Interface[]): Interface[] {
  const derived: Interface[] = [];
  for (const entry of entries) {
    if (entry.role === 'headset' && entry.position === 'upper') {
      const match = SHIS_UPPER_THREADLESS_STEERER_RE.exec(entry.spec);
      if (match) {
        derived.push({ role: 'steerer', spec: `${match[1]}_threadless` });
      }
    }
  }
  return derived;
}

function isHeadsetMissingFrameCheck(
  part: CompatibilityPart,
  matched: readonly InterfaceRoleComparison[],
): boolean {
  const requiredPositions = new Set<string>();
  for (const iface of part.interfaces ?? []) {
    if (iface.role === 'headset' && iface.position !== undefined) {
      requiredPositions.add(iface.position);
    }
  }
  if (requiredPositions.size === 0) {
    return !matched.some((m) => m.role === 'headset');
  }
  for (const pos of requiredPositions) {
    if (
      !matched.some(
        (m) => m.role === 'headset' && (m.position === pos || m.position === undefined),
      )
    ) {
      return true;
    }
  }
  return false;
}

function checkHeadsetUpperSteerer(
  headsetSideInterfaces: readonly Interface[] | undefined,
  forkSideInterfaces: readonly Interface[] | undefined,
  partName: string,
  peerPartName: string | undefined,
  mismatches: BundleCompatibilityResult['mismatches'],
): InterfaceMatchStatus {
  if (!headsetSideInterfaces || !forkSideInterfaces) {
    return 'unknown';
  }
  const derivedUpper = extractShisUpperThreadlessSteerers(headsetSideInterfaces);
  if (derivedUpper.length === 0) {
    return 'unknown';
  }
  const forkThreadlessSteerers = forkSideInterfaces.filter(
    (iface) => iface.role === 'steerer' && iface.spec.endsWith('_threadless'),
  );
  if (forkThreadlessSteerers.length === 0) {
    return 'unknown';
  }
  const res = matchInterfaces(derivedUpper, forkThreadlessSteerers);
  for (const mismatch of res.mismatched) {
    mismatches.push({
      partName,
      ...(peerPartName ? { peerPartName } : {}),
      comparison: {
        ...mismatch,
        reason: `Upper headset SHIS steerer OD (${mismatch.specsA.join(', ')}) does not match fork steerer (${mismatch.specsB.join(', ')}).`,
      },
    });
  }
  return res.status;
}

/**
 * Matches two sets of Interface records by role using exact canonical token intersection.
 * Explicit positions compare only against the same position (plus any unpositioned entries).
 * When an unpositioned entry faces positioned entries on the other side, it matches if any
 * position overlaps and mismatches only when none overlap.
 * When one side declares `crown_race` and the other declares lower `headset` SHIS codes,
 * accepted crown-race diameters are derived from the SHIS suffix.
 * Overlapping `handlebar_clamp`, `axle`, `crank_spindle`, and `crown_race` pairs also
 * enforce compatible `params`.
 */
export function matchInterfaces(
  interfacesA: readonly Interface[] | undefined,
  interfacesB: readonly Interface[] | undefined,
): InterfaceMatchResult {
  if (!interfacesA || interfacesA.length === 0 || !interfacesB || interfacesB.length === 0) {
    return { status: 'unknown', matched: [], mismatched: [] };
  }

  const groupA = groupByRole(interfacesA);
  const groupB = groupByRole(interfacesB);
  if (groupA.has('crown_race') && !groupB.has('crown_race')) {
    const derived = extractShisCrownRaces(interfacesB);
    if (derived.length > 0) {
      groupB.set('crown_race', derived);
    }
  } else if (groupB.has('crown_race') && !groupA.has('crown_race')) {
    const derived = extractShisCrownRaces(interfacesA);
    if (derived.length > 0) {
      groupA.set('crown_race', derived);
    }
  }
  const matched: InterfaceRoleComparison[] = [];
  const mismatched: InterfaceRoleComparison[] = [];

  for (const [role, entriesA] of groupA.entries()) {
    const entriesB = groupB.get(role);
    if (!entriesB) {
      continue;
    }

    const partA = partitionByPosition(entriesA);
    const partB = partitionByPosition(entriesB);

    if (partA.byPosition.size === 0 && partB.byPosition.size === 0) {
      compareSpecSets(
        role,
        undefined,
        partA.unpositioned,
        partB.unpositioned,
        entriesA,
        entriesB,
        matched,
        mismatched,
      );
      continue;
    }

    const sharedPositions: string[] = [];
    for (const pos of partA.byPosition.keys()) {
      if (partB.byPosition.has(pos)) {
        sharedPositions.push(pos);
      }
    }

    for (const pos of sharedPositions) {
      const specsA = unionSets(partA.byPosition.get(pos), partA.unpositioned);
      const specsB = unionSets(partB.byPosition.get(pos), partB.unpositioned);
      compareSpecSets(role, pos, specsA, specsB, entriesA, entriesB, matched, mismatched);
    }

    const bHasUnmatchedPos = Array.from(partB.byPosition.keys()).some(
      (pos) => !partA.byPosition.has(pos),
    );
    const aHasUnmatchedPos = Array.from(partA.byPosition.keys()).some(
      (pos) => !partB.byPosition.has(pos),
    );

    if (partA.unpositioned.size > 0 && (sharedPositions.length === 0 || bHasUnmatchedPos)) {
      compareSpecSets(
        role,
        undefined,
        partA.unpositioned,
        partB.allSpecs,
        entriesA,
        entriesB,
        matched,
        mismatched,
      );
    } else if (partB.unpositioned.size > 0 && (sharedPositions.length === 0 || aHasUnmatchedPos)) {
      compareSpecSets(
        role,
        undefined,
        partA.allSpecs,
        partB.unpositioned,
        entriesA,
        entriesB,
        matched,
        mismatched,
      );
    }
  }

  const status: InterfaceMatchStatus =
    mismatched.length > 0
      ? 'mismatch'
      : matched.length > 0
        ? 'compatible'
        : 'unknown';

  return { status, matched, mismatched };
}

/**
 * Merges bare-frame interfaces with an installed fork's interfaces so callers can check
 * components mounted onto the bike (such as front calipers or stems). Never pass a
 * replacement fork against the result of resolveBikeInterfaces(frame, stockFork); evaluate
 * replacement forks against frame.interfaces alone or pass { frame, stockFork } to
 * evaluateBundleCompatibility.
 */
export function resolveBikeInterfaces(
  frame: { interfaces?: readonly Interface[] } | undefined,
  fork?: { interfaces?: readonly Interface[] } | undefined,
): Interface[] {
  return [...(frame?.interfaces ?? []), ...(fork?.interfaces ?? [])];
}

function withImpliedFrameDerailleurHangers(
  interfaces: readonly Interface[] | undefined,
): readonly Interface[] | undefined {
  if (!interfaces || interfaces.length === 0) {
    return interfaces;
  }
  const hasUdh = interfaces.some(
    (iface) => iface.role === 'derailleur_hanger' && iface.spec === 'UDH',
  );
  if (!hasUdh) {
    return interfaces;
  }
  const hasStandard = interfaces.some(
    (iface) => iface.role === 'derailleur_hanger' && iface.spec === 'standard',
  );
  if (hasStandard) {
    return interfaces;
  }
  return [...interfaces, { role: 'derailleur_hanger', spec: 'standard' }];
}

export interface BikeCompatibilityTarget {
  frame?: {
    interfaces?: readonly Interface[];
    clearances?: readonly Clearance[];
    drivetrain?: FrameDrivetrainLimits;
    forkTravelRangeMm?: NumberRange;
    maxForkAxleToCrownMm?: number;
  };
  stockFork?: {
    interfaces?: readonly Interface[];
    clearances?: readonly Clearance[];
  };
  stockShock?: {
    interfaces?: readonly Interface[];
  };
}

export interface CompatibilityPart {
  name: string;
  type?: string;
  interfaces?: readonly Interface[];
  clearances?: readonly Clearance[];
  fork?: Fork;
  seatpost?: SeatpostDimensions;
  rotor?: RotorDimensions;
  tire?: TireDimensions;
  brake?: BrakeDimensions;
  crankset?: CranksetDimensions;
  cassette?: CassetteDimensions;
  rearDerailleur?: RearDerailleurDimensions;
  frontDerailleur?: FrontDerailleurDimensions;
  shifter?: ShifterDimensions;
}

export interface CompatibilityWarning {
  partName: string;
  peerPartName?: string;
  code: (typeof COMPATIBILITY_WARNING_CODES)[number];
  message: string;
}

export interface BundleCompatibilityResult {
  status: BundleCompatibilityStatus;
  checkedParts: number;
  unknownParts: number;
  mismatches: Array<{
    partName: string;
    peerPartName?: string;
    comparison: InterfaceRoleComparison;
  }>;
  warnings: CompatibilityWarning[];
}

const PART_TO_PART_MATING_RULES: ReadonlyArray<{
  role: string;
  groupA: ReadonlySet<string>;
  groupB: ReadonlySet<string>;
}> = [
  { role: 'handlebar_clamp', groupA: new Set(['stem']), groupB: new Set(['handlebar']) },
  {
    role: 'control_clamp',
    groupA: new Set(['handlebar']),
    groupB: new Set(['shifter', 'brake_lever', 'shift_brake_lever', 'brake', 'dropper_lever']),
  },
  { role: 'crank_spindle', groupA: new Set(['bottom_bracket']), groupB: new Set(['crankset']) },
  { role: 'freehub', groupA: new Set(['wheelset', 'hub']), groupB: new Set(['cassette']) },
  { role: 'rotor_mount', groupA: new Set(['wheelset', 'hub']), groupB: new Set(['rotor']) },
  { role: 'spoke_holes', groupA: new Set(['rim']), groupB: new Set(['hub']) },
  { role: 'wheel_bsd', groupA: new Set(['wheelset', 'rim']), groupB: new Set(['tire']) },
  {
    role: 'brake_actuation',
    groupA: new Set(['brake_lever', 'shift_brake_lever']),
    groupB: new Set(['brake_caliper', 'brake']),
  },
  {
    role: 'shift_actuation',
    groupA: new Set(['shifter', 'shift_brake_lever']),
    groupB: new Set(['rear_derailleur', 'front_derailleur']),
  },
  {
    role: 'chain_profile',
    groupA: new Set(['chain']),
    groupB: new Set(['cassette', 'crankset', 'rear_derailleur', 'front_derailleur']),
  },
  {
    role: 'chain_profile',
    groupA: new Set(['cassette']),
    groupB: new Set(['crankset', 'rear_derailleur']),
  },
  {
    role: 'chain_profile',
    groupA: new Set(['crankset']),
    groupB: new Set(['rear_derailleur', 'front_derailleur']),
  },
  { role: 'cassette_indexing', groupA: new Set(['cassette']), groupB: new Set(['rear_derailleur']) },
];

const ROAD_68_SHELLS = new Set([
  'BSA-68',
  'T47-68',
  'T47-85.5',
  'T47-86.5',
  'T47A-79',
  'PF41-86.5',
  'PF30-68',
  'BB30-68',
  'BBright-79',
]);
const ROAD_ONLY_INTERNAL_SHELLS = new Set([
  'PF41-86.5',
  'T47-85.5',
  'T47-86.5',
  'T47A-79',
  'BBright-79',
]);

function isSpindleWidthCompatibleWithShells(
  spindleWidth: string,
  bbSpecs: readonly string[],
): boolean {
  if (bbSpecs.length === 0) {
    return true;
  }
  if (spindleWidth === 'road') {
    return bbSpecs.some((spec) => ROAD_68_SHELLS.has(spec));
  }
  if (spindleWidth === 'mtb' || spindleWidth === 'mtb_wide') {
    return !bbSpecs.every((spec) => ROAD_ONLY_INTERNAL_SHELLS.has(spec));
  }
  if (spindleWidth === 'road_wide') {
    return !bbSpecs.every((spec) => spec === 'PF41-92');
  }
  return true;
}

function checkCranksetShellWidth(
  part: CompatibilityPart,
  frameInterfaces: readonly Interface[] | undefined,
  mismatches: BundleCompatibilityResult['mismatches'],
): boolean {
  if (part.type !== 'crankset' || !frameInterfaces) {
    return false;
  }
  const spindleWidths = (part.interfaces ?? [])
    .filter((iface) => iface.role === 'crank_spindle' && typeof iface.params?.spindleWidth === 'string')
    .map((iface) => String(iface.params?.spindleWidth));
  if (spindleWidths.length === 0) {
    return false;
  }

  const bbSpecs = frameInterfaces
    .filter((iface) => iface.role === 'bottom_bracket')
    .map((iface) => iface.spec);
  if (bbSpecs.length === 0) {
    return false;
  }

  const supportsRoad68 = bbSpecs.some((spec) => ROAD_68_SHELLS.has(spec));
  const roadOnlyInternal = bbSpecs.every((spec) => ROAD_ONLY_INTERNAL_SHELLS.has(spec));
  const pf92Only = bbSpecs.every((spec) => spec === 'PF41-92');

  let reason: string | undefined;
  if (spindleWidths.includes('road') && !supportsRoad68) {
    reason = `Road crank spindle does not fit frame bottom bracket shell (${bbSpecs.join(', ')}).`;
  } else if (
    (spindleWidths.includes('mtb') || spindleWidths.includes('mtb_wide')) &&
    roadOnlyInternal
  ) {
    reason = `MTB crank spindle does not fit road bottom bracket shell (${bbSpecs.join(', ')}).`;
  } else if (spindleWidths.includes('road_wide') && pf92Only) {
    reason = `Road Wide crank spindle does not fit PF41-92 shell (${bbSpecs.join(', ')}).`;
  }

  if (reason) {
    mismatches.push({
      partName: part.name,
      comparison: {
        key: 'crank_spindle::shell_width',
        role: 'crank_spindle',
        specsA: spindleWidths,
        specsB: bbSpecs,
        status: 'mismatch',
        reason,
      },
    });
  }

  return true;
}

function checkRotorLimit(
  part: CompatibilityPart,
  targetInterfaces: readonly Interface[] | undefined,
  mismatches: BundleCompatibilityResult['mismatches'],
  warnings: CompatibilityWarning[],
): boolean {
  const diameterMm = part.rotor?.diameterMm;
  if (part.type !== 'rotor' || typeof diameterMm !== 'number' || !targetInterfaces) {
    return false;
  }

  const rotorPositions = new Set<string>();
  for (const iface of part.interfaces ?? []) {
    if (iface.role === 'rotor_mount' && iface.position) {
      rotorPositions.add(iface.position);
    }
  }

  const candidateMounts = targetInterfaces.filter((iface) => {
    if (iface.role !== 'brake_mount') {
      return false;
    }
    const hasBound =
      typeof iface.params?.nativeRotorMm === 'number' ||
      typeof iface.params?.maxRotorMm === 'number';
    if (!hasBound) {
      return false;
    }
    if (rotorPositions.size === 0 || !iface.position) {
      return true;
    }
    return rotorPositions.has(iface.position);
  });

  if (candidateMounts.length === 0) {
    return false;
  }

  const accepting: Interface[] = [];
  const rejecting: Array<{ mount: Interface; reason: string }> = [];

  for (const mount of candidateMounts) {
    const nativeMm = mount.params?.nativeRotorMm;
    const maxMm = mount.params?.maxRotorMm;
    const label = mount.position ?? 'unspecified';
    if (typeof maxMm === 'number' && diameterMm > maxMm) {
      rejecting.push({ mount, reason: `${label} max ${maxMm}mm` });
    } else if (typeof nativeMm === 'number' && diameterMm < nativeMm) {
      rejecting.push({ mount, reason: `${label} native ${nativeMm}mm` });
    } else {
      accepting.push(mount);
    }
  }

  if (rejecting.length === 0) {
    return true;
  }

  const limits = rejecting.map((r) => r.reason);
  if (accepting.length === 0) {
    mismatches.push({
      partName: part.name,
      comparison: {
        key: 'brake_mount::rotor_limit',
        role: 'brake_mount',
        specsA: [`${diameterMm}mm`],
        specsB: limits,
        status: 'mismatch',
        reason: `Rotor diameter (${diameterMm}mm) is outside brake mount limits (${limits.join(', ')}).`,
      },
    });
  } else {
    warnings.push({
      partName: part.name,
      code: 'ROTOR_POSITION_LIMIT',
      message: `Rotor diameter (${diameterMm}mm) is incompatible with ${limits.join(', ')}.`,
    });
  }

  return true;
}

const FORK_OWNED_FRONT_ROLES: ReadonlySet<string> = new Set([
  'axle',
  'brake_mount',
  'wheel_bsd',
]);

// Mirrored from spec/v0.1/registries/interfaces.json shift_actuation.actuationBySpec so
// dist/src/compatibility.js stays zero-import for standalone browser consumption. Parity is
// enforced by src/__tests__/compatibility.test.ts.
const MECHANICAL_SHIFT_ACTUATIONS: ReadonlySet<string> = new Set([
  'shimano_mtb_12_mech',
  'shimano_road_12_mech',
  'shimano_road_1_4_mech',
  'shimano_road_toggle_front_mech',
  'shimano_linkglide_mech',
  'shimano_cues_flat_mech',
  'sram_t_type_mech',
  'microshift_advent_x',
]);

const SHIFTING_PART_TYPES: ReadonlySet<string> = new Set([
  'shifter',
  'shift_brake_lever',
  'rear_derailleur',
  'front_derailleur',
]);

const FRAME_CHAINLINE_TOLERANCE_MM = 1;

function isMechanicalShiftActuation(spec: string): boolean {
  return MECHANICAL_SHIFT_ACTUATIONS.has(spec) || spec.endsWith('_mech');
}

function checkFrameForkLimits(
  part: CompatibilityPart,
  frame: BikeCompatibilityTarget['frame'],
  mismatches: BundleCompatibilityResult['mismatches'],
  warnings: CompatibilityWarning[],
): boolean {
  if (part.type !== 'fork' || !part.fork || !frame) {
    return false;
  }

  let checked = false;
  const { travelMm, axleToCrownMm } = part.fork;

  if (frame.forkTravelRangeMm && typeof travelMm === 'number') {
    const { min, max } = frame.forkTravelRangeMm;
    if (typeof min === 'number' || typeof max === 'number') {
      checked = true;
      if (typeof max === 'number' && travelMm > max) {
        mismatches.push({
          partName: part.name,
          comparison: {
            key: 'fork::travel_range',
            role: 'fork',
            specsA: [`${travelMm}mm`],
            specsB: [max === 0 ? 'rigid_only (0mm)' : `max ${max}mm`],
            status: 'mismatch',
            reason:
              max === 0
                ? `Suspension fork (${travelMm}mm travel) is incompatible with rigid-only frame (0mm max fork travel).`
                : `Fork travel (${travelMm}mm) exceeds frame approved maximum (${max}mm).`,
          },
        });
      } else if (typeof min === 'number' && travelMm < min) {
        warnings.push({
          partName: part.name,
          code: 'FORK_TRAVEL_BELOW_MIN',
          message: `Fork travel (${travelMm}mm) is below frame approved minimum (${min}mm).`,
        });
      }
    }
  }

  if (typeof frame.maxForkAxleToCrownMm === 'number' && typeof axleToCrownMm === 'number') {
    checked = true;
    if (axleToCrownMm > frame.maxForkAxleToCrownMm) {
      mismatches.push({
        partName: part.name,
        comparison: {
          key: 'fork::max_axle_to_crown',
          role: 'fork',
          specsA: [`${axleToCrownMm}mm`],
          specsB: [`max ${frame.maxForkAxleToCrownMm}mm`],
          status: 'mismatch',
          reason: `Fork axle-to-crown (${axleToCrownMm}mm) exceeds frame maximum (${frame.maxForkAxleToCrownMm}mm).`,
        },
      });
    }
  }

  return checked;
}

function checkFrameDrivetrain(
  part: CompatibilityPart,
  drivetrain: FrameDrivetrainLimits | undefined,
  mismatches: BundleCompatibilityResult['mismatches'],
  warnings: CompatibilityWarning[],
): boolean {
  if (!drivetrain) {
    return false;
  }
  let checked = false;

  if (
    drivetrain.mechanicalShiftingCompatible === false &&
    part.type &&
    SHIFTING_PART_TYPES.has(part.type)
  ) {
    const shiftSpecs = (part.interfaces ?? [])
      .filter((iface) => iface.role === 'shift_actuation')
      .map((iface) => iface.spec);
    if (shiftSpecs.length > 0) {
      checked = true;
      if (shiftSpecs.every((spec) => isMechanicalShiftActuation(spec))) {
        mismatches.push({
          partName: part.name,
          comparison: {
            key: 'drivetrain::mechanical_shifting',
            role: 'drivetrain',
            specsA: shiftSpecs,
            specsB: ['electronic_only'],
            status: 'mismatch',
            reason: 'Mechanical cable-actuated shifting is incompatible with electronic/wireless-only frame.',
          },
        });
      }
    }
  }

  if (part.type === 'front_derailleur') {
    if (drivetrain.frontDerailleurCompatible === false) {
      mismatches.push({
        partName: part.name,
        comparison: {
          key: 'drivetrain::front_derailleur',
          role: 'drivetrain',
          specsA: ['front_derailleur'],
          specsB: ['1x_only'],
          status: 'mismatch',
          reason: 'Frame does not support a front derailleur (1x only).',
        },
      });
      return true;
    }
    return checked;
  }
  if (part.type !== 'crankset') {
    return checked;
  }
  const chainrings = part.crankset?.chainrings;
  if (chainrings && chainrings.length > 0) {
    if (chainrings.length >= 2 && drivetrain.frontDerailleurCompatible === false) {
      checked = true;
      mismatches.push({
        partName: part.name,
        comparison: {
          key: 'drivetrain::front_derailleur',
          role: 'drivetrain',
          specsA: [`${chainrings.join('-')}T`],
          specsB: ['1x_only'],
          status: 'mismatch',
          reason: 'Multi-ring crankset is incompatible with 1x-only frame.',
        },
      });
    } else if (chainrings.length === 1 && typeof drivetrain.maxChainring1xTeeth === 'number') {
      checked = true;
      const ring = chainrings[0];
      if (ring > drivetrain.maxChainring1xTeeth) {
        mismatches.push({
          partName: part.name,
          comparison: {
            key: 'drivetrain::frame_chainring_clearance',
            role: 'drivetrain',
            specsA: [`${ring}T`],
            specsB: [`max 1x ${drivetrain.maxChainring1xTeeth}T`],
            status: 'mismatch',
            reason: `1x chainring (${ring}T) exceeds frame max 1x chainring (${drivetrain.maxChainring1xTeeth}T).`,
          },
        });
      }
    } else if (chainrings.length >= 2 && typeof drivetrain.maxChainring2xTeeth === 'number') {
      checked = true;
      const maxRing = Math.max(...chainrings);
      if (maxRing > drivetrain.maxChainring2xTeeth) {
        mismatches.push({
          partName: part.name,
          comparison: {
            key: 'drivetrain::frame_chainring_clearance',
            role: 'drivetrain',
            specsA: [`${maxRing}T`],
            specsB: [`max 2x ${drivetrain.maxChainring2xTeeth}T`],
            status: 'mismatch',
            reason: `Large chainring (${maxRing}T) exceeds frame max 2x chainring (${drivetrain.maxChainring2xTeeth}T).`,
          },
        });
      }
    }
  }

  const chainlineMm = part.crankset?.chainlineMm;
  const chainlineRange = drivetrain.chainlineRangeMm;
  if (
    typeof chainlineMm === 'number' &&
    chainlineRange &&
    (typeof chainlineRange.min === 'number' || typeof chainlineRange.max === 'number')
  ) {
    checked = true;
    const belowMin =
      typeof chainlineRange.min === 'number' &&
      Math.round((chainlineRange.min - chainlineMm) * 1000) > FRAME_CHAINLINE_TOLERANCE_MM * 1000;
    const aboveMax =
      typeof chainlineRange.max === 'number' &&
      Math.round((chainlineMm - chainlineRange.max) * 1000) > FRAME_CHAINLINE_TOLERANCE_MM * 1000;
    if (belowMin || aboveMax) {
      const rangeLabel =
        typeof chainlineRange.min === 'number' && typeof chainlineRange.max === 'number'
          ? chainlineRange.min === chainlineRange.max
            ? `${chainlineRange.min}mm`
            : `${chainlineRange.min}-${chainlineRange.max}mm`
          : typeof chainlineRange.min === 'number'
            ? `>=${chainlineRange.min}mm`
            : `<=${chainlineRange.max}mm`;
      warnings.push({
        partName: part.name,
        code: 'FRAME_CHAINLINE_RANGE',
        message: `Crankset chainline (${chainlineMm}mm) is outside frame approved chainline (${rangeLabel}).`,
      });
    }
  }

  return checked;
}

function collectBundleWheelPositionsByBsd(
  bundleParts: readonly CompatibilityPart[],
): Map<number, Set<'front' | 'rear'>> {
  const byBsd = new Map<number, Set<'front' | 'rear'>>();
  for (const part of bundleParts) {
    if (part.type !== 'wheelset' && part.type !== 'rim') {
      continue;
    }
    for (const iface of part.interfaces ?? []) {
      if (
        iface.role === 'wheel_bsd' &&
        /^\d+$/.test(iface.spec) &&
        (iface.position === 'front' || iface.position === 'rear')
      ) {
        const bsdMm = Number(iface.spec);
        let positions = byBsd.get(bsdMm);
        if (!positions) {
          positions = new Set<'front' | 'rear'>();
          byBsd.set(bsdMm, positions);
        }
        positions.add(iface.position);
      }
    }
  }
  return byBsd;
}

function checkMixedWheelTireCoverage(
  bundleParts: readonly CompatibilityPart[],
  warnings: CompatibilityWarning[],
): void {
  const tires = bundleParts.filter((part) => part.type === 'tire');
  if (tires.length === 0) {
    return;
  }

  for (const wheel of bundleParts) {
    if (wheel.type !== 'wheelset') {
      continue;
    }
    const frontSpecs = new Set<string>();
    const rearSpecs = new Set<string>();
    for (const iface of wheel.interfaces ?? []) {
      if (iface.role !== 'wheel_bsd') {
        continue;
      }
      if (iface.position === 'front') {
        frontSpecs.add(iface.spec);
      } else if (iface.position === 'rear') {
        rearSpecs.add(iface.spec);
      }
    }
    if (frontSpecs.size === 0 || rearSpecs.size === 0) {
      continue;
    }
    const sameSpecs =
      frontSpecs.size === rearSpecs.size &&
      Array.from(frontSpecs).every((spec) => rearSpecs.has(spec));
    if (sameSpecs) {
      continue;
    }

    const posSpecs: Array<{ position: 'front' | 'rear'; specs: Set<string> }> = [
      { position: 'front', specs: frontSpecs },
      { position: 'rear', specs: rearSpecs },
    ];
    const covered: Array<'front' | 'rear'> = [];
    const uncovered: Array<{ position: 'front' | 'rear'; specs: string[] }> = [];

    for (const { position, specs } of posSpecs) {
      const hasMatchingTire = tires.some((tire) => {
        const tireBsds = (tire.interfaces ?? []).filter((i) => i.role === 'wheel_bsd');
        if (tireBsds.length > 0) {
          return tireBsds.some(
            (t) => specs.has(t.spec) && (!t.position || t.position === position),
          );
        }
        return typeof tire.tire?.bsdMm === 'number' && specs.has(String(tire.tire.bsdMm));
      });
      if (hasMatchingTire) {
        covered.push(position);
      } else {
        uncovered.push({ position, specs: Array.from(specs) });
      }
    }

    if (covered.length > 0 && uncovered.length > 0) {
      const details = uncovered
        .map((u) => `${u.position} (${u.specs.map((s) => `${s}mm`).join(', ')} BSD)`)
        .join(', ');
      warnings.push({
        partName: wheel.name,
        code: 'MIXED_WHEEL_TIRE_COVERAGE',
        message: `Mixed-size wheelset has no matching tire in this build for ${details}.`,
      });
    }
  }
}

function checkWheelEnvelope(
  part: CompatibilityPart,
  activeClearances: readonly Clearance[],
  hasFrontDerailleur: boolean,
  bundleWheelPositionsByBsd: ReadonlyMap<number, ReadonlySet<'front' | 'rear'>>,
  mismatches: BundleCompatibilityResult['mismatches'],
  warnings: CompatibilityWarning[],
): boolean {
  if (
    (part.type !== 'wheelset' && part.type !== 'rim' && part.type !== 'tire') ||
    activeClearances.length === 0
  ) {
    return false;
  }

  const wheelEntries: Array<{ position?: 'front' | 'rear'; bsdMm: number }> = [];
  for (const iface of part.interfaces ?? []) {
    if (iface.role === 'wheel_bsd' && /^\d+$/.test(iface.spec)) {
      const pos =
        iface.position === 'front' || iface.position === 'rear' ? iface.position : undefined;
      wheelEntries.push({ position: pos, bsdMm: Number(iface.spec) });
    }
  }
  if (
    wheelEntries.length === 0 &&
    part.type === 'tire' &&
    typeof part.tire?.bsdMm === 'number'
  ) {
    wheelEntries.push({ position: undefined, bsdMm: part.tire.bsdMm });
  }
  if (wheelEntries.length === 0) {
    return false;
  }

  const clearancesByPos = new Map<'front' | 'rear', Clearance[]>();
  for (const clearance of activeClearances) {
    const existing = clearancesByPos.get(clearance.position);
    if (existing) {
      existing.push(clearance);
    } else {
      clearancesByPos.set(clearance.position, [clearance]);
    }
  }
  if (clearancesByPos.size === 0) {
    return false;
  }

  let evaluatedAny = false;
  const tireWidthMm = part.type === 'tire' ? part.tire?.widthMm : undefined;

  for (const entry of wheelEntries) {
    let candidatePositions: Array<'front' | 'rear'>;
    if (entry.position) {
      candidatePositions = clearancesByPos.has(entry.position) ? [entry.position] : [];
    } else if (part.type === 'tire') {
      const wheelPositions = bundleWheelPositionsByBsd.get(entry.bsdMm);
      if (wheelPositions && wheelPositions.size > 0) {
        candidatePositions = Array.from(wheelPositions).filter((pos) => clearancesByPos.has(pos));
      } else {
        candidatePositions = Array.from(clearancesByPos.keys());
      }
    } else {
      candidatePositions = Array.from(clearancesByPos.keys());
    }
    if (candidatePositions.length === 0) {
      continue;
    }
    evaluatedAny = true;

    const outcomes: Array<{
      position: 'front' | 'rear';
      status: 'pass' | 'width_mismatch' | 'fd_width_mismatch' | 'bsd_mismatch' | 'undeclared_smaller';
      posClearances: Clearance[];
      maxBsd: number;
      maxWidthMm?: number;
      declaredBsds: string;
    }> = [];

    for (const pos of candidatePositions) {
      const posClearances = clearancesByPos.get(pos)!;
      const maxBsd = Math.max(...posClearances.map((c) => c.bsdMm));
      const declaredBsds = Array.from(new Set(posClearances.map((c) => `${c.bsdMm}mm`))).join(', ');
      const exact = posClearances.filter((c) => c.bsdMm === entry.bsdMm);
      if (exact.length > 0) {
        if (typeof tireWidthMm === 'number') {
          const maxRawWidthMm = Math.max(...exact.map((c) => c.maxTireWidthMm));
          const maxEffectiveWidthMm = Math.max(
            ...exact.map((c) =>
              pos === 'rear' &&
              hasFrontDerailleur &&
              typeof c.withFrontDerailleurMm === 'number'
                ? c.withFrontDerailleurMm
                : c.maxTireWidthMm,
            ),
          );
          const fdLimited = maxEffectiveWidthMm < maxRawWidthMm && tireWidthMm <= maxRawWidthMm;
          outcomes.push({
            position: pos,
            status:
              tireWidthMm <= maxEffectiveWidthMm
                ? 'pass'
                : fdLimited
                  ? 'fd_width_mismatch'
                  : 'width_mismatch',
            posClearances,
            maxBsd,
            maxWidthMm: maxEffectiveWidthMm,
            declaredBsds,
          });
        } else {
          outcomes.push({
            position: pos,
            status: 'pass',
            posClearances,
            maxBsd,
            declaredBsds,
          });
        }
      } else if (entry.bsdMm > maxBsd) {
        outcomes.push({
          position: pos,
          status: 'bsd_mismatch',
          posClearances,
          maxBsd,
          declaredBsds,
        });
      } else {
        outcomes.push({
          position: pos,
          status: 'undeclared_smaller',
          posClearances,
          maxBsd,
          declaredBsds,
        });
      }
    }

    if (entry.position) {
      const outcome = outcomes[0];
      if (outcome.status === 'bsd_mismatch') {
        mismatches.push({
          partName: part.name,
          comparison: {
            key: 'wheel_envelope::bsd',
            role: 'wheel_bsd',
            position: outcome.position,
            specsA: [`${entry.bsdMm}mm`],
            specsB: outcome.posClearances.map((c) => `${c.bsdMm}mm`),
            status: 'mismatch',
            reason: `Wheel size (${entry.bsdMm}mm BSD) exceeds ${outcome.position} clearance (${outcome.maxBsd}mm BSD max).`,
          },
        });
      } else if (outcome.status === 'width_mismatch' || outcome.status === 'fd_width_mismatch') {
        const isFd = outcome.status === 'fd_width_mismatch';
        mismatches.push({
          partName: part.name,
          comparison: {
            key: isFd ? 'tire_clearance::front_derailleur' : 'tire_clearance',
            role: 'tire_clearance',
            position: outcome.position,
            specsA: [`${tireWidthMm}mm`],
            specsB: [
              isFd
                ? `${outcome.position} max ${outcome.maxWidthMm}mm with front derailleur`
                : `${outcome.position} max ${outcome.maxWidthMm}mm`,
            ],
            status: 'mismatch',
            reason: isFd
              ? `Tire width (${tireWidthMm}mm) exceeds ${outcome.position} clearance with front derailleur (${outcome.maxWidthMm}mm max).`
              : `Tire width (${tireWidthMm}mm) exceeds clearance (${outcome.position} max ${outcome.maxWidthMm}mm).`,
          },
        });
      } else if (outcome.status === 'undeclared_smaller') {
        warnings.push({
          partName: part.name,
          code: 'UNDECLARED_WHEEL_SIZE',
          message: `Wheel size (${entry.bsdMm}mm BSD) is smaller than declared ${outcome.position} clearance (${outcome.declaredBsds} BSD); BB height and tire clearance are unverified.`,
        });
      }
      continue;
    }

    const bsdRejected = outcomes.filter((o) => o.status === 'bsd_mismatch');
    const widthRejected = outcomes.filter(
      (o) => o.status === 'width_mismatch' || o.status === 'fd_width_mismatch',
    );
    const fdOnlyRejected =
      widthRejected.length > 0 && widthRejected.every((o) => o.status === 'fd_width_mismatch');
    const smaller = outcomes.filter((o) => o.status === 'undeclared_smaller');

    if (bsdRejected.length === outcomes.length) {
      const limits = bsdRejected.map((o) => `${o.position} max ${o.maxBsd}mm BSD`);
      mismatches.push({
        partName: part.name,
        comparison: {
          key: 'wheel_envelope::bsd',
          role: 'wheel_bsd',
          specsA: [`${entry.bsdMm}mm`],
          specsB: limits,
          status: 'mismatch',
          reason: `Wheel size (${entry.bsdMm}mm BSD) exceeds clearance (${limits.join(', ')}).`,
        },
      });
    } else if (bsdRejected.length + widthRejected.length === outcomes.length && widthRejected.length > 0) {
      const limits = [
        ...widthRejected.map((o) =>
          o.status === 'fd_width_mismatch'
            ? `${o.position} max ${o.maxWidthMm}mm with front derailleur`
            : `${o.position} max ${o.maxWidthMm}mm`,
        ),
        ...bsdRejected.map((o) => `${o.position} max ${o.maxBsd}mm BSD`),
      ];
      mismatches.push({
        partName: part.name,
        comparison: {
          key: fdOnlyRejected ? 'tire_clearance::front_derailleur' : 'tire_clearance',
          role: 'tire_clearance',
          specsA: [`${tireWidthMm}mm`],
          specsB: limits,
          status: 'mismatch',
          reason: fdOnlyRejected
            ? `Tire width (${tireWidthMm}mm) exceeds clearance with front derailleur (${limits.join(', ')}).`
            : `Tire width (${tireWidthMm}mm) exceeds clearance (${limits.join(', ')}).`,
        },
      });
    } else {
      if (widthRejected.length > 0 || bsdRejected.length > 0) {
        const limits = [
          ...widthRejected.map((o) =>
            o.status === 'fd_width_mismatch'
              ? `${o.position} max ${o.maxWidthMm}mm with front derailleur`
              : `${o.position} max ${o.maxWidthMm}mm`,
          ),
          ...bsdRejected.map((o) => `${o.position} max ${o.maxBsd}mm BSD`),
        ];
        warnings.push({
          partName: part.name,
          code: 'TIRE_POSITION_CLEARANCE',
          message:
            widthRejected.length > 0
              ? `Tire width (${tireWidthMm}mm) exceeds clearance at ${limits.join(', ')}.`
              : `Wheel size (${entry.bsdMm}mm BSD) exceeds clearance at ${limits.join(', ')}.`,
        });
      }
      if (smaller.length > 0) {
        const details = smaller.map((o) => `${o.position} (${o.declaredBsds} BSD)`);
        warnings.push({
          partName: part.name,
          code: 'UNDECLARED_WHEEL_SIZE',
          message: `Wheel size (${entry.bsdMm}mm BSD) is smaller than declared clearance at ${details.join(', ')}; BB height and tire clearance are unverified.`,
        });
      }
    }
  }

  return evaluatedAny;
}

function checkUncheckedFrontWithoutFork(
  part: CompatibilityPart,
  warnings: CompatibilityWarning[],
): void {
  if (part.type === 'fork' || !part.interfaces || part.interfaces.length === 0) {
    return;
  }
  const labels = new Set<string>();
  for (const iface of part.interfaces) {
    if (iface.position === 'front' && FORK_OWNED_FRONT_ROLES.has(iface.role)) {
      labels.add(`${iface.role} (front)`);
    } else if (iface.role === 'steerer') {
      labels.add('steerer');
    }
  }
  if (labels.size > 0) {
    warnings.push({
      partName: part.name,
      code: 'UNCHECKED_FRONT_WITHOUT_FORK',
      message: `Front/fork-owned interface(s) [${Array.from(labels).join(', ')}] were not checked because no active fork is specified.`,
    });
  }
}

function checkWheelTireCompatibility(
  wheel: CompatibilityPart,
  tire: CompatibilityPart,
  mismatches: BundleCompatibilityResult['mismatches'],
  warnings: CompatibilityWarning[],
): boolean {
  const wheelBsds = (wheel.interfaces ?? []).filter((i) => i.role === 'wheel_bsd');
  const tireBsds = (tire.interfaces ?? []).filter((i) => i.role === 'wheel_bsd');
  if (wheelBsds.length === 0 || tireBsds.length === 0) {
    return false;
  }

  const matchedRims = wheelBsds.filter((w) =>
    tireBsds.some(
      (t) => w.spec === t.spec && (!w.position || !t.position || w.position === t.position),
    ),
  );
  if (matchedRims.length === 0) {
    return false;
  }

  const tireDims = tire.tire;
  if (!tireDims) {
    return false;
  }

  let sawHooklessMismatch = false;
  let hooklessReason: string | undefined;
  let sawHooklessWarning = false;
  const widthFailures: Array<{
    position?: string;
    rimLabel: string;
    baseReason: string;
    positionedReason: string;
  }> = [];
  const rimRecWarnings: Array<{
    position?: string;
    baseMessage: string;
    positionedMessage: string;
  }> = [];

  for (const rim of matchedRims) {
    const params = rim.params;
    if (!params) {
      continue;
    }

    if (params.hookless === true) {
      if (tireDims.hooklessCompatible === false || tireDims.tubelessReady === false) {
        sawHooklessMismatch = true;
        hooklessReason =
          tireDims.tubelessReady === false
            ? 'Non-tubeless tire is not compatible with hookless rim.'
            : 'Tire is not approved for hookless rims.';
      } else if (tireDims.hooklessCompatible === undefined) {
        sawHooklessWarning = true;
      }
    }

    const tireWidth = tireDims.widthMm;
    if (typeof tireWidth === 'number') {
      const minW = params.minTireWidthMm;
      const maxW = params.maxTireWidthMm;
      const internalW = params.internalWidthMm;
      const rimLabel = `${internalW ?? rim.spec}mm`;
      const posPrefix = rim.position ? `${rim.position} ` : '';
      if (typeof minW === 'number' && tireWidth < minW) {
        widthFailures.push({
          position: rim.position,
          rimLabel,
          baseReason: `Tire width (${tireWidth}mm) is below rim minimum (${minW}mm).`,
          positionedReason: `Tire width (${tireWidth}mm) is below ${posPrefix}rim minimum (${minW}mm).`,
        });
      } else if (typeof maxW === 'number' && tireWidth > maxW) {
        widthFailures.push({
          position: rim.position,
          rimLabel,
          baseReason: `Tire width (${tireWidth}mm) exceeds rim maximum (${maxW}mm).`,
          positionedReason: `Tire width (${tireWidth}mm) exceeds ${posPrefix}rim maximum (${maxW}mm).`,
        });
      } else if (typeof internalW === 'number' && tireWidth <= internalW) {
        widthFailures.push({
          position: rim.position,
          rimLabel,
          baseReason: `Tire width (${tireWidth}mm) must exceed internal rim width (${internalW}mm).`,
          positionedReason: `Tire width (${tireWidth}mm) must exceed ${posPrefix}internal rim width (${internalW}mm).`,
        });
      }

      const rec = tireDims.recommendedRimWidthMm;
      if (rec && typeof internalW === 'number') {
        const belowMin = typeof rec.min === 'number' && internalW < rec.min;
        const aboveMax = typeof rec.max === 'number' && internalW > rec.max;
        if (belowMin || aboveMax) {
          const minLabel = typeof rec.min === 'number' ? `${rec.min}` : '';
          const maxLabel = typeof rec.max === 'number' ? `${rec.max}` : '';
          const baseMessage = `Rim internal width (${internalW}mm) is outside tire recommended range (${minLabel}-${maxLabel}mm).`;
          const positionedMessage = rim.position
            ? `Rim internal width (${rim.position}, ${internalW}mm) is outside tire recommended range (${minLabel}-${maxLabel}mm).`
            : baseMessage;
          rimRecWarnings.push({
            position: rim.position,
            baseMessage,
            positionedMessage,
          });
        }
      }
    }
  }

  if (sawHooklessMismatch && hooklessReason) {
    mismatches.push({
      partName: wheel.name,
      peerPartName: tire.name,
      comparison: {
        key: 'wheel_bsd::hookless',
        role: 'wheel_bsd',
        specsA: ['hookless'],
        specsB: [tireDims.tubelessReady === false ? 'non_tubeless' : 'non_hookless'],
        status: 'mismatch',
        reason: hooklessReason,
      },
    });
  } else if (sawHooklessWarning) {
    warnings.push({
      partName: tire.name,
      peerPartName: wheel.name,
      code: 'HOOKLESS_COMPATIBILITY_UNVERIFIED',
      message:
        'Tire does not declare hookless compatibility for this hookless rim; verify manufacturer approval before riding.',
    });
  }

  if (widthFailures.length > 0) {
    const distinctBaseReasons = new Set(widthFailures.map((f) => f.baseReason));
    if (widthFailures.length === matchedRims.length && distinctBaseReasons.size === 1) {
      mismatches.push({
        partName: wheel.name,
        peerPartName: tire.name,
        comparison: {
          key: 'wheel_bsd::tire_width',
          role: 'wheel_bsd',
          specsA: matchedRims.map((r) => `${r.params?.internalWidthMm ?? r.spec}mm`),
          specsB: [`${tireDims.widthMm}mm`],
          status: 'mismatch',
          reason: widthFailures[0].baseReason,
        },
      });
    } else {
      const seen = new Set<string>();
      for (const failure of widthFailures) {
        const dedupKey = `${failure.position ?? ''}::${failure.baseReason}`;
        if (seen.has(dedupKey)) {
          continue;
        }
        seen.add(dedupKey);
        mismatches.push({
          partName: wheel.name,
          peerPartName: tire.name,
          comparison: {
            key: 'wheel_bsd::tire_width',
            role: 'wheel_bsd',
            ...(failure.position ? { position: failure.position } : {}),
            specsA: [failure.rimLabel],
            specsB: [`${tireDims.widthMm}mm`],
            status: 'mismatch',
            reason: failure.positionedReason,
          },
        });
      }
    }
  }

  if (rimRecWarnings.length > 0) {
    const distinctBaseMessages = new Set(rimRecWarnings.map((w) => w.baseMessage));
    if (rimRecWarnings.length === matchedRims.length && distinctBaseMessages.size === 1) {
      warnings.push({
        partName: tire.name,
        peerPartName: wheel.name,
        code: 'TIRE_RIM_WIDTH_RECOMMENDATION',
        message: rimRecWarnings[0].baseMessage,
      });
    } else {
      const seen = new Set<string>();
      for (const item of rimRecWarnings) {
        const dedupKey = `${item.position ?? ''}::${item.baseMessage}`;
        if (seen.has(dedupKey)) {
          continue;
        }
        seen.add(dedupKey);
        warnings.push({
          partName: tire.name,
          peerPartName: wheel.name,
          code: 'TIRE_RIM_WIDTH_RECOMMENDATION',
          message: item.positionedMessage,
        });
      }
    }
  }

  return (
    sawHooklessMismatch ||
    sawHooklessWarning ||
    widthFailures.length > 0 ||
    rimRecWarnings.length > 0
  );
}

function checkBrakeRotorThickness(
  brake: CompatibilityPart,
  rotor: CompatibilityPart,
  mismatches: BundleCompatibilityResult['mismatches'],
  warnings: CompatibilityWarning[],
): boolean {
  const thicknessMm = rotor.rotor?.thicknessMm;
  const brakeDims = brake.brake;
  if (typeof thicknessMm !== 'number' || !brakeDims) {
    return false;
  }

  const { minRotorThicknessMm, maxRotorThicknessMm, recommendedRotorThicknessMm } = brakeDims;
  const hasBound =
    typeof minRotorThicknessMm === 'number' ||
    typeof maxRotorThicknessMm === 'number' ||
    typeof recommendedRotorThicknessMm === 'number';
  if (!hasBound) {
    return false;
  }

  if (typeof minRotorThicknessMm === 'number' && thicknessMm < minRotorThicknessMm) {
    mismatches.push({
      partName: brake.name,
      peerPartName: rotor.name,
      comparison: {
        key: 'brake_rotor::thickness',
        role: 'brake_rotor',
        specsA: [`min ${minRotorThicknessMm}mm`],
        specsB: [`${thicknessMm}mm`],
        status: 'mismatch',
        reason: `Rotor thickness (${thicknessMm}mm) is below brake minimum (${minRotorThicknessMm}mm).`,
      },
    });
    return true;
  }
  if (typeof maxRotorThicknessMm === 'number' && thicknessMm > maxRotorThicknessMm) {
    mismatches.push({
      partName: brake.name,
      peerPartName: rotor.name,
      comparison: {
        key: 'brake_rotor::thickness',
        role: 'brake_rotor',
        specsA: [`max ${maxRotorThicknessMm}mm`],
        specsB: [`${thicknessMm}mm`],
        status: 'mismatch',
        reason: `Rotor thickness (${thicknessMm}mm) exceeds brake maximum (${maxRotorThicknessMm}mm).`,
      },
    });
    return true;
  }
  if (
    typeof recommendedRotorThicknessMm === 'number' &&
    Math.round(Math.abs(thicknessMm - recommendedRotorThicknessMm) * 1000) >= 150
  ) {
    warnings.push({
      partName: brake.name,
      peerPartName: rotor.name,
      code: 'ROTOR_THICKNESS_RECOMMENDATION',
      message: `Rotor thickness (${thicknessMm}mm) differs from recommended brake rotor thickness (${recommendedRotorThicknessMm}mm).`,
    });
    return true;
  }

  return true;
}

function getSupportedSpeeds(speeds: readonly number[] | undefined): number[] {
  return Array.isArray(speeds) ? speeds.filter((v): v is number => typeof v === 'number') : [];
}

function formatSpeedList(speeds: readonly number[]): string {
  const sorted = [...new Set(speeds)].sort((a, b) => a - b);
  return `${sorted.join('/')}-speed`;
}

function hasSpeedOverlap(a: readonly number[], b: readonly number[]): boolean {
  return a.some((speed) => b.includes(speed));
}

function checkDrivetrainCompatibility(
  bundleParts: readonly CompatibilityPart[],
  checkedFlags: boolean[],
  mismatches: BundleCompatibilityResult['mismatches'],
  warnings: CompatibilityWarning[],
): void {
  const rds = bundleParts
    .map((part, index) => ({ part, index }))
    .filter((entry) => entry.part.type === 'rear_derailleur' && entry.part.rearDerailleur);
  const fds = bundleParts
    .map((part, index) => ({ part, index }))
    .filter((entry) => entry.part.type === 'front_derailleur' && entry.part.frontDerailleur);
  const cassettes = bundleParts
    .map((part, index) => ({ part, index }))
    .filter((entry) => entry.part.type === 'cassette' && entry.part.cassette);
  const cranksets = bundleParts
    .map((part, index) => ({ part, index }))
    .filter((entry) => entry.part.type === 'crankset' && entry.part.crankset);
  const rearShifters = bundleParts
    .map((part, index) => ({ part, index }))
    .filter(
      (entry) =>
        (entry.part.type === 'shifter' || entry.part.type === 'shift_brake_lever') &&
        typeof entry.part.shifter?.rearSpeeds === 'number',
    );
  let hadSpeedMismatch = false;

  for (const rdEntry of rds) {
    const rd = rdEntry.part.rearDerailleur!;
    const rdSpeeds = getSupportedSpeeds(rd.supportedSpeeds);
    if (typeof rd.maxFrontChainrings === 'number') {
      for (const crankEntry of cranksets) {
        const rings = crankEntry.part.crankset!.chainrings;
        if (!rings || rings.length === 0) {
          continue;
        }
        checkedFlags[rdEntry.index] = true;
        checkedFlags[crankEntry.index] = true;
        if (rings.length > rd.maxFrontChainrings) {
          mismatches.push({
            partName: rdEntry.part.name,
            peerPartName: crankEntry.part.name,
            comparison: {
              key: 'drivetrain::rd_front_chainrings',
              role: 'drivetrain',
              specsA: [`max ${rd.maxFrontChainrings}x`],
              specsB: [`${rings.length}x`],
              status: 'mismatch',
              reason: `Crankset (${rings.length}x) exceeds rear derailleur max front chainrings (${rd.maxFrontChainrings}x).`,
            },
          });
        }
      }
      if (rd.maxFrontChainrings === 1) {
        for (const fdEntry of fds) {
          checkedFlags[rdEntry.index] = true;
          checkedFlags[fdEntry.index] = true;
          mismatches.push({
            partName: rdEntry.part.name,
            peerPartName: fdEntry.part.name,
            comparison: {
              key: 'drivetrain::rd_front_chainrings',
              role: 'drivetrain',
              specsA: ['1x_only'],
              specsB: ['front_derailleur'],
              status: 'mismatch',
              reason: '1x-only rear derailleur is incompatible with a front derailleur.',
            },
          });
        }
      }
    }
    for (const casEntry of cassettes) {
      const cas = casEntry.part.cassette!;
      let checked = false;
      if (rdSpeeds.length > 0 && typeof cas.speeds === 'number') {
        checked = true;
        if (!rdSpeeds.includes(cas.speeds)) {
          hadSpeedMismatch = true;
          mismatches.push({
            partName: rdEntry.part.name,
            peerPartName: casEntry.part.name,
            comparison: {
              key: 'drivetrain::speeds',
              role: 'drivetrain',
              specsA: [formatSpeedList(rdSpeeds)],
              specsB: [`${cas.speeds}-speed`],
              status: 'mismatch',
              reason: `Rear derailleur (${formatSpeedList(rdSpeeds)}) does not match cassette (${cas.speeds}-speed).`,
            },
          });
        }
      }
      if (typeof rd.maxCogTeeth === 'number' && typeof cas.maxTeeth === 'number') {
        checked = true;
        if (cas.maxTeeth > rd.maxCogTeeth) {
          mismatches.push({
            partName: rdEntry.part.name,
            peerPartName: casEntry.part.name,
            comparison: {
              key: 'drivetrain::max_cog',
              role: 'drivetrain',
              specsA: [`max ${rd.maxCogTeeth}T`],
              specsB: [`${cas.maxTeeth}T`],
              status: 'mismatch',
              reason: `Cassette large cog (${cas.maxTeeth}T) exceeds rear derailleur max (${rd.maxCogTeeth}T).`,
            },
          });
        }
      }
      if (typeof rd.minCogTeeth === 'number' && typeof cas.minTeeth === 'number') {
        checked = true;
        if (cas.minTeeth < rd.minCogTeeth) {
          mismatches.push({
            partName: rdEntry.part.name,
            peerPartName: casEntry.part.name,
            comparison: {
              key: 'drivetrain::min_cog',
              role: 'drivetrain',
              specsA: [`min ${rd.minCogTeeth}T`],
              specsB: [`${cas.minTeeth}T`],
              status: 'mismatch',
              reason: `Cassette small cog (${cas.minTeeth}T) is below rear derailleur minimum (${rd.minCogTeeth}T).`,
            },
          });
        }
      }
      if (typeof rd.minLowCogTeeth === 'number' && typeof cas.maxTeeth === 'number') {
        checked = true;
        if (cas.maxTeeth < rd.minLowCogTeeth) {
          warnings.push({
            partName: rdEntry.part.name,
            peerPartName: casEntry.part.name,
            code: 'DRIVETRAIN_MIN_LOW_COG',
            message: `Cassette large cog (${cas.maxTeeth}T) is smaller than rear derailleur minimum low cog (${rd.minLowCogTeeth}T); B-tension and shift quality may degrade.`,
          });
        }
      }
      if (checked) {
        checkedFlags[rdEntry.index] = true;
        checkedFlags[casEntry.index] = true;
      }

      if (
        typeof rd.totalCapacityTeeth === 'number' &&
        typeof cas.minTeeth === 'number' &&
        typeof cas.maxTeeth === 'number'
      ) {
        for (const crankEntry of cranksets) {
          const rings = crankEntry.part.crankset!.chainrings;
          if (!rings || rings.length === 0) {
            continue;
          }
          const minRing = Math.min(...rings);
          const maxRing = Math.max(...rings);
          const wrap = cas.maxTeeth - cas.minTeeth + (maxRing - minRing);
          if (wrap > rd.totalCapacityTeeth) {
            mismatches.push({
              partName: rdEntry.part.name,
              peerPartName: casEntry.part.name,
              comparison: {
                key: 'drivetrain::wrap_capacity',
                role: 'drivetrain',
                specsA: [`capacity ${rd.totalCapacityTeeth}T`],
                specsB: [`required ${wrap}T`],
                status: 'mismatch',
                reason: `Drivetrain wrap requirement (${wrap}T) exceeds rear derailleur total capacity (${rd.totalCapacityTeeth}T).`,
              },
            });
          }
        }
      }
    }
  }

  for (const fdEntry of fds) {
    const fd = fdEntry.part.frontDerailleur!;
    const fdSpeeds = getSupportedSpeeds(fd.supportedSpeeds);
    if (fdSpeeds.length > 0) {
      for (const casEntry of cassettes) {
        const cas = casEntry.part.cassette!;
        if (typeof cas.speeds === 'number') {
          checkedFlags[fdEntry.index] = true;
          checkedFlags[casEntry.index] = true;
          if (!fdSpeeds.includes(cas.speeds)) {
            hadSpeedMismatch = true;
            mismatches.push({
              partName: fdEntry.part.name,
              peerPartName: casEntry.part.name,
              comparison: {
                key: 'front_derailleur::speeds',
                role: 'front_derailleur',
                specsA: [formatSpeedList(fdSpeeds)],
                specsB: [`${cas.speeds}-speed`],
                status: 'mismatch',
                reason: `Front derailleur (${formatSpeedList(fdSpeeds)}) does not match cassette (${cas.speeds}-speed).`,
              },
            });
          }
        }
      }
      for (const rdEntry of rds) {
        const rd = rdEntry.part.rearDerailleur!;
        const rdSpeeds = getSupportedSpeeds(rd.supportedSpeeds);
        if (rdSpeeds.length > 0) {
          checkedFlags[fdEntry.index] = true;
          checkedFlags[rdEntry.index] = true;
          if (!hasSpeedOverlap(fdSpeeds, rdSpeeds)) {
            hadSpeedMismatch = true;
            mismatches.push({
              partName: fdEntry.part.name,
              peerPartName: rdEntry.part.name,
              comparison: {
                key: 'front_derailleur::speeds',
                role: 'front_derailleur',
                specsA: [formatSpeedList(fdSpeeds)],
                specsB: [formatSpeedList(rdSpeeds)],
                status: 'mismatch',
                reason: `Front derailleur (${formatSpeedList(fdSpeeds)}) does not match rear derailleur (${formatSpeedList(rdSpeeds)}).`,
              },
            });
          }
        }
      }
    }
    for (const crankEntry of cranksets) {
      const crank = crankEntry.part.crankset!;
      checkedFlags[fdEntry.index] = true;
      checkedFlags[crankEntry.index] = true;

      const rings = crank.chainrings;
      if (rings && rings.length > 0) {
        if (rings.length < 2) {
          mismatches.push({
            partName: fdEntry.part.name,
            peerPartName: crankEntry.part.name,
            comparison: {
              key: 'front_derailleur::chainrings',
              role: 'front_derailleur',
              specsA: ['2x+'],
              specsB: ['1x'],
              status: 'mismatch',
              reason: 'Front derailleur requires a multi-ring crankset.',
            },
          });
        } else {
          const maxRing = Math.max(...rings);
          const minRing = Math.min(...rings);
          const spread = maxRing - minRing;
          if (typeof fd.maxChainringTeeth === 'number' && maxRing > fd.maxChainringTeeth) {
            mismatches.push({
              partName: fdEntry.part.name,
              peerPartName: crankEntry.part.name,
              comparison: {
                key: 'front_derailleur::capacity',
                role: 'front_derailleur',
                specsA: [`max ${fd.maxChainringTeeth}T`],
                specsB: [`${maxRing}T`],
                status: 'mismatch',
                reason: `Large chainring (${maxRing}T) exceeds front derailleur max (${fd.maxChainringTeeth}T).`,
              },
            });
          } else if (
            typeof fd.minTopChainringTeeth === 'number' &&
            maxRing < fd.minTopChainringTeeth
          ) {
            mismatches.push({
              partName: fdEntry.part.name,
              peerPartName: crankEntry.part.name,
              comparison: {
                key: 'front_derailleur::capacity',
                role: 'front_derailleur',
                specsA: [`min top ${fd.minTopChainringTeeth}T`],
                specsB: [`${maxRing}T`],
                status: 'mismatch',
                reason: `Large chainring (${maxRing}T) is below front derailleur minimum top ring (${fd.minTopChainringTeeth}T).`,
              },
            });
          } else if (typeof fd.maxCapacityTeeth === 'number' && spread > fd.maxCapacityTeeth) {
            mismatches.push({
              partName: fdEntry.part.name,
              peerPartName: crankEntry.part.name,
              comparison: {
                key: 'front_derailleur::capacity',
                role: 'front_derailleur',
                specsA: [`capacity ${fd.maxCapacityTeeth}T`],
                specsB: [`spread ${spread}T`],
                status: 'mismatch',
                reason: `Chainring spread (${spread}T) exceeds front derailleur capacity (${fd.maxCapacityTeeth}T).`,
              },
            });
          }
        }
      }

      if (
        typeof fd.chainlineMm === 'number' &&
        typeof crank.chainlineMm === 'number' &&
        Math.abs(fd.chainlineMm - crank.chainlineMm) > 1.5
      ) {
        const diff = Math.abs(fd.chainlineMm - crank.chainlineMm).toFixed(1);
        warnings.push({
          partName: fdEntry.part.name,
          peerPartName: crankEntry.part.name,
          code: 'FRONT_DERAILLEUR_CHAINLINE',
          message: `Front derailleur chainline (${fd.chainlineMm}mm) differs from crankset chainline (${crank.chainlineMm}mm) by ${diff}mm.`,
        });
      }
    }
  }

  for (const shifterEntry of rearShifters) {
    const shifterSpeed = shifterEntry.part.shifter!.rearSpeeds!;
    for (const casEntry of cassettes) {
      const cas = casEntry.part.cassette!;
      if (typeof cas.speeds === 'number') {
        checkedFlags[shifterEntry.index] = true;
        checkedFlags[casEntry.index] = true;
        if (shifterSpeed !== cas.speeds) {
          hadSpeedMismatch = true;
          mismatches.push({
            partName: shifterEntry.part.name,
            peerPartName: casEntry.part.name,
            comparison: {
              key: 'drivetrain::speeds',
              role: 'drivetrain',
              specsA: [`${shifterSpeed}-speed`],
              specsB: [`${cas.speeds}-speed`],
              status: 'mismatch',
              reason: `Shifter (${shifterSpeed}-speed) does not match cassette (${cas.speeds}-speed).`,
            },
          });
        }
      }
    }
    for (const rdEntry of rds) {
      const rdSpeeds = getSupportedSpeeds(rdEntry.part.rearDerailleur!.supportedSpeeds);
      if (rdSpeeds.length > 0) {
        checkedFlags[shifterEntry.index] = true;
        checkedFlags[rdEntry.index] = true;
        if (!rdSpeeds.includes(shifterSpeed)) {
          hadSpeedMismatch = true;
          mismatches.push({
            partName: shifterEntry.part.name,
            peerPartName: rdEntry.part.name,
            comparison: {
              key: 'drivetrain::speeds',
              role: 'drivetrain',
              specsA: [`${shifterSpeed}-speed`],
              specsB: [formatSpeedList(rdSpeeds)],
              status: 'mismatch',
              reason: `Shifter (${shifterSpeed}-speed) does not match rear derailleur (${formatSpeedList(rdSpeeds)}).`,
            },
          });
        }
      }
    }
    for (const fdEntry of fds) {
      const fdSpeeds = getSupportedSpeeds(fdEntry.part.frontDerailleur!.supportedSpeeds);
      if (fdSpeeds.length > 0) {
        checkedFlags[fdEntry.index] = true;
        checkedFlags[shifterEntry.index] = true;
        if (!fdSpeeds.includes(shifterSpeed)) {
          hadSpeedMismatch = true;
          mismatches.push({
            partName: fdEntry.part.name,
            peerPartName: shifterEntry.part.name,
            comparison: {
              key: 'front_derailleur::speeds',
              role: 'front_derailleur',
              specsA: [formatSpeedList(fdSpeeds)],
              specsB: [`${shifterSpeed}-speed`],
              status: 'mismatch',
              reason: `Front derailleur (${formatSpeedList(fdSpeeds)}) does not match shifter (${shifterSpeed}-speed).`,
            },
          });
        }
      }
    }
  }

  const speedParticipants: Array<{ part: CompatibilityPart; index: number; speeds: number[] }> = [];
  for (const entry of rds) {
    const speeds = getSupportedSpeeds(entry.part.rearDerailleur!.supportedSpeeds);
    if (speeds.length > 0) {
      speedParticipants.push({ part: entry.part, index: entry.index, speeds });
    }
  }
  for (const entry of fds) {
    const speeds = getSupportedSpeeds(entry.part.frontDerailleur!.supportedSpeeds);
    if (speeds.length > 0) {
      speedParticipants.push({ part: entry.part, index: entry.index, speeds });
    }
  }
  for (const entry of cassettes) {
    if (typeof entry.part.cassette!.speeds === 'number') {
      speedParticipants.push({
        part: entry.part,
        index: entry.index,
        speeds: [entry.part.cassette!.speeds],
      });
    }
  }
  for (const entry of rearShifters) {
    speedParticipants.push({
      part: entry.part,
      index: entry.index,
      speeds: [entry.part.shifter!.rearSpeeds!],
    });
  }

  if (speedParticipants.length >= 3 && !hadSpeedMismatch) {
    let common = new Set(speedParticipants[0].speeds);
    for (let i = 1; i < speedParticipants.length; i += 1) {
      common = new Set(speedParticipants[i].speeds.filter((s) => common.has(s)));
    }
    if (common.size === 0) {
      for (const participant of speedParticipants) {
        checkedFlags[participant.index] = true;
      }
      mismatches.push({
        partName: speedParticipants[0].part.name,
        comparison: {
          key: 'drivetrain::speeds',
          role: 'drivetrain',
          specsA: [formatSpeedList(speedParticipants[0].speeds)],
          specsB: speedParticipants
            .slice(1)
            .map((p) => `${p.part.name}: ${formatSpeedList(p.speeds)}`),
          status: 'mismatch',
          reason: 'No common drivetrain speed is supported across all speed-rated components.',
        },
      });
    }
  }
}

function checkSeatpostDimensions(
  part: CompatibilityPart,
  frameInterfaces: readonly Interface[] | undefined,
  mismatches: BundleCompatibilityResult['mismatches'],
  warnings: CompatibilityWarning[],
): boolean {
  if (part.type !== 'seatpost' || !frameInterfaces) {
    return false;
  }
  const frameSeatposts = frameInterfaces.filter((iface) => iface.role === 'seatpost');
  if (frameSeatposts.length === 0) {
    return false;
  }

  let checked = false;
  const dropperRouting = part.seatpost?.dropperRouting;
  const minInsertionMm = part.seatpost?.minInsertionMm;
  const fullInsertionMm = part.seatpost?.fullInsertionMm;

  const frameMinInsertions = frameSeatposts
    .map((iface) => iface.params?.minInsertionMm)
    .filter((value): value is number => typeof value === 'number');
  const frameMinInsertionMm =
    frameMinInsertions.length > 0 ? Math.max(...frameMinInsertions) : undefined;

  const frameRoutings = frameSeatposts
    .map((iface) => iface.params?.dropperRouting)
    .filter((value): value is string => typeof value === 'string');
  if (
    frameRoutings.length > 0 &&
    (dropperRouting === 'internal' || dropperRouting === 'external')
  ) {
    checked = true;
    if (!frameRoutings.includes(dropperRouting)) {
      if (dropperRouting === 'external' && frameRoutings.includes('internal')) {
        warnings.push({
          partName: part.name,
          code: 'DROPPER_EXTERNAL_ON_INTERNAL',
          message: `External-routed dropper paired with internal-routed frame (${frameRoutings.join(', ')}); external routing requires frame guides or cable ties.`,
        });
      } else {
        mismatches.push({
          partName: part.name,
          comparison: {
            key: 'seatpost::routing',
            role: 'seatpost',
            specsA: [dropperRouting],
            specsB: frameRoutings,
            status: 'mismatch',
            reason: `Dropper routing "${dropperRouting}" is incompatible with frame routing (${frameRoutings.join(', ')}).`,
          },
        });
      }
    }
  }

  const frameMaxInsertions = frameSeatposts
    .map((iface) => iface.params?.maxInsertionMm)
    .filter((value): value is number => typeof value === 'number');
  if (frameMaxInsertions.length > 0) {
    const maxInsertionMm = Math.max(...frameMaxInsertions);
    if (typeof frameMinInsertionMm === 'number' && frameMinInsertionMm > maxInsertionMm) {
      checked = true;
      mismatches.push({
        partName: part.name,
        comparison: {
          key: 'seatpost::insertion',
          role: 'seatpost',
          specsA: [`min ${frameMinInsertionMm}mm`],
          specsB: [`max ${maxInsertionMm}mm`],
          status: 'mismatch',
          reason: `Frame min seatpost insertion (${frameMinInsertionMm}mm) exceeds frame max insertion (${maxInsertionMm}mm).`,
        },
      });
    }
    if (typeof minInsertionMm === 'number') {
      checked = true;
      if (minInsertionMm > maxInsertionMm) {
        mismatches.push({
          partName: part.name,
          comparison: {
            key: 'seatpost::insertion',
            role: 'seatpost',
            specsA: [`${minInsertionMm}mm`],
            specsB: [`max ${maxInsertionMm}mm`],
            status: 'mismatch',
            reason: `Seatpost min insertion (${minInsertionMm}mm) exceeds frame max insertion (${maxInsertionMm}mm).`,
          },
        });
      }
    }
    if (typeof fullInsertionMm === 'number') {
      checked = true;
      if (fullInsertionMm > maxInsertionMm) {
        warnings.push({
          partName: part.name,
          code: 'SEATPOST_FULL_INSERTION',
          message: `Seatpost full insertion (${fullInsertionMm}mm) exceeds frame max insertion (${maxInsertionMm}mm); post cannot slam completely.`,
        });
      }
    }
  }

  if (typeof frameMinInsertionMm === 'number') {
    if (typeof fullInsertionMm === 'number') {
      checked = true;
      if (frameMinInsertionMm > fullInsertionMm) {
        mismatches.push({
          partName: part.name,
          comparison: {
            key: 'seatpost::frame_min_insertion',
            role: 'seatpost',
            specsA: [`min ${frameMinInsertionMm}mm`],
            specsB: [`${fullInsertionMm}mm`],
            status: 'mismatch',
            reason: `Frame min seatpost insertion (${frameMinInsertionMm}mm) exceeds seatpost full insertion (${fullInsertionMm}mm).`,
          },
        });
      }
    }
    if (typeof minInsertionMm === 'number') {
      checked = true;
      if (minInsertionMm < frameMinInsertionMm) {
        warnings.push({
          partName: part.name,
          code: 'FRAME_MIN_SEATPOST_INSERTION',
          message: `Frame requires at least ${frameMinInsertionMm}mm seatpost insertion, which exceeds the seatpost's ${minInsertionMm}mm minimum mark; do not rely on the post's minimum mark alone.`,
        });
      }
    }
  }

  return checked;
}

/**
 * Evaluates a list of resolved parts against either a flat interface array or a
 * { frame, stockFork, stockShock } target. When given a BikeCompatibilityTarget, any part
 * with type "fork" is checked against frame.interfaces alone and supersedes stockFork when
 * evaluating all other parts. Explicit part-to-part mating rules check drivetrain, brake
 * actuation, cockpit, and wheel pairings without false mullet or front/rear cross-matches.
 * Cross-role checks validate rotor diameters, tire clearances, and seatpost insertion/routing.
 */
export function evaluateBundleCompatibility(
  bundleParts: readonly CompatibilityPart[],
  target: readonly Interface[] | BikeCompatibilityTarget | undefined,
): BundleCompatibilityResult {
  const mismatches: BundleCompatibilityResult['mismatches'] = [];
  const warnings: CompatibilityWarning[] = [];
  const checkedFlags = bundleParts.map(() => false);

  const bikeTarget =
    target !== undefined && !Array.isArray(target) ? (target as BikeCompatibilityTarget) : null;
  const frameInterfaces = bikeTarget
    ? bikeTarget.frame?.interfaces
    : (target as readonly Interface[] | undefined);
  const bundleForks = bikeTarget ? bundleParts.filter((part) => part.type === 'fork') : [];
  const hasActiveFork =
    bikeTarget !== null && (bundleForks.length > 0 || bikeTarget.stockFork !== undefined);
  const activeForkInterfaces = bikeTarget
    ? bundleForks.length > 0
      ? bundleForks.flatMap((fork) => fork.interfaces ?? [])
      : (bikeTarget.stockFork?.interfaces ?? [])
    : [];
  const nonForkTarget = withImpliedFrameDerailleurHangers(
    bikeTarget
      ? resolveBikeInterfaces(bikeTarget.frame, { interfaces: activeForkInterfaces })
      : (target as readonly Interface[] | undefined),
  );
  const activeClearances: Clearance[] = bikeTarget
    ? [
        ...(bikeTarget.frame?.clearances ?? []),
        ...(bundleForks.length > 0
          ? bundleForks.flatMap((fork) => fork.clearances ?? [])
          : (bikeTarget.stockFork?.clearances ?? [])),
      ]
    : [];

  const hasFrontDerailleur = bundleParts.some((part) => part.type === 'front_derailleur');
  const frameDrivetrain = bikeTarget?.frame?.drivetrain;
  const bundleWheelPositionsByBsd = collectBundleWheelPositionsByBsd(bundleParts);

  for (let i = 0; i < bundleParts.length; i += 1) {
    const part = bundleParts[i];
    const partTarget = bikeTarget && part.type === 'fork' ? frameInterfaces : nonForkTarget;
    const res = matchInterfaces(part.interfaces, partTarget);
    if (res.status !== 'unknown') {
      const headsetMissingFrameCheck =
        bikeTarget?.frame !== undefined &&
        part.type === 'headset' &&
        res.mismatched.length === 0 &&
        isHeadsetMissingFrameCheck(part, res.matched);
      if (!headsetMissingFrameCheck) {
        checkedFlags[i] = true;
      }
      for (const mismatch of res.mismatched) {
        mismatches.push({ partName: part.name, comparison: mismatch });
      }
    }

    if (part.type === 'fork' && frameInterfaces) {
      if (
        checkHeadsetUpperSteerer(
          frameInterfaces,
          part.interfaces,
          part.name,
          undefined,
          mismatches,
        ) === 'mismatch'
      ) {
        checkedFlags[i] = true;
      }
    } else if (part.type === 'headset' && hasActiveFork) {
      if (
        checkHeadsetUpperSteerer(
          part.interfaces,
          activeForkInterfaces,
          part.name,
          undefined,
          mismatches,
        ) === 'mismatch'
      ) {
        checkedFlags[i] = true;
      }
    }

    if (checkRotorLimit(part, nonForkTarget, mismatches, warnings)) {
      checkedFlags[i] = true;
    }
    if (
      bikeTarget &&
      checkWheelEnvelope(
        part,
        activeClearances,
        hasFrontDerailleur,
        bundleWheelPositionsByBsd,
        mismatches,
        warnings,
      )
    ) {
      checkedFlags[i] = true;
    }
    if (bikeTarget?.frame && !hasActiveFork) {
      checkUncheckedFrontWithoutFork(part, warnings);
    }
    if (checkSeatpostDimensions(part, frameInterfaces, mismatches, warnings)) {
      checkedFlags[i] = true;
    }
    if (checkCranksetShellWidth(part, frameInterfaces, mismatches)) {
      checkedFlags[i] = true;
    }
    if (checkFrameForkLimits(part, bikeTarget?.frame, mismatches, warnings)) {
      checkedFlags[i] = true;
    }
    if (checkFrameDrivetrain(part, frameDrivetrain, mismatches, warnings)) {
      checkedFlags[i] = true;
    }
  }

  checkDrivetrainCompatibility(bundleParts, checkedFlags, mismatches, warnings);
  checkMixedWheelTireCoverage(bundleParts, warnings);

  for (let i = 0; i < bundleParts.length; i += 1) {
    const partA = bundleParts[i];
    if (!partA.type) {
      continue;
    }
    for (let j = i + 1; j < bundleParts.length; j += 1) {
      const partB = bundleParts[j];
      if (!partB.type) {
        continue;
      }

      const isWheelTirePair =
        ((partA.type === 'wheelset' || partA.type === 'rim') && partB.type === 'tire') ||
        ((partB.type === 'wheelset' || partB.type === 'rim') && partA.type === 'tire');
      if (isWheelTirePair) {
        const wheel = partA.type === 'tire' ? partB : partA;
        const tire = partA.type === 'tire' ? partA : partB;
        if (checkWheelTireCompatibility(wheel, tire, mismatches, warnings)) {
          checkedFlags[i] = true;
          checkedFlags[j] = true;
        }
      }

      const isBrakeRotorPair =
        ((partA.type === 'brake' ||
          partA.type === 'brake_caliper' ||
          partA.type === 'shift_brake_lever') &&
          partB.type === 'rotor') ||
        ((partB.type === 'brake' ||
          partB.type === 'brake_caliper' ||
          partB.type === 'shift_brake_lever') &&
          partA.type === 'rotor');
      if (isBrakeRotorPair) {
        const brake = partA.type === 'rotor' ? partB : partA;
        const rotor = partA.type === 'rotor' ? partA : partB;
        if (checkBrakeRotorThickness(brake, rotor, mismatches, warnings)) {
          checkedFlags[i] = true;
          checkedFlags[j] = true;
        }
      }

      const isHeadsetForkPair =
        bikeTarget === null &&
        ((partA.type === 'headset' && partB.type === 'fork') ||
          (partB.type === 'headset' && partA.type === 'fork'));
      if (isHeadsetForkPair) {
        const headset = partA.type === 'headset' ? partA : partB;
        const fork = partA.type === 'fork' ? partA : partB;
        const headsetCrownIfaces = (headset.interfaces ?? []).filter(
          (iface) =>
            iface.role === 'crown_race' ||
            (iface.role === 'headset' && iface.position === 'lower'),
        );
        const forkCrownIfaces = (fork.interfaces ?? []).filter(
          (iface) => iface.role === 'crown_race',
        );
        const crownRes = matchInterfaces(headsetCrownIfaces, forkCrownIfaces);
        if (crownRes.status !== 'unknown') {
          checkedFlags[i] = true;
          checkedFlags[j] = true;
          for (const mismatch of crownRes.mismatched) {
            mismatches.push({
              partName: partA.name,
              peerPartName: partB.name,
              comparison: mismatch,
            });
          }
        }
        const upperStatus = checkHeadsetUpperSteerer(
          headset.interfaces,
          fork.interfaces,
          partA.name,
          partB.name,
          mismatches,
        );
        if (upperStatus !== 'unknown') {
          checkedFlags[i] = true;
          checkedFlags[j] = true;
        }
      }

      if (
        !partA.interfaces ||
        partA.interfaces.length === 0 ||
        !partB.interfaces ||
        partB.interfaces.length === 0
      ) {
        continue;
      }

      const relevantRoles = new Set<string>();
      for (const rule of PART_TO_PART_MATING_RULES) {
        const forward = rule.groupA.has(partA.type) && rule.groupB.has(partB.type);
        const reverse = rule.groupB.has(partA.type) && rule.groupA.has(partB.type);
        if (forward || reverse) {
          relevantRoles.add(rule.role);
        }
      }
      if (relevantRoles.size === 0) {
        continue;
      }

      const filteredA = partA.interfaces.filter((iface) => relevantRoles.has(iface.role));
      const filteredB = partB.interfaces.filter((iface) => relevantRoles.has(iface.role));
      const res = matchInterfaces(filteredA, filteredB);
      if (res.status === 'unknown') {
        continue;
      }
      checkedFlags[i] = true;
      checkedFlags[j] = true;
      for (const mismatch of res.mismatched) {
        if (mismatch.role === 'freehub') {
          const hubIsA = partA.type === 'wheelset' || partA.type === 'hub';
          const casIsB = partB.type === 'cassette';
          const hubIsB = partB.type === 'wheelset' || partB.type === 'hub';
          const casIsA = partA.type === 'cassette';
          const hubSpecs = hubIsA ? mismatch.specsA : hubIsB ? mismatch.specsB : [];
          const casSpecs = casIsB ? mismatch.specsB : casIsA ? mismatch.specsA : [];
          const spacerRule =
            (hubIsA && casIsB) || (hubIsB && casIsA)
              ? SPACER_COMPATIBLE_FREEHUBS.find(
                  (rule) => hubSpecs.includes(rule.hub) && casSpecs.includes(rule.cassette),
                )
              : undefined;
          if (spacerRule) {
            warnings.push({
              partName: hubIsA ? partA.name : partB.name,
              peerPartName: casIsB ? partB.name : partA.name,
              code: 'FREEHUB_SPACER_REQUIRED',
              message: `${spacerRule.cassette} cassette requires a ${spacerRule.spacerMm}mm spacer on an ${spacerRule.hub} freehub body.`,
            });
            continue;
          }
        }
        if (mismatch.role === 'crank_spindle') {
          const bbIsA = partA.type === 'bottom_bracket';
          const crankIsB = partB.type === 'crankset';
          const bbIsB = partB.type === 'bottom_bracket';
          const crankIsA = partA.type === 'crankset';
          if ((bbIsA && crankIsB) || (bbIsB && crankIsA)) {
            const bbPart = bbIsA ? partA : partB;
            const crankPart = crankIsB ? partB : partA;
            const bbEntries = bbIsA ? filteredA : filteredB;
            const crankEntries = crankIsB ? filteredB : filteredA;
            const crankSpecs = new Set(crankEntries.map((entry) => entry.spec));
            const sharedSpecs = Array.from(
              new Set(bbEntries.map((entry) => entry.spec).filter((spec) => crankSpecs.has(spec))),
            );
            const bbShellSpecs = (bbPart.interfaces ?? [])
              .filter((entry) => entry.role === 'bottom_bracket')
              .map((entry) => entry.spec);
            let spacerMatch: { spec: string; bbW: string; crankW: string } | undefined;
            for (const spec of sharedSpecs) {
              const pairs = SPACER_COMPATIBLE_SPINDLE_WIDTHS[spec];
              if (!pairs) {
                continue;
              }
              const bbWidths = bbEntries
                .filter(
                  (entry) => entry.spec === spec && typeof entry.params?.spindleWidth === 'string',
                )
                .map((entry) => String(entry.params!.spindleWidth));
              const crankWidths = crankEntries
                .filter(
                  (entry) => entry.spec === spec && typeof entry.params?.spindleWidth === 'string',
                )
                .map((entry) => String(entry.params!.spindleWidth));
              for (const bbW of bbWidths) {
                for (const crankW of crankWidths) {
                  if (!isSpindleWidthCompatibleWithShells(crankW, bbShellSpecs)) {
                    continue;
                  }
                  const rule = pairs.find(
                    ({ widths: [first, second] }) =>
                      (first === bbW && second === crankW) || (first === crankW && second === bbW),
                  );
                  if (rule && (!rule.requireExplicitShell || bbShellSpecs.length > 0)) {
                    spacerMatch = { spec, bbW, crankW };
                    break;
                  }
                }
                if (spacerMatch) {
                  break;
                }
              }
              if (spacerMatch) {
                break;
              }
            }
            if (spacerMatch) {
              warnings.push({
                partName: bbPart.name,
                peerPartName: crankPart.name,
                code: 'CRANK_SPINDLE_SPACER_REQUIRED',
                message: `${spacerMatch.spec} ${spacerMatch.crankW} crankset requires an appropriate DUB spacer/fit kit for ${spacerMatch.crankW} on a ${spacerMatch.bbW} bottom bracket (verify BB manufacturer chart).`,
              });
              continue;
            }
          }
        }
        mismatches.push({
          partName: partA.name,
          peerPartName: partB.name,
          comparison: mismatch,
        });
      }
    }
  }

  const checkedParts = checkedFlags.filter(Boolean).length;
  const unknownParts = checkedFlags.length - checkedParts;

  const status: BundleCompatibilityStatus =
    mismatches.length > 0
      ? 'mismatch'
      : checkedParts === 0
        ? 'unknown'
        : unknownParts === 0
          ? 'compatible'
          : 'no_known_conflicts';

  return { status, checkedParts, unknownParts, mismatches, warnings };
}

/**
 * Alias for build-level compatibility evaluation over resolved parts and a target bike.
 */
export function evaluateBuildCompatibility(
  buildParts: readonly CompatibilityPart[],
  target: readonly Interface[] | BikeCompatibilityTarget | undefined,
): BundleCompatibilityResult {
  return evaluateBundleCompatibility(buildParts, target);
}
