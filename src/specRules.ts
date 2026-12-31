import { expandFrameFamily, expandPartFamily } from './family.js';
import { isValidCatalogId, mintFrameId, mintFrameModelId, slugify } from './id.js';
import { isValidIsoCountryCode } from './isoCountries.js';
import type {
  CatalogEntityKind,
  CatalogKind,
  OpenBikeSpecFrameFamilyDoc,
  OpenBikeSpecPartFamilyDoc,
  SpecKind,
} from './types.js';
import {
  BAR_STYLES,
  INTERFACE_ROLES,
  MOUNT_KINDS,
  MOUNT_LOCATIONS,
  PART_TYPES,
  getInterfaceParamPattern,
  getInterfaceRoleDefinition,
  isAllowedInterfacePosition,
  isCanonicalInterfaceSpec,
  isKnownInterfaceParam,
} from './vocab.js';

export { BAR_STYLES, INTERFACE_ROLES, MOUNT_KINDS, MOUNT_LOCATIONS, PART_TYPES } from './vocab.js';

export const REQUIRED_PART_INTERFACE_ROLES: Readonly<Record<string, readonly string[]>> = {
  bottom_bracket: ['bottom_bracket', 'crank_spindle'],
  brake: ['brake_actuation', 'brake_mount', 'control_clamp'],
  brake_caliper: ['brake_actuation', 'brake_mount'],
  brake_lever: ['brake_actuation', 'control_clamp'],
  cassette: ['freehub', 'chain_profile', 'cassette_indexing'],
  chain: ['chain_profile'],
  crankset: ['crank_spindle', 'chain_profile'],
  dropper_lever: ['control_clamp'],
  fork: ['axle', 'brake_mount', 'crown_race', 'steerer'],
  front_derailleur: ['front_derailleur_mount', 'shift_actuation', 'chain_profile'],
  handlebar: ['handlebar_clamp', 'control_clamp'],
  headset: ['headset'],
  hub: ['axle', 'rotor_mount', 'spoke_holes'],
  rear_derailleur: ['derailleur_hanger', 'shift_actuation', 'chain_profile', 'cassette_indexing'],
  rear_shock: ['rear_shock'],
  rim: ['spoke_holes', 'wheel_bsd'],
  rotor: ['rotor_mount'],
  seatpost: ['seatpost'],
  shift_brake_lever: ['brake_actuation', 'shift_actuation', 'control_clamp'],
  shifter: ['shift_actuation', 'control_clamp'],
  stem: ['handlebar_clamp', 'steerer'],
  tire: ['wheel_bsd'],
  wheelset: ['axle', 'rotor_mount', 'wheel_bsd'],
};

export const SECONDARY_PART_DIMENSIONS: Readonly<Record<string, readonly string[]>> = {
  brake: ['brake.pistons'],
  brake_caliper: ['brake.pistons'],
  cassette: ['cassette.speeds', 'cassette.minTeeth', 'cassette.maxTeeth'],
  crankset: ['crankset.armLengthMm', 'crankset.chainrings', 'crankset.chainlineMm'],
  fork: ['fork.offsetMm', 'fork.axleToCrownMm', 'fork.travelMm', 'clearances'],
  front_derailleur: [
    'frontDerailleur.supportedSpeeds',
    'frontDerailleur.maxChainringTeeth',
    'frontDerailleur.maxCapacityTeeth',
  ],
  handlebar: ['handlebar.barStyle', 'handlebar.widthMm'],
  rear_derailleur: ['rearDerailleur.supportedSpeeds', 'rearDerailleur.maxCogTeeth'],
  rotor: ['rotor.diameterMm'],
  seatpost: ['seatpost'],
  stem: ['stem.lengthMm'],
  tire: ['tire.bsdMm', 'tire.widthMm'],
};

export interface ValidationIssue {
  layer: 1 | 2;
  path: string;
  message: string;
  code: string;
}

export interface ValidationResult {
  valid: boolean;
  kind: SpecKind | null;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

const MIN_WHEEL_BSD_MM = 200;
const MAX_WHEEL_BSD_MM = 900;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function isValidHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function checkAsOf(
  obj: Record<string, unknown>,
  basePath: string,
  errors: ValidationIssue[],
): void {
  const asOf = obj.asOf;
  if (typeof asOf === 'string' && !isValidIsoDate(asOf)) {
    errors.push({
      layer: 2,
      path: `${basePath}/asOf`,
      message: `Invalid calendar date "${asOf}".`,
      code: 'INVALID_CALENDAR_DATE',
    });
  }
}

function checkProvenance(
  provenance: unknown,
  basePath: string,
  errors: ValidationIssue[],
): void {
  if (!isRecord(provenance) || !Array.isArray(provenance.originCountries)) {
    return;
  }
  provenance.originCountries.forEach((code, index) => {
    if (typeof code === 'string' && !isValidIsoCountryCode(code)) {
      errors.push({
        layer: 2,
        path: `${basePath}/originCountries/${index}`,
        message: `Invalid ISO 3166-1 alpha-2 country code "${code}".`,
        code: 'INVALID_COUNTRY_CODE',
      });
    }
  });
}

function checkRange(
  range: unknown,
  path: string,
  errors: ValidationIssue[],
): void {
  if (!isRecord(range)) {
    return;
  }
  const { min, max } = range;
  if (typeof min === 'number' && typeof max === 'number' && min > max) {
    errors.push({
      layer: 2,
      path,
      message: `Range min (${min}) must be <= max (${max}).`,
      code: 'INVALID_NUMBER_RANGE',
    });
  }
}

function checkBarStyle(
  value: unknown,
  path: string,
  warnings: ValidationIssue[],
): void {
  if (typeof value === 'string' && value.length > 0 && !BAR_STYLES.has(value)) {
    warnings.push({
      layer: 2,
      path,
      message: `Unrecognized barStyle "${value}".`,
      code: 'UNKNOWN_BAR_STYLE',
    });
  }
}

function checkOutlierBound(
  value: unknown,
  min: number,
  max: number,
  path: string,
  label: string,
  warnings: ValidationIssue[],
): void {
  if (typeof value === 'number' && (value < min || value > max)) {
    warnings.push({
      layer: 2,
      path,
      message: `${label} (${value}) is outside typical range [${min}, ${max}].`,
      code: 'OUTLIER_GEOMETRY',
    });
  }
}

function checkInterfaces(
  interfaces: unknown,
  basePath: string,
  warnings: ValidationIssue[],
): void {
  if (!Array.isArray(interfaces)) {
    return;
  }
  const seen = new Set<string>();
  interfaces.forEach((entry, index) => {
    if (!isRecord(entry)) {
      return;
    }
    const role = entry.role;
    const spec = entry.spec;
    const position = entry.position;

    if (typeof role === 'string' && typeof spec === 'string') {
      const posKey = typeof position === 'string' ? position : '';
      const dedupeKey = `${role}::${posKey}::${spec}`;
      if (seen.has(dedupeKey)) {
        warnings.push({
          layer: 2,
          path: `${basePath}/${index}`,
          message: `Duplicate interface entry (${role}${posKey ? `, ${posKey}` : ''}, "${spec}").`,
          code: 'DUPLICATE_INTERFACE',
        });
      } else {
        seen.add(dedupeKey);
      }
    }

    const roleDef = typeof role === 'string' ? getInterfaceRoleDefinition(role) : undefined;

    if (typeof role === 'string' && role.length > 0 && !INTERFACE_ROLES.has(role)) {
      warnings.push({
        layer: 2,
        path: `${basePath}/${index}/role`,
        message: `Unrecognized interface role "${role}".`,
        code: 'UNKNOWN_INTERFACE_ROLE',
      });
    } else if (
      typeof role === 'string' &&
      typeof spec === 'string' &&
      !isCanonicalInterfaceSpec(role, spec)
    ) {
      warnings.push({
        layer: 2,
        path: `${basePath}/${index}/spec`,
        message: `Non-canonical spec "${spec}" for interface role "${role}".`,
        code: 'NON_CANONICAL_INTERFACE_SPEC',
      });
    } else if (
      role === 'wheel_bsd' &&
      typeof spec === 'string' &&
      /^[1-9]\d{2}$/.test(spec)
    ) {
      const bsdMm = Number(spec);
      if (bsdMm < MIN_WHEEL_BSD_MM || bsdMm > MAX_WHEEL_BSD_MM) {
        warnings.push({
          layer: 2,
          path: `${basePath}/${index}/spec`,
          message: `Non-canonical spec "${spec}" for interface role "wheel_bsd" (expected ${MIN_WHEEL_BSD_MM}-${MAX_WHEEL_BSD_MM}mm).`,
          code: 'NON_CANONICAL_INTERFACE_SPEC',
        });
      }
    }

    if (
      roleDef &&
      typeof role === 'string' &&
      typeof position === 'string' &&
      !isAllowedInterfacePosition(role, position)
    ) {
      const allowedText = roleDef.positions?.length
        ? `expected ${roleDef.positions.join(', ')}`
        : 'role does not accept position';
      warnings.push({
        layer: 2,
        path: `${basePath}/${index}/position`,
        message: `Invalid position "${position}" for interface role "${role}" (${allowedText}).`,
        code: 'INVALID_INTERFACE_POSITION',
      });
    }

    if (roleDef && typeof role === 'string' && isRecord(entry.params)) {
      for (const [paramKey, paramValue] of Object.entries(entry.params)) {
        if (!isKnownInterfaceParam(role, paramKey)) {
          warnings.push({
            layer: 2,
            path: `${basePath}/${index}/params/${paramKey}`,
            message: `Unrecognized param "${paramKey}" for interface role "${role}".`,
            code: 'UNKNOWN_INTERFACE_PARAM',
          });
          continue;
        }
        const expectedType = roleDef.paramTypes?.[paramKey];
        if (!expectedType) {
          continue;
        }
        if (Array.isArray(expectedType)) {
          if (typeof paramValue !== 'string' || !expectedType.includes(paramValue)) {
            warnings.push({
              layer: 2,
              path: `${basePath}/${index}/params/${paramKey}`,
              message: `Non-canonical ${paramKey} "${String(paramValue)}" for ${role} (expected ${expectedType.join(', ')}).`,
              code: 'NON_CANONICAL_INTERFACE_PARAM',
            });
          }
        } else if (typeof paramValue !== expectedType) {
          warnings.push({
            layer: 2,
            path: `${basePath}/${index}/params/${paramKey}`,
            message: `Invalid type for ${role}.params.${paramKey} (expected ${expectedType}, got ${typeof paramValue}).`,
            code: 'NON_CANONICAL_INTERFACE_PARAM',
          });
        } else if (typeof paramValue === 'string') {
          const paramPattern = getInterfaceParamPattern(role, paramKey);
          if (paramPattern && !paramPattern.test(paramValue)) {
            warnings.push({
              layer: 2,
              path: `${basePath}/${index}/params/${paramKey}`,
              message: `Non-canonical ${paramKey} "${paramValue}" for ${role} (expected pattern ${paramPattern.source}).`,
              code: 'NON_CANONICAL_INTERFACE_PARAM',
            });
          }
        }
      }
    }

    if (
      role === 'rear_shock' &&
      typeof spec === 'string' &&
      spec.endsWith('-trunnion') &&
      isRecord(entry.params) &&
      entry.params.upperHardwareMm !== undefined
    ) {
      warnings.push({
        layer: 2,
        path: `${basePath}/${index}/params/upperHardwareMm`,
        message:
          'Trunnion rear_shock specs ("-trunnion") must omit upperHardwareMm because the upper mount bolts directly without eyelet hardware.',
        code: 'TRUNNION_UPPER_HARDWARE',
      });
    }
  });
}

function checkClearances(
  clearances: unknown,
  basePath: string,
  errors: ValidationIssue[],
): void {
  if (!Array.isArray(clearances)) {
    return;
  }
  clearances.forEach((clearance, index) => {
    if (!isRecord(clearance)) {
      return;
    }
    const bsdMm = clearance.bsdMm;
    if (typeof bsdMm === 'number' && (bsdMm < MIN_WHEEL_BSD_MM || bsdMm > MAX_WHEEL_BSD_MM)) {
      errors.push({
        layer: 2,
        path: `${basePath}/${index}/bsdMm`,
        message: `Clearance bsdMm (${bsdMm}) must be between ${MIN_WHEEL_BSD_MM} and ${MAX_WHEEL_BSD_MM} mm.`,
        code: 'INVALID_WHEEL_BSD',
      });
    }
    const maxWidth = clearance.maxTireWidthMm;
    const withFenders = clearance.withFendersMm;
    if (
      typeof maxWidth === 'number' &&
      typeof withFenders === 'number' &&
      withFenders > maxWidth
    ) {
      errors.push({
        layer: 2,
        path: `${basePath}/${index}`,
        message: `withFendersMm (${withFenders}) must be <= maxTireWidthMm (${maxWidth}).`,
        code: 'INVALID_FENDER_CLEARANCE',
      });
    }
    const withFd = clearance.withFrontDerailleurMm;
    if (withFd !== undefined && clearance.position === 'front') {
      errors.push({
        layer: 2,
        path: `${basePath}/${index}/withFrontDerailleurMm`,
        message: 'withFrontDerailleurMm is valid on rear clearances only.',
        code: 'INVALID_FD_CLEARANCE',
      });
    } else if (
      typeof maxWidth === 'number' &&
      typeof withFd === 'number' &&
      withFd > maxWidth
    ) {
      errors.push({
        layer: 2,
        path: `${basePath}/${index}`,
        message: `withFrontDerailleurMm (${withFd}) must be <= maxTireWidthMm (${maxWidth}).`,
        code: 'INVALID_FD_CLEARANCE',
      });
    }
  });
}

function checkMounts(
  mounts: unknown,
  basePath: string,
  warnings: ValidationIssue[],
): void {
  if (!Array.isArray(mounts)) {
    return;
  }
  mounts.forEach((mount, index) => {
    if (!isRecord(mount)) {
      return;
    }
    if (
      typeof mount.location === 'string' &&
      mount.location.length > 0 &&
      !MOUNT_LOCATIONS.has(mount.location)
    ) {
      warnings.push({
        layer: 2,
        path: `${basePath}/${index}/location`,
        message: `Unrecognized mount location "${mount.location}".`,
        code: 'UNKNOWN_MOUNT_LOCATION',
      });
    }
    if (
      typeof mount.kind === 'string' &&
      mount.kind.length > 0 &&
      !MOUNT_KINDS.has(mount.kind)
    ) {
      warnings.push({
        layer: 2,
        path: `${basePath}/${index}/kind`,
        message: `Unrecognized mount kind "${mount.kind}".`,
        code: 'UNKNOWN_MOUNT_KIND',
      });
    }
  });
}

function checkFrameForkProperties(
  frame: Record<string, unknown>,
  basePath: string,
  warnings: ValidationIssue[],
): void {
  if (Array.isArray(frame.clearances)) {
    frame.clearances.forEach((clearance, index) => {
      if (isRecord(clearance) && clearance.position === 'front') {
        warnings.push({
          layer: 2,
          path: `${basePath}/clearances/${index}`,
          message: 'Front tire clearance belongs on a fork Part record referenced via stockForkId.',
          code: 'FRAME_FORK_PROPERTY',
        });
      }
    });
  }

  if (Array.isArray(frame.mounts)) {
    frame.mounts.forEach((mount, index) => {
      if (
        isRecord(mount) &&
        (mount.location === 'fork_blade' || mount.location === 'fork_crown')
      ) {
        warnings.push({
          layer: 2,
          path: `${basePath}/mounts/${index}`,
          message: `Mount location "${mount.location}" belongs on a fork Part record referenced via stockForkId.`,
          code: 'FRAME_FORK_PROPERTY',
        });
      }
    });
  }

  if (Array.isArray(frame.interfaces)) {
    frame.interfaces.forEach((entry, index) => {
      if (!isRecord(entry)) {
        return;
      }
      const role = entry.role;
      const position = entry.position;
      if (role === 'steerer') {
        warnings.push({
          layer: 2,
          path: `${basePath}/interfaces/${index}`,
          message: 'Interface role "steerer" belongs on a fork Part record referenced via stockForkId.',
          code: 'FRAME_FORK_PROPERTY',
        });
      } else if ((role === 'axle' || role === 'brake_mount') && position === 'front') {
        warnings.push({
          layer: 2,
          path: `${basePath}/interfaces/${index}`,
          message: `Front "${role}" interface belongs on a fork Part record referenced via stockForkId.`,
          code: 'FRAME_FORK_PROPERTY',
        });
      }
    });
  }
}

function checkForkWarnings(
  fork: unknown,
  basePath: string,
  warnings: ValidationIssue[],
): void {
  if (!isRecord(fork)) {
    return;
  }
  checkOutlierBound(fork.offsetMm, 20, 80, `${basePath}/offsetMm`, 'Fork offset', warnings);
  checkOutlierBound(
    fork.axleToCrownMm,
    300,
    650,
    `${basePath}/axleToCrownMm`,
    'Fork axle-to-crown',
    warnings,
  );
}

const PROFILE_TUBE_KEYS = [
  'headTube',
  'topTube',
  'downTube',
  'seatTube',
  'chainstay',
  'seatstay',
  'fork',
] as const;

function checkProfileDepthOutlier(
  depth: unknown,
  path: string,
  label: string,
  warnings: ValidationIssue[],
): void {
  if (typeof depth === 'number' && (depth < 6 || depth > 160)) {
    warnings.push({
      layer: 2,
      path,
      message: `${label} (${depth} mm) is outside typical range [6, 160].`,
      code: 'OUTLIER_PROFILE',
    });
  }
}

function validateFrameProfile(
  profile: Record<string, unknown>,
  basePath: string,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): void {
  if (isRecord(profile.tubes)) {
    for (const key of PROFILE_TUBE_KEYS) {
      const tube = profile.tubes[key];
      if (!isRecord(tube)) {
        continue;
      }
      const tubePath = `${basePath}/tubes/${key}`;
      if (typeof tube.depthMm === 'number') {
        checkProfileDepthOutlier(tube.depthMm, `${tubePath}/depthMm`, `${key} depth`, warnings);
      } else if (Array.isArray(tube.depthMm)) {
        tube.depthMm.forEach((d, idx) => {
          checkProfileDepthOutlier(d, `${tubePath}/depthMm/${idx}`, `${key} depth`, warnings);
        });
      }

      if (Array.isArray(tube.stations)) {
        let prevT = -Infinity;
        let ordered = true;
        tube.stations.forEach((station, idx) => {
          if (!Array.isArray(station)) {
            return;
          }
          const t = station[0];
          const d = station[1];
          if (typeof t === 'number') {
            if (t <= prevT) {
              ordered = false;
            }
            prevT = t;
          }
          checkProfileDepthOutlier(
            d,
            `${tubePath}/stations/${idx}/1`,
            `${key} station depth`,
            warnings,
          );
        });
        if (!ordered) {
          errors.push({
            layer: 2,
            path: `${tubePath}/stations`,
            message: `${key} stations must have strictly increasing t values.`,
            code: 'INVALID_PROFILE_STATIONS',
          });
        }
      }
    }
  }

  if (isRecord(profile.contours) && isRecord(profile.contours.shock)) {
    const bodyDepthMm = profile.contours.shock.bodyDepthMm;
    if (typeof bodyDepthMm === 'number' && (bodyDepthMm < 10 || bodyDepthMm > 120)) {
      warnings.push({
        layer: 2,
        path: `${basePath}/contours/shock/bodyDepthMm`,
        message: `Shock body depth (${bodyDepthMm} mm) is outside typical range [10, 120].`,
        code: 'OUTLIER_PROFILE',
      });
    }
  }
}

function validateFrameEntity(
  frame: Record<string, unknown>,
  basePath: string,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): void {
  checkAsOf(frame, basePath, errors);
  checkProvenance(frame.provenance, `${basePath}/provenance`, errors);
  checkRange(frame.riderHeightMm, `${basePath}/riderHeightMm`, errors);
  checkRange(frame.forkTravelRangeMm, `${basePath}/forkTravelRangeMm`, errors);
  if (isRecord(frame.forkTravelRangeMm)) {
    checkOutlierBound(
      frame.forkTravelRangeMm.min,
      0,
      250,
      `${basePath}/forkTravelRangeMm/min`,
      'Min fork travel',
      warnings,
    );
    checkOutlierBound(
      frame.forkTravelRangeMm.max,
      0,
      250,
      `${basePath}/forkTravelRangeMm/max`,
      'Max fork travel',
      warnings,
    );
  }
  checkOutlierBound(
    frame.maxForkAxleToCrownMm,
    300,
    650,
    `${basePath}/maxForkAxleToCrownMm`,
    'Max fork axle-to-crown',
    warnings,
  );
  checkBarStyle(frame.barStyle, `${basePath}/barStyle`, warnings);

  if (
    frame.weightSource !== undefined &&
    typeof frame.weightGrams !== 'number'
  ) {
    errors.push({
      layer: 2,
      path: `${basePath}/weightSource`,
      message: 'weightSource must be omitted when weightGrams is null or omitted.',
      code: 'WEIGHT_SOURCE_WITHOUT_WEIGHT',
    });
  }

  if (isRecord(frame.geometry)) {
    const geo = frame.geometry;
    const geoPath = `${basePath}/geometry`;
    checkRange(geo.chainstayRangeMm, `${geoPath}/chainstayRangeMm`, errors);
    checkOutlierBound(geo.headTubeAngleDeg, 60, 78, `${geoPath}/headTubeAngleDeg`, 'Head tube angle', warnings);
    checkOutlierBound(geo.seatTubeAngleDeg, 65, 82, `${geoPath}/seatTubeAngleDeg`, 'Seat tube angle', warnings);
    checkOutlierBound(
      geo.seatTubeAngleActualDeg,
      65,
      82,
      `${geoPath}/seatTubeAngleActualDeg`,
      'Actual seat tube angle',
      warnings,
    );
    checkOutlierBound(geo.stackMm, 350, 800, `${geoPath}/stackMm`, 'Stack', warnings);
    checkOutlierBound(geo.reachMm, 250, 600, `${geoPath}/reachMm`, 'Reach', warnings);
    checkOutlierBound(geo.bbDropMm, -60, 120, `${geoPath}/bbDropMm`, 'BB drop', warnings);
    checkOutlierBound(
      geo.chainstayLengthMm,
      350,
      900,
      `${geoPath}/chainstayLengthMm`,
      'Chainstay length',
      warnings,
    );
    checkOutlierBound(geo.wheelbaseMm, 900, 2200, `${geoPath}/wheelbaseMm`, 'Wheelbase', warnings);
    checkOutlierBound(geo.standoverMm, 550, 1000, `${geoPath}/standoverMm`, 'Standover', warnings);
    checkOutlierBound(
      geo.headTubeLengthMm,
      70,
      300,
      `${geoPath}/headTubeLengthMm`,
      'Head tube length',
      warnings,
    );
    checkOutlierBound(
      geo.seatTubeLengthCtMm,
      300,
      750,
      `${geoPath}/seatTubeLengthCtMm`,
      'Seat tube length (c-t)',
      warnings,
    );
    checkOutlierBound(
      geo.seatTubeLengthCcMm,
      300,
      750,
      `${geoPath}/seatTubeLengthCcMm`,
      'Seat tube length (c-c)',
      warnings,
    );
    if (
      typeof geo.seatTubeLengthCcMm === 'number' &&
      typeof geo.seatTubeLengthCtMm === 'number' &&
      geo.seatTubeLengthCcMm > geo.seatTubeLengthCtMm
    ) {
      errors.push({
        layer: 2,
        path: `${geoPath}/seatTubeLengthCcMm`,
        message: `seatTubeLengthCcMm (${geo.seatTubeLengthCcMm}) must be <= seatTubeLengthCtMm (${geo.seatTubeLengthCtMm}).`,
        code: 'INVALID_SEAT_TUBE_LENGTH',
      });
    }
    checkOutlierBound(
      geo.effectiveTopTubeMm,
      450,
      720,
      `${geoPath}/effectiveTopTubeMm`,
      'Effective top tube',
      warnings,
    );
    checkOutlierBound(
      geo.frontCenterMm,
      500,
      950,
      `${geoPath}/frontCenterMm`,
      'Front center',
      warnings,
    );
    checkForkWarnings(geo.fork, `${geoPath}/fork`, warnings);
  }

  checkClearances(frame.clearances, `${basePath}/clearances`, errors);
  if (isRecord(frame.drivetrain)) {
    checkRange(
      frame.drivetrain.chainlineRangeMm,
      `${basePath}/drivetrain/chainlineRangeMm`,
      errors,
    );
    if (isRecord(frame.drivetrain.chainlineRangeMm)) {
      checkOutlierBound(
        frame.drivetrain.chainlineRangeMm.min,
        35,
        80,
        `${basePath}/drivetrain/chainlineRangeMm/min`,
        'Min frame chainline',
        warnings,
      );
      checkOutlierBound(
        frame.drivetrain.chainlineRangeMm.max,
        35,
        80,
        `${basePath}/drivetrain/chainlineRangeMm/max`,
        'Max frame chainline',
        warnings,
      );
    }
  }
  if (isRecord(frame.drivetrain) && frame.drivetrain.frontDerailleurCompatible === false) {
    if (frame.drivetrain.maxChainring2xTeeth !== undefined) {
      errors.push({
        layer: 2,
        path: `${basePath}/drivetrain/maxChainring2xTeeth`,
        message: 'maxChainring2xTeeth cannot be set when frontDerailleurCompatible is false.',
        code: 'INVALID_FRAME_DRIVETRAIN',
      });
    }
    if (
      Array.isArray(frame.interfaces) &&
      frame.interfaces.some((entry) => isRecord(entry) && entry.role === 'front_derailleur_mount')
    ) {
      errors.push({
        layer: 2,
        path: `${basePath}/interfaces`,
        message: 'front_derailleur_mount cannot be set when frontDerailleurCompatible is false.',
        code: 'INVALID_FRAME_DRIVETRAIN',
      });
    }
  }
  checkMounts(frame.mounts, `${basePath}/mounts`, warnings);
  checkInterfaces(frame.interfaces, `${basePath}/interfaces`, warnings);
  if (Array.isArray(frame.interfaces)) {
    const hasUdhHanger = frame.interfaces.some(
      (entry) => isRecord(entry) && entry.role === 'derailleur_hanger' && entry.spec === 'UDH',
    );
    frame.interfaces.forEach((entry, index) => {
      if (!isRecord(entry)) {
        return;
      }
      if (hasUdhHanger && entry.role === 'derailleur_hanger' && entry.spec === 'standard') {
        warnings.push({
          layer: 2,
          path: `${basePath}/interfaces/${index}`,
          message:
            'Redundant derailleur_hanger "standard" alongside "UDH": UDH frames inherently accept standard hanger-mounted derailleurs; declare only "UDH".',
          code: 'REDUNDANT_UDH_STANDARD_HANGER',
        });
      }
      if (entry.role !== 'seatpost' || !isRecord(entry.params)) {
        return;
      }
      const { minInsertionMm, maxInsertionMm } = entry.params;
      if (
        typeof minInsertionMm === 'number' &&
        typeof maxInsertionMm === 'number' &&
        minInsertionMm > maxInsertionMm
      ) {
        errors.push({
          layer: 2,
          path: `${basePath}/interfaces/${index}/params`,
          message: `Frame seatpost minInsertionMm (${minInsertionMm}) must be <= maxInsertionMm (${maxInsertionMm}).`,
          code: 'INVALID_SEATPOST_DIMENSIONS',
        });
      }
    });
  }
  checkFrameForkProperties(frame, basePath, warnings);

  // Only validate top-level Frame.profile; extensions remain opaque to the spec validator.
  if (isRecord(frame.profile)) {
    validateFrameProfile(frame.profile, `${basePath}/profile`, errors, warnings);
  }
}

function validatePartEntity(
  part: Record<string, unknown>,
  basePath: string,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): void {
  checkAsOf(part, basePath, errors);
  checkProvenance(part.provenance, `${basePath}/provenance`, errors);
  if (
    part.weightSource !== undefined &&
    typeof part.weightGrams !== 'number'
  ) {
    errors.push({
      layer: 2,
      path: `${basePath}/weightSource`,
      message: 'weightSource must be omitted when weightGrams is null or omitted.',
      code: 'WEIGHT_SOURCE_WITHOUT_WEIGHT',
    });
  }
  if (
    typeof part.type === 'string' &&
    part.type.length > 0 &&
    !PART_TYPES.has(part.type)
  ) {
    warnings.push({
      layer: 2,
      path: `${basePath}/type`,
      message: `Unrecognized part type "${part.type}".`,
      code: 'UNKNOWN_PART_TYPE',
    });
  }
  if (
    part.fork !== undefined &&
    typeof part.type === 'string' &&
    part.type.length > 0 &&
    part.type !== 'fork'
  ) {
    warnings.push({
      layer: 2,
      path: `${basePath}/fork`,
      message: `Part type "${part.type}" should only include fork geometry on type "fork".`,
      code: 'NON_FORK_PART_GEOMETRY',
    });
  }
  const dimTypeMap: ReadonlyArray<{ key: string; allowedTypes: readonly string[] }> = [
    { key: 'stem', allowedTypes: ['stem'] },
    { key: 'handlebar', allowedTypes: ['handlebar'] },
    { key: 'tire', allowedTypes: ['tire'] },
    { key: 'crankset', allowedTypes: ['crankset'] },
    { key: 'cassette', allowedTypes: ['cassette'] },
    { key: 'seatpost', allowedTypes: ['seatpost'] },
    { key: 'rotor', allowedTypes: ['rotor'] },
    { key: 'brake', allowedTypes: ['brake', 'brake_caliper', 'shift_brake_lever'] },
    { key: 'rearDerailleur', allowedTypes: ['rear_derailleur'] },
    { key: 'frontDerailleur', allowedTypes: ['front_derailleur'] },
  ];
  for (const { key, allowedTypes } of dimTypeMap) {
    if (
      part[key] !== undefined &&
      typeof part.type === 'string' &&
      part.type.length > 0 &&
      !allowedTypes.includes(part.type)
    ) {
      warnings.push({
        layer: 2,
        path: `${basePath}/${key}`,
        message: `Part type "${part.type}" should only include "${key}" dimensions on type ${allowedTypes.map((t) => `"${t}"`).join(' or ')}.`,
        code: 'PART_DIMENSION_TYPE_MISMATCH',
      });
    }
  }
  if (isRecord(part.handlebar)) {
    const hb = part.handlebar;
    checkBarStyle(hb.barStyle, `${basePath}/handlebar/barStyle`, warnings);
    if (
      typeof hb.minTrimWidthMm === 'number' &&
      typeof hb.widthMm === 'number' &&
      hb.minTrimWidthMm > hb.widthMm
    ) {
      errors.push({
        layer: 2,
        path: `${basePath}/handlebar/minTrimWidthMm`,
        message: `minTrimWidthMm (${hb.minTrimWidthMm}) must be <= widthMm (${hb.widthMm}).`,
        code: 'INVALID_HANDLEBAR_WIDTH',
      });
    }
  }
  if (isRecord(part.tire)) {
    checkRange(part.tire.recommendedRimWidthMm, `${basePath}/tire/recommendedRimWidthMm`, errors);
    if (
      typeof part.tire.bsdMm === 'number' &&
      (part.tire.bsdMm < MIN_WHEEL_BSD_MM || part.tire.bsdMm > MAX_WHEEL_BSD_MM)
    ) {
      errors.push({
        layer: 2,
        path: `${basePath}/tire/bsdMm`,
        message: `tire.bsdMm (${part.tire.bsdMm}) must be between ${MIN_WHEEL_BSD_MM} and ${MAX_WHEEL_BSD_MM} mm.`,
        code: 'INVALID_TIRE_BSD',
      });
    }
    if (typeof part.tire.bsdMm === 'number' && Array.isArray(part.interfaces)) {
      const bsdEntries = part.interfaces.filter(
        (entry): entry is Record<string, unknown> => isRecord(entry) && entry.role === 'wheel_bsd',
      );
      if (
        bsdEntries.length > 0 &&
        !bsdEntries.some((entry) => entry.spec === String(part.tire && (part.tire as Record<string, unknown>).bsdMm))
      ) {
        errors.push({
          layer: 2,
          path: `${basePath}/tire/bsdMm`,
          message: `tire.bsdMm (${part.tire.bsdMm}) must match a wheel_bsd interface spec on the same part.`,
          code: 'INVALID_TIRE_BSD',
        });
      }
    }
  }
  if (isRecord(part.brake)) {
    const { minRotorThicknessMm, maxRotorThicknessMm } = part.brake;
    if (
      typeof minRotorThicknessMm === 'number' &&
      typeof maxRotorThicknessMm === 'number' &&
      minRotorThicknessMm > maxRotorThicknessMm
    ) {
      errors.push({
        layer: 2,
        path: `${basePath}/brake`,
        message: `brake.minRotorThicknessMm (${minRotorThicknessMm}) must be <= brake.maxRotorThicknessMm (${maxRotorThicknessMm}).`,
        code: 'INVALID_BRAKE_DIMENSIONS',
      });
    }
  }
  if (isRecord(part.rearDerailleur)) {
    const { minCogTeeth, minLowCogTeeth, maxCogTeeth } = part.rearDerailleur;
    if (
      typeof minCogTeeth === 'number' &&
      typeof maxCogTeeth === 'number' &&
      minCogTeeth > maxCogTeeth
    ) {
      errors.push({
        layer: 2,
        path: `${basePath}/rearDerailleur`,
        message: `rearDerailleur.minCogTeeth (${minCogTeeth}) must be <= rearDerailleur.maxCogTeeth (${maxCogTeeth}).`,
        code: 'INVALID_DERAILLEUR_DIMENSIONS',
      });
    }
    if (
      typeof minLowCogTeeth === 'number' &&
      typeof maxCogTeeth === 'number' &&
      minLowCogTeeth > maxCogTeeth
    ) {
      errors.push({
        layer: 2,
        path: `${basePath}/rearDerailleur`,
        message: `rearDerailleur.minLowCogTeeth (${minLowCogTeeth}) must be <= rearDerailleur.maxCogTeeth (${maxCogTeeth}).`,
        code: 'INVALID_DERAILLEUR_DIMENSIONS',
      });
    }
  }
  if (isRecord(part.frontDerailleur)) {
    const { minTopChainringTeeth, maxChainringTeeth } = part.frontDerailleur;
    if (
      typeof minTopChainringTeeth === 'number' &&
      typeof maxChainringTeeth === 'number' &&
      minTopChainringTeeth > maxChainringTeeth
    ) {
      errors.push({
        layer: 2,
        path: `${basePath}/frontDerailleur`,
        message: `frontDerailleur.minTopChainringTeeth (${minTopChainringTeeth}) must be <= frontDerailleur.maxChainringTeeth (${maxChainringTeeth}).`,
        code: 'INVALID_DERAILLEUR_DIMENSIONS',
      });
    }
  }
  if (isRecord(part.shifter) && part.shifter.rearSpeeds !== undefined) {
    if (
      typeof part.type === 'string' &&
      part.type !== 'shifter' &&
      part.type !== 'shift_brake_lever'
    ) {
      errors.push({
        layer: 2,
        path: `${basePath}/shifter/rearSpeeds`,
        message: 'shifter.rearSpeeds is valid only on shifter or shift_brake_lever parts.',
        code: 'INVALID_SHIFTER_DIMENSIONS',
      });
    } else if (Array.isArray(part.interfaces)) {
      const shiftActuations = part.interfaces.filter(
        (entry): entry is Record<string, unknown> =>
          isRecord(entry) && entry.role === 'shift_actuation',
      );
      if (
        shiftActuations.length > 0 &&
        shiftActuations.every((entry) => entry.position === 'front')
      ) {
        errors.push({
          layer: 2,
          path: `${basePath}/shifter/rearSpeeds`,
          message:
            'shifter.rearSpeeds cannot be set on a front-only shifter (every shift_actuation interface has position "front").',
          code: 'INVALID_SHIFTER_DIMENSIONS',
        });
      }
    }
  }
  if (isRecord(part.cassette)) {
    const cas = part.cassette;
    const casPath = `${basePath}/cassette`;
    if (
      typeof cas.minTeeth === 'number' &&
      typeof cas.maxTeeth === 'number' &&
      cas.minTeeth > cas.maxTeeth
    ) {
      errors.push({
        layer: 2,
        path: casPath,
        message: `cassette.minTeeth (${cas.minTeeth}) must be <= cassette.maxTeeth (${cas.maxTeeth}).`,
        code: 'INVALID_CASSETTE_RANGE',
      });
    }
    if (Array.isArray(cas.cogs) && cas.cogs.length > 0) {
      let strictlyIncreasing = true;
      for (let i = 1; i < cas.cogs.length; i += 1) {
        if (typeof cas.cogs[i] === 'number' && typeof cas.cogs[i - 1] === 'number') {
          if (cas.cogs[i] <= cas.cogs[i - 1]) {
            strictlyIncreasing = false;
            break;
          }
        }
      }
      if (!strictlyIncreasing) {
        errors.push({
          layer: 2,
          path: `${casPath}/cogs`,
          message: 'cassette.cogs must be strictly increasing.',
          code: 'INVALID_CASSETTE_RANGE',
        });
      }
      if (typeof cas.speeds === 'number' && cas.cogs.length !== cas.speeds) {
        errors.push({
          layer: 2,
          path: `${casPath}/cogs`,
          message: `cassette.cogs length (${cas.cogs.length}) must equal cassette.speeds (${cas.speeds}).`,
          code: 'INVALID_CASSETTE_RANGE',
        });
      }
      if (typeof cas.minTeeth === 'number' && cas.cogs[0] !== cas.minTeeth) {
        errors.push({
          layer: 2,
          path: `${casPath}/cogs`,
          message: `cassette.cogs[0] (${String(cas.cogs[0])}) must equal cassette.minTeeth (${cas.minTeeth}).`,
          code: 'INVALID_CASSETTE_RANGE',
        });
      }
      const lastCog = cas.cogs[cas.cogs.length - 1];
      if (typeof cas.maxTeeth === 'number' && lastCog !== cas.maxTeeth) {
        errors.push({
          layer: 2,
          path: `${casPath}/cogs`,
          message: `cassette.cogs[last] (${String(lastCog)}) must equal cassette.maxTeeth (${cas.maxTeeth}).`,
          code: 'INVALID_CASSETTE_RANGE',
        });
      }
    }
  }
  if (isRecord(part.seatpost)) {
    const sp = part.seatpost;
    const spPath = `${basePath}/seatpost`;
    if (
      typeof sp.minTravelMm === 'number' &&
      typeof sp.travelMm === 'number' &&
      sp.minTravelMm > sp.travelMm
    ) {
      errors.push({
        layer: 2,
        path: spPath,
        message: `seatpost.minTravelMm (${sp.minTravelMm}) must be <= seatpost.travelMm (${sp.travelMm}).`,
        code: 'INVALID_SEATPOST_DIMENSIONS',
      });
    }
    if (
      typeof sp.minInsertionMm === 'number' &&
      typeof sp.fullInsertionMm === 'number' &&
      sp.minInsertionMm > sp.fullInsertionMm
    ) {
      errors.push({
        layer: 2,
        path: spPath,
        message: `seatpost.minInsertionMm (${sp.minInsertionMm}) must be <= seatpost.fullInsertionMm (${sp.fullInsertionMm}).`,
        code: 'INVALID_SEATPOST_DIMENSIONS',
      });
    }
    if (
      typeof sp.fullInsertionMm === 'number' &&
      typeof sp.lengthMm === 'number' &&
      sp.fullInsertionMm > sp.lengthMm
    ) {
      errors.push({
        layer: 2,
        path: spPath,
        message: `seatpost.fullInsertionMm (${sp.fullInsertionMm}) must be <= seatpost.lengthMm (${sp.lengthMm}).`,
        code: 'INVALID_SEATPOST_DIMENSIONS',
      });
    }
    if (
      typeof sp.minInsertionMm === 'number' &&
      typeof sp.lengthMm === 'number' &&
      sp.minInsertionMm > sp.lengthMm
    ) {
      errors.push({
        layer: 2,
        path: spPath,
        message: `seatpost.minInsertionMm (${sp.minInsertionMm}) must be <= seatpost.lengthMm (${sp.lengthMm}).`,
        code: 'INVALID_SEATPOST_DIMENSIONS',
      });
    }
  }
  checkForkWarnings(part.fork, `${basePath}/fork`, warnings);
  checkClearances(part.clearances, `${basePath}/clearances`, errors);
  checkMounts(part.mounts, `${basePath}/mounts`, warnings);
  checkInterfaces(part.interfaces, `${basePath}/interfaces`, warnings);
  checkPartSeatpostInterfaceParams(part, basePath, warnings);
  checkSingleAxleHubInterfacePositions(part, basePath, warnings);
}

const FRAME_ONLY_SEATPOST_INTERFACE_PARAMS = [
  'minInsertionMm',
  'maxInsertionMm',
  'dropperRouting',
] as const;

function checkPartSeatpostInterfaceParams(
  part: Record<string, unknown>,
  basePath: string,
  warnings: ValidationIssue[],
): void {
  if (part.type !== 'seatpost' || !Array.isArray(part.interfaces)) {
    return;
  }
  part.interfaces.forEach((entry, index) => {
    if (!isRecord(entry) || entry.role !== 'seatpost' || !isRecord(entry.params)) {
      return;
    }
    for (const paramKey of FRAME_ONLY_SEATPOST_INTERFACE_PARAMS) {
      if (
        Object.prototype.hasOwnProperty.call(entry.params, paramKey) &&
        entry.params[paramKey] !== undefined
      ) {
        warnings.push({
          layer: 2,
          path: `${basePath}/interfaces/${index}/params/${paramKey}`,
          message: `Move seatpost "${paramKey}" from interface params onto Part.seatpost; seatpost interface params are frame-side only.`,
          code: 'PART_SEATPOST_INTERFACE_PARAM',
        });
      }
    }
  });
}

function checkSingleAxleHubInterfacePositions(
  part: Record<string, unknown>,
  basePath: string,
  warnings: ValidationIssue[],
): void {
  if (part.type !== 'hub' || !Array.isArray(part.interfaces)) {
    return;
  }
  const axlePositions = new Set<'front' | 'rear'>();
  for (const entry of part.interfaces) {
    if (
      isRecord(entry) &&
      entry.role === 'axle' &&
      (entry.position === 'front' || entry.position === 'rear')
    ) {
      axlePositions.add(entry.position);
    }
  }
  if (axlePositions.size !== 1) {
    return;
  }
  const expectedPosition = Array.from(axlePositions)[0];
  part.interfaces.forEach((entry, index) => {
    if (!isRecord(entry) || (entry.role !== 'rotor_mount' && entry.role !== 'spoke_holes')) {
      return;
    }
    if (entry.position === undefined) {
      warnings.push({
        layer: 2,
        path: `${basePath}/interfaces/${index}`,
        message: `Single-axle ${expectedPosition} hub omits position "${expectedPosition}" on "${entry.role}".`,
        code: 'SINGLE_AXLE_HUB_POSITION',
      });
    } else if (
      (entry.position === 'front' || entry.position === 'rear') &&
      entry.position !== expectedPosition
    ) {
      warnings.push({
        layer: 2,
        path: `${basePath}/interfaces/${index}/position`,
        message: `Single-axle ${expectedPosition} hub declares position "${entry.position}" instead of "${expectedPosition}" on "${entry.role}".`,
        code: 'SINGLE_AXLE_HUB_POSITION',
      });
    }
  });
}

function validateBundleEntity(
  bundle: Record<string, unknown>,
  basePath: string,
  errors: ValidationIssue[],
): void {
  checkAsOf(bundle, basePath, errors);
  if (Array.isArray(bundle.items)) {
    const seen = new Set<string>();
    bundle.items.forEach((item, index) => {
      if (!isRecord(item) || typeof item.partId !== 'string') {
        return;
      }
      if (seen.has(item.partId)) {
        errors.push({
          layer: 2,
          path: `${basePath}/items/${index}/partId`,
          message: `Duplicate partId "${item.partId}" in bundle.items.`,
          code: 'DUPLICATE_BUNDLE_PART_ID',
        });
      } else {
        seen.add(item.partId);
      }
    });
  }
}

function validateBuildEntity(
  build: Record<string, unknown>,
  basePath: string,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): void {
  checkAsOf(build, basePath, errors);

  if (isRecord(build.setup)) {
    checkForkWarnings(build.setup.fork, `${basePath}/setup/fork`, warnings);
    if (isRecord(build.setup.cockpit)) {
      checkBarStyle(build.setup.cockpit.barStyle, `${basePath}/setup/cockpit/barStyle`, warnings);
    }
    if (isRecord(build.setup.drivetrain)) {
      const dt = build.setup.drivetrain;
      const dtPath = `${basePath}/setup/drivetrain`;
      if (
        typeof dt.cassetteMinTeeth === 'number' &&
        typeof dt.cassetteMaxTeeth === 'number' &&
        dt.cassetteMinTeeth > dt.cassetteMaxTeeth
      ) {
        errors.push({
          layer: 2,
          path: dtPath,
          message: `cassetteMinTeeth (${dt.cassetteMinTeeth}) must be <= cassetteMaxTeeth (${dt.cassetteMaxTeeth}).`,
          code: 'INVALID_CASSETTE_RANGE',
        });
      }
      if (
        typeof dt.lowestRatio === 'number' &&
        typeof dt.highestRatio === 'number' &&
        dt.lowestRatio > dt.highestRatio
      ) {
        errors.push({
          layer: 2,
          path: dtPath,
          message: `lowestRatio (${dt.lowestRatio}) must be <= highestRatio (${dt.highestRatio}).`,
          code: 'INVALID_DRIVETRAIN_RATIO',
        });
      }
    }
  }

  const suspensionIds = new Map<string, 'forkId' | 'shockId'>();
  if (typeof build.forkId === 'string' && build.forkId.length > 0) {
    suspensionIds.set(build.forkId, 'forkId');
  }
  if (typeof build.shockId === 'string' && build.shockId.length > 0) {
    suspensionIds.set(build.shockId, 'shockId');
  }

  const itemPartIds = new Set<string>();
  if (Array.isArray(build.items)) {
    build.items.forEach((item, index) => {
      if (!isRecord(item) || typeof item.partId !== 'string' || item.partId.length === 0) {
        return;
      }
      itemPartIds.add(item.partId);
      const suspensionField = suspensionIds.get(item.partId);
      if (suspensionField) {
        warnings.push({
          layer: 2,
          path: `${basePath}/items/${index}/partId`,
          message: `build.items[${index}].partId ("${item.partId}") duplicates build.${suspensionField}; omit it from items to avoid double-counting weight or parts.`,
          code: 'DUPLICATE_BUILD_SUSPENSION_REF',
        });
      }
    });
  }

  if (Array.isArray(build.parts)) {
    build.parts.forEach((part, index) => {
      if (isRecord(part)) {
        validatePartEntity(part, `${basePath}/parts/${index}`, errors, warnings);
        if (typeof part.id === 'string' && part.id.length > 0) {
          const suspensionField = suspensionIds.get(part.id);
          if (suspensionField) {
            warnings.push({
              layer: 2,
              path: `${basePath}/parts/${index}/id`,
              message: `build.parts[${index}].id ("${part.id}") duplicates build.${suspensionField}; omit it from parts to avoid double-counting weight or parts.`,
              code: 'DUPLICATE_BUILD_SUSPENSION_REF',
            });
          }
          if (itemPartIds.has(part.id)) {
            warnings.push({
              layer: 2,
              path: `${basePath}/parts/${index}/id`,
              message: `build.parts[${index}].id ("${part.id}") duplicates an entry in build.items; keep build.items and inline build.parts disjoint.`,
              code: 'DUPLICATE_BUILD_PART_REF',
            });
          }
        }
      }
    });
  }
}

function prefixIssuePaths(issues: ValidationIssue[], prefix: string): ValidationIssue[] {
  return issues.map((issue) => ({
    ...issue,
    path: issue.path === '/' ? prefix : `${prefix}${issue.path}`,
  }));
}

function validateFamilyBaseCommon(
  base: Record<string, unknown>,
  basePath: string,
  errors: ValidationIssue[],
): void {
  checkAsOf(base, basePath, errors);
  checkProvenance(base.provenance, `${basePath}/provenance`, errors);
  if (
    base.weightSource !== undefined &&
    (base.weightGrams === undefined || base.weightGrams === null)
  ) {
    errors.push({
      layer: 2,
      path: `${basePath}/weightSource`,
      message: 'weightSource must be omitted on family base when weightGrams is null or omitted.',
      code: 'FAMILY_WEIGHT_SOURCE_WITHOUT_WEIGHT',
    });
  }
}

export function runLayer2Validation(
  doc: Record<string, unknown>,
  kind: SpecKind,
): { errors: ValidationIssue[]; warnings: ValidationIssue[] } {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (kind === 'frame' && isRecord(doc.frame)) {
    validateFrameEntity(doc.frame, '/frame', errors, warnings);
  } else if (kind === 'part' && isRecord(doc.part)) {
    validatePartEntity(doc.part, '/part', errors, warnings);
  } else if (kind === 'bundle' && isRecord(doc.bundle)) {
    validateBundleEntity(doc.bundle, '/bundle', errors);
  } else if (kind === 'build') {
    if (isRecord(doc.build)) {
      validateBuildEntity(doc.build, '/build', errors, warnings);
    }
    if (isRecord(doc.frame)) {
      validateFrameEntity(doc.frame, '/frame', errors, warnings);
      if (
        isRecord(doc.build) &&
        typeof doc.frame.id === 'string' &&
        typeof doc.build.frameId === 'string' &&
        doc.frame.id !== doc.build.frameId
      ) {
        errors.push({
          layer: 2,
          path: '/build/frameId',
          message: `build.frameId ("${doc.build.frameId}") must match embedded frame.id ("${doc.frame.id}").`,
          code: 'FRAME_ID_MISMATCH',
        });
      }
    }
  } else if (kind === 'frame_family' && isRecord(doc.frameFamily)) {
    const ff = doc.frameFamily;
    if (isRecord(ff.base)) {
      validateFamilyBaseCommon(ff.base, '/frameFamily/base', errors);
    }
    if (Array.isArray(ff.variants)) {
      const seenIds = new Set<string>();
      ff.variants.forEach((variant, index) => {
        if (!isRecord(variant)) {
          return;
        }
        const vPath = `/frameFamily/variants/${index}`;
        if (variant.notes !== undefined && variant.variantNote !== undefined) {
          errors.push({
            layer: 2,
            path: `${vPath}/variantNote`,
            message: 'Do not set both variant.notes and variant.variantNote on the same variant.',
            code: 'FAMILY_CONFLICTING_VARIANT_NOTE',
          });
        }
        if (typeof variant.id === 'string' && variant.id.length > 0) {
          if (seenIds.has(variant.id)) {
            errors.push({
              layer: 2,
              path: `${vPath}/id`,
              message: `Duplicate variant ID "${variant.id}" inside frameFamily.variants.`,
              code: 'FAMILY_DUPLICATE_VARIANT_ID',
            });
          } else {
            seenIds.add(variant.id);
          }
        }
      });
      if (isRecord(ff.base)) {
        const expandedDocs = expandFrameFamily(doc as unknown as OpenBikeSpecFrameFamilyDoc);
        expandedDocs.forEach((expandedDoc, index) => {
          const vErrors: ValidationIssue[] = [];
          const vWarnings: ValidationIssue[] = [];
          validateFrameEntity(
            expandedDoc.frame as unknown as Record<string, unknown>,
            '',
            vErrors,
            vWarnings,
          );
          const vPath = `/frameFamily/variants/${index}`;
          errors.push(...prefixIssuePaths(vErrors, vPath));
          warnings.push(...prefixIssuePaths(vWarnings, vPath));
        });
      }
    }
  } else if (kind === 'part_family' && isRecord(doc.partFamily)) {
    const pf = doc.partFamily;
    if (isRecord(pf.base)) {
      validateFamilyBaseCommon(pf.base, '/partFamily/base', errors);
    }
    if (Array.isArray(pf.variants)) {
      const seenIds = new Set<string>();
      pf.variants.forEach((variant, index) => {
        if (!isRecord(variant)) {
          return;
        }
        const vPath = `/partFamily/variants/${index}`;
        if (variant.notes !== undefined && variant.variantNote !== undefined) {
          errors.push({
            layer: 2,
            path: `${vPath}/variantNote`,
            message: 'Do not set both variant.notes and variant.variantNote on the same variant.',
            code: 'FAMILY_CONFLICTING_VARIANT_NOTE',
          });
        }
        if (variant.specs !== undefined && variant.variantSpecs !== undefined) {
          errors.push({
            layer: 2,
            path: `${vPath}/variantSpecs`,
            message: 'Do not set both variant.specs and variant.variantSpecs on the same variant.',
            code: 'FAMILY_CONFLICTING_VARIANT_SPECS',
          });
        }
        if (typeof variant.id === 'string' && variant.id.length > 0) {
          if (seenIds.has(variant.id)) {
            errors.push({
              layer: 2,
              path: `${vPath}/id`,
              message: `Duplicate variant ID "${variant.id}" inside partFamily.variants.`,
              code: 'FAMILY_DUPLICATE_VARIANT_ID',
            });
          } else {
            seenIds.add(variant.id);
          }
        }
      });
      if (isRecord(pf.base)) {
        const expandedDocs = expandPartFamily(doc as unknown as OpenBikeSpecPartFamilyDoc);
        expandedDocs.forEach((expandedDoc, index) => {
          const vErrors: ValidationIssue[] = [];
          const vWarnings: ValidationIssue[] = [];
          validatePartEntity(
            expandedDoc.part as unknown as Record<string, unknown>,
            '',
            vErrors,
            vWarnings,
          );
          const vPath = `/partFamily/variants/${index}`;
          errors.push(...prefixIssuePaths(vErrors, vPath));
          warnings.push(...prefixIssuePaths(vWarnings, vPath));
        });
      }
    }
  }

  return { errors, warnings };
}

/**
 * Pure curation policy checks enforced on records published in the official openbikespec catalog.
 * Unknown-property rejection is derived directly from JSON Schema in validateCatalogRecord().
 */
export function validateCatalogHygiene(
  doc: Record<string, unknown>,
  expectedKind: CatalogKind,
): ValidationIssue[] {
  const errors: ValidationIssue[] = [];
  if (doc.kind !== expectedKind) {
    errors.push({
      layer: 2,
      path: '/kind',
      message: `Expected kind "${expectedKind}" for this catalog directory, got "${String(doc.kind ?? '')}".`,
      code: 'CATALOG_KIND_MISMATCH',
    });
    return errors;
  }

  if (expectedKind === 'frame_family') {
    if (!isRecord(doc.frameFamily) || !isRecord(doc.frameFamily.base) || !Array.isArray(doc.frameFamily.variants)) {
      return errors;
    }
    const expandedDocs = expandFrameFamily(doc as unknown as OpenBikeSpecFrameFamilyDoc);
    let expectedModelId: string | null = null;
    expandedDocs.forEach((expandedDoc, index) => {
      const vPath = `/frameFamily/variants/${index}`;
      const childErrors = validateCatalogHygiene(
        expandedDoc as unknown as Record<string, unknown>,
        'frame',
      );
      errors.push(
        ...childErrors.map((err) => ({
          ...err,
          path: err.path.startsWith('/frame') ? `${vPath}${err.path.slice('/frame'.length)}` : `${vPath}${err.path}`,
        })),
      );
      const frame = expandedDoc.frame;
      if (frame.brand && frame.model) {
        try {
          const modelId = mintFrameModelId({
            brand: frame.brand,
            model: frame.model,
            modelYear: frame.modelYear,
            revision: frame.revision,
          });
          if (expectedModelId === null) {
            expectedModelId = modelId;
          } else if (modelId !== expectedModelId) {
            errors.push({
              layer: 2,
              path: `${vPath}/model`,
              message: `FrameFamily variant resolves to model ID "${modelId}", expected "${expectedModelId}".`,
              code: 'CATALOG_FAMILY_MODEL_MISMATCH',
            });
          }
        } catch {
          // Reported by inner frame hygiene validation.
        }
      }
    });
    return errors;
  }

  if (expectedKind === 'part_family') {
    if (!isRecord(doc.partFamily) || !isRecord(doc.partFamily.base) || !Array.isArray(doc.partFamily.variants)) {
      return errors;
    }
    const expandedDocs = expandPartFamily(doc as unknown as OpenBikeSpecPartFamilyDoc);
    let expectedBrandNorm: string | null = null;
    let expectedType: string | null = null;
    expandedDocs.forEach((expandedDoc, index) => {
      const vPath = `/partFamily/variants/${index}`;
      const childErrors = validateCatalogHygiene(
        expandedDoc as unknown as Record<string, unknown>,
        'part',
      );
      errors.push(
        ...childErrors.map((err) => ({
          ...err,
          path: err.path.startsWith('/part') ? `${vPath}${err.path.slice('/part'.length)}` : `${vPath}${err.path}`,
        })),
      );
      const part = expandedDoc.part;
      const brand = typeof part.brand === 'string' ? part.brand.trim() : '';
      const partType = typeof part.type === 'string' ? part.type.trim() : '';
      const brandNorm = brand.toLowerCase();
      if (brandNorm && partType) {
        if (expectedBrandNorm === null) {
          expectedBrandNorm = brandNorm;
          expectedType = partType;
        } else if (brandNorm !== expectedBrandNorm || partType !== expectedType) {
          errors.push({
            layer: 2,
            path: vPath,
            message: `PartFamily variant (${brand}, ${partType}) must share brand and type with sibling variants.`,
            code: 'CATALOG_FAMILY_BRAND_TYPE_MISMATCH',
          });
        }
      }
    });
    return errors;
  }

  const entityKind: CatalogEntityKind = expectedKind;
  const entity = doc[entityKind];
  if (!isRecord(entity)) {
    return errors;
  }

  const id = entity.id;
  if (typeof id !== 'string' || !isValidCatalogId(id, entityKind)) {
    errors.push({
      layer: 2,
      path: `/${entityKind}/id`,
      message: `Catalog ID must match the ASCII openbikespec.org/${entityKind}/... template. Got "${typeof id === 'string' ? id : ''}".`,
      code: 'CATALOG_ID_NAMESPACE',
    });
  }

  if (!isValidHttpsUrl(entity.sourceUrl)) {
    errors.push({
      layer: 2,
      path: `/${expectedKind}/sourceUrl`,
      message: `Catalog records must include a valid https:// sourceUrl on ${expectedKind}.`,
      code: 'CATALOG_MISSING_SOURCE_URL',
    });
  }

  if (typeof entity.asOf !== 'string' || !isValidIsoDate(entity.asOf)) {
    errors.push({
      layer: 2,
      path: `/${expectedKind}/asOf`,
      message: `Catalog records must include a valid YYYY-MM-DD asOf date on ${expectedKind}.`,
      code: 'CATALOG_MISSING_AS_OF',
    });
  }

  if (expectedKind === 'part') {
    if (typeof entity.brand !== 'string' || entity.brand.trim().length === 0) {
      errors.push({
        layer: 2,
        path: '/part/brand',
        message: 'Catalog part records must include a non-empty brand.',
        code: 'CATALOG_MISSING_BRAND',
      });
    } else if (typeof id === 'string' && isValidCatalogId(id, 'part')) {
      const brandSlug = slugify(entity.brand);
      if (brandSlug && !id.startsWith(`openbikespec.org/part/${brandSlug}/`)) {
        errors.push({
          layer: 2,
          path: '/part/id',
          message: `Catalog part ID "${id}" must match brand prefix "openbikespec.org/part/${brandSlug}/".`,
          code: 'CATALOG_ID_NAMESPACE',
        });
      }
    }
    if (typeof entity.type !== 'string' || entity.type.trim().length === 0) {
      errors.push({
        layer: 2,
        path: '/part/type',
        message: 'Catalog part records must include a non-empty type.',
        code: 'CATALOG_MISSING_PART_TYPE',
      });
    }
    if (typeof entity.model !== 'string' || entity.model.trim().length === 0) {
      errors.push({
        layer: 2,
        path: '/part/model',
        message: 'Catalog part records must include a non-empty model.',
        code: 'CATALOG_MISSING_PART_MODEL',
      });
    }
    if (
      entity.type === 'cassette' &&
      (!isRecord(entity.cassette) || typeof entity.cassette.speeds !== 'number')
    ) {
      errors.push({
        layer: 2,
        path: '/part/cassette/speeds',
        message: 'Catalog cassette records must declare integer cassette.speeds.',
        code: 'CATALOG_MISSING_CASSETTE_SPEEDS',
      });
    }
    if (Array.isArray(entity.interfaces)) {
      const exclusiveRoles =
        entity.type === 'cassette'
          ? new Set(['spoke_holes', 'rotor_mount'])
          : new Set(['freehub', 'spoke_holes', 'rotor_mount']);
      const specsByRolePos = new Map<string, Set<string>>();
      entity.interfaces.forEach((iface) => {
        if (!isRecord(iface) || typeof iface.role !== 'string' || typeof iface.spec !== 'string') {
          return;
        }
        if (!exclusiveRoles.has(iface.role)) {
          return;
        }
        const pos = typeof iface.position === 'string' ? iface.position : '';
        const key = pos ? `${iface.role}::${pos}` : iface.role;
        let specs = specsByRolePos.get(key);
        if (!specs) {
          specs = new Set<string>();
          specsByRolePos.set(key, specs);
        }
        specs.add(iface.spec);
      });
      for (const [key, specs] of specsByRolePos.entries()) {
        if (specs.size > 1) {
          errors.push({
            layer: 2,
            path: '/part/interfaces',
            message: `Catalog part declares multiple "${key}" specs (${Array.from(specs).join(', ')}). Split purchase-time options into fit-distinct .part.json records grouped by Part.model.`,
            code: 'CATALOG_AMBIGUOUS_PART_INTERFACE',
          });
        }
      }
    }
  } else if (expectedKind === 'frame') {
    if (typeof entity.brand !== 'string' || entity.brand.trim().length === 0) {
      errors.push({
        layer: 2,
        path: '/frame/brand',
        message: 'Catalog frame records must include a non-empty brand.',
        code: 'CATALOG_MISSING_BRAND',
      });
    }
    if (typeof entity.model !== 'string' || entity.model.trim().length === 0) {
      errors.push({
        layer: 2,
        path: '/frame/model',
        message: 'Catalog frame records must include a non-empty model.',
        code: 'CATALOG_MISSING_FRAME_MODEL',
      });
    }
    if (typeof entity.sizeLabel !== 'string' || entity.sizeLabel.trim().length === 0) {
      errors.push({
        layer: 2,
        path: '/frame/sizeLabel',
        message: 'Catalog frame records must include a non-empty sizeLabel.',
        code: 'CATALOG_MISSING_SIZE_LABEL',
      });
    }
    if (
      entity.stockForkId !== undefined &&
      (typeof entity.stockForkId !== 'string' || !isValidCatalogId(entity.stockForkId, 'part'))
    ) {
      errors.push({
        layer: 2,
        path: '/frame/stockForkId',
        message: `Catalog frame stockForkId must match the ASCII openbikespec.org/part/... template. Got "${String(entity.stockForkId ?? '')}".`,
        code: 'CATALOG_INVALID_STOCK_FORK_ID',
      });
    }
    if (
      entity.stockShockId !== undefined &&
      (typeof entity.stockShockId !== 'string' || !isValidCatalogId(entity.stockShockId, 'part'))
    ) {
      errors.push({
        layer: 2,
        path: '/frame/stockShockId',
        message: `Catalog frame stockShockId must match the ASCII openbikespec.org/part/... template. Got "${String(entity.stockShockId ?? '')}".`,
        code: 'CATALOG_INVALID_STOCK_SHOCK_ID',
      });
    }
    if (
      typeof id === 'string' &&
      isValidCatalogId(id, 'frame') &&
      typeof entity.brand === 'string' &&
      entity.brand.trim().length > 0 &&
      typeof entity.model === 'string' &&
      entity.model.trim().length > 0 &&
      typeof entity.sizeLabel === 'string' &&
      entity.sizeLabel.trim().length > 0
    ) {
      const geo = isRecord(entity.geometry) ? entity.geometry : undefined;
      try {
        const expectedId = mintFrameId({
          brand: entity.brand,
          model: entity.model,
          modelYear: typeof entity.modelYear === 'number' ? entity.modelYear : undefined,
          revision: typeof entity.revision === 'string' ? entity.revision : undefined,
          sizeLabel: entity.sizeLabel,
          settingLabel: typeof geo?.settingLabel === 'string' ? geo.settingLabel : undefined,
        });
        if (expectedId !== id) {
          errors.push({
            layer: 2,
            path: '/frame/id',
            message: `Catalog frame ID "${id}" must match minted ID "${expectedId}".`,
            code: 'CATALOG_FRAME_ID_MISMATCH',
          });
        }
      } catch (err) {
        errors.push({
          layer: 2,
          path: '/frame/id',
          message: `Cannot derive canonical frame ID: ${err instanceof Error ? err.message : String(err)}.`,
          code: 'CATALOG_FRAME_ID_MISMATCH',
        });
      }
    }
  } else if (expectedKind === 'bundle') {
    if (
      typeof entity.brand === 'string' &&
      entity.brand.trim().length > 0 &&
      typeof id === 'string' &&
      isValidCatalogId(id, 'bundle')
    ) {
      const brandSlug = slugify(entity.brand);
      if (brandSlug && !id.startsWith(`openbikespec.org/bundle/${brandSlug}/`)) {
        errors.push({
          layer: 2,
          path: '/bundle/id',
          message: `Catalog bundle ID "${id}" must match brand prefix "openbikespec.org/bundle/${brandSlug}/".`,
          code: 'CATALOG_ID_NAMESPACE',
        });
      }
    }
  }

  return errors;
}
