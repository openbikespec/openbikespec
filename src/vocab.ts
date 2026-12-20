import barStylesJson from '../spec/v0.1/registries/bar-styles.json' with { type: 'json' };
import interfacesJson from '../spec/v0.1/registries/interfaces.json' with { type: 'json' };
import mountsJson from '../spec/v0.1/registries/mounts.json' with { type: 'json' };
import partTypesJson from '../spec/v0.1/registries/part-types.json' with { type: 'json' };
import type {
  BarStyleRegistry,
  InterfaceRegistry,
  InterfaceRoleDefinition,
  MountRegistry,
  PartTypeRegistry,
} from './types.js';

export const BAR_STYLE_REGISTRY: BarStyleRegistry = barStylesJson;
export const INTERFACE_REGISTRY: InterfaceRegistry = interfacesJson;
export const MOUNT_REGISTRY: MountRegistry = mountsJson;
export const PART_TYPE_REGISTRY: PartTypeRegistry = partTypesJson;

const interfaceRolesByKey = new Map<string, InterfaceRoleDefinition>(
  INTERFACE_REGISTRY.roles.map((entry) => [entry.role, entry]),
);

const canonicalSpecsByRole = new Map<string, ReadonlySet<string>>();
const specPatternByRole = new Map<string, RegExp>();

for (const entry of INTERFACE_REGISTRY.roles) {
  if (entry.canonicalSpecs && entry.canonicalSpecs.length > 0) {
    canonicalSpecsByRole.set(entry.role, new Set(entry.canonicalSpecs));
  }
  if (entry.specPattern) {
    specPatternByRole.set(entry.role, new RegExp(entry.specPattern));
  }
}

export const BAR_STYLES: ReadonlySet<string> = new Set(BAR_STYLE_REGISTRY.styles);
export const INTERFACE_ROLES: ReadonlySet<string> = new Set(interfaceRolesByKey.keys());
export const MOUNT_LOCATIONS: ReadonlySet<string> = new Set(MOUNT_REGISTRY.locations);
export const MOUNT_KINDS: ReadonlySet<string> = new Set(MOUNT_REGISTRY.kinds);
export const PART_TYPES: ReadonlySet<string> = new Set(PART_TYPE_REGISTRY.types);

export function getInterfaceRoleDefinition(role: string): InterfaceRoleDefinition | undefined {
  return interfaceRolesByKey.get(role);
}

/**
 * Checks whether `spec` matches the canonical token list or pattern for a registered role.
 * Returns true for unregistered roles so callers emit only UNKNOWN_INTERFACE_ROLE.
 */
export function isCanonicalInterfaceSpec(role: string, spec: string): boolean {
  if (!interfaceRolesByKey.has(role)) {
    return true;
  }
  const canonicalSet = canonicalSpecsByRole.get(role);
  const pattern = specPatternByRole.get(role);
  if (!canonicalSet && !pattern) {
    return true;
  }
  if (canonicalSet && canonicalSet.has(spec)) {
    return true;
  }
  if (pattern && pattern.test(spec)) {
    return true;
  }
  return false;
}
