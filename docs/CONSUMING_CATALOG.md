# Consuming the Catalog

`npm run build-index` compiles standalone and family source files under `catalog/` into one flat `dist/catalog-v0.1.json` ([catalog-index.schema.json](../spec/v0.1/catalog-index.schema.json)). Every published record is a concrete `Frame`, `Part`, or `Bundle`, so downstream consumers need zero family-expansion logic.

`FrameFamily` (`.frame-family.json`) and `PartFamily` (`.part-family.json`) remain source authoring formats under `catalog/`.

## Index Shape (`catalog-v0.1.json`)

```json
{
  "specVersion": "openbikespec/v0.1",
  "indexVersion": 1,
  "source": "openbikespec.org",
  "generatedAt": "2026-12-19",
  "contentHash": "<64-char sha256 hex>",
  "frames": [],
  "parts": [],
  "bundles": []
}
```

* **`indexVersion`:** Integer index format version (`1`).
* **`generatedAt`:** Maximum entity `asOf` date across all included records (`YYYY-MM-DD`).
* **`contentHash`:** SHA-256 digest of compact JSON over `{ frames, parts, bundles }` with all object keys recursively sorted in ASCII order (`canonicalJsonStringify`).
* **`frames`:** Full single-size bare `OpenBikeSpecFrameDoc` records sorted deterministically by ID. Resolve `frame.stockForkId` and `frame.stockShockId` in the `parts` map to inspect OEM stock suspension specs. Apps can group frames by `(brand, model, revision/modelYear)` without losing per-size clearances, weights, or SKUs.
* **`parts`:** Full `OpenBikeSpecPartDoc` records sorted deterministically by ID. Every catalog part sets `model` so apps can group fit-distinct variants by `(brand, model)`. Read structured fields from `part.fork`, `part.stem`, `part.handlebar`, `part.tire`, `part.crankset`, `part.cassette`, `part.seatpost`, `part.rotor`, `part.brake`, `part.rearDerailleur`, `part.frontDerailleur`, and `part.maxSystemWeightKg`.
* **`bundles`:** Full `OpenBikeSpecBundleDoc` records sorted deterministically by ID.

Use the zero-dependency SDK helpers to query the index or expand source family files without pulling in `ajv`:

* **`openbikespec/catalog`:** Exports `createCatalogLookup` (`getFrame`, `getPart`, `getBundle`, `resolveStockFork`, `resolveStockShock`, `expandBundle`).
* **`openbikespec/family`:** Exports authoring expansion helpers `expandFrameFamily`, `expandPartFamily`, and `mergeInterfacesByRole`.
* **`openbikespec/compatibility`:** Exports `matchInterfaces`, `resolveBikeInterfaces`, `evaluateBundleCompatibility`, and `evaluateBuildCompatibility`.
* **Index validation:** Import `validateCatalogIndex` from `openbikespec`.
* **Static browser modules:** `npm run build-site` copies `dist/src/compatibility.js`, `dist/src/family.js`, and `dist/src/catalogIndex.js` to `_site/v0.1/`.

## Expanding Bundles

A `Bundle` does not duplicate part attributes. Consumers expand `Bundle` records against a lookup map keyed by `part.id`:

1. Skip items where `optional` is `true` if the user excludes optional hardware.
2. Look up each `item.partId` in the `parts` map.
3. Use `item.quantity ?? 1` for the part count.
4. Evaluate compatibility and total weight across the expanded `Part` list.

Report unweighed counts when any expanded `Part` has `weightGrams: null`. Do not treat `null` as `0`.

## Matching Interfaces and Bundles (Layer 3 — Informative Reference Engine)

`src/compatibility.ts` implements the informative Layer 3 baseline engine. Import `matchInterfaces`, `resolveBikeInterfaces`, `evaluateBundleCompatibility`, and `evaluateBuildCompatibility` from `openbikespec/compatibility` (zero dependencies) or `openbikespec`. Consumer apps can override or extend Layer 3 rules in the Application Layer using raw `Part` and `Frame` fields.

* **`resolveBikeInterfaces(frame, fork)`:** Merges bare-frame interfaces with the active fork interfaces to check mounted parts. Never check a replacement fork against `resolveBikeInterfaces(frame, stockFork)` because stock fork interfaces reject a compatible swap. Check a replacement fork against `frame.interfaces` alone, or pass `{ frame, stockFork }` to `evaluateBundleCompatibility`.
* **`matchInterfaces(a, b)`:** Matches entries by `role` using exact canonical token intersection. Explicit positions compare only against the same position plus unpositioned entries. An unpositioned entry matches when any position overlaps and mismatches when none overlap. Multi-value entries match when any token overlaps. Matching checks compatible `params` for `handlebar_clamp` (`clampWidthMm <= maxClampWidthMm`), `axle` (`threadPitchMm`), `crank_spindle` (`spindleWidth`), `crown_race` (`angleDeg`), and `wheel_bsd` (`hookless`, `internalWidthMm`, `minTireWidthMm`, `maxTireWidthMm`). When one side declares `crown_race` and the other declares lower `headset` `SHIS` codes, matching derives crown-race diameters from the `SHIS` suffix.
* **`evaluateBundleCompatibility(parts, target)` / `evaluateBuildCompatibility(parts, target)`:** Pass `{ frame, stockFork, stockShock }` so a `type: "fork"` part checks against `frame.interfaces` alone and supersedes `stockFork` for other parts. Explicit part-to-part mating rules check drivetrain (including `cassette_indexing`), brake actuation, cockpit (`control_clamp`), `front_derailleur_mount`, wheel pairings, and frameless headset-to-fork `crown_race` and upper `SHIS` threadless `steerer` checks. Against a frame, every declared headset position (`upper` and `lower`) must match before marking the headset checked; frames with only one declared cup keep two-cup headsets unverified (`unknown` or `no_known_conflicts`). Upper `SHIS` threadless steerer OD also checks against fork `steerer` (skipping `-24tpi` threaded codes and quill steerers). Unified wheel-envelope checks evaluate `wheelset`, `rim`, and `tire` against `Frame.clearances` and `Fork.clearances` (hard `mismatch` for oversized `bsdMm`, `withFrontDerailleurMm` rear limit when a `front_derailleur` is present, and warning for smaller unlisted `bsdMm`). Structured checks validate `Frame.drivetrain` (`frontDerailleurCompatible: false`, `maxChainring1xTeeth`, `maxChainring2xTeeth`, `chainlineRangeMm`, `mechanicalShiftingCompatible`), `Frame.forkTravelRangeMm`, `Frame.maxForkAxleToCrownMm`, rotor diameters and thickness, derailleur `supportedSpeeds` (with N-way intersection against `cassette.speeds` and `shifter.rearSpeeds`), `RearDerailleurDimensions.maxFrontChainrings`, and capacity, front derailleur pairing, bottom bracket shell widths (including `BBright-79` and `T47A-79`), seatpost insertion and routing, and declarative OEM freehub spacers (`XDR` to `XD`, `HG-11` to `HG`):
  * `mismatch`: At least one overlapping interface, mating pair, or dimensional limit conflicts.
  * `compatible`: Every part matched at least one check with no hard conflicts; warnings may still apply.
  * `no_known_conflicts`: No hard conflicts, but at least one part had no published interface to check.
  * `unknown`: Not enough published interface data to evaluate the build.
  * `warnings` reports non-fatal limits and tolerances: `CRANK_SPINDLE_SPACER_REQUIRED`, `DRIVETRAIN_MIN_LOW_COG`, `DROPPER_EXTERNAL_ON_INTERNAL`, `FORK_TRAVEL_BELOW_MIN`, `FRAME_CHAINLINE_RANGE`, `FRAME_MIN_SEATPOST_INSERTION`, `FREEHUB_SPACER_REQUIRED`, `FRONT_DERAILLEUR_CHAINLINE`, `HOOKLESS_COMPATIBILITY_UNVERIFIED`, `MIXED_WHEEL_TIRE_COVERAGE`, `ROTOR_POSITION_LIMIT`, `ROTOR_THICKNESS_RECOMMENDATION`, `SEATPOST_FULL_INSERTION`, `TIRE_POSITION_CLEARANCE`, `TIRE_RIM_WIDTH_RECOMMENDATION`, `UNCHECKED_FRONT_WITHOUT_FORK`, and `UNDECLARED_WHEEL_SIZE`.

Use [interfaces.json](../spec/v0.1/registries/interfaces.json) to display standard names and links.

## CLI Compatibility Check

Run the deterministic Layer 3 checker from the CLI:

```sh
openbikespec compat --frame <id|file> [--index <file>] [--json] <part|bundle...>
```

`openbikespec compat` loads `dist/catalog-v0.1.json` (or `--index <file>`), expands bundle IDs, resolves `Frame.stockForkId` and `Frame.stockShockId`, validates standalone JSON files, and exits with code `1` on `mismatch`. Pass a concrete variant ID (not a bare `.frame-family.json` or `.part-family.json` file). `openbikespec compat` does not yet ingest `.bikespec` build files directly.

## Offline-First Consumption

Consumers can bundle a snapshot of `dist/catalog-v0.1.json` (with `openbikespec/catalog`). Overlay a newer remote index checked via `contentHash` and `indexVersion`. Validate overlays with `validateCatalogIndex`. Fall back to the local snapshot when fetch or validation fails.

## Runtime Notes

Core library modules under `src/` (outside `src/node/` and `src/cli/`) use zero Node APIs. Strict-CSP environments (such as Chrome MV3 extensions) require Ajv standalone compilation instead of runtime schema compilation.
