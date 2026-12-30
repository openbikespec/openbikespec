import Ajv2020Module, { type ErrorObject, type ValidateFunction } from 'ajv/dist/2020.js';
import commonSchema from '../spec/v0.1/common.schema.json' with { type: 'json' };
import frameSchema from '../spec/v0.1/frame.schema.json' with { type: 'json' };
import frameFamilySchema from '../spec/v0.1/frame-family.schema.json' with { type: 'json' };
import partSchema from '../spec/v0.1/part.schema.json' with { type: 'json' };
import partFamilySchema from '../spec/v0.1/part-family.schema.json' with { type: 'json' };
import bundleSchema from '../spec/v0.1/bundle.schema.json' with { type: 'json' };
import buildSchema from '../spec/v0.1/build.schema.json' with { type: 'json' };
import catalogIndexSchema from '../spec/v0.1/catalog-index.schema.json' with { type: 'json' };
import catalogFamiliesIndexSchema from '../spec/v0.1/catalog-families-index.schema.json' with { type: 'json' };
import {
  runLayer2Validation,
  validateCatalogHygiene,
  type ValidationIssue,
  type ValidationResult,
} from './specRules.js';
import type { CatalogKind, SpecKind } from './types.js';

export type { ValidationIssue, ValidationResult } from './specRules.js';

export interface OpenBikeSpecSchemas {
  common: Record<string, unknown>;
  frame: Record<string, unknown>;
  frameFamily?: Record<string, unknown>;
  part: Record<string, unknown>;
  partFamily?: Record<string, unknown>;
  bundle: Record<string, unknown>;
  build: Record<string, unknown>;
  catalogIndex?: Record<string, unknown>;
  catalogFamiliesIndex?: Record<string, unknown>;
}

const Ajv2020Ctor =
  (Ajv2020Module as unknown as {
    default?: typeof Ajv2020Module.Ajv2020;
    Ajv2020?: typeof Ajv2020Module.Ajv2020;
  }).default ?? Ajv2020Module.Ajv2020;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSpecKind(value: unknown): value is SpecKind {
  return (
    value === 'frame' ||
    value === 'frame_family' ||
    value === 'part' ||
    value === 'part_family' ||
    value === 'bundle' ||
    value === 'build'
  );
}

function mapAjvErrors(
  ajvErrors: ErrorObject[] | null | undefined,
  options: { mapAdditionalPropsToCatalogCode?: boolean } = {},
): ValidationIssue[] {
  if (!ajvErrors || ajvErrors.length === 0) {
    return [];
  }
  return ajvErrors.map((err) => {
    if (options.mapAdditionalPropsToCatalogCode && err.keyword === 'additionalProperties') {
      const prop = String((err.params as { additionalProperty?: string }).additionalProperty ?? '');
      const base = err.instancePath || '';
      return {
        layer: 2,
        path: `${base}/${prop}`,
        message: `Unknown property "${prop}" is not allowed in catalog records (place custom fields inside extensions).`,
        code: 'CATALOG_UNKNOWN_PROPERTY',
      };
    }
    return {
      layer: 1,
      path: err.instancePath || '/',
      message: err.message ?? 'Schema validation error',
      code: err.keyword.toUpperCase(),
    };
  });
}

/**
 * Recursively derives a strict JSON Schema from an open wire schema by flipping
 * `additionalProperties: true` to `false` everywhere except inside `$defs.Extensions`.
 * Object-valued `additionalProperties` (such as `Interface.params`) stay intact.
 */
function makeStrictSchema(node: unknown, insideExtensions = false): unknown {
  if (Array.isArray(node)) {
    return node.map((item) => makeStrictSchema(item, insideExtensions));
  }
  if (!isRecord(node)) {
    return node;
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === 'additionalProperties' && value === true && !insideExtensions) {
      out[key] = false;
    } else if (key === 'Extensions' && isRecord(value)) {
      out[key] = makeStrictSchema(value, true);
    } else {
      out[key] = makeStrictSchema(value, insideExtensions);
    }
  }
  return out;
}

function getDefaultSchemas(): OpenBikeSpecSchemas {
  return {
    common: commonSchema as unknown as Record<string, unknown>,
    frame: frameSchema as unknown as Record<string, unknown>,
    frameFamily: frameFamilySchema as unknown as Record<string, unknown>,
    part: partSchema as unknown as Record<string, unknown>,
    partFamily: partFamilySchema as unknown as Record<string, unknown>,
    bundle: bundleSchema as unknown as Record<string, unknown>,
    build: buildSchema as unknown as Record<string, unknown>,
    catalogIndex: catalogIndexSchema as unknown as Record<string, unknown>,
    catalogFamiliesIndex: catalogFamiliesIndexSchema as unknown as Record<string, unknown>,
  };
}

export function createSpecValidator(
  schemas: OpenBikeSpecSchemas,
): (doc: unknown) => ValidationResult {
  const ajv = new Ajv2020Ctor({
    allErrors: true,
    allowUnionTypes: true,
  });

  ajv.addSchema(schemas.common);
  const validators: Record<SpecKind, ValidateFunction> = {
    frame: ajv.compile(schemas.frame),
    frame_family: ajv.compile(schemas.frameFamily ?? (frameFamilySchema as unknown as Record<string, unknown>)),
    part: ajv.compile(schemas.part),
    part_family: ajv.compile(schemas.partFamily ?? (partFamilySchema as unknown as Record<string, unknown>)),
    bundle: ajv.compile(schemas.bundle),
    build: ajv.compile(schemas.build),
  };

  return (doc: unknown): ValidationResult => {
    if (!isRecord(doc)) {
      return {
        valid: false,
        kind: null,
        errors: [
          {
            layer: 1,
            path: '/',
            message: 'Document must be a JSON object.',
            code: 'TYPE',
          },
        ],
        warnings: [],
      };
    }

    const kind = doc.kind;
    if (!isSpecKind(kind)) {
      return {
        valid: false,
        kind: null,
        errors: [
          {
            layer: 1,
            path: '/kind',
            message: 'Document kind must be "frame", "frame_family", "part", "part_family", "bundle", or "build".',
            code: 'ENUM',
          },
        ],
        warnings: [],
      };
    }

    const validate = validators[kind];
    const ok = validate(doc);
    const layer1Errors = ok ? [] : mapAjvErrors(validate.errors);
    const layer2 = runLayer2Validation(doc, kind);
    const errors = [...layer1Errors, ...layer2.errors];

    return {
      valid: errors.length === 0,
      kind,
      errors,
      warnings: layer2.warnings,
    };
  };
}

let cachedDefaultValidator: ((doc: unknown) => ValidationResult) | null = null;
let cachedCatalogValidators: Record<CatalogKind, ValidateFunction> | null = null;
let cachedIndexValidator: ValidateFunction | null = null;
let cachedFamiliesIndexValidator: ValidateFunction | null = null;

function getCatalogValidators(): Record<CatalogKind, ValidateFunction> {
  if (!cachedCatalogValidators) {
    const schemas = getDefaultSchemas();
    const ajv = new Ajv2020Ctor({
      allErrors: true,
      allowUnionTypes: true,
    });
    ajv.addSchema(makeStrictSchema(schemas.common) as Record<string, unknown>);
    cachedCatalogValidators = {
      frame: ajv.compile(makeStrictSchema(schemas.frame) as Record<string, unknown>),
      frame_family: ajv.compile(makeStrictSchema(schemas.frameFamily!) as Record<string, unknown>),
      part: ajv.compile(makeStrictSchema(schemas.part) as Record<string, unknown>),
      part_family: ajv.compile(makeStrictSchema(schemas.partFamily!) as Record<string, unknown>),
      bundle: ajv.compile(makeStrictSchema(schemas.bundle) as Record<string, unknown>),
    };
  }
  return cachedCatalogValidators;
}

/**
 * Validates an OpenBikeSpec document (compiles Ajv schemas lazily on first call).
 */
export function validateDocument(doc: unknown): ValidationResult {
  if (!cachedDefaultValidator) {
    cachedDefaultValidator = createSpecValidator(getDefaultSchemas());
  }
  return cachedDefaultValidator(doc);
}

/**
 * Validates an official catalog record using strict JSON Schemas derived from the wire schemas
 * (rejecting unknown keys outside extensions), plus Layer 2 rules and catalog hygiene checks.
 */
export function validateCatalogRecord(doc: unknown, expectedKind: CatalogKind): ValidationResult {
  if (!isRecord(doc)) {
    return {
      valid: false,
      kind: null,
      errors: [{ layer: 1, path: '/', message: 'Document must be a JSON object.', code: 'TYPE' }],
      warnings: [],
    };
  }

  const validator = getCatalogValidators()[expectedKind];
  const ok = validator(doc);
  const schemaErrors = ok
    ? []
    : mapAjvErrors(validator.errors, { mapAdditionalPropsToCatalogCode: true });
  const layer2 = runLayer2Validation(doc, expectedKind);
  const hygieneErrors = validateCatalogHygiene(doc, expectedKind);
  const errors = [...schemaErrors, ...layer2.errors, ...hygieneErrors];

  return {
    valid: errors.length === 0,
    kind: doc.kind === expectedKind ? expectedKind : null,
    errors,
    warnings: layer2.warnings,
  };
}

/**
 * Validates a compiled dist/catalog-v0.1.json index against catalog-index.schema.json.
 */
export function validateCatalogIndex(doc: unknown): ValidationResult {
  if (!cachedIndexValidator) {
    const schemas = getDefaultSchemas();
    const ajv = new Ajv2020Ctor({
      allErrors: true,
      allowUnionTypes: true,
    });
    ajv.addSchema(schemas.common);
    ajv.addSchema(schemas.frame);
    ajv.addSchema(schemas.part);
    ajv.addSchema(schemas.bundle);
    cachedIndexValidator = ajv.compile(schemas.catalogIndex!);
  }
  const ok = cachedIndexValidator(doc);
  const errors = ok ? [] : mapAjvErrors(cachedIndexValidator.errors);
  return {
    valid: errors.length === 0,
    kind: null,
    errors,
    warnings: [],
  };
}

/**
 * Validates a compiled dist/catalog-families-v0.1.json index against catalog-families-index.schema.json.
 */
export function validateCatalogFamiliesIndex(doc: unknown): ValidationResult {
  if (!cachedFamiliesIndexValidator) {
    const schemas = getDefaultSchemas();
    const ajv = new Ajv2020Ctor({
      allErrors: true,
      allowUnionTypes: true,
    });
    ajv.addSchema(schemas.common);
    ajv.addSchema(schemas.frame);
    ajv.addSchema(schemas.frameFamily!);
    ajv.addSchema(schemas.part);
    ajv.addSchema(schemas.partFamily!);
    ajv.addSchema(schemas.bundle);
    cachedFamiliesIndexValidator = ajv.compile(schemas.catalogFamiliesIndex!);
  }
  const ok = cachedFamiliesIndexValidator(doc);
  const errors = ok ? [] : mapAjvErrors(cachedFamiliesIndexValidator.errors);
  return {
    valid: errors.length === 0,
    kind: null,
    errors,
    warnings: [],
  };
}
