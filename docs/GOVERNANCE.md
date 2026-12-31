# Governance and Versioning

## Release Status and Versioning

* **Pre-1.0 status:** `openbikespec/v0.1` is an evolving pre-1.0 specification. Breaking changes remain possible before `v1.0` and will be documented in commit history.
* **Schema version tag:** All schemas under `spec/v0.1/` share `"openbikespec/v0.1"`.
* **Conformance gate:** Every schema change must pass all valid fixtures with zero warnings and reject every invalid fixture with its expected code in `spec/v0.1/examples/invalid/expected.json`.

## Evidence-Driven Registry Policy

* **Require real records:** Add a new canonical `Interface.role`, `Mount`, or `Part.type` only alongside verified catalog records that use it.
* **Model real mating joints:** Each `Interface.role` must define one concrete two-part mechanical joint with canonical `spec` tokens.
* **Defer speculative roles:** Do not add placeholder roles until concrete mating hardware enters the `Catalog`.
* **Pairwise drivetrain and brake joints:** `interfaces.json` registers `brake_actuation`, `shift_actuation`, `chain_profile`, `cassette_indexing`, `control_clamp`, and `front_derailleur_mount` for pairwise compatibility checks. Structured checks cover derailleur speeds, cog capacity, rotor thickness, rim-tire limits, and bottom bracket shell widths.
* **Keep descriptive metadata open:** Do not police `discipline`, `material`, or `tags` in Layer 2.

## Layer 3 Reference Engine Policy

* **Facts before inference:** Add structured facts to the schema before encoding heuristics in `src/compatibility.ts`.
* **Warnings over errors for tolerances:** Emit `warning` when a spacer, adjustment, or mechanic judgment can make hardware work. Reserve `mismatch` for mechanical or safety impossibility.
* **Declarative OEM spacer rules only:** Model standard OEM spacer stacks (such as `XDR` -> `XD` and `HG-11` -> `HG`) in a small table. Leave aftermarket conversion adapters to consumer apps.

## Active Catalog Evidence

Delete entries once resolved; `git log` holds history. Do not log Application Layer non-goals from [OPENBIKESPEC.md](OPENBIKESPEC.md).

* **Fox MTB fork CAD PDFs:** `tech.ridefox.com` serves Fox 34 SL, 36, and 38 axle-to-crown and tire clearance drawings inside a client-rendered app. Verify those PDF specs before adding Fox 34 SL, 36, and 38 records.
* **Legacy MTB wheel hookless status:** Industry Nine 1/1 Enduro S and Race Face AR Offset 30 omit official hookless classification on primary pages. Keep `hookless` unset until primary confirmation exists.
* **Di2 electronic gear-position lockout:** Shimano `RD-RX825` publishes `40T` total capacity while officially pairing with `48-31T` and `11-36T` (`42T` mechanical wrap) via electronic small-small gear lockout.
* **T47A sub-widths:** Wheels Manufacturing BB-T47A-24MM supports 77 mm, 77.5 mm, and 79 mm shells. Add `T47A-77` and `T47A-77.5` after verified Felt or Factor frames enter the `Catalog`.
* **Seatpost clamp diameter:** Santa Cruz Stigmata 4 (31.8 mm), Tallboy v5 (36.4 mm), and Diverge 4 (30.8 mm) publish seat-clamp diameters. Defer a clamp role until seatpost clamp parts enter the `Catalog`.
* **Minimum 1x chainring tooth count:** Six frame families publish minimum 1x chainring tooth counts (`28T`–`32T`). Defer `minChainring1xTeeth` until the `Catalog` holds 1x cranksets below `30T`.
* **Hooked versus hookless tire max pressure:** Continental Terra Speed (`5.0` vs `3.5 bar`) and Rene Herse Hurricane Ridge (`5.2` vs `4.0 bar`) split pressure limits. Defer a hooked-pressure field until Layer 3 compares `maxHooklessPressureBar` against `rim.params.maxTirePressureBar`.
* **Headset external stack height:** Cane Creek 40 publishes `8 mm` upper and `4 mm` lower stack. Wait for a second headset family and frame stack limits before structuring.
* **Proprietary-steerer OEM `stockForkId`:** Giant TCR Advanced Pro Gen 10 and Specialized Diverge 4 Carbon omit `stockForkId` because fork `Part` records require canonical round `steerer` and `SHIS` `crown_race`.
* **Rack mount compatibility:** Tubus touring racks omit `interfaces` until the specification defines a verified frame-to-rack mating role.
* **Migrated family note deduplication:** Several converted `FrameFamily` and `PartFamily` records (Canyon Endurace CF R129, Chromag Rootdown, and SON 28) repeat trailing prose across variants. Tighten shared prose into `base.notes` and concise `variantNote` entries in a dedicated editorial pass.
* **RockShox Bearing Ready (`BR`) shock eyelet bores:** RockShox `"BR"` (`11.4118.049.000`) uses an integral bearing eyelet bore instead of the standard `12.7 mm` DU bushing / FOX `812-06-096-KIT` eyelet (`upperHardwareMm`/`lowerHardwareMm`). Defer an eyelet-bore param until a `"BR"`-only shock enters the `Catalog`.
* **20x110 mm downhill front axle spacing:** Reserve distinct canonical `axle` tokens `20x110_boost` and `20x110_non_boost` (different rotor flange offsets) rather than an ambiguous `20x110` token once downhill forks or hubs enter the `Catalog`.
* **Multi-chainline front derailleurs:** Scalar `frontDerailleur.chainlineMm` (`48.8 mm` on Shimano `FD-U6000-D` and `FD-U4000`) will emit a false `FRONT_DERAILLEUR_CHAINLINE` warning once Boost `FC-U6000-2B` (`51.8 mm`) enters the `Catalog`. Defer multi-value `chainlineMm` until a Boost 2x crankset enters.
* **SRAM DOT road vs. MTB brake leverage ratios:** `hydraulic_dot_sram` is shared across SRAM HRD road levers and Code/Level MTB calipers even though lever ratios differ (`brake_mount` catches most cross-matches today). Track a road/MTB split if flat-mount MTB or mixed-caliper builds expose false positives.
* **Front shifter speed count:** `ShifterDimensions` defines `rearSpeeds` without a symmetric `frontSpeeds` field for 2x/3x left shifters. Defer `frontSpeeds` until 3x drivetrain hardware enters the `Catalog`.
* **Shimano Hollowtech II 24 mm road vs. MTB spindle cross-width:** Layer 3 treats road and MTB Hollowtech II 24 mm spindle pairings as a hard mismatch because road spindles are ~5.5 mm shorter and road cups ~1 mm wider per side, while MTB BB spacers adapt MTB cranks across 68 mm and 73 mm shells. Verify against Shimano dealer manuals and revisit if an official cross-width spacer kit emerges.
* **Registry side-asymmetric interface params (`paramSides`):** Only `seatpost` currently restricts interface params (`minInsertionMm`, `maxInsertionMm`) to the frame side, enforced in code (`checkPartSeatpostInterfaceParams`). Defer adding `paramSides` metadata to `interfaces.json` until a second interface role needs side-specific params.

## Experimental Sections

* **`Build` and `Frame.profile`:** Both remain experimental in `openbikespec/v0.1`. Store manufacturer chart values in `Frame.geometry`.
* **Opaque `extensions`:** Spec validators never inspect keys inside `extensions`.

## Dual Licensing

`OpenBikeSpec` separates software/spec artifacts from factual data:

* **`MIT` ([LICENSE](../LICENSE)):** Applies to `spec/`, `docs/`, `src/`, and compiled package artifacts.
* **`CC0-1.0` ([catalog/LICENSE](../catalog/LICENSE)):** Applies to all records under `catalog/` using the verbatim CC0 1.0 Universal legal code.

## Catalog Corrections and Updates

* **Typo or transcription fix:** Edit the existing file in place when correcting an error against the original `sourceUrl`. Update `asOf` to the verification date.
* **New geometry revision:** Create a new file with a new `revision` (or `modelYear`) and `id`, and set `supersedes` to the previous `id`.
* **Deprecated hardware:** Retain released records for build-sheet history. Mark replacements via `supersedes` on the newer record.

## Publishing Releases

* **Hosted site and index:** Every push to `main` runs `.github/workflows/pages.yml`. That workflow deploys schemas, registries, and `catalog-v0.1.json` to `https://openbikespec.org/`.
* **Package version bump:** Update `CHANGELOG.md`, `"version"` in `package.json` (and `package-lock.json`), and push the commit to `main`.
* **Automated release workflow:** Pushing a `package.json` change to `main` runs `.github/workflows/publish.yml`. For any unpublished version, the workflow runs `npm run check`, publishes to npm via Trusted Publishing, and creates GitHub Release `v<version>` with notes extracted from `CHANGELOG.md` (falling back to `--generate-notes`).
* **Manual fallback:** Run `.github/workflows/publish.yml` via `workflow_dispatch` to retry a failed release.
