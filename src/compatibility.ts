import type { Interface } from './types.js';

export type InterfaceMatchStatus = 'compatible' | 'mismatch' | 'unknown';
export type BundleCompatibilityStatus =
  | 'compatible'
  | 'no_known_conflicts'
  | 'mismatch'
  | 'unknown';

export interface InterfaceRoleComparison {
  key: string;
  role: string;
  position?: string;
  specsA: string[];
  specsB: string[];
  status: 'compatible' | 'mismatch';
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

function compareSpecSets(
  role: string,
  position: string | undefined,
  specsA: Set<string>,
  specsB: Set<string>,
  matched: InterfaceRoleComparison[],
  mismatched: InterfaceRoleComparison[],
): void {
  if (specsA.size === 0 || specsB.size === 0) {
    return;
  }
  let hasOverlap = false;
  for (const spec of specsA) {
    if (specsB.has(spec)) {
      hasOverlap = true;
      break;
    }
  }
  const record: InterfaceRoleComparison = {
    key: position ? `${role}::${position}` : role,
    role,
    ...(position ? { position } : {}),
    specsA: Array.from(specsA),
    specsB: Array.from(specsB),
    status: hasOverlap ? 'compatible' : 'mismatch',
  };
  if (hasOverlap) {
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

/**
 * Matches two sets of Interface records by role using exact canonical token intersection.
 * Explicit positions compare only against the same position (plus any unpositioned entries).
 * When an unpositioned entry faces positioned entries on the other side, it matches if any
 * position overlaps and mismatches only when none overlap.
 * When one side declares `crown_race` and the other declares lower `headset` SHIS codes,
 * accepted crown-race diameters are derived from the SHIS suffix.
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
      compareSpecSets(role, undefined, partA.unpositioned, partB.unpositioned, matched, mismatched);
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
      compareSpecSets(role, pos, specsA, specsB, matched, mismatched);
    }

    const bHasUnmatchedPos = Array.from(partB.byPosition.keys()).some(
      (pos) => !partA.byPosition.has(pos),
    );
    const aHasUnmatchedPos = Array.from(partA.byPosition.keys()).some(
      (pos) => !partB.byPosition.has(pos),
    );

    if (partA.unpositioned.size > 0 && (sharedPositions.length === 0 || bHasUnmatchedPos)) {
      compareSpecSets(role, undefined, partA.unpositioned, partB.allSpecs, matched, mismatched);
    } else if (partB.unpositioned.size > 0 && (sharedPositions.length === 0 || aHasUnmatchedPos)) {
      compareSpecSets(role, undefined, partA.allSpecs, partB.unpositioned, matched, mismatched);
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

export interface BikeCompatibilityTarget {
  frame?: { interfaces?: readonly Interface[] };
  stockFork?: { interfaces?: readonly Interface[] };
}

export interface BundleCompatibilityResult {
  status: BundleCompatibilityStatus;
  checkedParts: number;
  unknownParts: number;
  mismatches: Array<{ partName: string; comparison: InterfaceRoleComparison }>;
}

/**
 * Evaluates a list of resolved bundle parts against either a flat interface array or a
 * { frame, stockFork } target. When given a BikeCompatibilityTarget, any part with type "fork"
 * is checked against frame.interfaces alone, and its interfaces supersede stockFork when
 * evaluating all other parts in the same bundle.
 * Returns 'compatible' only when every part has at least one verified match and zero mismatches;
 * returns 'no_known_conflicts' when some parts match and others have no overlapping interfaces.
 */
export function evaluateBundleCompatibility(
  bundleParts: ReadonlyArray<{ name: string; type?: string; interfaces?: readonly Interface[] }>,
  target: readonly Interface[] | BikeCompatibilityTarget | undefined,
): BundleCompatibilityResult {
  const mismatches: BundleCompatibilityResult['mismatches'] = [];
  let checkedParts = 0;
  let unknownParts = 0;

  const bikeTarget =
    target !== undefined && !Array.isArray(target) ? (target as BikeCompatibilityTarget) : null;
  const frameInterfaces = bikeTarget ? bikeTarget.frame?.interfaces : (target as readonly Interface[] | undefined);
  const nonForkTarget = bikeTarget
    ? (() => {
        const bundleForks = bundleParts.filter((part) => part.type === 'fork');
        const activeForkInterfaces =
          bundleForks.length > 0
            ? bundleForks.flatMap((fork) => fork.interfaces ?? [])
            : (bikeTarget.stockFork?.interfaces ?? []);
        return resolveBikeInterfaces(bikeTarget.frame, { interfaces: activeForkInterfaces });
      })()
    : (target as readonly Interface[] | undefined);

  for (const part of bundleParts) {
    const partTarget = bikeTarget && part.type === 'fork' ? frameInterfaces : nonForkTarget;
    const res = matchInterfaces(part.interfaces, partTarget);
    if (res.status === 'unknown') {
      unknownParts += 1;
      continue;
    }
    checkedParts += 1;
    for (const mismatch of res.mismatched) {
      mismatches.push({ partName: part.name, comparison: mismatch });
    }
  }

  const status: BundleCompatibilityStatus =
    mismatches.length > 0
      ? 'mismatch'
      : checkedParts === 0
        ? 'unknown'
        : unknownParts === 0
          ? 'compatible'
          : 'no_known_conflicts';

  return { status, checkedParts, unknownParts, mismatches };
}
