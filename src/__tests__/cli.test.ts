import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { runCatalogAudit } from '../node/audit.js';
import { validateCatalog } from '../node/catalog.js';
import { runCompatCheck } from '../node/compatCli.js';
import { SPEC_VERSION } from '../types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

describe('compat CLI helper', () => {
  it('flags oversized standalone 32-inch wheelset against Santa Cruz 5010 and warns on unchecked front', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'obs-compat-cli-'));
    const wheelPath = path.join(tmpDir, 'sparrow50-32.part.json');
    try {
      fs.writeFileSync(
        wheelPath,
        JSON.stringify(
          {
            specVersion: 'openbikespec/v0.1',
            kind: 'part',
            part: {
              id: 'openbikespec.org/part/berd/sparrow50-gold-32-boost-centerlock-micro-spline',
              name: 'Berd Sparrow50 Gold 32" Wheelset',
              type: 'wheelset',
              interfaces: [
                { role: 'wheel_bsd', position: 'front', spec: '686' },
                { role: 'wheel_bsd', position: 'rear', spec: '686' },
                { role: 'axle', position: 'front', spec: '15x110' },
                { role: 'axle', position: 'rear', spec: '12x148' },
                { role: 'rotor_mount', spec: 'centerlock' },
                { role: 'freehub', spec: 'Micro Spline' },
              ],
            },
          },
          null,
          2,
        ),
      );

      const report = runCompatCheck({
        rootDir: repoRoot,
        frameRef: 'openbikespec.org/frame/santa-cruz/5010-cc/v4/m-low',
        itemRefs: [wheelPath],
      });
      expect(report.validationWarnings).toEqual([]);
      expect(report.frameId).toBe('openbikespec.org/frame/santa-cruz/5010-cc/v4/m-low');
      expect(report.stockForkId).toBeNull();
      expect(report.result.status).toBe('mismatch');
      expect(report.result.mismatches.map((m) => m.comparison.key)).toEqual(['wheel_envelope::bsd']);
      expect(report.result.warnings.map((w) => w.code)).toEqual(['UNCHECKED_FRONT_WITHOUT_FORK']);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('expands catalog bundle IDs and auto-resolves frame stockForkId', () => {
    const report = runCompatCheck({
      rootDir: repoRoot,
      frameRef: 'openbikespec.org/frame/santa-cruz/stigmata-cc/v4/m',
      itemRefs: ['openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t'],
    });
    expect(report.stockForkId).toBe('openbikespec.org/part/santa-cruz/stigmata-4-fork');
    expect(report.result.status).toBe('compatible');
    expect(report.result.mismatches).toEqual([]);
    expect(report.result.warnings).toEqual([]);
  });
});

describe('catalog audit and hard validation gates', () => {
  it('audits the live catalog cleanly with zero geometry or seatpost axial sanity flags', () => {
    const report = runCatalogAudit({ rootDir: repoRoot });
    expect(report.summary.frames).toBeGreaterThan(0);
    expect(report.summary.parts).toBeGreaterThan(0);
    expect(report.summary.bundles).toBeGreaterThan(0);
    expect(report.geometrySanity).toEqual([]);
    expect(report.seatpostAxialSanity).toEqual([]);
    expect(report.blockedSourceHosts).toEqual([]);
  });

  it('reports missing secondary dims, sibling drift, and geometry trig flags in runCatalogAudit', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'obs-audit-'));
    try {
      const frameDir = path.join(tmpDir, 'catalog', 'frames', 'test', 'bike', 'gen1');
      const partDir = path.join(tmpDir, 'catalog', 'parts', 'test');
      fs.mkdirSync(frameDir, { recursive: true });
      fs.mkdirSync(partDir, { recursive: true });

      fs.writeFileSync(
        path.join(frameDir, 'm.frame.json'),
        JSON.stringify({
          specVersion: SPEC_VERSION,
          kind: 'frame',
          frame: {
            id: 'openbikespec.org/frame/test/bike/gen1/m',
            name: 'Test Bike (M)',
            brand: 'Test',
            model: 'Bike',
            revision: 'gen1',
            sizeLabel: 'M',
            geometry: {
              wheelbaseMm: 1200,
              frontCenterMm: 700,
              chainstayLengthMm: 430,
              bbDropMm: 60,
            },
            interfaces: [{ role: 'bottom_bracket', spec: 'BSA-68' }],
            drivetrain: { mechanicalShiftingCompatible: false },
            stockForkId: 'openbikespec.org/part/test/fork-a',
            sourceUrl: 'https://99spokes.com/bikes/test-bike',
            asOf: '2026-12-20',
          },
        }),
      );
      fs.writeFileSync(
        path.join(frameDir, 'l.frame.json'),
        JSON.stringify({
          specVersion: SPEC_VERSION,
          kind: 'frame',
          frame: {
            id: 'openbikespec.org/frame/test/bike/gen1/l',
            name: 'Test Bike (L)',
            brand: 'Test',
            model: 'Bike',
            revision: 'gen1',
            sizeLabel: 'L',
            interfaces: [{ role: 'bottom_bracket', spec: 'BSA-73' }],
            drivetrain: { mechanicalShiftingCompatible: true },
            sourceUrl: 'https://www.bikeinsights.com/bikes/test-bike',
            asOf: '2026-12-20',
          },
        }),
      );
      fs.writeFileSync(
        path.join(partDir, 'fork-a.part.json'),
        JSON.stringify({
          specVersion: SPEC_VERSION,
          kind: 'part',
          part: {
            id: 'openbikespec.org/part/test/fork-a',
            name: 'Fork A',
            brand: 'Test',
            model: 'Fork',
            type: 'fork',
            weightGrams: 1500,
            weightSource: 'claimed',
            interfaces: [
              { role: 'axle', position: 'front', spec: '15x110' },
              { role: 'brake_mount', position: 'front', spec: 'post_mount' },
              { role: 'crown_race', spec: '40' },
              { role: 'steerer', spec: '28.6_threadless' },
            ],
            sourceUrl: 'https://example.com/fork',
            asOf: '2026-12-20',
          },
        }),
      );
      fs.writeFileSync(
        path.join(partDir, 'fork-b.part.json'),
        JSON.stringify({
          specVersion: SPEC_VERSION,
          kind: 'part',
          part: {
            id: 'openbikespec.org/part/test/fork-b',
            name: 'Fork B',
            brand: 'Test',
            model: 'Fork',
            type: 'fork',
            weightGrams: null,
            interfaces: [
              { role: 'axle', position: 'front', spec: '15x110' },
              { role: 'brake_mount', position: 'front', spec: 'post_mount' },
              { role: 'crown_race', spec: '40' },
              { role: 'steerer', spec: '28.6_threadless' },
            ],
            sourceUrl: 'https://example.com/fork',
            asOf: '2026-12-20',
          },
        }),
      );
      fs.writeFileSync(
        path.join(partDir, 'bad-dropper.part.json'),
        JSON.stringify({
          specVersion: SPEC_VERSION,
          kind: 'part',
          part: {
            id: 'openbikespec.org/part/test/bad-dropper',
            name: 'Bad Dropper',
            brand: 'Test',
            model: 'Dropper',
            type: 'seatpost',
            seatpost: {
              lengthMm: 450,
              travelMm: 150,
              minInsertionMm: 120,
              fullInsertionMm: 270,
              stackHeightMm: 205,
              dropperRouting: 'internal',
            },
            interfaces: [{ role: 'seatpost', spec: '31.6' }],
            sourceUrl: 'https://example.com/dropper',
            asOf: '2026-12-20',
          },
        }),
      );

      const report = runCatalogAudit({ rootDir: tmpDir });
      expect(report.missingSecondaryDimensions.map((m) => m.id)).toEqual([
        'openbikespec.org/part/test/fork-a',
        'openbikespec.org/part/test/fork-b',
      ]);
      expect(report.missingSecondaryDimensions[0].missingFields).toContain('fork.axleToCrownMm');
      expect(report.geometrySanity).toHaveLength(1);
      expect(report.geometrySanity[0].id).toBe('openbikespec.org/frame/test/bike/gen1/m');
      expect(report.seatpostAxialSanity).toHaveLength(1);
      expect(report.seatpostAxialSanity[0]).toMatchObject({
        id: 'openbikespec.org/part/test/bad-dropper',
        lengthMm: 450,
        fullInsertionMm: 270,
        stackHeightMm: 205,
        sumMm: 475,
        deltaMm: 25,
      });
      expect(report.siblingDrift.some((d) => d.kind === 'frame' && d.field === 'interfaces.bottom_bracket')).toBe(true);
      expect(
        report.siblingDrift.some(
          (d) => d.kind === 'frame' && d.field === 'drivetrain.mechanicalShiftingCompatible',
        ),
      ).toBe(true);
      expect(report.siblingDrift.some((d) => d.kind === 'frame' && d.field === 'stockForkId')).toBe(
        true,
      );
      expect(report.siblingDrift.some((d) => d.kind === 'part' && d.field === 'weightGrams')).toBe(true);
      expect(report.blockedSourceHosts.map((b) => ({ id: b.id, host: b.host }))).toEqual([
        { id: 'openbikespec.org/frame/test/bike/gen1/l', host: 'www.bikeinsights.com' },
        { id: 'openbikespec.org/frame/test/bike/gen1/m', host: '99spokes.com' },
      ]);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('enforces required roles, bundle compatibility, supersedes integrity, and cross-model SKU uniqueness', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'obs-gates-'));
    try {
      const partDir = path.join(tmpDir, 'catalog', 'parts', 'test');
      const bundleDir = path.join(tmpDir, 'catalog', 'bundles', 'test');
      fs.mkdirSync(partDir, { recursive: true });
      fs.mkdirSync(bundleDir, { recursive: true });

      const writePart = (slug: string, part: Record<string, unknown>) => {
        fs.writeFileSync(
          path.join(partDir, `${slug}.part.json`),
          JSON.stringify({
            specVersion: SPEC_VERSION,
            kind: 'part',
            part: {
              id: `openbikespec.org/part/test/${slug}`,
              brand: 'Test',
              sourceUrl: 'https://example.com/part',
              asOf: '2026-12-20',
              ...part,
            },
          }),
        );
      };

      // Missing required interface role on chain
      writePart('bad-chain', {
        name: 'Bad Chain',
        model: 'Bad Chain',
        type: 'chain',
        interfaces: [],
      });

      // Same-model shared SKU (allowed) vs cross-model duplicate SKU (rejected)
      writePart('rotor-160', {
        name: 'Rotor 160',
        model: 'Series Rotor',
        sku: 'RT-100',
        type: 'rotor',
        interfaces: [{ role: 'rotor_mount', spec: 'centerlock' }],
      });
      writePart('rotor-180', {
        name: 'Rotor 180',
        model: 'Series Rotor',
        sku: 'RT-100',
        type: 'rotor',
        interfaces: [{ role: 'rotor_mount', spec: 'centerlock' }],
      });
      writePart('z-other-rotor', {
        name: 'Other Rotor',
        model: 'Different Rotor',
        sku: 'RT-100',
        type: 'rotor',
        interfaces: [{ role: 'rotor_mount', spec: '6-bolt' }],
      });

      // Self-supersedes and unknown supersedes
      writePart('self-sup', {
        name: 'Self Sup',
        model: 'Self Sup',
        type: 'pedal',
        supersedes: 'openbikespec.org/part/test/self-sup',
      });
      writePart('bad-sup', {
        name: 'Bad Sup',
        model: 'Bad Sup',
        type: 'pedal',
        supersedes: 'openbikespec.org/part/test/does-not-exist',
      });

      // Incompatible bundle (rotor + pedal => unknownParts)
      fs.writeFileSync(
        path.join(bundleDir, 'bad-bundle.bundle.json'),
        JSON.stringify({
          specVersion: SPEC_VERSION,
          kind: 'bundle',
          bundle: {
            id: 'openbikespec.org/bundle/test/bad-bundle',
            name: 'Bad Bundle',
            items: [
              { partId: 'openbikespec.org/part/test/rotor-160' },
              { partId: 'openbikespec.org/part/test/self-sup' },
            ],
            sourceUrl: 'https://example.com/bundle',
            asOf: '2026-12-20',
          },
        }),
      );

      const res = validateCatalog(tmpDir);
      expect(res.valid).toBe(false);
      const codes = res.fileResults.flatMap((f) => f.errors).map((e) => e.code);
      expect(codes).toContain('CATALOG_MISSING_REQUIRED_INTERFACE');
      expect(codes).toContain('CATALOG_DUPLICATE_SKU');
      expect(codes).toContain('CATALOG_SELF_SUPERSEDES');
      expect(codes).toContain('CATALOG_UNKNOWN_SUPERSEDES_REF');
      expect(codes).toContain('CATALOG_BUNDLE_INCOMPATIBLE');

      // Confirm only the cross-model part triggered CATALOG_DUPLICATE_SKU, not rotor-180
      const rotor180Result = res.fileResults.find((f) => f.rel.endsWith('rotor-180.part.json'));
      expect(rotor180Result?.errors).toEqual([]);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
