import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

interface RetiredTokenEntry {
  id: string;
  pattern: string;
  flags?: string;
  replacedBy?: string;
  reason: string;
  allowFiles?: string[];
}

interface RetiredTokensRegistry {
  specVersion: string;
  tokens: RetiredTokenEntry[];
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const ALWAYS_SKIP = new Set([
  'CHANGELOG.md',
  'spec/v0.1/retired-tokens.json',
  'src/__tests__/retired-tokens.test.ts',
]);

function walkFiles(target: string): string[] {
  const full = path.join(repoRoot, target);
  if (!fs.existsSync(full)) {
    return [];
  }
  const stat = fs.statSync(full);
  if (stat.isFile()) {
    return [full];
  }
  const out: string[] = [];
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const child = path.join(target, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(child));
    } else if (entry.isFile()) {
      out.push(path.join(repoRoot, child));
    }
  }
  return out;
}

describe('retired tokens stale-copy guard', () => {
  it('contains zero retired tokens across site/, docs/, README.md, and src/', () => {
    const registry = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'spec', 'v0.1', 'retired-tokens.json'), 'utf8'),
    ) as RetiredTokensRegistry;
    expect(registry.tokens.length).toBeGreaterThan(0);

    const files = [
      ...walkFiles('site'),
      ...walkFiles('docs'),
      ...walkFiles('README.md'),
      ...walkFiles('src'),
    ];
    const violations: string[] = [];

    for (const filePath of files) {
      const rel = path.relative(repoRoot, filePath).split(path.sep).join('/');
      if (ALWAYS_SKIP.has(rel)) {
        continue;
      }
      const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
      for (const token of registry.tokens) {
        if (token.allowFiles?.includes(rel)) {
          continue;
        }
        const re = new RegExp(token.pattern, token.flags ?? '');
        for (let i = 0; i < lines.length; i += 1) {
          const match = lines[i].match(re);
          if (match) {
            const hint = token.replacedBy ? ` (use ${token.replacedBy})` : '';
            violations.push(`${rel}:${i + 1}: matched "${match[0]}" [${token.id}]${hint}`);
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
