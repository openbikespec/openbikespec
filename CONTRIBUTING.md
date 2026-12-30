# Contributing to OpenBikeSpec

Thank you for helping build an open, reliable bicycle specification format and catalog.

## Who Can Contribute

* **Framebuilders:** Publish canonical single-size `.frame.json` or multi-size `.frame-family.json` geometry, mounts, clearances, and interface specs for your frames.
* **Catalog contributors:** Add individual factual specs verified against official manufacturer pages or technical PDFs (editable in GitHub's web UI or via local PR — CI validates formatting, schemas, and hygiene on every PR).
* **Tool authors:** Propose schema refinements, registry entries, conformance vectors, or validator improvements.

## Data Sourcing & Legal Rules

* **Allowed:** Official manufacturer product pages and manufacturer specification PDFs.
* **Prohibited:** Scraping third-party aggregators (`99spokes.com`, `bikeinsights.com`, `geometrygeeks.bike`, `bicyclebluebook.com`), copying marketing prose, copying product photos, or bypassing bot checks/CAPTCHAs.
* **Database rights:** Do not bulk-extract or mirror an entire manufacturer's catalog database. Systematic extraction from one database can trigger EU database rights even when individual facts are uncopyrightable. Add targeted records checked individually.
* **Honest unknowns:** Leave `weightGrams: null` (omit `weightSource`) when no weight is published. Leave `originCountries: []` when manufacturing origin is unverified.

See [docs/CATALOG_STANDARDS.md](docs/CATALOG_STANDARDS.md) for ID/path, formatting, provenance, bundle, `Part.type`, and canonical `Interface` token rules.

## Contribution Workflow

1. **Read a primary source:** Open an official manufacturer product page or specification PDF in a browser. Do not bypass HTTP 403 blocks or CAPTCHAs.
2. **Draft factual JSON:** Use the prompt in [docs/CATALOG_STANDARDS.md](docs/CATALOG_STANDARDS.md#llm-extraction-prompt) (or draft JSON directly), placing `sourceUrl` and `asOf` on the entity and omitting prices and catalog `part.quantity`.
3. **Save under `catalog/`** at the exact path derived from each record's `id`. Use `.frame-family.json` for multi-size frames and `.part-family.json` for multi-variant parts. `Part`, `PartFamily`, and `Bundle` IDs with a `brand` must use `slugify(brand)` as their namespace segment.
4. **Run checks:**
   ```bash
   npm run check
   ```
   `openbikespec validate --catalog` reports exact expected IDs, file paths, canonical tokens, and any warning.
5. **Open a pull request** listing the verified primary `sourceUrl`(s).

## Licensing

* Contributions under `catalog/` are dedicated to the public domain under **CC0-1.0** ([catalog/LICENSE](catalog/LICENSE)).
* Contributions to `spec/`, `docs/`, and `src/` are licensed under the **MIT License** ([LICENSE](LICENSE)).
