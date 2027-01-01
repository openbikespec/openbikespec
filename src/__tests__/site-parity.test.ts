import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ROLE_ZONE } from '../../site/js/roleZones.js';
import {
  JOINT_ORDER,
  SCENARIOS,
  classifyFinding,
  mapCompatibilityToJoints,
} from '../../site/js/swapperJoints.js';
import { verdictDisplay } from '../../site/js/verdictDisplay.js';
import { createCatalogLookup } from '../catalogIndex.js';
import {
  COMPATIBILITY_WARNING_CODES,
  VERDICT_DESCRIPTIONS,
  evaluateBuildCompatibility,
  type CompatibilityPart,
} from '../compatibility.js';
import { buildCatalogIndex } from '../node/catalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const interfacesRegistry = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'spec', 'v0.1', 'registries', 'interfaces.json'), 'utf8'),
) as { roles: Array<{ role: string }> };
const registryRoles = interfacesRegistry.roles.map((r) => r.role).sort();

const UNROUTED_INTERFACE_ROLES = ['rear_shock', 'seatpost', 'spoke_holes'];
const UNROUTED_WARNING_CODES = [
  'DROPPER_EXTERNAL_ON_INTERNAL',
  'FRAME_MIN_SEATPOST_INSERTION',
  'SEATPOST_FULL_INSERTION',
];

function extractJointDiagramRoles(glossaryHtml: string): string[] {
  const match = glossaryHtml.match(/const JOINT_DIAGRAMS = \{([\s\S]*?)\n      \};/);
  if (!match) {
    throw new Error('Could not find JOINT_DIAGRAMS block in site/glossary.html');
  }
  return [...match[1].matchAll(/^\s{8}([a-z0-9_]+):/gm)].map((m) => m[1]).sort();
}

describe('site module parity and verdict alignment', () => {
  it('keeps ROLE_ZONE and glossary JOINT_DIAGRAMS aligned with interfaces.json', () => {
    expect(Object.keys(ROLE_ZONE).sort()).toEqual(registryRoles);

    const glossaryHtml = fs.readFileSync(path.join(repoRoot, 'site', 'glossary.html'), 'utf8');
    expect(extractJointDiagramRoles(glossaryHtml)).toEqual(registryRoles);
  });

  it('routes every registry and synthetic role to a valid swapper joint or explicit unrouted set', () => {
    const validJoints = new Set(JOINT_ORDER);
    const unrouted: string[] = [];

    for (const role of registryRoles) {
      const target = classifyFinding({ comparison: { role } });
      if (target === null) {
        unrouted.push(role);
      } else {
        expect(validJoints.has(target), `role "${role}" routed to unknown joint "${target}"`).toBe(
          true,
        );
      }
    }
    expect(unrouted.sort()).toEqual(UNROUTED_INTERFACE_ROLES);

    const syntheticRoles = [
      'tire_clearance',
      'fork',
      'drivetrain',
      'front_derailleur',
      'brake_rotor',
    ];
    for (const role of syntheticRoles) {
      const target = classifyFinding({ comparison: { role } });
      expect(target, `synthetic role "${role}" must route to a joint`).not.toBeNull();
      expect(validJoints.has(target!)).toBe(true);
    }
  });

  it('routes every compatibility warning code to a valid swapper joint or explicit seatpost-only set', () => {
    const validJoints = new Set(JOINT_ORDER);
    const unrouted: string[] = [];

    for (const code of COMPATIBILITY_WARNING_CODES) {
      const target = classifyFinding({ code });
      if (target === null) {
        unrouted.push(code);
      } else {
        expect(validJoints.has(target), `code "${code}" routed to unknown joint "${target}"`).toBe(
          true,
        );
      }
    }
    expect(unrouted.sort()).toEqual(UNROUTED_WARNING_CODES);
  });

  it('marks all swapper joints as none when no parts are selected', () => {
    const { index } = buildCatalogIndex(repoRoot);
    expect(index).not.toBeNull();
    const lookup = createCatalogLookup(index!);
    const frame = lookup.getFrame(SCENARIOS.clean.frame);
    expect(frame).toBeDefined();

    const result = evaluateBuildCompatibility([], { frame: frame! });
    const mapped = mapCompatibilityToJoints(result, []);
    expect(mapped.joints.map((j) => j.status)).toEqual(JOINT_ORDER.map(() => 'none'));
  });

  it('evaluates all three swapper SCENARIOS with zero unrouted findings', () => {
    const { index } = buildCatalogIndex(repoRoot);
    expect(index).not.toBeNull();
    const lookup = createCatalogLookup(index!);

    for (const [name, s] of Object.entries(SCENARIOS)) {
      const frame = lookup.getFrame(s.frame);
      expect(frame, `scenario ${name} frame`).toBeDefined();
      const stockFork = lookup.resolveStockFork(frame!);

      const selectedParts: CompatibilityPart[] = [];
      for (const id of [s.fork, s.wheelset, s.tire, s.brake]) {
        if (!id) continue;
        const part = lookup.getPart(id);
        expect(part, `scenario ${name} part ${id}`).toBeDefined();
        selectedParts.push(part!);
      }
      if (s.bundle) {
        const expanded = lookup.expandBundle(s.bundle);
        expect(expanded.length, `scenario ${name} bundle ${s.bundle}`).toBeGreaterThan(0);
        for (const part of expanded) {
          selectedParts.push(part);
        }
      }

      const result = evaluateBuildCompatibility(selectedParts, {
        frame: frame!,
        ...(stockFork ? { stockFork } : {}),
      });
      const mapped = mapCompatibilityToJoints(result, selectedParts);
      expect(mapped.other, `scenario ${name} unrouted findings`).toEqual([]);

      if (name === 'clean') {
        expect(result.status).toBe('compatible');
        expect(result.mismatches).toEqual([]);
      } else if (name === 'warning') {
        expect(result.mismatches).toEqual([]);
        expect(result.warnings.length).toBeGreaterThan(0);
      } else if (name === 'conflict') {
        expect(result.status).toBe('mismatch');
        expect(result.mismatches.length).toBeGreaterThan(0);
      }
    }
  });

  it('maps every compatibility verdict status to distinct verdictDisplay labels', () => {
    const fits = verdictDisplay({ status: 'compatible', warnings: [] });
    const warn = verdictDisplay({ status: 'compatible', warnings: [{}] });
    const partial = verdictDisplay({ status: 'no_known_conflicts', warnings: [] });
    const mismatch = verdictDisplay({ status: 'mismatch', warnings: [] });
    const unknown = verdictDisplay({ status: 'unknown', warnings: [] });

    expect(fits).toEqual({ label: 'Fits', variant: 'ok' });
    expect(warn).toEqual({ label: 'Warn', variant: 'warn' });
    expect(partial).toEqual({ label: 'Partial check', variant: '' });
    expect(mismatch).toEqual({ label: 'Mismatch', variant: 'err' });
    expect(unknown).toEqual({ label: 'Unknown', variant: '' });

    const labels = [fits, warn, partial, mismatch, unknown].map((x) => x!.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('keeps canonical VERDICT_DESCRIPTIONS aligned across quickstart, glossary, and docs', () => {
    const docsToCheck = [
      'site/quickstart.html',
      'site/glossary.html',
      'docs/CONSUMING_CATALOG.md',
    ];
    for (const rel of docsToCheck) {
      const content = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      for (const [status, description] of Object.entries(VERDICT_DESCRIPTIONS)) {
        expect(content, `${rel} missing canonical description for "${status}"`).toContain(
          description,
        );
      }
    }
  });
});
