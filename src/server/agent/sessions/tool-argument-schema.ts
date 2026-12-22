/** JSON Schema subset enforced on model-supplied tool arguments.
    Supported: type (incl. unions, null, nullable), enum, const, required,
    properties, patternProperties, additionalProperties, items, min/maxItems,
    uniqueItems, min/maxLength, pattern, numeric bounds, multipleOf,
    allOf/anyOf/oneOf. Anything else ($ref, format, if/then...) is left to the
    application-owned validator of ToolExecutionPolicyEngine. */

export interface SchemaViolation {
  /** Dotted path of the offending argument; empty for the root object. */
  path: string;
  message: string;
}

type JsonSchema = Record<string, unknown>;

export function firstSchemaViolation(
  schema: JsonSchema,
  value: unknown,
  path = "",
): SchemaViolation | null {
  if (value === null && schema.nullable === true) return null;
  return typeViolation(schema, value, path) ??
    allowedValueViolation(schema, value, path) ??
    numberViolation(schema, value, path) ??
    stringViolation(schema, value, path) ??
    arrayViolation(schema, value, path) ??
    objectViolation(schema, value, path) ??
    compositionViolation(schema, value, path);
}

function typeViolation(
  schema: JsonSchema,
  value: unknown,
  path: string,
): SchemaViolation | null {
  const expected = Array.isArray(schema.type) ? schema.type : [schema.type];
  const types = expected.filter((item): item is string => typeof item === "string");
  if (types.length === 0 || types.some((type) => matchesType(value, type))) return null;
  return { path, message: `must be ${types.join(" or ")}` };
}

function allowedValueViolation(
  schema: JsonSchema,
  value: unknown,
  path: string,
): SchemaViolation | null {
  const notAllowed =
    (Array.isArray(schema.enum) && !schema.enum.some((item) => jsonEquals(item, value))) ||
    (Object.hasOwn(schema, "const") && !jsonEquals(schema.const, value));
  return notAllowed ? { path, message: "is not allowed" } : null;
}

function numberViolation(
  schema: JsonSchema,
  value: unknown,
  path: string,
): SchemaViolation | null {
  if (typeof value !== "number") return null;
  const step = finite(schema.multipleOf);
  const checks: Array<[boolean, string]> = [
    [value < (finite(schema.minimum) ?? -Infinity), "is below minimum"],
    [value > (finite(schema.maximum) ?? Infinity), "is above maximum"],
    [value <= (finite(schema.exclusiveMinimum) ?? -Infinity), "is below minimum"],
    [value >= (finite(schema.exclusiveMaximum) ?? Infinity), "is above maximum"],
    [step !== undefined && step > 0 && !isMultipleOf(value, step), `must be a multiple of ${step}`],
  ];
  return firstFailure(checks, path);
}

function stringViolation(
  schema: JsonSchema,
  value: unknown,
  path: string,
): SchemaViolation | null {
  if (typeof value !== "string") return null;
  const length = [...value].length;
  const pattern = typeof schema.pattern === "string" ? schema.pattern : undefined;
  return firstFailure([
    [length < (finite(schema.minLength) ?? 0), `must have at least ${schema.minLength} characters`],
    [length > (finite(schema.maxLength) ?? Infinity), `must have at most ${schema.maxLength} characters`],
    [pattern !== undefined && !matchesPattern(pattern, value), "does not match the required pattern"],
  ], path);
}

function arrayViolation(
  schema: JsonSchema,
  value: unknown,
  path: string,
): SchemaViolation | null {
  if (!Array.isArray(value)) return null;
  const sizeFailure = firstFailure([
    [value.length < (finite(schema.minItems) ?? 0), `must have at least ${schema.minItems} items`],
    [value.length > (finite(schema.maxItems) ?? Infinity), `must have at most ${schema.maxItems} items`],
    [schema.uniqueItems === true && hasDuplicates(value), "must not contain duplicates"],
  ], path);
  if (sizeFailure) return sizeFailure;
  const items = asSchema(schema.items);
  if (!items) return null;
  return firstOf(value, (item, index) => {
    return firstSchemaViolation(items, item, `${path}[${index}]`);
  });
}

function objectViolation(
  schema: JsonSchema,
  value: unknown,
  path: string,
): SchemaViolation | null {
  if (!isRecord(value)) return null;
  const required = Array.isArray(schema.required) ? schema.required : [];
  for (const key of required) {
    if (typeof key === "string" && ownValue(value, key) === undefined) {
      return { path: joinPath(path, key), message: "is required" };
    }
  }
  const entries = Object.entries(value).filter(([, item]) => item !== undefined);
  return firstOf(entries, ([key, item]) => {
    const itemPath = joinPath(path, key);
    const schemas = schemasForKey(schema, key);
    if (schemas.length === 0 && schema.additionalProperties === false) {
      return { path: itemPath, message: "is not an accepted argument" };
    }
    const additional = asSchema(schema.additionalProperties);
    const applied = schemas.length === 0 && additional ? [additional] : schemas;
    return firstOf(applied, (rule) => firstSchemaViolation(rule, item, itemPath));
  });
}

function compositionViolation(
  schema: JsonSchema,
  value: unknown,
  path: string,
): SchemaViolation | null {
  const failure = (rule: JsonSchema) => firstSchemaViolation(rule, value, path);
  const all = firstOf(schemaList(schema.allOf), failure);
  if (all) return all;
  const any = schemaList(schema.anyOf);
  if (any.length > 0 && any.every((rule) => failure(rule))) {
    return { path, message: "does not match any accepted shape" };
  }
  const one = schemaList(schema.oneOf);
  if (one.length > 0 && one.filter((rule) => !failure(rule)).length !== 1) {
    return { path, message: "must match exactly one accepted shape" };
  }
  return null;
}

/** Declared schemas for a key. An empty list means "not declared". */
function schemasForKey(schema: JsonSchema, key: string): JsonSchema[] {
  const matches: JsonSchema[] = [];
  if (isRecord(schema.properties) && Object.hasOwn(schema.properties, key)) {
    matches.push(asSchema(schema.properties[key]) ?? {});
  }
  if (isRecord(schema.patternProperties)) {
    for (const [pattern, rule] of Object.entries(schema.patternProperties)) {
      if (matchesPattern(pattern, key)) matches.push(asSchema(rule) ?? {});
    }
  }
  return matches;
}

function matchesType(value: unknown, expected: string): boolean {
  if (expected === "null") return value === null;
  if (expected === "integer") return Number.isInteger(value);
  if (expected === "array") return Array.isArray(value);
  if (expected === "object") return isRecord(value);
  return typeof value === expected;
}

/** Patterns come from the server-owned tool definition. A broken one fails
    closed: the argument is refused rather than silently accepted. */
function matchesPattern(pattern: string, value: string): boolean {
  try {
    return new RegExp(pattern, "u").test(value);
  } catch {
    return false;
  }
}

/** Compared as the decimals written in the JSON: 0.3 is a multiple of 0.1, and
    no tolerance has to grow with the size of the number. */
function isMultipleOf(value: number, step: number): boolean {
  if (!Number.isFinite(value)) return false;
  const left = toDecimal(value);
  const right = toDecimal(step);
  const exponent = Math.min(left.exponent, right.exponent);
  const scale = (decimal: { digits: bigint; exponent: number }) => {
    return decimal.digits * 10n ** BigInt(decimal.exponent - exponent);
  };
  return scale(left) % scale(right) === 0n;
}

function toDecimal(value: number): { digits: bigint; exponent: number } {
  const [mantissa = "0", exponent = "0"] = value.toExponential().split("e");
  const [whole = "0", fraction = ""] = mantissa.split(".");
  return {
    digits: BigInt(whole + fraction),
    exponent: Number(exponent) - fraction.length,
  };
}

function hasDuplicates(items: readonly unknown[]): boolean {
  return items.some((item, index) => {
    return items.slice(index + 1).some((other) => jsonEquals(item, other));
  });
}

function jsonEquals(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length &&
      left.every((item, index) => jsonEquals(item, right[index]));
  }
  if (!isRecord(left) || !isRecord(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length &&
    keys.every((key) => Object.hasOwn(right, key) && jsonEquals(left[key], right[key]));
}

function firstFailure(
  checks: ReadonlyArray<[boolean, string]>,
  path: string,
): SchemaViolation | null {
  const failed = checks.find(([isFailure]) => isFailure);
  return failed ? { path, message: failed[1] } : null;
}

function firstOf<T>(
  items: readonly T[],
  check: (item: T, index: number) => SchemaViolation | null,
): SchemaViolation | null {
  for (const [index, item] of items.entries()) {
    const violation = check(item, index);
    if (violation) return violation;
  }
  return null;
}

function schemaList(value: unknown): JsonSchema[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function asSchema(value: unknown): JsonSchema | null {
  return isRecord(value) ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function ownValue(value: Record<string, unknown>, key: string): unknown {
  return Object.hasOwn(value, key) ? value[key] : undefined;
}

function finite(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function joinPath(path: string, key: string): string {
  return path ? `${path}.${key}` : key;
}
