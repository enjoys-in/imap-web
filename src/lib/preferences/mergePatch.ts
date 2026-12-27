export type JsonValue = string | number | boolean | null | JsonValue[] | JsonObject;

export interface JsonObject {
  [key: string]: JsonValue;
}

export const isJsonObject = (value: unknown): value is JsonObject =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export const toJsonObject = (value: object): JsonObject => JSON.parse(JSON.stringify(value)) as JsonObject;

export function isSameJson(a: JsonValue | undefined, b: JsonValue | undefined): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((entry, index) => isSameJson(entry, b[index]));
  }
  if (!isJsonObject(a) || !isJsonObject(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => key in b && isSameJson(a[key], b[key]));
}

export function diffPatch(from: JsonObject, to: JsonObject): JsonObject | null {
  const patch: JsonObject = {};
  for (const [key, value] of Object.entries(to)) {
    const before = from[key];
    if (isSameJson(before, value)) continue;
    if (isJsonObject(before) && isJsonObject(value)) {
      const nested = diffPatch(before, value);
      if (nested) patch[key] = nested;
    } else {
      patch[key] = value;
    }
  }
  for (const key of Object.keys(from)) {
    if (!(key in to)) patch[key] = null;
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

export function applyPatch(base: JsonObject, patch: JsonObject): JsonObject {
  const next: JsonObject = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) {
      delete next[key];
    } else if (isJsonObject(value)) {
      const before = next[key];
      next[key] = applyPatch(isJsonObject(before) ? before : {}, value);
    } else {
      next[key] = value;
    }
  }
  return next;
}
