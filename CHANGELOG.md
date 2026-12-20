# Changelog

All notable changes to the `openbikespec` package are documented in this file.

This package follows Semantic Versioning while pre-1.0. The JSON wire format `specVersion` remains `"openbikespec/v0.1"`.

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
