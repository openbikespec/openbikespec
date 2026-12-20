import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { runCompatCheck } from '../node/compatCli.js';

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
      frameRef: 'openbikespec.org/frame/surly/midnight-special/gen1/54',
      itemRefs: ['openbikespec.org/bundle/shimano/grx-rx820-2x12-11-36t'],
    });
    expect(report.stockForkId).toBe('openbikespec.org/part/surly/midnight-special-fork-50mm');
    expect(report.result.status).toBe('compatible');
    expect(report.result.mismatches).toEqual([]);
    expect(report.result.warnings).toEqual([]);
  });
});
