# Governance and Versioning

## Release Status and Versioning

* **Pre-1.0 status:** `openbikespec/v0.1` is an evolving pre-1.0 specification. Breaking changes remain possible before `v1.0` and will be documented in commit history.
* **Schema version tag:** All schemas under `spec/v0.1/` share `"openbikespec/v0.1"`.
* **Conformance gate:** Every schema change must pass all valid fixtures with zero warnings and reject every invalid fixture with its expected code in `spec/v0.1/examples/invalid/expected.json`.

## Evidence-Driven Registry Policy

* **Require real records:** Add a new canonical `Interface.role`, `Mount`, or `Part.type` only alongside verified catalog records that use it.
* **Model real mating joints:** Each `Interface.role` must define one concrete two-part mechanical joint with canonical `spec` tokens.
* **Defer speculative roles:** Do not add placeholder roles until concrete mating hardware enters the `Catalog`.
* **Pairwise drivetrain and brake joints:** `interfaces.json` registers `brake_actuation`, `shift_actuation`, `chain_profile`, `control_clamp`, and `front_derailleur_mount` for pairwise compatibility checks. Structured checks cover derailleur speeds, cog capacity, rotor thickness, rim-tire limits, and bottom bracket shell widths.
* **Keep descriptive metadata open:** Do not police `discipline`, `material`, or `tags` in Layer 2.

## Layer 3 Reference Engine Policy

* **Facts before inference:** Add structured facts to the schema before encoding heuristics in `src/compatibility.ts`.
* **Warnings over errors for tolerances:** Emit `warning` when a spacer, adjustment, or mechanic judgment can make hardware work. Reserve `mismatch` for mechanical or safety impossibility.
* **Declarative OEM spacer rules only:** Model standard OEM spacer stacks (such as `XDR` -> `XD` and `HG-11` -> `HG`) in a small table. Leave aftermarket conversion adapters to consumer apps.

## Active Catalog Evidence

Delete entries once resolved; `git log` holds history. Do not log Application Layer non-goals from [OPENBIKESPEC.md](OPENBIKESPEC.md).

* **UDH gravel frame coverage:** `catalog/frames/` has no `UDH` `12x142` `flat_mount` gravel frame yet to validate full-frame 13-speed XPLR AXS builds (`rd-frc-1e-e1`).
* **Queued gravel evidence:** Shimano GRX Di2 and 105 Di2 (wireless Di2 actuation and battery routing) and SRAM Apex XPLR or Eagle mullet builds.
* **Frame mounts and hookless backfill:** Existing frames omit `front_derailleur_mount`, and older MTB rims and tires omit `hookless` or `hooklessCompatible` where published.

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
