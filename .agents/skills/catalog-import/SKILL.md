---
name: catalog-import
description: >-
  Guides batch-importing, enriching, and auditing OpenBikeSpec catalog records with clean-context
  primary-source research, deterministic CLI checks, and a mandatory 2-pass adversarial AI reviewer
  that enforces the First-Principles Schema Gate. Use when adding or updating frames, parts, or
  bundles under catalog/.
---

# OpenBikeSpec Catalog Import

Run these four phases in order for every batch catalog import or enrichment. Keep schema and engine
changes separate from catalog data commits.

## Phase 1 — Clean-Context Primary-Source Research

1. Split the batch into independent hardware families (for example: frames, suspension, road
   drivetrain, gravel drivetrain, wheels, tires).
2. Spawn parallel `research` subagents—one per hardware family—with clean context.
3. Instruct each subagent to follow `AGENTS.md` and `docs/CATALOG_STANDARDS.md`:
   * Use official manufacturer specification pages or PDFs only.
   * Never scrape aggregators (`99spokes.com`, `bikeinsights.com`, `geometrygeeks.bike`,
     `bicyclebluebook.com`).
   * Respect HTTP 403 blocks, bot checks, and CAPTCHAs. Omit unverified hardware and report the gap.
   * Set `weightGrams: null` and omit `weightSource` when an official source omits weight.
   * Set `originCountries: []` when manufacture country is unverified.
   * Omit `sku` unless the official source confirms the exact SKU for that size or variant.

## Phase 2 — Authoring and Deterministic Gates

1. Author formatted 2-space JSON records matching `spec/v0.1/registries/*.json` and the ID/path
   rules in `docs/CATALOG_STANDARDS.md`. Use `.frame-family.json` for multi-size frames,
   `.part-family.json` for multi-variant part families, and `slugify(brand)` namespaces
   (`CATALOG_ID_NAMESPACE`).
2. Run full verification:
   ```sh
   npm run check && npm run audit
   ```
3. Resolve every error and warning reported by `validate --catalog` and `format-check`.
4. Inspect `openbikespec audit --catalog` output for missing secondary dimensions, sibling-family
   drift, geometry trig anomalies, and zero-interface parts. Fix genuine transcription errors; leave
   honestly unpublished OEM dimensions absent.

## Phase 3 — Clean-Context 2-Pass Adversarial Reviewer

Spawn one **fresh read-only `research` subagent** with zero authoring history. Pass only:

* The list of new or changed `catalog/` file paths (or diff).
* The JSON output of `openbikespec audit --catalog --json`.
* Paths to `spec/v0.1/common.schema.json`, `spec/v0.1/registries/interfaces.json`,
  `docs/GOVERNANCE.md`, and `AGENTS.md`.

Require the reviewer to execute both passes and return both reports:

* **Pass A — Variety and Prose-Leakage Audit:** Inspect `notes`, `specs`, and `sourceUrl` across
  every new or changed record. Flag:
  * Mechanical fit rules or compatibility constraints trapped in prose (`notes` or `specs`).
  * Unmodeled variety gaps that cause false mismatches or false passes in Layer 3.
  * Marketing prose, unverified SKUs, suspicious weights, or non-primary `sourceUrl` hosts.
* **Pass B — First-Principles Anti-Overfitting Red-Team:** Actively try to **reject** every
  candidate schema, registry, or engine change surfaced in Pass A against the
  `## First-Principles Schema Gate` in `AGENTS.md`:
  * Multi-brand physical invariant (not a single-brand firmware quirk or 3D frame envelope).
  * Published verbatim on official manufacturer spec sheets (not inferred constants).
  * Live mating pairs exist on both sides in `catalog/`.
  * Pure positive two-part mating joints (no negative sentinel tokens).
  Output an explicit **Keep / Downgrade / Cut** table. Downgrade single-instance or speculative gaps
  to `Active Catalog Evidence` in `docs/GOVERNANCE.md`.

## Phase 4 — Semantic Commit Review Artifacts

1. Keep `spec/`, `src/`, and `docs/` changes strictly separate from `catalog/` data commits.
2. Group `catalog/` changes by hardware family (one semantic change per commit).
3. Update `src/__tests__/catalog-consumer.test.ts` with real valid and invalid builds for each new
   family, and update `docs/GOVERNANCE.md` with any downgraded Active Catalog Evidence entries.
4. Run `npm run check`, `node dist/src/cli/openbikespec.js validate --catalog`, and `npm run audit`.
5. Produce one reviewable Markdown artifact per proposed commit and wait for explicit user approval
   before running `git commit`.
