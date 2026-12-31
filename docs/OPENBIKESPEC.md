# OpenBikeSpec (`openbikespec/v0.1`)

`OpenBikeSpec` defines a portable JSON wire format for `Frame`, `FrameFamily`, `Part`, `PartFamily`, `Bundle`, and experimental `Build` documents. Version `0.1` is pre-1.0 and can evolve based on real catalog data and red-team feedback.

## Architecture and Consumer Contract

`OpenBikeSpec` separates portable hardware facts, validation, compatibility inference, and consumer apps into a 3+1 architecture:

| Layer | Role | Status | Owner / Enforcer |
| --- | --- | --- | --- |
| **Layer 1** | Wire format, types, bounds, and URL schemes | Normative | JSON Schema Draft 2020-12 (`spec/v0.1/*.schema.json`) |
| **Layer 2** | Single-document semantics and canonical registries | Normative errors / Advisory warnings | `src/specRules.ts` + `spec/v0.1/registries/*.json` |
| **Layer 3** | Conservative cross-part compatibility baseline | Informative | `src/compatibility.ts` |
| **Application Layer** | App logic, UI, and private metadata (`extensions.<appName>`) | Out of Spec | Consumer apps |

**Catalog Hygiene** sits beside Layers 1 and 2 as the strict zero-warning publication gate for `catalog/`.

Layer 3 is not an exhaustive oracle of aftermarket adapters or mechanic bodges. Layer 3 reports `mismatch` only for indisputable mechanical or safety incompatibilities. Layer 3 reports `warning` for spacer stacks, manufacturer recommendations, and mechanic-judgment tolerances. Raw facts stay exposed so consumers can apply stricter or looser policies.

### Scope Boundaries

#### Application Layer (Permanently Consumer-Owned)

| Area | Examples | Owner |
| --- | --- | --- |
| **Commerce metadata** | Prices, availability, and retailer metadata | Consumer app (`extensions.<appName>`) |
| **Derived calculations** | Derived geometry math, gearing math, and tire pressure targets | Consumer app |
| **Aftermarket adapters** | Conversion adapters, mechanic bodges, and brand tire allowlists | Consumer app |
| **Cosmetic variants** | Colors, finishes, decals, and paintways | Consumer app (`extensions.<appName>`) |
| **Service documentation** | Service manuals, torque specs, wear limits, rider-only weight limits, and ASTM/EFBE ratings | Consumer app |

#### Deferred Candidates (Future Layers 1–3)

Add deferred candidates only with verified catalog evidence via [GOVERNANCE.md](GOVERNANCE.md):

| Area | Examples | Target Layer |
| --- | --- | --- |
| **Direct-mount cockpit clamps** | `I-Spec EV`, `MMX`, and integrated bar-stems | Layers 1–3 |
| **Electronic ecosystems** | Di2 wiring, e-bike wiring, and power systems | Layers 1–3 |
| **Wheelbuilding geometry** | `ERD`, hub flange offsets, and spoke lengths | Layers 1–2 |
| **Suspension kinematics** | Kinematics curves and shock tune codes | Layers 1–2 |

## Normative Rules

* **Encoding:** Serialize every `OpenBikeSpec` document as UTF-8 JSON.
* **Version tag:** Set `specVersion` to `"openbikespec/v0.1"` on every root document.
* **Document kind:** Set `kind` to `"frame"`, `"frame_family"`, `"part"`, `"part_family"`, `"bundle"`, or `"build"`.
* **File extensions:** Name standalone files `.frame.json`, `.frame-family.json`, `.part.json`, `.part-family.json`, `.bundle.json`, or `.bikespec`. Use `.bikespec` for plain UTF-8 JSON (`application/json`) documents with `kind: "build"`. Legacy `.build.json` files remain accepted. Readers must dispatch on the JSON `kind` field, not on the filename extension.
* **Canonical units:** Store lengths in `mm`, angles in `deg`, mass in `grams`, and dates as `YYYY-MM-DD`.
* **No prices in spec:** `OpenBikeSpec` models physical hardware only. Store regional prices inside `extensions.<appName>`.
* **Line-item quantities:** Store `quantity` on `BundleItem`, `BuildItem`, or embedded `Build.parts` line items (`item.quantity ?? 1`). Catalog `.part.json` records describe one physical unit and omit `quantity`.
* **Single metadata home:** Place `sourceUrl` and `asOf` on the entity (`frame`, `part`, `bundle`, or `build`), not on the root envelope. Family documents place shared `sourceUrl` and `asOf` on `frameFamily.base` or `partFamily.base`, with optional per-variant overrides.
* **Wheel diameter:** Express wheel sizes as integer `ETRTO` bead seat diameters (`bsdMm`, `200-900mm`). `Frame.clearances` (`rear`) and `Fork.clearances` (`front`) are the single source of truth for supported wheel sizes. `wheel_bsd` uses `specPattern` (`^[1-9]\\d{2}$`) in [interfaces.json](../spec/v0.1/registries/interfaces.json).
* **Headset codes:** Express headset interfaces with `position: "upper"` or `"lower"` and one `SHIS` code per entry (for example, `ZS44/28.6` and `EC44/40`).
* **Country codes:** Express `Provenance` in `originCountries` using assigned uppercase `ISO 3166-1 alpha-2` codes (use `GB`, not `UK`).
* **Provenance scope:** Record country of manufacture or assembly in `originCountries`, not brand headquarters. Composite parts can list multiple codes and explain attribution in `originNote`.
* **Minimal required fields:** Root schemas require `specVersion`, `kind`, and entity `name`. `Bundle` records also require `id` and a non-empty `items` array. Core primitives (`Mount`, `Interface`, `Clearance`, `Fork`, `WheelTire`, `BundleItem`) require their core fields.
* **Part identity:** Use optional `type` for one flat physical hardware noun (for example, `fork`, `rear_derailleur`, `wheelset`, or `tire`). `frame` is a document kind, not a `Part.type`. Consumer apps map `type` to UI groups.
* **Part hardware on `Part`:** `Part` supports optional `maxSystemWeightKg`, `fork`, `stem`, `handlebar`, `tire`, `crankset`, `cassette`, `seatpost`, `rotor`, `brake`, `rearDerailleur`, `frontDerailleur`, `shifter`, `clearances`, and `mounts`.
* **Descriptive labels:** Use optional `tags` (`string[]`) on `Frame`, `Part`, and `Bundle` records. `Frame.discipline` and `Frame.material` remain open descriptive strings. Use canonical `barStyle` tokens from [bar-styles.json](../spec/v0.1/registries/bar-styles.json).
* **Part numbers:** `Frame` and `Part` support optional `sku` for a manufacturer part number (MPN) or vendor SKU.
* **Part model grouping:** `Part` supports optional `model` so apps can group hardware variants by `(brand, model)`.
* **Field presence and null:** Omit unknown optional fields. Only explicitly nullable schema fields (such as `Frame.weightGrams` and `Part.weightGrams`) accept `null`. Omit `weightSource` when `weightGrams` is `null` or omitted. Treat `0` as explicitly zero.
* **Coordinate system:** Place the Bottom Bracket at `(0, 0)` with `+X` forward and `+Y` upward. Positive `bbDropMm` sits below the axle line.
* **Bare single-size `Frame` scope:** A `Frame` record describes the bare frame only. Model one concrete frame size and one optional flip-chip `settingLabel` per `Frame`. Reference an OEM stock fork with optional `Frame.stockForkId`. Reference an OEM stock rear shock with optional `Frame.stockShockId`. Store the geometry chart reference fork in `Frame.geometry.fork`.
* **Override precedence:** On a `Build`, `Build.forkId` supersedes any `type: "fork"` entry in `Build.items` or `Build.parts`, and those supersede `Frame.stockForkId`. `Build.shockId` supersedes any `type: "rear_shock"` entry in `Build.items` or `Build.parts`, and those supersede `Frame.stockShockId`. When `Build.setup.fork` is present, `Build.setup.fork` supersedes numeric fork geometry on `Frame.geometry.fork` or the referenced fork `Part`.
* **Additive `Build` lists:** `Build.items` (part ID references) and `Build.parts` (inline `Part` objects) are disjoint additive lists. `Build.parts` does not cache `Build.items`. Weight sums use `quantity ?? 1`, while Layer 3 compatibility checks deduplicate resolved parts by `partId`.
* **Published vs. derived values:** Store manufacturer-published numbers in `Frame.geometry`. Consumers compute dynamic metrics such as `trail`, sagged angles, and cockpit coordinates.
* **Frame drivetrain limits:** Optional `Frame.drivetrain` records `frontDerailleurCompatible`, `maxChainring1xTeeth`, `maxChainring2xTeeth`, `chainlineRangeMm`, and `mechanicalShiftingCompatible`. Do not set `maxChainring2xTeeth` or `front_derailleur_mount` when `frontDerailleurCompatible` is `false`.
* **Frame fork limits:** Optional `Frame.forkTravelRangeMm` (`{ min?, max? }`, `{ min: 0, max: 0 }` for rigid-only frames) and `Frame.maxForkAxleToCrownMm` record manufacturer-approved fork bounds.
* **Interface positions:** Constrain `Interface.position` to `"front"`, `"rear"`, `"upper"`, `"lower"`, `"left"`, or `"right"`. Each registered role declares allowed positions in [interfaces.json](../spec/v0.1/registries/interfaces.json).
* **Interface matching (informative):** `src/compatibility.ts` matches by `role` using exact canonical token intersection. Explicit positions compare only against the same position (plus unpositioned entries). An unpositioned entry matches when any position on the other side overlaps and mismatches only when none overlap. Matching also checks compatible `params` for `handlebar_clamp`, `axle`, `crank_spindle`, `crown_race`, and `wheel_bsd`. Compatibility checks also validate rotor thickness, derailleur `supportedSpeeds` (with N-way intersection against `cassette.speeds` and `shifter.rearSpeeds`), `cassette_indexing` cog pitch family, `maxFrontChainrings`, and capacity, front derailleur pairing, seatpost routing and frame-side `minInsertionMm`/`maxInsertionMm` bounds (emitting `FRAME_MIN_SEATPOST_INSERTION` when the frame minimum exceeds the post minimum mark), frame fork and chainline limits, electronic-only shifting compatibility, and `control_clamp`. Layer 3 emits `FREEHUB_SPACER_REQUIRED` for `XDR`-to-`XD` and `HG-11`-to-`HG` pairings. Layer 3 emits `CRANK_SPINDLE_SPACER_REQUIRED` for SRAM `DUB-28.99` spacer-kit width pairings. When one side declares `crown_race` and the other declares lower `headset` `SHIS` codes, matching derives accepted crown-race diameters from the `SHIS` suffix. Frameless headset-to-fork checks verify `crown_race` and upper `SHIS` threadless `steerer` OD (skipping `-24tpi` threaded codes and quill steerers). Against a frame, every declared headset position (`upper` and `lower`) must match before Layer 3 marks the headset checked.
* **Standard links:** Canonical roles link to standards in [interfaces.json](../spec/v0.1/registries/interfaces.json). Use optional `Interface.standardUrl` (`http://` or `https://`) only for bespoke or unregistered specs.
* **Forward compatibility:** Wire-format readers must ignore unknown JSON properties and preserve `extensions` untouched.

## Identifiers, Versioning, and Snapshots

* **Opaque UTF-8 wire IDs:** Consumers treat `id` as an opaque non-empty UTF-8 string matched by exact equality.
* **Identifier ownership:** Publishers mint domain-scoped paths only under domains or repositories they control. The public catalog uses `openbikespec.org/{frame,part,bundle}/...`. Local or unowned records use `urn:uuid:<uuid>`.
* **Snapshot immutability:** Treat each released `Frame` or `Part` as an immutable snapshot. Use `revision` (or `modelYear`) for releases, `supersedes` for lineage, and `asOf` (`YYYY-MM-DD`) for verification dates.

### ASCII Catalog Slug Helper

The official `openbikespec.org/` catalog requires ASCII-only `[a-z0-9-]` segments to avoid cross-OS Unicode filename normalization conflicts (`NFC` vs `NFD`). Implement the helper in [src/id.ts](../src/id.ts) against [slug-vectors.json](../spec/v0.1/conformance/slug-vectors.json):

1. Apply Unicode `NFKD` decomposition and remove combining diacritical marks (`U+0300` to `U+036F`).
2. Remove ASCII and curly apostrophes (`'` and `’`).
3. Trim whitespace and convert ASCII letters to lowercase.
4. Replace each run outside `[a-z0-9]` with one hyphen (`-`), then trim leading and trailing hyphens.
5. Reject empty results (for example, unromanized non-Latin names); use romanized spellings for catalog records.

Templates for `openbikespec.org/` catalog IDs (derived file paths must match):

* `Part`: `openbikespec.org/part/<brand>/<sku-or-name>[-<variants>]` -> `catalog/parts/<brand>/<slug>.part.json`
* `PartFamily`: variants carry `openbikespec.org/part/<brand>/...` IDs -> `catalog/parts/<brand>/<slug>.part-family.json`
* `Bundle`: `openbikespec.org/bundle/<brand>/<name>[-<variants>]` -> `catalog/bundles/<brand>/<slug>.bundle.json`
* `Frame`: `openbikespec.org/frame/<brand>/<model>/<rev-or-year>/<size>[-<setting>]` -> `catalog/frames/<brand>/<model>/<rev-or-year>/<size>[-<setting>].frame.json` (`revision` takes precedence over `modelYear` when both are present)
* `FrameFamily`: variants carry canonical `Frame` IDs -> `catalog/frames/<brand>/<model>/<rev-or-year>.frame-family.json`

## Family Documents and Expansion Rules

`FrameFamily` (`kind: "frame_family"`) and `PartFamily` (`kind: "part_family"`) are source authoring formats that reduce duplication across sizes and fit-distinct variants. `npm run build-index` compiles family documents into concrete `Frame` and `Part` records for published catalog indexes. Each family uses one-tier inheritance: `{ base, variants[] }`.

* **Top-level fields:** A variant field replaces the matching `base` field.
* **Weight rule:** Setting `variant.weightGrams` to `null` clears an inherited `base.weightSource`. Never set `weightSource` on `base` without a numeric `weightGrams`.
* **Interfaces rule:** Merge `interfaces` by `(role, position)`. An unpositioned variant entry replaces all `base` entries for that `role`. A positioned variant entry replaces matching `(role, position)` entries and drops unpositioned `base` entries for that `role`. All other `base` entries inherit in original order, followed by variant entries.
* **Shallow object merge:** Merge `geometry` (plus nested `geometry.fork`), `drivetrain`, and typed `Part` dimension objects one level deep.
* **Notes and specs:** `variantNote` appends to `base.notes` with one space. `variantSpecs` appends to `base.specs` with `"; "`. Do not set both `variantNote` and `notes` on one variant. Do not set both `variantSpecs` and `specs` on one variant.
* **Explicit identity:** Require `id` and `name` on every variant (plus `sizeLabel` on `FrameVariant`). Keep `supersedes` on variants only.
* **Conformance:** Implementers must match [family-expansion-vectors.json](../spec/v0.1/conformance/family-expansion-vectors.json).

## Bundles and Presets

* **Individual components first:** Store each physical component as one `.part.json` record.
* **Reference by ID:** Define groupsets and multi-part sets as `.bundle.json` documents that list `partId` references in `bundle.items`.
* **No duplicate references:** Each `partId` must appear at most once in a single `bundle.items` array. Use `quantity` on `BundleItem` for multiples.
* **Optional bundle items:** Set `optional: true` on frame-dependent parts such as bottom brackets or rotors.

## Five Parameterized Primitives

| Primitive | Shape | Purpose |
| --- | --- | --- |
| `Mount` | `{ location, kind, bolts?, count?, maxLoadKg?, note? }` | Bottles, cargo bosses, racks, fenders |
| `Interface` | `{ role, position?, spec, params?, standardUrl?, note? }` | Mechanical `Standards` on any `Frame` or `Part` |
| `Clearance` | `{ bsdMm, position, maxTireWidthMm, withFendersMm?, withFrontDerailleurMm? }` | Tire clearance by `ETRTO` wheel size |
| `Fork` | `{ offsetMm?, axleToCrownMm?, travelMm?, sagPercent? }` | Reference chart fork on `Frame.geometry.fork`, physical fork on `Part.fork`, or override on `Build.setup.fork` |
| `WheelTire` | `{ bsdMm, tireWidthMm }` | Front and rear wheel-tire pairs (supports mullets) |

## Frame Geometry Measurement Glossary

All `FrameGeometry` values use the BB-origin coordinate system (`+X` forward, `+Y` upward) and the reference fork condition in `Frame.geometry.fork`:

| Field | Measurement Definition |
| --- | --- |
| `stackMm` | Vertical distance from BB center to top-center of head tube |
| `reachMm` | Horizontal distance from BB center to top-center of head tube |
| `headTubeAngleDeg` | Angle of steering axis above horizontal (degrees) |
| `seatTubeAngleDeg` | Effective seat-tube angle from BB center to horizontal top-tube intersection (degrees) |
| `seatTubeAngleActualDeg` | Physical angle of the seat tube above horizontal (degrees) |
| `bbDropMm` | Vertical distance from hub axle line down to BB center (positive below axles) |
| `bbHeightMm` | Manufacturer-published vertical height from ground to BB center; omit if unpublished (record reference tire in `notes` when stated) |
| `chainstayLengthMm` | Distance from BB center to rear axle center along the chainstay line |
| `chainstayRangeMm` | Minimum and maximum adjustable `chainstayLengthMm` range |
| `frontCenterMm` | Distance from BB center to front axle center |
| `headTubeLengthMm` | Head tube face-to-face length along the steering axis |
| `seatTubeLengthCtMm` | Seat tube length from BB center to top of seat tube (center-to-top) |
| `seatTubeLengthCcMm` | Seat tube length from BB center to top-tube centerline intersection (center-to-center) |
| `effectiveTopTubeMm` | Horizontal distance from top-center of head tube to seat-tube centerline |
| `wheelbaseMm` | Horizontal distance from front axle center to rear axle center |
| `standoverMm` | Manufacturer-published vertical height from ground to top tube (measurement point varies by brand). Omit if unpublished, and record any stated reference tire in `notes`. |
| `rearTravelMm` | Manufacturer-published vertical rear wheel travel (0 or omitted for hardtails/rigid) |
| `fork` | Reference fork metrics (`offsetMm`, `axleToCrownMm`, `travelMm`, `sagPercent`) used to publish the geometry chart |

## Machine-Readable Registries

Strings in `Interface.role`, `Mount`, and `Part.type` remain open in Layer 1 so future hardware needs no schema bump. The registries under `spec/v0.1/registries/` serve as the single source of truth for Layer 2 warnings and standard references:

* **[interfaces.json](../spec/v0.1/registries/interfaces.json):** Standards-backed `Interface.role` definitions with `canonicalSpecs`, `specPattern` (for `headset` SHIS codes), and verified standard references.
* **[mounts.json](../spec/v0.1/registries/mounts.json):** Physical `Mount.location` values (including `down_tube` and `down_tube_underside`) and `Mount.kind` values.
* **[part-types.json](../spec/v0.1/registries/part-types.json):** Flat `Part.type` nouns.
* **[bar-styles.json](../spec/v0.1/registries/bar-styles.json):** Canonical `barStyle` tokens (`flat-bar`, `drop-bar`, `alt-bar`).

`Frame.discipline`, `Frame.material`, and `tags` are unpoliced descriptive fields and produce zero Layer 2 warnings.

## Application Extensions

* **Opaque namespace:** App-specific metadata (such as prices, inventory status, UI colors, or internal IDs) belongs inside `extensions.<appName>`.
* **No spec validation inside `extensions`:** Spec validators never inspect keys inside `extensions`.

## Experimental Sections

* **`Build` document:** `kind: "build"` (including `setup` and `feel`) is experimental in `openbikespec/v0.1`.
* **`Frame.profile`:** `Frame.profile` is experimental in `openbikespec/v0.1` and can change before `v0.2`. Store manufacturer chart values in `Frame.geometry`.
* **Tube normal direction:** A tube chord unit tangent `u` defines a right-hand unit normal `n = (-u.y, u.x)` for `bendMm`.
* **Station ordering:** Every `TubeProfile.stations` array must list strictly increasing `t` values in `[0, 1]`.

## Validation Architecture

`OpenBikeSpec` separates portable format validation into two layers, plus strict curation checks for the official `Catalog` repository:

| Check | Scope | Enforced By | Effect |
| --- | --- | --- | --- |
| **Layer 1** | All documents in any language | JSON Schema Draft 2020-12 (`spec/v0.1/*.schema.json`) | Hard error for structure, types, URL schemes, `Interface.position`, and bounds |
| **Layer 2 (errors)** | All documents | `src/specRules.ts` (`runLayer2Validation`) | Hard error for calendar dates, `ISO 3166-1 alpha-2` codes, `weightSource` without weight, ranges, `seatTubeLengthCcMm <= seatTubeLengthCtMm`, `withFendersMm <= maxTireWidthMm`, `withFrontDerailleurMm` bounds and rear-only scope (`INVALID_FD_CLEARANCE`), `Frame.drivetrain` conflicts (`INVALID_FRAME_DRIVETRAIN`, `INVALID_DRIVETRAIN_RATIO`), `INVALID_WHEEL_BSD`, `Part` dimension consistency (`INVALID_HANDLEBAR_WIDTH`, `INVALID_TIRE_BSD`, `INVALID_CASSETTE_RANGE`, `INVALID_SEATPOST_DIMENSIONS`, `INVALID_BRAKE_DIMENSIONS`, `INVALID_DERAILLEUR_DIMENSIONS`), family inheritance rules (`FAMILY_DUPLICATE_VARIANT_ID`, `FAMILY_CONFLICTING_VARIANT_NOTE`, `FAMILY_CONFLICTING_VARIANT_SPECS`, `FAMILY_WEIGHT_SOURCE_WITHOUT_WEIGHT`), profile stations, unique bundle `partId`, and `build.frameId === frame.id` |
| **Layer 2 (warnings)** | All documents | `src/specRules.ts` + `spec/v0.1/registries/*.json` | Non-blocking warning for geometry/profile outliers, fork-owned properties on `Frame` (`FRAME_FORK_PROPERTY`), `Part.fork` on non-fork parts (`NON_FORK_PART_GEOMETRY`), non-fork dimension mismatch (`PART_DIMENSION_TYPE_MISMATCH`), unregistered `barStyle` (`UNKNOWN_BAR_STYLE`), unregistered `Interface.role`/`Mount`/`Part.type`, non-canonical `Interface.spec` tokens, duplicate interface entries (`DUPLICATE_INTERFACE`), invalid role positions (`INVALID_INTERFACE_POSITION`), missing or conflicting single-axle hub interface positions (`SINGLE_AXLE_HUB_POSITION`), unknown `Interface.params` keys (`UNKNOWN_INTERFACE_PARAM`), invalid `Interface.params` types or enum values (`NON_CANONICAL_INTERFACE_PARAM`), and duplicate cross-field build references (`DUPLICATE_BUILD_SUSPENSION_REF`, `DUPLICATE_BUILD_PART_REF`) |
| **Layer 3 (Informative)** | Multi-part builds and bundles | `src/compatibility.ts` | Conservative baseline verdict (`compatible`, `no_known_conflicts`, `mismatch`, `unknown`) plus unified wheel-envelope checks and non-fatal tolerance `warnings` (see [CONSUMING_CATALOG.md](CONSUMING_CATALOG.md)) |
| **Catalog Hygiene** | Official `catalog/` records only | `validateCatalogRecord` + `src/node/catalog.ts` | Hard error for any Layer 2 warning, invalid `openbikespec.org/` ID, brand-slug mismatch (`CATALOG_ID_NAMESPACE`), path/ID mismatch, `Frame` ID mismatch (`CATALOG_FRAME_ID_MISMATCH`), family consistency errors (`CATALOG_FAMILY_MODEL_MISMATCH`, `CATALOG_FAMILY_BRAND_TYPE_MISMATCH`), unknown keys outside `extensions` (derived from JSON Schema), missing required curation fields (including `Part.model`), ambiguous multi-option `freehub`/`spoke_holes`/`rotor_mount` (`CATALOG_AMBIGUOUS_PART_INTERFACE`), `part.quantity`, non-HTTPS `sourceUrl`, missing `asOf`, duplicate IDs, broken `bundle.items[].partId` refs, or invalid/mismatched `frame.stockForkId` and `frame.stockShockId` refs |

## Schemas, Conformance, and Fixtures

* [Common definitions](../spec/v0.1/common.schema.json)
* [Frame schema](../spec/v0.1/frame.schema.json), [Frame family schema](../spec/v0.1/frame-family.schema.json), [Part schema](../spec/v0.1/part.schema.json), [Part family schema](../spec/v0.1/part-family.schema.json), [Bundle schema](../spec/v0.1/bundle.schema.json), [Build schema](../spec/v0.1/build.schema.json)
* [Catalog index schema](../spec/v0.1/catalog-index.schema.json)
* [Slug conformance vectors](../spec/v0.1/conformance/slug-vectors.json), [Family expansion vectors](../spec/v0.1/conformance/family-expansion-vectors.json)
* Valid fixtures: `spec/v0.1/examples/valid/`
* Invalid fixtures and expected error codes: `spec/v0.1/examples/invalid/` (`expected.json`)
