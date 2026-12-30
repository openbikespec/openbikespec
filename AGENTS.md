# AI Agent Working Rules

## Documentation Style (80% ASD-STE100)

Apply these rules to `AGENTS.md` and all files in `docs/` (excluding historical review reports such as `docs/RED_TEAM_REVIEW.md`). `README.md` and `CONTRIBUTING.md` stay human-friendly prose.

* **Keep sentences short:** Limit rules to 20 words and descriptions to 25 words. Put one idea in each sentence.
* **Use active voice:** Name the actor directly. Use imperatives for instructions.
* **Use one word for one meaning:**
  * `Frame` for frame geometry, clearances, mounts, `Standards`, and frame `Provenance`.
  * `FrameFamily` for a multi-size frame document (`.frame-family.json`) with shared `base` and explicit `variants[]`.
  * `Part` for an individual component record in a `.part.json` file.
  * `PartFamily` for a multi-variant part document (`.part-family.json`) with shared `base` and explicit `variants[]`.
  * `Bundle` for a preset that references individual `Part` IDs in a `.bundle.json` file.
  * `Build` for one build configuration that references a `Frame`.
  * `Catalog` for the curated records under `catalog/` and the compiled index.
  * `Provenance` or `originCountries` for country of manufacture.
  * `Standards` for mechanical fit interfaces (axles, BB, `SHIS` headset, seatpost, brake mount, `UDH`).
* **Cut filler words:** Remove `simply`, `cleanly`, `essentially`, `just`, and `easily`. Replace `should` and `might` with `must`, `must not`, or `can`.
* **Limit noun clusters:** Keep noun clusters to three words or fewer. Use prepositions for longer modifiers.
* **Name antecedents clearly:** Repeat the noun instead of writing ambiguous `it`, `this`, or `which`.
* **Preserve domain terms:** Keep exact names such as `ETRTO`, `SHIS`, `ISO 3166-1 alpha-2`, `CC0-1.0`, `OpenBikeSpec`, `TypeScript`, and `Ajv`.

## Data Sourcing and Ethics

* **Use primary sources:** Collect data from official manufacturer pages or specification PDFs.
* **Block aggregators:** Do not scrape third-party aggregator sites such as `99spokes.com`, `bikeinsights.com`, or `geometrygeeks.bike`.
* **Store facts only:** Record numerical specs, `Standards`, and neutral notes. Do not copy marketing text or product photos.
* **Respect access controls:** Do not bypass HTTP 403 blocks, bot checks, or CAPTCHAs.
* **Record unknowns honestly:** Set `weightGrams` to `null` and omit `weightSource` when an official source omits weight. Set `originCountries` to `[]` when origin is unverified.
* **Follow curation scope and feedback loop:** Add canonical reference variants first, audit prose leakage, and log active gaps in `docs/GOVERNANCE.md` or `src/__tests__/catalog-consumer.test.ts` per `docs/CATALOG_STANDARDS.md`.

## Schema Sync and Verification

* **Keep layers aligned:** Update `spec/v0.1/*.schema.json` (including `frame-family.schema.json`, `part-family.schema.json`, and `catalog-families-index.schema.json`), `spec/v0.1/registries/*.json`, `src/vocab.ts`, `src/family.ts`, `src/catalogIndex.ts`, `src/specRules.ts`, and `spec/v0.1/examples/` together for every schema change.
* **Keep core runtime-agnostic:** Files in `src/` outside `src/node/` and `src/cli/` must not import `node:*` modules. Keep `src/family.ts`, `src/catalogIndex.ts`, and `src/compatibility.ts` free of `ajv`. Strict-CSP environments require Ajv standalone compilation.
* **Use canonical units:** Store `mm`, `deg`, `grams`, `ETRTO` bead seat diameter, `SHIS`, and `ISO 3166-1 alpha-2`.
* **Verify every change:** Run `npm run check` and `node dist/src/cli/openbikespec.js validate --catalog` before finishing edits.

## First-Principles Schema Gate

Apply these gates to every proposed Layer 1 schema or `interfaces.json` change:

* **Require multi-brand physics:** Model physical invariants that span brands. Do not model single-brand firmware quirks or 3D frame envelopes.
* **Require published facts:** Add a field only when manufacturers publish that exact value on official specification sheets.
* **Require live mating pairs:** Do not add a compatibility role or parameter until verified `Catalog` records exist on both sides.
* **Keep interfaces positive:** Reserve `Interface` entries for real two-part mating joints. Do not add negative sentinel tokens such as `"none"`.
* **Log single-instance gaps:** Record unconfirmed gaps under Active Catalog Evidence in `docs/GOVERNANCE.md` until a second independent hardware family confirms the pattern.
* **Run clean-context red-team:** Spawn a fresh read-only subagent to test each proposed schema change against these gates before proposing a schema plan.
