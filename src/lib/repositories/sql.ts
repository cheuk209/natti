export function encodeJson(v: unknown): string {
  return JSON.stringify(v);
}

export function decodeStringArray(v: string | null | undefined): string[] {
  if (v == null) return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function decodeObject<T>(v: string | null | undefined): T | null {
  if (v == null || v === '') return null;
  try {
    return JSON.parse(v) as T;
  } catch {
    return null;
  }
}

export function toNullableInt(v: number | null | undefined): number | null {
  return v == null ? null : v;
}

export function toNullableNumber(v: number | null | undefined): number | null {
  return v == null ? null : v;
}
