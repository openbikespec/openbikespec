import path from 'node:path';
import { SECONDARY_PART_DIMENSIONS } from '../specRules.js';
import type { Frame, Interface, Part } from '../types.js';
import { compareAscii, validateCatalog } from './catalog.js';

export interface MissingSecondaryDimensionFinding {
  rel: string;
  id: string;
  partType: string;
  missingFields: string[];
}

export interface SiblingDriftFinding {
  kind: 'frame' | 'part';
  groupKey: string;
  field: string;
  values: Record<string, string[]>;
}

export interface GeometrySanityFinding {
  rel: string;
  id: string;
  wheelbaseMm: number;
  expectedWheelbaseMm: number;
  deltaMm: number;
}

export interface SeatpostAxialSanityFinding {
  rel: string;
  id: string;
  lengthMm: number;
  fullInsertionMm: number;
  stackHeightMm: number;
  sumMm: number;
  deltaMm: number;
}

export interface UnknownCompatibilityPartFinding {
  rel: string;
  id: string;
  partType: string;
  reason: string;
}

export interface BlockedSourceHostFinding {
  rel: string;
  id: string;
  kind: 'frame' | 'part' | 'bundle' | 'frame_family' | 'part_family';
  host: string;
  sourceUrl: string;
}

export interface CoverageRate {
  filled: number;
  total: number;
  percent: number;
}

export interface CatalogAuditReport {
  summary: {
    frames: number;
    frameFamilies: number;
    parts: number;
    partFamilies: number;
    bundles: number;
    scopedFiles: number | null;
  };
  coverage: {
    frameWeightGrams: CoverageRate;
    frameOriginCountries: CoverageRate;
    frameDrivetrain: CoverageRate;
    partWeightGrams: CoverageRate;
    partOriginCountries: CoverageRate;
    rimWheelHookless: CoverageRate;
    tireHooklessCompatible: CoverageRate;
  };
  missingSecondaryDimensions: MissingSecondaryDimensionFinding[];
  siblingDrift: SiblingDriftFinding[];
  geometrySanity: GeometrySanityFinding[];
  seatpostAxialSanity: SeatpostAxialSanityFinding[];
  unknownCompatibilityParts: UnknownCompatibilityPartFinding[];
  blockedSourceHosts: BlockedSourceHostFinding[];
}

const BLOCKED_AGGREGATOR_HOSTS = [
  '99spokes.com',
  'bikeinsights.com',
  'geometrygeeks.bike',
  'bicyclebluebook.com',
] as const;

function getBlockedSourceHost(sourceUrl: string | undefined): string | null {
  if (!sourceUrl) {
    return null;
  }
  let hostname: string;
  try {
    hostname = new URL(sourceUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
  for (const blocked of BLOCKED_AGGREGATOR_HOSTS) {
    if (hostname === blocked || hostname.endsWith(`.${blocked}`)) {
      return hostname;
    }
  }
  return null;
}

const FRAME_INVARIANT_ROLES = [
  'bottom_bracket',
  'headset',
  'derailleur_hanger',
  'seatpost',
  'front_derailleur_mount',
] as const;

const GEOMETRY_WHEELBASE_TOLERANCE_MM = 15;
const SEATPOST_AXIAL_TOLERANCE_MM = 5;

function toRate(filled: number, total: number): CoverageRate {
  return {
    filled,
    total,
    percent: total === 0 ? 0 : Math.round((filled / total) * 100),
  };
}

function getNestedValue(obj: Record<string, unknown>, dottedPath: string): unknown {
  let cursor: unknown = obj;
  for (const segment of dottedPath.split('.')) {
    if (typeof cursor !== 'object' || cursor === null || Array.isArray(cursor)) {
      return undefined;
    }
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  return cursor;
}

function isFieldPopulated(value: unknown): boolean {
  if (value === undefined || value === null) {
    return false;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  return true;
}

function normalizeRoleSignature(interfaces: readonly Interface[] | undefined, role: string): string {
  const entries = (interfaces ?? [])
    .filter((i) => i.role === role)
    .map((i) => (i.position ? `${i.position}:${i.spec}` : i.spec))
    .sort(compareAscii);
  return entries.length > 0 ? entries.join('|') : '<unset>';
}

function hasWheelHooklessFlag(part: Part): boolean {
  return (part.interfaces ?? []).some(
    (i) => i.role === 'wheel_bsd' && typeof i.params?.hookless === 'boolean',
  );
}

function hasWheelInternalWidth(part: Part): boolean {
  return (part.interfaces ?? []).some(
    (i) => i.role === 'wheel_bsd' && typeof i.params?.internalWidthMm === 'number',
  );
}

function formatPartPresence(present: boolean): string {
  return present ? 'present' : '<unset>';
}

export interface RunCatalogAuditOptions {
  rootDir: string;
  fileRefs?: readonly string[];
}

export function runCatalogAudit(options: RunCatalogAuditOptions): CatalogAuditReport {
  const rootDir = path.resolve(options.rootDir);
  const catalog = validateCatalog(rootDir);

  const scopeRels =
    options.fileRefs && options.fileRefs.length > 0
      ? new Set(
          options.fileRefs.map((ref) =>
            path.relative(rootDir, path.resolve(ref)).split(path.sep).join('/'),
          ),
        )
      : null;

  const frames = catalog.records.frame;
  const parts = catalog.records.part;
  const bundles = catalog.records.bundle;

  const scopedFrames = scopeRels ? frames.filter((f) => scopeRels.has(f.rel)) : frames;
  const scopedParts = scopeRels ? parts.filter((p) => scopeRels.has(p.rel)) : parts;
  const scopedBundles = scopeRels ? bundles.filter((b) => scopeRels.has(b.rel)) : bundles;

  // 1. Missing secondary numeric dimensions on parts
  const missingSecondaryDimensions: MissingSecondaryDimensionFinding[] = [];
  for (const entry of scopedParts) {
    const part = entry.doc.part;
    const partType = part.type ?? '';
    const secondaryFields = SECONDARY_PART_DIMENSIONS[partType];
    if (!secondaryFields) {
      continue;
    }
    const missingFields = secondaryFields.filter(
      (field) => !isFieldPopulated(getNestedValue(part as unknown as Record<string, unknown>, field)),
    );
    if (missingFields.length > 0) {
      missingSecondaryDimensions.push({
        rel: entry.rel,
        id: part.id ?? entry.rel,
        partType,
        missingFields,
      });
    }
  }

  // 2. Field coverage rates across scoped records
  const rimsAndWheels = scopedParts.filter(
    (p) => p.doc.part.type === 'rim' || p.doc.part.type === 'wheelset',
  );
  const tires = scopedParts.filter((p) => p.doc.part.type === 'tire');

  const coverage = {
    frameWeightGrams: toRate(
      scopedFrames.filter((f) => typeof f.doc.frame.weightGrams === 'number').length,
      scopedFrames.length,
    ),
    frameOriginCountries: toRate(
      scopedFrames.filter((f) => (f.doc.frame.provenance?.originCountries?.length ?? 0) > 0).length,
      scopedFrames.length,
    ),
    frameDrivetrain: toRate(
      scopedFrames.filter((f) => f.doc.frame.drivetrain !== undefined).length,
      scopedFrames.length,
    ),
    partWeightGrams: toRate(
      scopedParts.filter((p) => typeof p.doc.part.weightGrams === 'number').length,
      scopedParts.length,
    ),
    partOriginCountries: toRate(
      scopedParts.filter((p) => (p.doc.part.provenance?.originCountries?.length ?? 0) > 0).length,
      scopedParts.length,
    ),
    rimWheelHookless: toRate(
      rimsAndWheels.filter((p) => hasWheelHooklessFlag(p.doc.part)).length,
      rimsAndWheels.length,
    ),
    tireHooklessCompatible: toRate(
      tires.filter((p) => typeof p.doc.part.tire?.hooklessCompatible === 'boolean').length,
      tires.length,
    ),
  };

  // 3. Sibling-family drift (uses full catalog context, filters to groups touching scope)
  const siblingDrift: SiblingDriftFinding[] = [];

  const frameGroups = new Map<string, Array<{ rel: string; frame: Frame }>>();
  for (const entry of frames) {
    const f = entry.doc.frame;
    const revOrYear = f.revision ?? (f.modelYear !== undefined ? String(f.modelYear) : 'unversioned');
    const key = `${f.brand ?? ''}::${f.model ?? ''}::${revOrYear}`.toLowerCase();
    const list = frameGroups.get(key) ?? [];
    list.push({ rel: entry.rel, frame: f });
    frameGroups.set(key, list);
  }
  for (const [groupKey, group] of [...frameGroups.entries()].sort((a, b) => compareAscii(a[0], b[0]))) {
    if (group.length < 2) {
      continue;
    }
    if (scopeRels && !group.some((item) => scopeRels.has(item.rel))) {
      continue;
    }
    for (const role of FRAME_INVARIANT_ROLES) {
      const values: Record<string, string[]> = {};
      for (const item of group) {
        const sig = normalizeRoleSignature(item.frame.interfaces, role);
        const label = item.frame.sizeLabel
          ? item.frame.geometry?.settingLabel
            ? `${item.frame.sizeLabel}-${item.frame.geometry.settingLabel}`
            : item.frame.sizeLabel
          : item.rel;
        if (!values[sig]) {
          values[sig] = [];
        }
        values[sig].push(label);
      }
      if (Object.keys(values).length > 1) {
        siblingDrift.push({
          kind: 'frame',
          groupKey,
          field: `interfaces.${role}`,
          values,
        });
      }
    }

    const frameInvariantChecks: Array<{ field: string; value: (frame: Frame) => string }> = [
      {
        field: 'drivetrain.frontDerailleurCompatible',
        value: (frame) => String(frame.drivetrain?.frontDerailleurCompatible ?? '<unset>'),
      },
      {
        field: 'drivetrain.mechanicalShiftingCompatible',
        value: (frame) => String(frame.drivetrain?.mechanicalShiftingCompatible ?? '<unset>'),
      },
      {
        field: 'stockForkId',
        value: (frame) => formatPartPresence(Boolean(frame.stockForkId)),
      },
      {
        field: 'stockShockId',
        value: (frame) => formatPartPresence(Boolean(frame.stockShockId)),
      },
    ];
    for (const check of frameInvariantChecks) {
      const values: Record<string, string[]> = {};
      for (const item of group) {
        const bucket = check.value(item.frame);
        const label = item.frame.sizeLabel
          ? item.frame.geometry?.settingLabel
            ? `${item.frame.sizeLabel}-${item.frame.geometry.settingLabel}`
            : item.frame.sizeLabel
          : item.rel;
        if (!values[bucket]) {
          values[bucket] = [];
        }
        values[bucket].push(label);
      }
      if (Object.keys(values).length > 1) {
        siblingDrift.push({
          kind: 'frame',
          groupKey,
          field: check.field,
          values,
        });
      }
    }
  }

  const partGroups = new Map<string, Array<{ rel: string; part: Part }>>();
  for (const entry of parts) {
    const p = entry.doc.part;
    const key = `${p.brand ?? ''}::${p.model ?? ''}::${p.type ?? ''}`.toLowerCase();
    const list = partGroups.get(key) ?? [];
    list.push({ rel: entry.rel, part: p });
    partGroups.set(key, list);
  }
  for (const [groupKey, group] of [...partGroups.entries()].sort((a, b) => compareAscii(a[0], b[0]))) {
    if (group.length < 2) {
      continue;
    }
    if (scopeRels && !group.some((item) => scopeRels.has(item.rel))) {
      continue;
    }
    const checks: Array<{ field: string; test: (part: Part) => boolean }> = [
      { field: 'weightGrams', test: (p) => typeof p.weightGrams === 'number' },
      {
        field: 'provenance.originCountries',
        test: (p) => (p.provenance?.originCountries?.length ?? 0) > 0,
      },
      { field: 'wheel_bsd.params.hookless', test: hasWheelHooklessFlag },
      { field: 'wheel_bsd.params.internalWidthMm', test: hasWheelInternalWidth },
    ];
    for (const check of checks) {
      const values: Record<string, string[]> = {};
      for (const item of group) {
        const label = item.part.id ?? item.rel;
        const bucket = formatPartPresence(check.test(item.part));
        if (!values[bucket]) {
          values[bucket] = [];
        }
        values[bucket].push(label);
      }
      if (Object.keys(values).length > 1) {
        siblingDrift.push({
          kind: 'part',
          groupKey,
          field: check.field,
          values,
        });
      }
    }
  }

  // 4. Frame geometry trig sanity (wheelbase vs. BB-drop-projected FC + CS)
  const geometrySanity: GeometrySanityFinding[] = [];
  for (const entry of scopedFrames) {
    const f = entry.doc.frame;
    const g = f.geometry;
    if (
      !g ||
      typeof g.wheelbaseMm !== 'number' ||
      typeof g.frontCenterMm !== 'number' ||
      typeof g.chainstayLengthMm !== 'number' ||
      typeof g.bbDropMm !== 'number'
    ) {
      continue;
    }
    if (g.frontCenterMm <= Math.abs(g.bbDropMm) || g.chainstayLengthMm <= Math.abs(g.bbDropMm)) {
      continue;
    }
    const expected =
      Math.sqrt(g.frontCenterMm ** 2 - g.bbDropMm ** 2) +
      Math.sqrt(g.chainstayLengthMm ** 2 - g.bbDropMm ** 2);
    const delta = g.wheelbaseMm - expected;
    if (Math.abs(delta) > GEOMETRY_WHEELBASE_TOLERANCE_MM) {
      geometrySanity.push({
        rel: entry.rel,
        id: f.id ?? entry.rel,
        wheelbaseMm: g.wheelbaseMm,
        expectedWheelbaseMm: Math.round(expected * 10) / 10,
        deltaMm: Math.round(delta * 10) / 10,
      });
    }
  }

  // 5. Seatpost axial-sum sanity (fullInsertionMm + stackHeightMm vs lengthMm)
  const seatpostAxialSanity: SeatpostAxialSanityFinding[] = [];
  for (const entry of scopedParts) {
    const p = entry.doc.part;
    const sp = p.seatpost;
    if (
      p.type !== 'seatpost' ||
      !sp ||
      typeof sp.lengthMm !== 'number' ||
      typeof sp.fullInsertionMm !== 'number' ||
      typeof sp.stackHeightMm !== 'number'
    ) {
      continue;
    }
    const sumMm = sp.fullInsertionMm + sp.stackHeightMm;
    const delta = sumMm - sp.lengthMm;
    if (Math.abs(delta) > SEATPOST_AXIAL_TOLERANCE_MM) {
      seatpostAxialSanity.push({
        rel: entry.rel,
        id: p.id ?? entry.rel,
        lengthMm: sp.lengthMm,
        fullInsertionMm: sp.fullInsertionMm,
        stackHeightMm: sp.stackHeightMm,
        sumMm: Math.round(sumMm * 10) / 10,
        deltaMm: Math.round(delta * 10) / 10,
      });
    }
  }

  // 6. Parts with zero declared interfaces (always evaluate as unknown in Layer 3)
  const unknownCompatibilityParts: UnknownCompatibilityPartFinding[] = [];
  for (const entry of scopedParts) {
    const p = entry.doc.part;
    if (!p.interfaces || p.interfaces.length === 0) {
      unknownCompatibilityParts.push({
        rel: entry.rel,
        id: p.id ?? entry.rel,
        partType: p.type ?? 'unknown',
        reason: 'No interfaces declared; Layer 3 marks this part unknown.',
      });
    }
  }

  // 7. Blocked third-party aggregator hosts in sourceUrl
  const blockedSourceHosts: BlockedSourceHostFinding[] = [];
  for (const entry of scopedFrames) {
    const sourceUrl = entry.doc.frame.sourceUrl;
    const host = getBlockedSourceHost(sourceUrl);
    if (host && sourceUrl) {
      blockedSourceHosts.push({
        rel: entry.rel,
        id: entry.doc.frame.id ?? entry.rel,
        kind: 'frame',
        host,
        sourceUrl,
      });
    }
  }
  for (const entry of scopedParts) {
    const sourceUrl = entry.doc.part.sourceUrl;
    const host = getBlockedSourceHost(sourceUrl);
    if (host && sourceUrl) {
      blockedSourceHosts.push({
        rel: entry.rel,
        id: entry.doc.part.id ?? entry.rel,
        kind: 'part',
        host,
        sourceUrl,
      });
    }
  }
  for (const entry of scopedBundles) {
    const sourceUrl = entry.doc.bundle.sourceUrl;
    const host = getBlockedSourceHost(sourceUrl);
    if (host && sourceUrl) {
      blockedSourceHosts.push({
        rel: entry.rel,
        id: entry.doc.bundle.id,
        kind: 'bundle',
        host,
        sourceUrl,
      });
    }
  }
  for (const entry of catalog.records.frameFamily) {
    if (scopeRels && !scopeRels.has(entry.rel)) {
      continue;
    }
    const sourceUrl = entry.doc.frameFamily.base.sourceUrl;
    const host = getBlockedSourceHost(sourceUrl);
    if (host && sourceUrl) {
      blockedSourceHosts.push({
        rel: entry.rel,
        id: entry.rel,
        kind: 'frame_family',
        host,
        sourceUrl,
      });
    }
  }
  for (const entry of catalog.records.partFamily) {
    if (scopeRels && !scopeRels.has(entry.rel)) {
      continue;
    }
    const sourceUrl = entry.doc.partFamily.base.sourceUrl;
    const host = getBlockedSourceHost(sourceUrl);
    if (host && sourceUrl) {
      blockedSourceHosts.push({
        rel: entry.rel,
        id: entry.rel,
        kind: 'part_family',
        host,
        sourceUrl,
      });
    }
  }
  blockedSourceHosts.sort((a, b) => compareAscii(a.rel, b.rel));

  return {
    summary: {
      frames: frames.length,
      frameFamilies: catalog.records.frameFamily.length,
      parts: parts.length,
      partFamilies: catalog.records.partFamily.length,
      bundles: bundles.length,
      scopedFiles: scopeRels ? scopeRels.size : null,
    },
    coverage,
    missingSecondaryDimensions,
    siblingDrift,
    geometrySanity,
    seatpostAxialSanity,
    unknownCompatibilityParts,
    blockedSourceHosts,
  };
}
