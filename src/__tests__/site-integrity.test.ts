import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const VIRTUAL_SITE_OUTPUTS: Readonly<Record<string, string>> = {
  'catalog-v0.1.json': 'catalog',
  'v0.1/compatibility.js': 'src/compatibility.ts',
  'v0.1/family.js': 'src/family.ts',
  'v0.1/catalogIndex.js': 'src/catalogIndex.ts',
};

function isExternalOrIgnored(ref: string): boolean {
  return (
    ref.length === 0 ||
    ref.startsWith('http://') ||
    ref.startsWith('https://') ||
    ref.startsWith('mailto:') ||
    ref.startsWith('#') ||
    ref.startsWith('data:') ||
    ref.startsWith('javascript:')
  );
}

function siteTargetExists(siteRelPath: string): boolean {
  const normalized = path.posix.normalize(siteRelPath).replace(/^\/+/, '');
  if (normalized === '' || normalized === '.') {
    return fs.existsSync(path.join(repoRoot, 'site', 'index.html'));
  }
  const clean = normalized.replace(/\/+$/, '');
  const virtualSource = VIRTUAL_SITE_OUTPUTS[clean];
  if (virtualSource) {
    return fs.existsSync(path.join(repoRoot, virtualSource));
  }
  if (clean.startsWith('v0.1/')) {
    const specRel = clean.slice('v0.1/'.length);
    return fs.existsSync(path.join(repoRoot, 'spec', 'v0.1', specRel));
  }
  const siteCandidate = path.join(repoRoot, 'site', clean);
  if (fs.existsSync(siteCandidate)) {
    const stat = fs.statSync(siteCandidate);
    if (stat.isFile()) {
      return true;
    }
    if (stat.isDirectory()) {
      return fs.existsSync(path.join(siteCandidate, 'index.html'));
    }
  }
  return false;
}

describe('site script syntax and local-link integrity', () => {
  it('passes node --check for all inline HTML scripts and site/js modules', () => {
    const siteDir = path.join(repoRoot, 'site');
    const htmlFiles = fs
      .readdirSync(siteDir)
      .filter((name) => name.endsWith('.html'))
      .sort();
    expect(htmlFiles.length).toBeGreaterThan(0);

    let checkedScripts = 0;
    for (const fileName of htmlFiles) {
      const html = fs.readFileSync(path.join(siteDir, fileName), 'utf8');
      for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
        const attrs = match[1] ?? '';
        if (/\bsrc\s*=/.test(attrs)) {
          continue;
        }
        const typeMatch = attrs.match(/\btype\s*=\s*["']([^"']+)["']/i);
        const scriptType = typeMatch ? typeMatch[1].toLowerCase() : '';
        if (scriptType === 'application/ld+json' || scriptType === 'application/json') {
          JSON.parse(match[2]);
          checkedScripts += 1;
          continue;
        }
        const inputType = scriptType === 'module' ? 'module' : 'commonjs';
        execFileSync(process.execPath, ['--check', `--input-type=${inputType}`], {
          input: match[2],
          encoding: 'utf8',
          stdio: ['pipe', 'pipe', 'pipe'],
        });
        checkedScripts += 1;
      }
    }
    expect(checkedScripts).toBeGreaterThan(0);

    const jsDir = path.join(siteDir, 'js');
    const jsFiles = fs
      .readdirSync(jsDir)
      .filter((name) => name.endsWith('.js'))
      .sort();
    expect(jsFiles.length).toBeGreaterThan(0);
    for (const fileName of jsFiles) {
      execFileSync(process.execPath, ['--check', path.join(jsDir, fileName)], {
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    }
  });

  it('resolves every relative href, src, and static module import under site/', () => {
    const siteDir = path.join(repoRoot, 'site');
    const htmlFiles = fs
      .readdirSync(siteDir)
      .filter((name) => name.endsWith('.html'))
      .sort();
    const broken: string[] = [];

    for (const fileName of htmlFiles) {
      const content = fs.readFileSync(path.join(siteDir, fileName), 'utf8');
      for (const match of content.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
        const raw = match[1].trim();
        if (isExternalOrIgnored(raw)) {
          continue;
        }
        const cleaned = raw.split('#')[0].split('?')[0];
        if (!cleaned) {
          continue;
        }
        const target = path.posix.join('.', cleaned);
        if (!siteTargetExists(target)) {
          broken.push(`site/${fileName}: ${raw} -> ${target}`);
        }
      }
      for (const scriptMatch of content.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
        const attrs = scriptMatch[1] ?? '';
        if (/\bsrc\s*=/.test(attrs)) {
          continue;
        }
        const typeMatch = attrs.match(/\btype\s*=\s*["']([^"']+)["']/i);
        const scriptType = typeMatch ? typeMatch[1].toLowerCase() : '';
        if (scriptType !== 'module') {
          continue;
        }
        for (const match of scriptMatch[2].matchAll(
          /\b(?:import|export)\b[^'"]*?\bfrom\s+["'](\.{1,2}\/[^"']+)["']/g,
        )) {
          const raw = match[1].trim();
          const cleaned = raw.split('#')[0].split('?')[0];
          const target = path.posix.join('.', cleaned);
          if (!siteTargetExists(target)) {
            broken.push(`site/${fileName}: import ${raw} -> ${target}`);
          }
        }
      }
    }

    const jsDir = path.join(siteDir, 'js');
    const jsFiles = fs
      .readdirSync(jsDir)
      .filter((name) => name.endsWith('.js'))
      .sort();
    for (const fileName of jsFiles) {
      const content = fs.readFileSync(path.join(jsDir, fileName), 'utf8');
      for (const match of content.matchAll(/\b(?:import|export)\b[^'"]*?\bfrom\s+["'](\.{1,2}\/[^"']+)["']/g)) {
        const raw = match[1].trim();
        const cleaned = raw.split('#')[0].split('?')[0];
        const target = path.posix.join('js', cleaned);
        if (!siteTargetExists(target)) {
          broken.push(`site/js/${fileName}: import ${raw} -> ${target}`);
        }
      }
    }

    expect(broken).toEqual([]);
  });
});
