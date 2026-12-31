import type {
  Frame,
  FrameGeometry,
  Interface,
  OpenBikeSpecFrameDoc,
  OpenBikeSpecFrameFamilyDoc,
  OpenBikeSpecPartDoc,
  OpenBikeSpecPartFamilyDoc,
  Part,
} from './types.js';

const PART_DIMENSION_KEYS = [
  'fork',
  'stem',
  'handlebar',
  'tire',
  'crankset',
  'cassette',
  'seatpost',
  'rotor',
  'brake',
  'rearDerailleur',
  'frontDerailleur',
  'shifter',
] as const;

function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => cloneValue(item)) as unknown as T;
  }
  if (typeof value === 'object' && value !== null) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = cloneValue(v);
      }
    }
    return out as T;
  }
  return value;
}

function shallowMergeObject<T extends object>(
  base: T | undefined,
  override: T | undefined,
): T | undefined {
  if (base === undefined && override === undefined) {
    return undefined;
  }
  if (base === undefined) {
    return cloneValue(override);
  }
  if (override === undefined) {
    return cloneValue(base);
  }
  return {
    ...cloneValue(base),
    ...cloneValue(override),
  };
}

/**
 * Merges base and variant interfaces using deterministic per-(role, position)
 * replacement: an unpositioned variant entry replaces all base entries for
 * that role, while a positioned variant entry replaces base entries with the
 * same (role, position) and drops any unpositioned base entry for that role.
 * All other base entries are inherited unchanged in original order, followed
 * by the variant entries.
 */
export function mergeInterfacesByRole(
  base?: readonly Interface[],
  variant?: readonly Interface[],
): Interface[] | undefined {
  if (base === undefined && variant === undefined) {
    return undefined;
  }
  if (variant === undefined) {
    return cloneValue([...base!]);
  }
  if (base === undefined) {
    return cloneValue([...variant]);
  }
  const replacedRoles = new Set<string>();
  const replacedRolePositions = new Map<string, Set<string>>();
  for (const iface of variant) {
    if (iface.position === undefined) {
      replacedRoles.add(iface.role);
    } else {
      let positions = replacedRolePositions.get(iface.role);
      if (positions === undefined) {
        positions = new Set<string>();
        replacedRolePositions.set(iface.role, positions);
      }
      positions.add(iface.position);
    }
  }
  const inherited = base.filter((iface) => {
    if (replacedRoles.has(iface.role)) {
      return false;
    }
    const overriddenPositions = replacedRolePositions.get(iface.role);
    if (overriddenPositions === undefined) {
      return true;
    }
    return iface.position !== undefined && !overriddenPositions.has(iface.position);
  });
  return [...cloneValue(inherited), ...cloneValue([...variant])];
}

function mergeFrameGeometry(
  base: FrameGeometry | undefined,
  override: FrameGeometry | undefined,
): FrameGeometry | undefined {
  const merged = shallowMergeObject(base, override);
  if (!merged) {
    return undefined;
  }
  if (base?.fork !== undefined && override?.fork !== undefined) {
    merged.fork = shallowMergeObject(base.fork, override.fork);
  }
  return merged;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

/**
 * Deterministically expands a FrameFamily document into concrete single-size
 * OpenBikeSpecFrameDoc records (1-tier base -> variant inheritance).
 */
export function expandFrameFamily(doc: OpenBikeSpecFrameFamilyDoc): OpenBikeSpecFrameDoc[] {
  const base = doc.frameFamily.base;
  return doc.frameFamily.variants.map((variant) => {
    const merged: Record<string, unknown> = {
      ...cloneValue(base),
      ...cloneValue(variant),
    };
    delete merged.variantNote;

    if (variant.weightGrams === null && variant.weightSource === undefined) {
      delete merged.weightSource;
    }

    const geometry = mergeFrameGeometry(base.geometry, variant.geometry);
    if (geometry !== undefined) {
      merged.geometry = geometry;
    }

    const drivetrain = shallowMergeObject(base.drivetrain, variant.drivetrain);
    if (drivetrain !== undefined) {
      merged.drivetrain = drivetrain;
    }

    const interfaces = mergeInterfacesByRole(base.interfaces, variant.interfaces);
    if (interfaces !== undefined) {
      merged.interfaces = interfaces;
    }

    if (variant.variantNote !== undefined) {
      merged.notes = base.notes ? `${base.notes} ${variant.variantNote}` : variant.variantNote;
    }

    const out: OpenBikeSpecFrameDoc = {
      specVersion: doc.specVersion,
      kind: 'frame',
      frame: stripUndefined(merged) as unknown as Frame,
    };
    if (doc.extensions !== undefined) {
      out.extensions = cloneValue(doc.extensions);
    }
    return out;
  });
}

/**
 * Deterministically expands a PartFamily document into concrete OpenBikeSpecPartDoc
 * records (1-tier base -> variant inheritance).
 */
export function expandPartFamily(doc: OpenBikeSpecPartFamilyDoc): OpenBikeSpecPartDoc[] {
  const base = doc.partFamily.base;
  return doc.partFamily.variants.map((variant) => {
    const merged: Record<string, unknown> = {
      ...cloneValue(base),
      ...cloneValue(variant),
    };
    delete merged.variantNote;
    delete merged.variantSpecs;

    if (variant.weightGrams === null && variant.weightSource === undefined) {
      delete merged.weightSource;
    }

    for (const key of PART_DIMENSION_KEYS) {
      const mergedDim = shallowMergeObject(
        base[key] as Record<string, unknown> | undefined,
        variant[key] as Record<string, unknown> | undefined,
      );
      if (mergedDim !== undefined) {
        merged[key] = mergedDim;
      }
    }

    const interfaces = mergeInterfacesByRole(base.interfaces, variant.interfaces);
    if (interfaces !== undefined) {
      merged.interfaces = interfaces;
    }

    if (variant.variantNote !== undefined) {
      merged.notes = base.notes ? `${base.notes} ${variant.variantNote}` : variant.variantNote;
    }

    if (variant.variantSpecs !== undefined) {
      merged.specs = base.specs ? `${base.specs}; ${variant.variantSpecs}` : variant.variantSpecs;
    }

    const out: OpenBikeSpecPartDoc = {
      specVersion: doc.specVersion,
      kind: 'part',
      part: stripUndefined(merged) as unknown as Part,
    };
    if (doc.extensions !== undefined) {
      out.extensions = cloneValue(doc.extensions);
    }
    return out;
  });
}
