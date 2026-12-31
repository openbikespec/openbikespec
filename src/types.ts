export const SPEC_VERSION = 'openbikespec/v0.1' as const;

export type SpecKind = 'frame' | 'part' | 'bundle' | 'build' | 'frame_family' | 'part_family';
export type CatalogKind = 'frame' | 'part' | 'bundle' | 'frame_family' | 'part_family';
export type CatalogEntityKind = 'frame' | 'part' | 'bundle';
export type WeightSource = 'claimed' | 'measured';
export type InterfacePosition = 'front' | 'rear' | 'upper' | 'lower' | 'left' | 'right';

export interface NumberRange {
  min?: number;
  max?: number;
}

export interface Provenance {
  originCountries?: string[];
  originNote?: string;
}

export interface Mount {
  location: string;
  kind: string;
  bolts?: number;
  count?: number;
  maxLoadKg?: number;
  note?: string;
}

export interface Interface {
  role: string;
  position?: InterfacePosition;
  spec: string;
  params?: Record<string, number | string | boolean>;
  standardUrl?: string;
  note?: string;
}

export interface Clearance {
  bsdMm: number;
  position: 'front' | 'rear';
  maxTireWidthMm: number;
  withFendersMm?: number;
  withFrontDerailleurMm?: number;
}

export interface FrameDrivetrainLimits {
  frontDerailleurCompatible?: boolean;
  maxChainring1xTeeth?: number;
  maxChainring2xTeeth?: number;
  chainlineRangeMm?: NumberRange;
  mechanicalShiftingCompatible?: boolean;
}

export type DropperRouting = 'internal' | 'external' | 'wireless';
export type WidthMeasuredAt = 'hoods' | 'drops' | 'ends';

export interface Fork {
  offsetMm?: number;
  axleToCrownMm?: number;
  travelMm?: number;
  sagPercent?: number;
}

export interface StemDimensions {
  lengthMm?: number;
  angleDeg?: number;
  reversible?: boolean;
  stackHeightMm?: number;
}

export interface HandlebarDimensions {
  barStyle?: string;
  widthMm?: number;
  widthMeasuredAt?: WidthMeasuredAt;
  minTrimWidthMm?: number;
  riseMm?: number;
  backsweepDeg?: number;
  upsweepDeg?: number;
  reachMm?: number;
  dropMm?: number;
  flareDeg?: number;
  outsweepDeg?: number;
  dropAngleDeg?: number;
}

export interface TireDimensions {
  bsdMm?: number;
  widthMm?: number;
  tubelessReady?: boolean;
  hooklessCompatible?: boolean;
  maxHooklessPressureBar?: number;
  recommendedRimWidthMm?: NumberRange;
}

export interface CranksetDimensions {
  armLengthMm?: number;
  chainrings?: number[];
  chainlineMm?: number;
  qFactorMm?: number;
}

export interface CassetteDimensions {
  speeds?: number;
  minTeeth?: number;
  maxTeeth?: number;
  cogs?: number[];
}

export interface SeatpostDimensions {
  travelMm?: number;
  minTravelMm?: number;
  lengthMm?: number;
  minInsertionMm?: number;
  fullInsertionMm?: number;
  stackHeightMm?: number;
  setbackMm?: number;
  dropperRouting?: DropperRouting;
}

export interface RotorDimensions {
  diameterMm?: number;
  thicknessMm?: number;
}

export interface BrakeDimensions {
  pistons?: number;
  minRotorThicknessMm?: number;
  maxRotorThicknessMm?: number;
  recommendedRotorThicknessMm?: number;
}

export interface RearDerailleurDimensions {
  supportedSpeeds?: number[];
  maxCogTeeth?: number;
  minLowCogTeeth?: number;
  minCogTeeth?: number;
  totalCapacityTeeth?: number;
  maxFrontChainrings?: number;
}

export interface FrontDerailleurDimensions {
  supportedSpeeds?: number[];
  maxChainringTeeth?: number;
  minTopChainringTeeth?: number;
  maxCapacityTeeth?: number;
  chainlineMm?: number;
}

export interface ShifterDimensions {
  rearSpeeds?: number;
}

export interface WheelTire {
  bsdMm: number;
  tireWidthMm: number;
}

export type FrameProfileSource = 'preset' | 'photo_derived' | 'cad' | 'measured';
export type ProfilePoint2D = [number, number];
export type TubeStation = [number, number] | [number, number, number];

export interface TubeProfile {
  depthMm?: number | [number, number];
  stations?: TubeStation[];
  startOnSeatTube?: number;
  endOnSeatTube?: number;
  endOffsetFromHtTopMm?: number;
  endOffsetFromHtBottomMm?: number;
}

export interface ContourBody {
  outer: ProfilePoint2D[];
  holes?: ProfilePoint2D[][];
}

export interface ShockProfile {
  mountA: ProfilePoint2D;
  mountB: ProfilePoint2D;
  bodyDepthMm?: number;
}

export interface FrameProfileTubes {
  headTube?: TubeProfile;
  topTube?: TubeProfile;
  downTube?: TubeProfile;
  seatTube?: TubeProfile;
  chainstay?: TubeProfile;
  seatstay?: TubeProfile;
  fork?: TubeProfile;
}

export interface FrameProfileContours {
  frontTriangle?: ContourBody;
  rearTriangle?: ContourBody;
  fork?: ContourBody;
  shock?: ShockProfile;
}

/** @experimental Experimental in openbikespec/v0.1. Optional 2D visual shape profile in BB-origin mm. */
export interface FrameProfile {
  experimental?: boolean;
  source?: FrameProfileSource;
  note?: string;
  tubes?: FrameProfileTubes;
  contours?: FrameProfileContours;
}

export interface FrameGeometry {
  stackMm?: number;
  reachMm?: number;
  headTubeAngleDeg?: number;
  seatTubeAngleDeg?: number;
  seatTubeAngleActualDeg?: number;
  bbDropMm?: number;
  bbHeightMm?: number;
  chainstayLengthMm?: number;
  chainstayRangeMm?: NumberRange;
  frontCenterMm?: number;
  headTubeLengthMm?: number;
  seatTubeLengthCtMm?: number;
  seatTubeLengthCcMm?: number;
  effectiveTopTubeMm?: number;
  wheelbaseMm?: number;
  standoverMm?: number;
  rearTravelMm?: number;
  fork?: Fork;
  settingLabel?: string;
}

export interface CockpitSetup {
  barStyle?: string;
  stemLengthMm?: number;
  stemAngleDeg?: number;
  spacersHeightMm?: number;
  barWidthMm?: number;
  barReachMm?: number;
  barDropMm?: number;
  barFlareDeg?: number;
  hoodReachOffsetMm?: number;
  barRiseMm?: number;
  barBacksweepDeg?: number;
  barUpsweepDeg?: number;
}

export interface SeatingSetup {
  saddleHeightMm?: number;
  saddleSetbackOffsetMm?: number;
  dropperTravelMm?: number;
}

export interface DrivetrainSetup {
  type?: string;
  chainrings?: number[];
  cassetteMinTeeth?: number;
  cassetteMaxTeeth?: number;
  lowestRatio?: number;
  highestRatio?: number;
  gearRangePercent?: number;
}

export interface BuildSetup {
  wheels?: {
    front?: WheelTire;
    rear?: WheelTire;
  };
  cockpit?: CockpitSetup;
  seating?: SeatingSetup;
  crankLengthMm?: number;
  fork?: Fork;
  rearSagPercent?: number;
  drivetrain?: DrivetrainSetup;
}

export interface SubjectiveFeel {
  notes?: string;
  tags?: string[];
  reachFeel?: number;
  heightFeel?: number;
  handlingFeel?: number;
  comfortRating?: number;
}

export interface Frame {
  id?: string;
  name: string;
  brand?: string;
  model?: string;
  sku?: string;
  modelYear?: number;
  revision?: string;
  supersedes?: string;
  sizeLabel?: string;
  discipline?: string;
  material?: string;
  tags?: string[];
  barStyle?: string;
  weightGrams?: number | null;
  weightSource?: WeightSource;
  stockForkId?: string;
  stockShockId?: string;
  maxSystemWeightKg?: number;
  riderHeightMm?: NumberRange;
  forkTravelRangeMm?: NumberRange;
  maxForkAxleToCrownMm?: number;
  geometry?: FrameGeometry;
  /** @experimental Experimental in openbikespec/v0.1. Optional 2D visual shape profile in BB-origin mm. */
  profile?: FrameProfile;
  clearances?: Clearance[];
  drivetrain?: FrameDrivetrainLimits;
  mounts?: Mount[];
  interfaces?: Interface[];
  provenance?: Provenance;
  sourceUrl?: string;
  asOf?: string;
  notes?: string;
  extensions?: Record<string, unknown>;
}

export interface Part {
  id?: string;
  name: string;
  type?: string;
  tags?: string[];
  brand?: string;
  model?: string;
  sku?: string;
  modelYear?: number;
  revision?: string;
  supersedes?: string;
  specs?: string;
  weightGrams?: number | null;
  weightSource?: WeightSource;
  maxSystemWeightKg?: number;
  fork?: Fork;
  stem?: StemDimensions;
  handlebar?: HandlebarDimensions;
  tire?: TireDimensions;
  crankset?: CranksetDimensions;
  cassette?: CassetteDimensions;
  seatpost?: SeatpostDimensions;
  rotor?: RotorDimensions;
  brake?: BrakeDimensions;
  rearDerailleur?: RearDerailleurDimensions;
  frontDerailleur?: FrontDerailleurDimensions;
  shifter?: ShifterDimensions;
  clearances?: Clearance[];
  mounts?: Mount[];
  interfaces?: Interface[];
  provenance?: Provenance;
  sourceUrl?: string;
  asOf?: string;
  notes?: string;
  extensions?: Record<string, unknown>;
}

export interface BundleItem {
  partId: string;
  quantity?: number;
  optional?: boolean;
  note?: string;
}

export interface Bundle {
  id: string;
  name: string;
  brand?: string;
  tags?: string[];
  modelYear?: number;
  description?: string;
  items: BundleItem[];
  sourceUrl?: string;
  asOf?: string;
  notes?: string;
  extensions?: Record<string, unknown>;
}

/** @experimental Experimental in openbikespec/v0.1. Reference to a Part ID installed on a Build. */
export interface BuildItem {
  partId: string;
  quantity?: number;
  note?: string;
  extensions?: Record<string, unknown>;
}

/** @experimental Experimental in openbikespec/v0.1. Inline part installed on a Build with optional quantity. */
export interface BuildPart extends Part {
  quantity?: number;
}

/** @experimental Experimental in openbikespec/v0.1. Build configuration referencing a Frame. */
export interface Build {
  id?: string;
  frameId?: string;
  forkId?: string;
  shockId?: string;
  name: string;
  setup?: BuildSetup;
  feel?: SubjectiveFeel;
  items?: BuildItem[];
  parts?: BuildPart[];
  asOf?: string;
  notes?: string;
  extensions?: Record<string, unknown>;
}

export type FrameFamilyBase = Omit<Frame, 'id' | 'name' | 'sizeLabel' | 'supersedes'>;

export interface FrameVariant extends Frame {
  id: string;
  name: string;
  sizeLabel: string;
  variantNote?: string;
}

export interface FrameFamily {
  base: FrameFamilyBase;
  variants: FrameVariant[];
}

export type PartFamilyBase = Omit<Part, 'id' | 'name' | 'supersedes' | 'quantity'>;

export interface PartVariant extends Part {
  id: string;
  name: string;
  variantNote?: string;
  variantSpecs?: string;
}

export interface PartFamily {
  base: PartFamilyBase;
  variants: PartVariant[];
}

export interface OpenBikeSpecFrameDoc {
  specVersion: typeof SPEC_VERSION;
  kind: 'frame';
  frame: Frame;
  extensions?: Record<string, unknown>;
}

export interface OpenBikeSpecFrameFamilyDoc {
  specVersion: typeof SPEC_VERSION;
  kind: 'frame_family';
  frameFamily: FrameFamily;
  extensions?: Record<string, unknown>;
}

export interface OpenBikeSpecPartDoc {
  specVersion: typeof SPEC_VERSION;
  kind: 'part';
  part: Part;
  extensions?: Record<string, unknown>;
}

export interface OpenBikeSpecPartFamilyDoc {
  specVersion: typeof SPEC_VERSION;
  kind: 'part_family';
  partFamily: PartFamily;
  extensions?: Record<string, unknown>;
}

export interface OpenBikeSpecBundleDoc {
  specVersion: typeof SPEC_VERSION;
  kind: 'bundle';
  bundle: Bundle;
  extensions?: Record<string, unknown>;
}

export interface OpenBikeSpecBuildDoc {
  specVersion: typeof SPEC_VERSION;
  kind: 'build';
  build: Build;
  frame?: Frame;
  extensions?: Record<string, unknown>;
}

export type OpenBikeSpecDocument =
  | OpenBikeSpecFrameDoc
  | OpenBikeSpecFrameFamilyDoc
  | OpenBikeSpecPartDoc
  | OpenBikeSpecPartFamilyDoc
  | OpenBikeSpecBundleDoc
  | OpenBikeSpecBuildDoc;

export interface StandardReference {
  name: string;
  url?: string;
}

export interface InterfaceRoleDefinition {
  role: string;
  matingPair: string;
  positions?: string[];
  description: string;
  canonicalSpecs?: string[];
  actuationBySpec?: Record<string, 'mechanical' | 'electronic'>;
  specPattern?: string;
  exampleSpecs: string[];
  optionalParams?: string[];
  paramTypes?: Record<string, 'number' | 'string' | 'boolean' | readonly string[]>;
  paramPatterns?: Record<string, string>;
  standards: StandardReference[];
}

export interface InterfaceRegistry {
  specVersion: string;
  roles: InterfaceRoleDefinition[];
}

export interface MountRegistry {
  specVersion: string;
  locations: string[];
  kinds: string[];
}

export interface PartTypeRegistry {
  specVersion: string;
  types: string[];
}

export interface BarStyleRegistry {
  specVersion: string;
  styles: string[];
}

export interface CatalogIndex {
  specVersion: typeof SPEC_VERSION;
  indexVersion: 1;
  source: string;
  generatedAt: string;
  contentHash: string;
  frames: OpenBikeSpecFrameDoc[];
  parts: OpenBikeSpecPartDoc[];
  bundles: OpenBikeSpecBundleDoc[];
}
