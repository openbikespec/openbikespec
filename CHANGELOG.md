# Changelog

All notable changes to the `openbikespec` package are documented in this file.

This package follows Semantic Versioning while pre-1.0. The JSON wire format `specVersion` remains `"openbikespec/v0.1"`.

## [0.7.0] - 2026-12-31

### Breaking (Pre-1.0)

* **Derailleur `supportedSpeeds` replaces `speeds`:** Replaced scalar `speeds` on `FrontDerailleurDimensions` and `RearDerailleurDimensions` with `supportedSpeeds: integer[]` (`minItems: 1`, `uniqueItems: true`) so multi-speed derailleurs (e.g., `RD-U6000` `[10, 11]`, `RD-G7005M` `[9, 10]`) avoid union-type ambiguity, while physical counts stay scalar (`cassette.speeds`, now required on catalog cassettes via `CATALOG_MISSING_CASSETTE_SPEEDS`, and new `shifter.rearSpeeds`).
* **Family-only `cassette_indexing` role and registry `actuationBySpec`:** Added required `cassette_indexing` on catalog cassettes and rear derailleurs (`hg`, `shimano_hg_plus`, `shimano_linkglide`, `sram_eagle`, `sram_flattop`, `sram_t_type`), renamed `shimano_linkglide_11_mech` to `shimano_linkglide_mech`, and added `actuationBySpec` metadata on `shift_actuation` in `spec/v0.1/registries/interfaces.json` (exported via `getShiftActuationType`).
* **Brand-isolated hydraulic DOT brake actuation:** Replaced shared `hydraulic_dot` with `hydraulic_dot_sram`, `hydraulic_dot_hope`, and `hydraulic_dot_hayes` to prevent cross-brand lever/caliper false compatibles; conversion calipers declare the target lever system token.
* **`BuildPart.quantity` moved off `Part`:** Removed `quantity` from `Part`/`PartVariant` (and retired `CATALOG_PART_QUANTITY_FORBIDDEN`) into an inlined `$defs/BuildPart` for experimental `Build.parts[]`.
* **Normalized `seatpost` and `rear_shock` interface params:** Removed redundant `seatpost.params.diameterMm`, `rear_shock.params.eyeToEyeMm`, and `rear_shock.params.strokeMm`; standardized `rear_shock` `upperHardwareMm` (body end) and `lowerHardwareMm` (shaft end) to bolt-first `^([68]|10)x\d{2}(\.\d{1,2})?$`; enforced frame-only `seatpost` params (`PART_SEATPOST_INTERFACE_PARAM`) and frame `minInsertionMm` checks (`FRAME_MIN_SEATPOST_INSERTION`).
* **Position-aware `mergeInterfacesByRole` and strict crank-spindle matching:** Family interface merges now key on `(role, position)`; Layer 3 replaces silent cross-width crank-spindle tolerance with `CRANK_SPINDLE_SPACER_REQUIRED` warnings on compatible DUB shells and hard mismatches elsewhere (including Hollowtech II 24 mm road vs. MTB).

| Surface | Removed / Previous | Replacement / New Behavior |
|---|---|---|
| `brake_actuation` token | `hydraulic_dot` | `hydraulic_dot_sram`, `hydraulic_dot_hope`, or `hydraulic_dot_hayes` |
| `shift_actuation` token | `shimano_linkglide_11_mech` | `shimano_linkglide_mech` |
| Derailleur speed rating | `rearDerailleur.speeds`, `frontDerailleur.speeds` | `supportedSpeeds: integer[]` (`cassette.speeds` required on catalog cassettes) |
| Cassette/RD pitch family | Inferred via `chain_profile` | Required `cassette_indexing` (`hg`, `shimano_hg_plus`, `shimano_linkglide`, `sram_eagle`, `sram_flattop`, `sram_t_type`) |
| `Part.quantity` | `Part.quantity` / `PartVariant.quantity` | `BuildPart.quantity` (`Build.parts[]`) and `BundleItem.quantity` |
| `seatpost` params | `params.diameterMm`; params on `Part` | Diameter from `spec` only; `minInsertionMm`/`maxInsertionMm` frame-side only |
| `rear_shock` params | `eyeToEyeMm`, `strokeMm`, width-first `"36x8"` | Size from `spec` only; bolt-first `"8x36"` (`upperHardwareMm` = body, `lowerHardwareMm` = shaft) |
| Layer 3 crank spindle | Silent cross-width acceptance | `CRANK_SPINDLE_SPACER_REQUIRED` warning on DUB compatible shells; hard `mismatch` otherwise |

### Added

* **Drivetrain tokens and shift metadata:** Added `shimano_road_1_4_mech`, `shimano_road_toggle_front_mech`, `shimano_cues_flat_mech`, and `sram_t_type_mech` to `shift_actuation`, `ShifterDimensions.rearSpeeds`, and N-way Layer 3 drivetrain speed intersection across `{FD, RD, Cassette, RearShifter}`.
* **Signed handlebar reach:** Allowed signed `HandlebarDimensions.reachMm` and `CockpitSetup.barReachMm` (`+X` forward, `-X` rearward) and backfilled `sklar/pbj-handlebar` to `-112`.
* **Catalog expansion (265 frames in 49 families, 630 parts across 125 families, 27 bundles):** Added Shimano CUES 10s/11s and 2x, Shimano GRX 2x10, Shimano 105 2x11, Cannondale CAAD13 Disc fork family, Surly Preamble frameset and fork, Santa Cruz Chameleon 8, Yeti SB120 (MY27), and ODI Elite Pro v2.1 grips, plus `shifter.rearSpeeds` backfill across 14 mechanical rear shifters.

### Fixed

* **Headset and single-axle hub Layer 2/3 gaps:** Closed partial-cup headset, frameless fork, and upper-steerer compatibility gaps in `src/compatibility.ts`, set `position` (`front`/`rear`) on single-axle hub interfaces, and added `SINGLE_AXLE_HUB_POSITION` validation warnings.

## [0.6.0] - 2026-12-31

### Breaking (Pre-1.0)

* **Flat-only published catalog index (`dist/catalog-v0.1.json`):** Removed `dist/catalog-families-v0.1.json`, `spec/v0.1/catalog-families-index.schema.json`, `CatalogFamiliesIndex`, `validateCatalogFamiliesIndex`, `isCatalogFamiliesIndex`, `expandCatalogIndex`, and `CatalogLookup` family-index accessors (`frameFamilies`, `partFamilies`, `getFrameFamilyForId`, `getPartFamilyForId`); `buildCatalogIndex()` and `writeCatalogIndex()` now emit `dist/catalog-v0.1.json` only. `FrameFamily`, `PartFamily`, and `openbikespec/family` remain first-class source authoring formats compiled into flat concrete records.

### Added

* **Specialized Allez (2025) frame family:** Added 7-size endurance road aluminum frameset (`44`–`61`) with compatibility tests covering BSA-68 threading, non-UDH dropouts, rear rack/fender clearances, and honest headset/fork omissions.

### Changed

* **Fit-distinct completeness and uniform `>=2` part families:** Replaced reference-variant curation caps in `docs/CATALOG_STANDARDS.md` and `AGENTS.md` with OEM-published fit-distinct completeness (excluding cosmetic finishes and unverified Cartesian extrapolations), and losslessly migrated all 91 remaining multi-variant standalone part groups (195 `.part.json` files) to `.part-family.json` (`250` frames in `46` families, `584` parts across `115` families and `268` singletons, `27` bundles).
* **Unified flat-index site and CLI:** Simplified `site/catalog.html` (with natural ascending frame-size sorting), `site/swapper.html`, `site/quickstart.html`, `site/index.html`, `site/llms.txt`, and `openbikespec compat` to consume flat `catalog-v0.1.json` directly.

## [0.5.1] - 2026-12-31

### Added

* **`.bikespec` build format and `Build.items`:** Added `.bikespec` plain-JSON build files (`Build.items` part-ID references alongside inline `Build.parts`, `quantity` support, and Layer 2/3 validation) with export, import, and URL sharing in `site/swapper.html`.
* **`crown_race.params.angleDeg` and Layer 3 mismatch check:** Added optional inner crown-race bevel angle (`angleDeg`, e.g., `36` or `45` deg) to `spec/v0.1/registries/interfaces.json` with hard `mismatch` enforcement in `src/compatibility.ts` when both headset and integrated-race fork declare conflicting angles, backfilled across 4 headsets (9 variants) and 9 integrated-race forks.
* **Interactive Catalog Browser (`site/catalog.html`):** Browse frames, parts, and bundles from `catalog-families-v0.1.json` with size-geometry matrices, frame-fit filtering via `compatibility.js`, concrete/family JSON inspection, and cross-links to the Playground and Glossary.
* **Pre-1.0 status notice and site metadata:** Added evolving pre-1.0 notice (`site/index.html`) plus `sitemap.xml`, `robots.txt`, `llms.txt`, and canonical metadata across hosted pages.
* **Catalog expansion (243 frames in 45 families, 584 parts including 24 families, 27 bundles):** Added Lauf Seigla (with Grit 3rd Gen and JAF 2nd Gen forks), Ritchey Outback 2025, Sklar PBJ, Wilde Supertramp gen2, and Trek Marlin Gen 3 framesets, plus headsets (Chris King InSet 7, Wolf Tooth Performance ZS, Cane Creek 40 EC34), rims (DT Swiss R 470 & XM 481, WTB KOM Tough i30, Velocity Cliffhanger), brake levers (Shimano BL-MT200 & BL-M7100, Paul Love Lever), saddles (WTB Volt, Fizik Tempo Argo R5, Ergon SM Pro Men), grips (ESI Chunky, Ergon GA3, Wolf Tooth Fat Paw), and Rene Herse Fleecer Ridge TC 700x55.

### Changed

* **Documentation and site sync:** Updated `site/quickstart.html`, `site/glossary.html`, `site/swapper.html`, `site/index.html`, `README.md`, `CONTRIBUTING.md`, `.agents/skills/catalog-import/SKILL.md`, and `docs/` to align with v0.5.0–v0.5.1 family documents, `.bikespec` builds, dual indexes, zero-dependency SDK subpaths, compatibility warning codes, and canonical brand-slug rules.

### Fixed

* **Mobile site layout:** Fixed mobile-viewport overflow, top navigation wrapping, and control alignment across `site/`.
* **Lauf Seigla headset bevel mismatch in tests:** Updated Lauf Seigla build tests to pair Lauf's 45-deg integrated carbon forks with the matching 45-deg Chris King DropSet 2 instead of the 36-deg Cane Creek 40 IS42/IS52.

## [0.5.0] - 2026-12-30

### Breaking (Pre-1.0)

* **Canonical brand-slug enforcement (`CATALOG_ID_NAMESPACE`):** `Part`, `PartFamily`, and `Bundle` IDs with a `brand` must now use `slugify(brand)` as their namespace segment; `slugify()` strips ASCII and curly apostrophes (`Stan's` -> `stans`); renamed 5 shortened brand directories and IDs (`brooks` -> `brooks-england`, `oneup` -> `oneup-components`, `pnw` -> `pnw-components`, `redshift` -> `redshift-sports`, `wolf-tooth` -> `wolf-tooth-components`).

### Added

* **Family document schemas and conformance vectors:** Added `frame_family` (`spec/v0.1/frame-family.schema.json`) and `part_family` (`spec/v0.1/part-family.schema.json`) with deterministic 1-tier `base` + `variants[]` expansion and language-agnostic conformance vectors (`spec/v0.1/conformance/family-expansion-vectors.json`).
* **Dual compiled indexes and zero-dep SDK subpaths:** `openbikespec build-index` now emits both flat `dist/catalog-v0.1.json` and compact `dist/catalog-families-v0.1.json`, alongside Ajv-free `openbikespec/family` and `openbikespec/catalog` ESM exports (`expandFrameFamily`, `expandPartFamily`, `expandCatalogIndex`, `createCatalogLookup`).
* **Catalog expansion and lossless family migrations (214 frames in 40 families, 518 parts including 15 families, 27 bundles):** Added Fairlight Secan 3.0 frameset, Cempa 3.0 fork, and SON 28 32H front dynamo hub variants; migrated all 40 multi-size frames and 15 high-count part groups to family documents (shrinking the compact catalog index by 26.6% vs. the flat index).

### Changed

* **Hosted demo site:** Updated `site/swapper.html` to load `catalog-families-v0.1.json` via the zero-dep `catalogIndex` SDK and moved Quickstart ahead of Demo Playground in site navigation.

## [0.4.0] - 2026-12-29

### Added

* **Frame fork, chainline, shifting, and 1x derailleur fields:** Added `Frame.forkTravelRangeMm`, `Frame.maxForkAxleToCrownMm`, `Frame.drivetrain.chainlineRangeMm`, `Frame.drivetrain.mechanicalShiftingCompatible`, and `RearDerailleurDimensions.maxFrontChainrings` with Layer 2 range/outlier rules and Layer 3 enforcement (`fork::travel_range`, `fork::max_axle_to_crown`, `drivetrain::mechanical_shifting`, `drivetrain::rd_front_chainrings`, `FORK_TRAVEL_BELOW_MIN`, and `FRAME_CHAINLINE_RANGE`).
* **New registry tokens:** Added `hydraulic_mineral_magura`, `hydraulic_mineral_trp`, `shimano_linkglide_11_mech`, and `standard_11` to `spec/v0.1/registries/interfaces.json`.
* **Seatpost axial-sum audit:** `openbikespec audit` now flags dropper and rigid seatposts where `fullInsertionMm + stackHeightMm` deviates from `lengthMm` by more than `5 mm`.
* **Catalog expansion (204 frames, 514 parts, 27 bundles):** Added 28 new road, gravel, bikepacking, and MTB frame families, 26 new component brands, and 11 drivetrain bundles (including Shimano CUES 1x11 LINKGLIDE, Ultegra Di2, XTR, GRX 1x12, SRAM Eagle 70/X0 Transmission, Rival/Force AXS, microSHIFT Sword, Magura MT5/MT7 Pro, and TRP DH-R EVO), plus structured backfills across 129 frames and 26 rear derailleurs.

### Fixed

* **Brake, drivetrain, and headset fit checks:** Standalone brake-and-rotor checks now report valid pairings instead of `"unknown"`, front derailleur speed mismatches and rear derailleur `minLowCogTeeth` warnings are enforced, and frames without published `SHIS` no longer false-match headsets from a stock fork alone.
* **Mixed-wheel, rim–tire, and dropper warnings:** Staggered-width and mixed-wheel builds preserve per-position diagnostics with `MIXED_WHEEL_TIRE_COVERAGE` and `HOOKLESS_COMPATIBILITY_UNVERIFIED`, and external-routed droppers on internal frames emit `DROPPER_EXTERNAL_ON_INTERNAL` warnings instead of hard mismatches.

## [0.3.1] - 2026-12-20

### Added

* **`34.9` canonical seatpost token:** Added `"34.9"` to `seatpost.canonicalSpecs` and `exampleSpecs` in `spec/v0.1/registries/interfaces.json` with validator test coverage.
* **Catalog expansion (40 frames, 232 parts, 16 bundles):** Added Trek Checkpoint SL Gen 3, Canyon Grizl CF R126, Ibis Ripley V5, Neuhaus Metalworks Hummingbird Core, supporting forks, PF41-86.5 bottom brackets, Cane Creek 40 ZS44/ZS56 headset, PNW 34.9 mm droppers, DT Swiss 27.5"/650b wheelsets, Maxxis/Panaracer/Continental/Rene Herse tires, 6 RockShox fork variants, and `FC-RIV-1W-D1` chainline backfill.

## [0.3.0] - 2026-12-20

### Added

* **FD rear clearance and frame drivetrain limits:** `Clearance.withFrontDerailleurMm` and `Frame.drivetrain` (`frontDerailleurCompatible`, `maxChainring1xTeeth`, `maxChainring2xTeeth`) let Layer 2 and Layer 3 catch 2x tire rub, 1x-only FD conflicts, and oversized chainrings without relying on notes.
* **New registry tokens:** Added `BBright-79`, `T47A-79` (with road/road_wide shell-width sets), and `shimano_di2_12`.
* **Strict Layer 2 interface checks:** Enforces `positions`, `optionalParams`, `paramTypes`, and uniqueness directly from `interfaces.json` (`INVALID_INTERFACE_POSITION`, `UNKNOWN_INTERFACE_PARAM`, `NON_CANONICAL_INTERFACE_PARAM`, `DUPLICATE_INTERFACE`).
* **Deterministic catalog gates:** `validate --catalog` now requires core mating interface roles per `Part.type`, internal bundle compatibility, valid `supersedes` targets, and cross-model `(brand, sku)` uniqueness while leaving unpublished secondary dimensions non-blocking.
* **`openbikespec audit` CLI:** Zero-regex diagnostic report covering missing secondary dimensions, field coverage, sibling-family drift, geometry trig sanity, and zero-interface parts.
* **First-Principles Schema Gate & `catalog-import` skill:** Codifies multi-brand anti-overfitting gates in `AGENTS.md` and a clean-context 2-pass adversarial reviewer workflow in `.agents/skills/catalog-import/SKILL.md`.
* **Catalog expansion (23 frames, 206 parts, 16 bundles):** Added Santa Cruz Stigmata CC v4 and Tallboy CC v5, 2020 Cervélo Áspero MK1 and Caledonia gen2, Cane Creek 40 headsets, seatposts, pedals, FOX 32 TC and FOX/RockShox rear shocks, Shimano 105 R7100/Di2 and GRX Di2 RX825, road wheelsets, SRAM Apex XPLR AXS, and hookless/FD-mount backfills.

## [0.2.0] - 2026-12-20

### Breaking (Pre-1.0)

* **Renamed `sram_flattop_road_12` to `sram_flattop_road`:** 12-speed Road and 13-speed XPLR share one chain profile, so speed matching moved to `rearDerailleur.speeds` and `cassette.speeds`.
* **Fit-distinct catalog hygiene:** Multi-option wheelsets caused false matches and pickers needed model grouping, so `catalog/` now requires `Part.model` and splits exclusive hub options.

### Added

* **3+1 consumer contract:** Separates normative hardware facts (Layers 1–2) from conservative fit checks (Layer 3) and app-owned concerns like pricing, tire pressure, and adapters.
* **Unified wheel-envelope checks:** `Frame.clearances` and `Fork.clearances` now gate `wheelset`, `rim`, and `tire` diameters so oversized wheels fail on bare frames instead of passing on axle spacing alone.
* **Dimensional `wheel_bsd` (`200–900mm`):** Replaced the 5-size allowlist with a 3-digit ETRTO pattern so 32-inch (`686mm`) and other real standards validate without registry churn.
* **Drivetrain, brake, cockpit, and rim–tire fit fields:** Real MTB and gravel builds exposed constraints trapped in prose—derailleur capacity, 2x mounts, `control_clamp`, `spindleWidth`, `HG-L2`, hookless bounds, and rotor thickness.
* **Warnings over errors for tolerances:** Real mechanics use OEM spacers and tolerate minor offsets, so Layer 3 reserves hard mismatches for physical impossibility and warns on tolerances or unchecked fronts.
* **`openbikespec compat` CLI:** Replaces ad-hoc library scripts with one deterministic command that validates files, expands bundles, resolves stock suspension, and exits `1` on mismatch.
* **MTB/gravel catalog and consumer tests:** Expanded to 9 frames, 154 parts, and 12 bundles backed by `catalog-consumer.test.ts` so real hardware continuously surfaces spec blind spots.

### Fixed

* **HRD `shift_brake_lever` rotor checks:** Allows `part.brake` on combined SRAM HRD lever-caliper kits without splitting SKUs, and fixes float rounding on `2.0 - 1.85` warnings.
* **Mechanical `shift_actuation` positions:** Tags mechanical shifters `"front"` or `"rear"` so left 2x levers stop matching rear derailleurs, while programmable wireless AXS stays unpositioned.

## [0.1.1] - 2026-12-19

### Added

* Added optional `Part.model` for grouping hardware variants.
* Added `rear_shock` and `spoke_holes` roles to `spec/v0.1/registries/interfaces.json`.
* Added Esker Hayduke LVS Ti and Santa Cruz 5010 CC v4 frames plus Shimano MTB 12-speed core drivetrains, bottom brackets, and rotors.
* Added automated npm Trusted Publishing (`publish.yml`) and GitHub Pages deployment (`openbikespec.org`).

## [0.1.0] - 2026-12-19

### Added

* Initial `openbikespec/v0.1` JSON schemas, machine-readable registries, slug conformance vectors, and fixtures.
* Runtime-agnostic TypeScript validator, ID helper, and baseline compatibility library.
* `openbikespec` CLI (`validate`, `format-check`, `build-index`), dual licensing (`MIT` code/spec + `CC0-1.0` catalog), and seed Surly, Shimano, and SRAM records.
