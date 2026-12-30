#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { runCatalogAudit } from '../node/audit.js';
import {
  checkCatalogFormatting,
  validateCatalog,
  validateFixtures,
  writeCatalogIndex,
} from '../node/catalog.js';
import { runCompatCheck } from '../node/compatCli.js';
import { validateDocument } from '../validator.js';

function parseArgs(argv: readonly string[]): {
  positional: string[];
  flags: Record<string, string | boolean>;
} {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i += 1;
      }
    } else {
      positional.push(token);
    }
  }
  return { positional, flags };
}

function stringFlag(flags: Record<string, string | boolean>, name: string): string | undefined {
  const value = flags[name];
  return typeof value === 'string' ? value : undefined;
}

function cmdValidateFiles(files: readonly string[]): void {
  let failures = 0;
  for (const file of files) {
    const resolved = path.resolve(file);
    let doc: unknown;
    try {
      doc = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    } catch (err) {
      failures += 1;
      console.error(`FAIL (JSON parse): ${file} — ${err instanceof Error ? err.message : String(err)}`);
      continue;
    }
    const result = validateDocument(doc);
    if (!result.valid) {
      failures += 1;
      console.error(`FAIL: ${file}`);
      for (const err of result.errors) {
        console.error(`  [L${err.layer}] ${err.path} [${err.code}]: ${err.message}`);
      }
    } else {
      const warnText = result.warnings.length > 0 ? ` (${result.warnings.length} warnings)` : '';
      console.log(`PASS: ${file}${warnText}`);
      for (const warn of result.warnings) {
        console.warn(`  [L${warn.layer} warn] ${warn.path} [${warn.code}]: ${warn.message}`);
      }
    }
  }
  if (failures > 0) {
    process.exit(1);
  }
}

function cmdValidateCatalog(rootDir: string): void {
  const fixtures = validateFixtures(rootDir);
  let failures = fixtures.failures;

  for (const item of fixtures.results) {
    if (!item.passed) {
      console.error(`FAIL (expected ${item.expected}): ${item.rel}`);
      for (const err of item.errors) {
        console.error(`  [L${err.layer}] ${err.path} [${err.code}]: ${err.message}`);
      }
      for (const warn of item.warnings) {
        console.error(`  [L${warn.layer} warn] ${warn.path} [${warn.code}]: ${warn.message}`);
      }
    } else if (item.expected === 'valid') {
      const warnText = item.warnings.length > 0 ? ` (${item.warnings.length} warnings)` : '';
      console.log(`PASS (valid fixture): ${item.rel}${warnText}`);
    } else {
      console.log(
        `PASS (invalid rejected): ${item.rel} (${item.expectedCode ?? item.errors[0]?.code ?? 'ERROR'})`,
      );
    }
  }

  const catalog = validateCatalog(rootDir);
  failures += catalog.failures;
  for (const item of catalog.fileResults) {
    if (item.errors.length > 0 || item.warnings.length > 0) {
      console.error(`FAIL (catalog ${item.kind}): ${item.rel}`);
      for (const err of item.errors) {
        console.error(`  [L${err.layer}] ${err.path} [${err.code}]: ${err.message}`);
      }
      for (const warn of item.warnings) {
        console.error(`  [L${warn.layer} warn] ${warn.path} [${warn.code}]: ${warn.message}`);
      }
    } else {
      console.log(`PASS (catalog ${item.kind}): ${item.rel}`);
    }
  }

  console.log(
    `\nValidation summary: ${fixtures.validCount} valid fixtures, ${fixtures.invalidCount} invalid fixtures, ${catalog.records.frame.length} frames (${catalog.records.frameFamily.length} families), ${catalog.records.part.length} parts (${catalog.records.partFamily.length} families), ${catalog.records.bundle.length} bundles, ${failures} failures.`,
  );

  if (failures > 0) {
    process.exit(1);
  }
}

function cmdFormatCheck(rootDir: string): void {
  const result = checkCatalogFormatting(rootDir);
  if (!result.valid) {
    console.error('Formatting check failed (expected 2-space JSON + trailing newline):');
    for (const rel of result.unformatted) {
      console.error(`  ${rel}`);
    }
    process.exit(1);
  }
  console.log('Formatting check passed.');
}

function cmdBuildIndex(rootDir: string): void {
  const { catalog, outPath, familiesOutPath, index, familiesIndex } = writeCatalogIndex(rootDir);
  if (!index || !outPath || !familiesIndex || !familiesOutPath) {
    console.error(`Refusing to build catalog index: ${catalog.failures} validation failure(s).`);
    for (const item of catalog.fileResults) {
      for (const err of item.errors) {
        console.error(`  ${item.rel} [L${err.layer}] ${err.path}: ${err.message}`);
      }
      for (const warn of item.warnings) {
        console.error(`  ${item.rel} [L${warn.layer} warn] ${warn.path}: ${warn.message}`);
      }
    }
    process.exit(1);
  }
  console.log(
    `Built ${path.relative(rootDir, outPath).split(path.sep).join('/')}: ${index.frames.length} frame(s), ${index.parts.length} part(s), ${index.bundles.length} bundle(s) (asOf ${index.generatedAt}, sha256:${index.contentHash.slice(0, 12)}).`,
  );
  console.log(
    `Built ${path.relative(rootDir, familiesOutPath).split(path.sep).join('/')}: ${familiesIndex.frames.length} standalone frame(s), ${familiesIndex.frameFamilies.length} frame famil(ies), ${familiesIndex.parts.length} standalone part(s), ${familiesIndex.partFamilies.length} part famil(ies), ${familiesIndex.bundles.length} bundle(s) (asOf ${familiesIndex.generatedAt}, sha256:${familiesIndex.contentHash.slice(0, 12)}).`,
  );
}

function cmdCompat(
  rootDir: string,
  itemRefs: readonly string[],
  flags: Record<string, string | boolean>,
): void {
  const report = runCompatCheck({
    rootDir,
    indexPath: stringFlag(flags, 'index'),
    frameRef: stringFlag(flags, 'frame'),
    itemRefs,
  });

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    for (const item of report.validationWarnings) {
      console.warn(
        `  [L${item.warning.layer} warn] ${item.source} ${item.warning.path} [${item.warning.code}]: ${item.warning.message}`,
      );
    }
    if (report.frameId) {
      console.log(`Frame: ${report.frameId}`);
      console.log(
        `Stock suspension: fork=${report.stockForkId ?? 'none'}, shock=${report.stockShockId ?? 'none'}`,
      );
    }
    console.log(
      `Status: ${report.result.status} (checked: ${report.result.checkedParts}, unknown: ${report.result.unknownParts})`,
    );
    if (report.result.mismatches.length > 0) {
      console.log('Mismatches:');
      for (const mismatch of report.result.mismatches) {
        const peer = mismatch.peerPartName ? ` <-> ${mismatch.peerPartName}` : '';
        console.log(
          `  - ${mismatch.partName}${peer} [${mismatch.comparison.key}]: ${mismatch.comparison.reason ?? 'Incompatible'}`,
        );
      }
    }
    if (report.result.warnings.length > 0) {
      console.log('Warnings:');
      for (const warning of report.result.warnings) {
        const peer = warning.peerPartName ? ` <-> ${warning.peerPartName}` : '';
        console.log(`  - ${warning.partName}${peer} [${warning.code}]: ${warning.message}`);
      }
    }
  }

  if (report.result.status === 'mismatch') {
    process.exit(1);
  }
}

function cmdAudit(
  rootDir: string,
  fileRefs: readonly string[],
  flags: Record<string, string | boolean>,
): void {
  const report = runCatalogAudit({
    rootDir,
    fileRefs: flags.catalog ? undefined : fileRefs,
  });

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  const scopeNote =
    report.summary.scopedFiles !== null ? ` (scoped to ${report.summary.scopedFiles} file(s))` : '';
  console.log(
    `Catalog audit: ${report.summary.frames} frames (${report.summary.frameFamilies} families), ${report.summary.parts} parts (${report.summary.partFamilies} families), ${report.summary.bundles} bundles${scopeNote}`,
  );
  console.log(
    `Coverage: frameWeight=${report.coverage.frameWeightGrams.percent}% (${report.coverage.frameWeightGrams.filled}/${report.coverage.frameWeightGrams.total}), frameOrigin=${report.coverage.frameOriginCountries.percent}%, frameDrivetrain=${report.coverage.frameDrivetrain.percent}%, partWeight=${report.coverage.partWeightGrams.percent}%, partOrigin=${report.coverage.partOriginCountries.percent}%, rimWheelHookless=${report.coverage.rimWheelHookless.percent}%, tireHookless=${report.coverage.tireHooklessCompatible.percent}%`,
  );
  if (report.missingSecondaryDimensions.length > 0) {
    console.log(`Missing secondary dimensions (${report.missingSecondaryDimensions.length}):`);
    for (const item of report.missingSecondaryDimensions) {
      console.log(`  - ${item.rel} (${item.partType}): ${item.missingFields.join(', ')}`);
    }
  }
  if (report.siblingDrift.length > 0) {
    console.log(`Sibling drift (${report.siblingDrift.length}):`);
    for (const item of report.siblingDrift) {
      const dist = Object.entries(item.values)
        .map(([val, owners]) => `${val} (${owners.length})`)
        .join(' vs ');
      console.log(`  - [${item.kind}] ${item.groupKey} ${item.field}: ${dist}`);
    }
  }
  if (report.geometrySanity.length > 0) {
    console.log(`Geometry sanity flags (${report.geometrySanity.length}):`);
    for (const item of report.geometrySanity) {
      console.log(
        `  - ${item.rel}: wheelbase=${item.wheelbaseMm}mm, expected=${item.expectedWheelbaseMm}mm (delta=${item.deltaMm}mm)`,
      );
    }
  }
  if (report.seatpostAxialSanity.length > 0) {
    console.log(`Seatpost axial sanity flags (${report.seatpostAxialSanity.length}):`);
    for (const item of report.seatpostAxialSanity) {
      console.log(
        `  - ${item.rel}: length=${item.lengthMm}mm, fullInsertion+stack=${item.sumMm}mm (${item.fullInsertionMm}+${item.stackHeightMm}, delta=${item.deltaMm}mm)`,
      );
    }
  }
  if (report.unknownCompatibilityParts.length > 0) {
    console.log(`Unknown compatibility parts (${report.unknownCompatibilityParts.length}):`);
    for (const item of report.unknownCompatibilityParts) {
      console.log(`  - ${item.rel} (${item.partType}): ${item.reason}`);
    }
  }
  if (report.blockedSourceHosts.length > 0) {
    console.log(`Blocked source hosts (${report.blockedSourceHosts.length}):`);
    for (const item of report.blockedSourceHosts) {
      console.log(`  - ${item.rel} (${item.kind}): ${item.host} (${item.sourceUrl})`);
    }
  }
}

function printHelp(): void {
  console.log(
    [
      'OpenBikeSpec CLI (openbikespec)',
      '',
      'Commands:',
      '  openbikespec validate <file...>                  Validate OpenBikeSpec JSON files',
      '  openbikespec validate --catalog [--root <dir>]   Validate fixtures and catalog repo',
      '  openbikespec audit [--catalog | <file...>] [--root <dir>] [--json]  Audit coverage, drift, and geometry sanity',
      '  openbikespec compat [--frame <id|file>] [--index <file>] [--root <dir>] [--json] <part|bundle...>',
      '  openbikespec format-check [--root <dir>]         Check canonical JSON formatting in catalog/',
      '  openbikespec build-index [--root <dir>]          Compile and verify dist/catalog-v0.1.json and dist/catalog-families-v0.1.json',
    ].join('\n'),
  );
}

function main(): void {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const [command, ...rest] = positional;
  const rootDir = path.resolve(stringFlag(flags, 'root') ?? process.cwd());

  if (!command || command === 'help' || flags.help) {
    printHelp();
    return;
  }

  if (command === 'validate') {
    if (flags.catalog) {
      cmdValidateCatalog(rootDir);
    } else if (rest.length > 0) {
      cmdValidateFiles(rest);
    } else {
      throw new Error('Usage: openbikespec validate <file...> OR openbikespec validate --catalog');
    }
  } else if (command === 'audit') {
    cmdAudit(rootDir, rest, flags);
  } else if (command === 'compat') {
    cmdCompat(rootDir, rest, flags);
  } else if (command === 'format-check') {
    cmdFormatCheck(rootDir);
  } else if (command === 'build-index') {
    cmdBuildIndex(rootDir);
  } else {
    printHelp();
    process.exit(1);
  }
}

try {
  main();
} catch (err: unknown) {
  console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
