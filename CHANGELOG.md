# Changelog

All notable changes to the `openbikespec` package are documented in this file.

This package follows Semantic Versioning while pre-1.0. The JSON wire format `specVersion` remains `"openbikespec/v0.1"`.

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
