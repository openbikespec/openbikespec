# Catalog Standards

These rules govern every record under `catalog/`. `npm run validate` and `npm run format-check` enforce checks before `npm run build-index` compiles `dist/catalog-v0.1.json`.

## Identifier and Path Rules

* **Use catalog namespace:** Start every `Frame`, `Part`, and `Bundle` ID with `openbikespec.org/` using ASCII `[a-z0-9-]` segments.
* **Match path to ID:** Place each file at the exact path derived from its `id`:
  * `openbikespec.org/part/<brand>/<slug>` -> `catalog/parts/<brand>/<slug>.part.json`
  * `openbikespec.org/bundle/<brand>/<slug>` -> `catalog/bundles/<brand>/<slug>.bundle.json`
  * `openbikespec.org/frame/<brand>/<model>/<rev-or-year>/<size>` -> `catalog/frames/<brand>/<model>/<rev-or-year>/<size>.frame.json`
* **Disambiguate variants:** Include key variant specs in `Part` IDs (for example, chainring teeth, cassette range, or crank arm length such as `-40t-170mm`).
* **Prefer revision over year:** `mintFrameModelId` uses `revision` before `modelYear` when both are set. Use the manufacturer revision token, or `gen1`, `gen2`, and so on when the manufacturer defines none.
* **Use slug helper:** Generate slugs with `src/id.ts` and romanize non-Latin names.
* **Keep IDs unique:** Every `id` must be unique across all `Frame`, `Part`, and `Bundle` files.

## Mandatory Hygiene Checks

`npm run validate` rejects a `Catalog` file when any check fails:

* **No unknown properties:** `validateCatalogRecord` derives a strict schema from `spec/v0.1/*.schema.json` and rejects any key outside `extensions`.
* **Required curation fields:** Provide `brand`, `model`, and `type` on catalog parts. Provide `brand`, `model`, and `sizeLabel` on catalog frames.
* **Single metadata home:** Place `sourceUrl` (`https://`) and `asOf` (`YYYY-MM-DD`) on the entity object only, not the root document.
* **No `quantity` on parts:** Omit `quantity` on catalog `.part.json` records; put counts on `BundleItem.quantity`.
* **Path matches ID:** File path must match `expectedCatalogRelPath(id, kind)`.
* **Frame ID matches helper:** `Frame.id` must equal `mintFrameId(frame)` (`CATALOG_FRAME_ID_MISMATCH`).
* **Zero warnings:** `openbikespec validate --catalog` fails on any Layer 2 warning in `catalog/` files or valid fixtures.
* **Valid bundle references:** Every `partId` inside `bundle.items` must match an existing `Part` ID in `catalog/parts/`.
* **Valid stock fork references:** `Frame.stockForkId`, when set, must match an existing `Part` ID with `type: "fork"`. Shared metrics in `Frame.geometry.fork` (`offsetMm`, `axleToCrownMm`, `travelMm`) must equal `Part.fork`. Frame interfaces must not conflict with stock fork interfaces.
* **Valid stock shock references:** `Frame.stockShockId`, when set, must match an existing `Part` ID with `type: "rear_shock"`. Frame interfaces must not conflict with stock shock interfaces.
* **Fit-distinct part variants:** Split purchase-time exclusive options (`freehub` on hubs and wheelsets, `spoke_holes`, `rotor_mount`) into separate `.part.json` records grouped by `Part.model`. Keep physically multi-compatible single hardware (such as `BSA-68`/`BSA-73` bottom brackets, `HG-11`/`HG-L2` cassettes, or `UDH`/`standard` frames) on one record.

## Formatting

* **Canonical JSON:** Format every file under `catalog/` with 2-space indentation and a trailing newline (`npm run format-check`).

## Weights

* **Single weight slot:** Keep one `weightGrams` value per record.
* **Mark source honestly:** Set `weightSource` to `"claimed"` for manufacturer-published weights. Public catalog records accept official manufacturer sources only (reserve `"measured"` for local `Build` documents).
* **Record unknown as null:** Set `weightGrams` to `null` and omit `weightSource` when no weight exists.
* **Describe conditions:** Record weight conditions in `notes` (for example, `114 links`, `without battery`, or `BSA 68mm with spacers`).

## Provenance

* **Record manufacture origin:** Put country of manufacture or assembly in `originCountries` using assigned uppercase `ISO 3166-1 alpha-2` codes (use `GB`, not `UK`).
* **Do not substitute HQ:** Never record brand headquarters unless manufacture occurs in that country.
* **Leave unverified empty:** Set `originCountries` to `[]` when the primary source omits origin.

## Individual Components, Stock Forks, and Bundles

* **Store hardware once:** Record each physical component as one `.part.json` file with a `type` from [part-types.json](../spec/v0.1/registries/part-types.json).
* **Separate OEM stock forks:** Store front axle, front brake mount, front clearance, steerer, and fork mounts on a `type: "fork"` `Part`. Reference the fork from `Frame.stockForkId`. Reuse the frameset `sourceUrl` when no standalone fork page exists. Omit `stockForkId` for bare frames or unpublished forks.
* **Compose groupsets as bundles:** Group drivetrain or wheel sets in `.bundle.json` files using `partId` references and descriptive `tags`.
* **Prevent duplicates:** Each `partId` must appear at most once in `bundle.items`. Use `quantity` for multiples.
* **Flag frame-dependent items:** Set `optional: true` on shell-dependent bottom brackets, adapters, or rotors.

## Canonical Interface Tokens

The registry in [interfaces.json](../spec/v0.1/registries/interfaces.json) defines canonical roles, `canonicalSpecs`, `specPattern` rules, and verified standard references. Layer 2 emits `NON_CANONICAL_INTERFACE_SPEC` for any spelling outside the registry tokens (for example, `flat-mount` instead of `flat_mount`).

* **Split headset cups:** Record upper and lower headset specs separately with `position: "upper"` and `position: "lower"`.
* **Encode steerer attachment:** Use `28.6_threadless` or `22.2_quill` instead of bare fractional sizes.
* **List all compatible shells:** Emit one `Interface` entry per compatible shell (for example, both `BSA-68` and `BSA-73` on a wide-shell bottom bracket).
* **Position mechanical shifters:** Set `position` to `"front"` on mechanical front derailleurs and left shifters, and `"rear"` on mechanical rear derailleurs and right shifters. Omit `position` on programmable wireless controllers such as AXS.
* **Bespoke specs:** Use optional `standardUrl` (`https://`) only for unregistered manufacturer standards.

## Catalog Curation Scope

* **Avoid combinatorial explosion:** Add canonical reference variants first so `dist/catalog-v0.1.json` stays lean.
* **Pick reference variants:** Use `170mm` crank arms, `180mm` and `200mm`/`203mm` MTB rotors, and `160mm` road and gravel rotors. Use primary fork offsets (`44mm` for 29", `37mm` for 27.5"). Add one flagship compound and one or two benchmark widths per tire model. Add extra sizes, chainrings, offsets, or casings on demand.
* **Prefer structured primary sources:** Extract full lineups from official manufacturer PDFs and tables instead of fetching many SKU pages. Use sources such as SRAM Front Suspension Specifications PDFs and `productinfo.shimano.com` tables. Respect rate limits and site access controls.
* **Batch by hardware family:** Land one component family per semantic commit. Core families include:
  * Shimano MTB 12-speed
  * Shimano Gravel and Road (GRX 2x and Di2, 105, Ultegra)
  * SRAM MTB and Gravel (Eagle 70/90, GX/X0 Transmission, Apex/Rival/Force XPLR 12/13-speed, brakes, rotors)
  * MTB and gravel suspension (RockShox, Fox)
  * Gravel wheels and flared drop bars
  * Benchmark MTB, gravel, and road tires

## Spec Robustness Feedback Loop

* **Run catalog-backed consumer tests:** Extend `src/__tests__/catalog-consumer.test.ts` with real valid and invalid builds for each new family.
* **Audit prose leakage:** Inspect `specs` and `notes` on every new record. Flag any mechanical fit rule, compatibility constraint, or common picker filter without a structured field.
* **Track active evidence:** Encode engine blind spots in `src/__tests__/catalog-consumer.test.ts` and list open catalog or spec gaps under Active Catalog Evidence in [GOVERNANCE.md](GOVERNANCE.md). Delete entries once resolved; keep data commits separate from schema changes.

## LLM Extraction Prompt

Coding agents can read the referenced repository files directly; web-chat users can paste this file and `spec/v0.1/registries/*.json` alongside the official manufacturer source.

```text
Extract factual bicycle hardware specs from the provided official manufacturer page or PDF into OpenBikeSpec (`openbikespec/v0.1`) catalog JSON.

Follow these rules:
- Use only the provided official manufacturer source; never invent values or use aggregators (99spokes.com, bikeinsights.com, geometrygeeks.bike, bicyclebluebook.com).
- Omit marketing prose, prices, and catalog `part.quantity`. Leave unpublished weights as `null` (omit `weightSource`) and unverified origins as `[]`.
- Omit `sku` unless the official source confirms the exact SKU for that specific size or variant (never copy default-variant e-commerce JSON-LD SKUs).
- Apply every rule in `docs/CATALOG_STANDARDS.md` (IDs, paths, bare frame vs. fork part, entity-only `sourceUrl`/`asOf`, formatting).
- Follow measurement definitions in `docs/OPENBIKESPEC.md` (Frame Geometry Measurement Glossary), including `seatTubeLengthCtMm` vs. `seatTubeLengthCcMm` and omitting unpublished `standoverMm` or `bbHeightMm`.
- Use canonical tokens from `spec/v0.1/registries/interfaces.json`, `mounts.json`, and `part-types.json`.
- Output each JSON file with its exact `catalog/...` target path and verify with `npm run check` (`openbikespec validate --catalog` reports exact expected IDs, paths, and warnings).
```
