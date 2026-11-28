'use client';

export type AvatarOptionValue = string | number | boolean;
export type AvatarOptions = Record<string, AvatarOptionValue>;

export function newSeedClient(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Strips empty-string selects and non-primitive values before sending to /generate. */
export function cleanAvatarOptions(options: AvatarOptions): AvatarOptions {
  const out: AvatarOptions = {};
  for (const [key, value] of Object.entries(options)) {
    if (value === '') continue;
    if (typeof value === 'string' || typeof value === 'boolean') {
      out[key] = value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      out[key] = value;
    }
  }
  return out;
}

/** Safely deserializes stored options from sessionStorage. */
export function parseStoredOptions(raw: string | null): AvatarOptions {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return cleanAvatarOptions(parsed as AvatarOptions);
  } catch {
    return {};
  }
}

/**
 * The generate endpoint returns SVG text on success and a JSON error object
 * on failure. Reading every response as JSON throws "Unexpected token '<'"
 * on successful renders — handle the two shapes explicitly.
 */
export async function readSvgResponse(res: Response, fallback: string): Promise<string> {
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const message = (data as { error?: string }).error;
    throw new Error(message || fallback);
  }
  return res.text();
}
