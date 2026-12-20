import { describe, expect, it } from 'vitest';
import slugVectors from '../../spec/v0.1/conformance/slug-vectors.json' with { type: 'json' };
import {
  expectedCatalogRelPath,
  isValidCatalogId,
  mintBundleId,
  mintFrameId,
  mintFrameModelId,
  mintPartId,
  requireSlug,
  slugify,
} from '../id.js';

describe('Canonical ID Minting Algorithm and path derivation', () => {
  it('passes all language-agnostic slug conformance vectors', () => {
    for (const vec of slugVectors.valid) {
      expect(slugify(vec.input), vec.input).toBe(vec.expected);
    }
    for (const emptyInput of slugVectors.empty) {
      expect(slugify(emptyInput), JSON.stringify(emptyInput)).toBe('');
      expect(() => requireSlug(emptyInput, 'test')).toThrow(/ASCII slug/);
    }
  });

  it('mints deterministic part, bundle, and frame IDs and rejects empty slugs', () => {
    expect(
      mintPartId({
        brand: 'Shimano',
        sku: 'CS-M8100-12',
        name: 'Deore XT Cassette',
        variants: ['10-45T'],
      }),
    ).toBe('openbikespec.org/part/shimano/cs-m8100-12-10-45t');

    expect(
      mintPartId({
        authority: 'example.com/',
        brand: 'Cervélo',
        name: 'Carbon Stem',
        variants: ['90mm'],
      }),
    ).toBe('example.com/part/cervelo/carbon-stem-90mm');

    expect(() => mintPartId({ brand: 'シマノ', name: 'RD' })).toThrow(/ASCII slug/);

    expect(
      mintBundleId({
        brand: 'SRAM',
        name: 'Rival XPLR AXS 1x12 Groupset (10-44T)',
      }),
    ).toBe('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-groupset-10-44t');

    expect(
      mintFrameModelId({ brand: 'Fairlight', model: 'Secan 2.5', modelYear: 2026 }),
    ).toBe('openbikespec.org/frame/fairlight/secan-2-5/2026');

    expect(
      mintFrameId({
        brand: 'Fairlight',
        model: 'Secan 2.5',
        modelYear: 2026,
        sizeLabel: '56R',
        settingLabel: 'Mid Dropout',
      }),
    ).toBe('openbikespec.org/frame/fairlight/secan-2-5/2026/56r-mid-dropout');

    expect(
      mintFrameId({
        brand: 'Surly',
        model: 'Midnight Special',
        revision: 'gen1',
        sizeLabel: '54',
      }),
    ).toBe('openbikespec.org/frame/surly/midnight-special/gen1/54');

    // revision takes precedence over modelYear when both are provided
    expect(
      mintFrameModelId({
        brand: 'Surly',
        model: 'Midnight Special',
        revision: 'gen1',
        modelYear: 2026,
      }),
    ).toBe('openbikespec.org/frame/surly/midnight-special/gen1');
  });

  it('validates catalog ID grammar and derives exact repo-relative file paths', () => {
    expect(isValidCatalogId('openbikespec.org/part/shimano/rd-rx822-gs', 'part')).toBe(true);
    expect(isValidCatalogId('openbikespec.org/part//rd-rx822-gs', 'part')).toBe(false);
    expect(isValidCatalogId('openbikespec.org/part/shimano', 'part')).toBe(false);
    expect(isValidCatalogId('example.com/part/shimano/rd-rx822-gs', 'part')).toBe(false);

    expect(expectedCatalogRelPath('openbikespec.org/part/shimano/rd-rx822-gs', 'part')).toBe(
      'catalog/parts/shimano/rd-rx822-gs.part.json',
    );
    expect(expectedCatalogRelPath('openbikespec.org/bundle/sram/rival-xplr-axs-1x12-10-44t', 'bundle')).toBe(
      'catalog/bundles/sram/rival-xplr-axs-1x12-10-44t.bundle.json',
    );
    expect(expectedCatalogRelPath('openbikespec.org/frame/surly/midnight-special/gen1/54', 'frame')).toBe(
      'catalog/frames/surly/midnight-special/gen1/54.frame.json',
    );
    expect(expectedCatalogRelPath('openbikespec.org/frame/surly/midnight-special/54', 'frame')).toBe(
      'catalog/frames/surly/midnight-special/54.frame.json',
    );
  });
});
