# OpenBikeSpec

OpenBikeSpec is an open JSON wire format (`openbikespec/v0.1`, pre-1.0) for bicycle frames, frame families, individual components, part families, groupset bundles, and experimental builds (`.bikespec` JSON), paired with a CC0 factual catalog sourced from official manufacturer specifications.

## Documentation

| Document | Audience | Purpose |
| --- | --- | --- |
| [docs/OPENBIKESPEC.md](docs/OPENBIKESPEC.md) | Spec & app authors | Normative `openbikespec/v0.1` rules, registries, IDs, and validation layers |
| [docs/CATALOG_STANDARDS.md](docs/CATALOG_STANDARDS.md) | Data contributors | Catalog curation rules, canonical tokens, and LLM extraction prompt |
| [docs/CONSUMING_CATALOG.md](docs/CONSUMING_CATALOG.md) | App developers | Reading `dist/catalog-v0.1.json` and `dist/catalog-families-v0.1.json`, zero-dependency SDK helpers, expanding bundles, matching interfaces |
| [docs/GOVERNANCE.md](docs/GOVERNANCE.md) | Maintainers | Pre-1.0 status, evidence-driven registries, experimental sections, dual licensing |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Everyone | PR workflow, database-rights guidance, and contribution license terms |
| [AGENTS.md](AGENTS.md) | AI agents | Documentation style, sourcing ethics, and verification gates |

## Licensing

* **MIT** ([LICENSE](LICENSE)): Schemas (`spec/`), documentation (`docs/`), TypeScript library, and CLI (`src/`).
* **CC0-1.0** ([catalog/LICENSE](catalog/LICENSE)): Factual catalog records under `catalog/` (verbatim CC0 1.0 Universal legal code).

## Directory Layout

* `spec/v0.1/`: JSON Schema Draft 2020-12 definitions, registries, conformance vectors, and fixtures.
* `catalog/`: Frames (standalone `.frame.json` and multi-size `.frame-family.json`), parts (`.part.json` and `.part-family.json`), and groupset `.bundle.json` records under CC0-1.0.
* `src/`: Runtime-agnostic TypeScript library, Node catalog/index builder, and `openbikespec` CLI.
* `site/`: Static website and interactive tools served at `https://openbikespec.org`.
* `docs/`: Normative spec, catalog standards, consumption guide, and governance.

## Quickstart

```bash
npm install
npm run check
```

Individual commands:

* `npm run typecheck` — strict TypeScript check (`tsc --noEmit`)
* `npm test` — Vitest unit tests
* `npm run validate` — conformance fixtures and catalog hygiene
* `npm run format-check` — canonical 2-space JSON check across `catalog/`
* `npm run build-index` — compiles and validates `dist/catalog-v0.1.json` (flat) and `dist/catalog-families-v0.1.json` (compact)
* `npm run audit` — runs `openbikespec audit --catalog` for coverage, drift, and geometry sanity checks
* `npm run build-site` — builds `_site/` with schemas, dual indexes, browser modules, and static pages
* `npm run build` — emits publishable JS and `.d.ts` files under `dist/`

Validate files and check build compatibility with the published CLI:

```bash
node dist/src/cli/openbikespec.js validate path/to/part.part.json
node dist/src/cli/openbikespec.js compat \
  --index dist/catalog-families-v0.1.json \
  --frame openbikespec.org/frame/surly/karate-monkey/gen3/m \
  openbikespec.org/bundle/shimano/deore-xt-m8100-1x12-10-51t
```

For runtime use without Ajv, import the zero-dependency ESM subpaths `openbikespec/catalog`, `openbikespec/family`, and `openbikespec/compatibility`. See [docs/CONSUMING_CATALOG.md](docs/CONSUMING_CATALOG.md) for downstream integration.
