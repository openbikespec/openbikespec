declare module '*roleZones.js' {
  export const ROLE_ZONE: Readonly<Record<string, string>>;
  export const ROLE_NOTES: Readonly<Record<string, string>>;
}

declare module '*swapperJoints.js' {
  export type JointStatus = 'ok' | 'warn' | 'err' | 'none';
  export interface JointMetaEntry {
    name: string;
    clean: string;
    empty: string;
  }
  export interface ScenarioConfig {
    frame: string;
    fork: string;
    bundle: string;
    wheelset: string;
    tire: string;
    brake: string;
    focus: string;
    view?: string;
    fly?: string;
  }
  export interface FindingLike {
    code?: string;
    partName?: string;
    message?: string;
    comparison?: {
      role?: string;
      position?: string;
      key?: string;
      reason?: string;
      specsA?: string[];
      specsB?: string[];
    };
  }
  export interface MappedJoint {
    id: string;
    name: string;
    status: JointStatus;
    mismatches: unknown[];
    warnings: unknown[];
    items: unknown[];
    primaryCode: string;
    primaryText: string;
  }
  export const STATUS_COLOR: Readonly<Record<JointStatus, string>>;
  export const STATUS_TEXT: Readonly<Record<JointStatus, string>>;
  export const JOINT_META: Readonly<Record<string, JointMetaEntry>>;
  export const JOINT_PART_TYPES: Readonly<Record<string, string[]>>;
  export const JOINT_ORDER: readonly string[];
  export const SCENARIOS: Readonly<Record<string, ScenarioConfig>>;
  export function getFindingPosition(item: FindingLike): '' | 'front' | 'rear';
  export function classifyFinding(item: FindingLike): string | null;
  export function isTireClearanceFinding(item: FindingLike): boolean;
  export function mapCompatibilityToJoints(
    result: { mismatches: FindingLike[]; warnings: FindingLike[] },
    selectedParts: ReadonlyArray<{ type?: string }>,
  ): {
    result: { mismatches: FindingLike[]; warnings: FindingLike[] };
    joints: MappedJoint[];
    other: Array<{ severity: string; code: string; partName: string; detail: string }>;
    frontTireVisualErr: boolean;
    rearTireVisualErr: boolean;
    frontHubErr: boolean;
    rearHubErr: boolean;
  };
}

declare module '*verdictDisplay.js' {
  export function verdictDisplay(
    res: { status: string; warnings?: unknown[] } | null | undefined,
  ): { label: string; variant: string } | null;
}
