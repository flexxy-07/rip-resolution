import type {
  DaysPerWeek,
  EncodedGravePayload,
  FailedBefore,
  GraveInput,
  StartingMonday,
} from '../types/grave';
import { NICKNAME_MAX_LENGTH, RESOLUTION_MAX_LENGTH } from '../data/questions';

const VALID_DAYS = new Set<DaysPerWeek>(['1-2', '3-4', '5-6', '7']);
const VALID_FAILED = new Set<FailedBefore>(['never', 'some', 'lost']);
const VALID_MONDAY = new Set<StartingMonday>(['yes', 'no']);
const MAX_HASH_LENGTH = 512;

/** Strip ASCII control chars and collapse whitespace cleanly. */
export function sanitizeText(raw: string, maxLength: number): string {
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(cleaned).slice(0, maxLength).join('').trim();
}

export function normalizeGraveInput(input: GraveInput): GraveInput {
  return {
    nickname: sanitizeText(input.nickname, NICKNAME_MAX_LENGTH),
    resolution: sanitizeText(input.resolution, RESOLUTION_MAX_LENGTH),
    daysPerWeek: input.daysPerWeek,
    failedBefore: input.failedBefore,
    startingMonday: input.startingMonday,
  };
}

/** Deterministic 32-bit FNV-1a hash (unsigned). */
function fnv1a32(str: string, seed = 0x811c9dc5): number {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** SplitMix32-style finalizer to decorrelate derived values from the same seed. */
export function mixSeed(seed: number, salt: number): number {
  let x = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

export function canonicalInputString(input: GraveInput): string {
  return JSON.stringify([
    input.nickname,
    input.resolution,
    input.daysPerWeek,
    input.failedBefore,
    input.startingMonday,
  ]);
}

/**
 * Computes a deterministic 32-bit seed and 16-char lowercase hex grave ID
 * from all normalized inputs.
 */
export function hashGraveInput(input: GraveInput): { seed: number; id: string } {
  const canonical = canonicalInputString(input);
  const lo = fnv1a32(canonical, 0x811c9dc5);
  const hi = fnv1a32(canonical, 0x9e3779b9);
  const seed = lo >>> 0;
  const id = `${lo.toString(16).padStart(8, '0')}${hi.toString(16).padStart(8, '0')}`;
  return { seed, id };
}

/** UTF-8 safe URL-safe Base64 encoder (no padding). */
export function encodeGraveInput(input: GraveInput): string {
  const normalized = normalizeGraveInput(input);
  const payload: EncodedGravePayload = {
    n: normalized.nickname,
    r: normalized.resolution,
    d: normalized.daysPerWeek,
    f: normalized.failedBefore,
    m: normalized.startingMonday,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Strictly validates and decodes a URL-safe Base64 hash payload.
 * Returns null for any malformed, oversized, or tampered input.
 */
export function decodeGraveHash(rawHash: string): GraveInput | null {
  const stripped = rawHash.replace(/^#/, '').trim();
  if (!stripped || stripped.length > MAX_HASH_LENGTH) {
    return null;
  }

  // Only accept strict URL-safe base64 characters
  if (!/^[A-Za-z0-9\-_]+$/.test(stripped)) {
    return null;
  }

  try {
    const padded = stripped.replace(/-/g, '+').replace(/_/g, '/');
    const remainder = padded.length % 4;
    if (remainder === 1) return null;
    const base64 = remainder === 0 ? padded : padded + '='.repeat(4 - remainder);

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }

    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed: unknown = JSON.parse(json);

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    const { n, r, d, f, m } = record;

    if (typeof n !== 'string' || typeof r !== 'string') return null;
    if (typeof d !== 'string' || !VALID_DAYS.has(d as DaysPerWeek)) return null;
    if (typeof f !== 'string' || !VALID_FAILED.has(f as FailedBefore)) return null;
    if (typeof m !== 'string' || !VALID_MONDAY.has(m as StartingMonday)) return null;

    const nickname = sanitizeText(n, NICKNAME_MAX_LENGTH);
    const resolution = sanitizeText(r, RESOLUTION_MAX_LENGTH);

    if (!nickname || !resolution) return null;

    return {
      nickname,
      resolution,
      daysPerWeek: d as DaysPerWeek,
      failedBefore: f as FailedBefore,
      startingMonday: m as StartingMonday,
    };
  } catch {
    return null;
  }
}
