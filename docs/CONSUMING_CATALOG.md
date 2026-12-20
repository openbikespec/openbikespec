# Consuming the Catalog

`npm run build-index` compiles all validated files under `catalog/` into a single static JSON index at `dist/catalog-v0.1.json`, validated against [catalog-index.schema.json](../spec/v0.1/catalog-index.schema.json).

## Index Shape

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
* **`parts`:** Full `OpenBikeSpecPartDoc` records sorted deterministically by ID. Every catalog part sets `model` so apps can group fit-distinct variants by `(brand, model)`. Read structured dimensions from `part.fork`, `part.stem`, `part.handlebar`, `part.tire`, `part.crankset`, `part.cassette`, `part.seatpost`, and `part.rotor`.
* **`bundles`:** Full `OpenBikeSpecBundleDoc` records sorted deterministically by ID.

## Expanding Bundles

A `Bundle` does not duplicate part attributes. Consumers expand `Bundle` records against a lookup map keyed by `part.id`:

1. Skip items where `optional` is `true` if the user excludes optional hardware.
2. Look up each `item.partId` in the `parts` map.
3. Use `item.quantity ?? 1` for the part count.
4. Evaluate compatibility and total weight across the expanded `Part` list.

Report unweighed counts when any expanded `Part` has `weightGrams: null`. Do not treat `null` as `0`.

## Matching Interfaces and Bundles

Import `matchInterfaces`, `resolveBikeInterfaces`, `evaluateBundleCompatibility`, and `evaluateBuildCompatibility` from the `openbikespec` package (`src/compatibility.ts`):

* **`resolveBikeInterfaces(frame, fork)`:** Merges bare-frame interfaces with the active fork's interfaces to check mounted components (such as front calipers or stems). Never check a replacement fork against `resolveBikeInterfaces(frame, stockFork)`, because the stock fork interfaces reject a compatible swap. Evaluate a replacement fork against `frame.interfaces` alone, or pass `{ frame, stockFork }` to `evaluateBundleCompatibility`.
* **`matchInterfaces(a, b)`:** Matches entries by `role` using exact canonical token intersection. Explicit positions compare only against the same position (plus unpositioned entries). An unpositioned entry matches when any position on the other side overlaps and mismatches only when none overlap. Multi-value entries (such as a bottom bracket supporting `BSA-68` and `BSA-73`) match when any token overlaps. Matching enforces compatible `params` on `handlebar_clamp` (`clampWidthMm <= maxClampWidthMm`), `seatpost` (`minInsertionMm <= maxInsertionMm`, `dropperRouting`), and `axle` (`threadPitchMm`). When one side declares `crown_race` and the other declares lower `headset` `SHIS` codes, matching derives accepted crown-race diameters from the `SHIS` suffix.
* **`evaluateBundleCompatibility(parts, target)` / `evaluateBuildCompatibility(parts, target)`:** Pass `{ frame, stockFork, stockShock }` so any `type: "fork"` part in `parts` is checked against `frame.interfaces` alone and supersedes `stockFork` for all other parts. Explicit part-to-part mating rules check drivetrain, brake actuation, cockpit, and wheel pairings. Cross-role checks validate rotor diameters, tire clearances, and seatpost insertion and routing:
  * `mismatch` when any overlapping interface, mating pair, or dimensional limit conflicts.
  * `compatible` when every part has at least one matching check and zero mismatches.
  * `no_known_conflicts` when at least one part matches, zero conflict, and other parts lack overlapping checks.
  * `unknown` when zero checks apply.
  * `warnings` reports non-fatal limits: `ROTOR_POSITION_LIMIT` and `SEATPOST_FULL_INSERTION`.

Use [interfaces.json](../spec/v0.1/registries/interfaces.json) to display standard names and links.

## Offline-First Consumption

Consumers can bundle a snapshot of `dist/catalog-v0.1.json` and optionally overlay a newer remote index checked via `contentHash` and `indexVersion`. Fall back to the local snapshot when fetch fails or fails schema validation.

## Runtime Notes

Core library modules under `src/` (outside `src/node/` and `src/cli/`) use zero Node APIs. Strict-CSP environments (such as Chrome MV3 extensions) require Ajv standalone compilation instead of runtime schema compilation.
