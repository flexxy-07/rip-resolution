import {
  BASE_SURVIVAL_DAYS,
  DAYS_DELTA_MAP,
  FAILED_DELTA_MAP,
  MAX_SURVIVAL_DAYS,
  MIN_SURVIVAL_DAYS,
  MONDAY_DELTA_MAP,
} from '../data/questions';
import { buildGraveAutopsy } from '../data/autopsy';
import { detectCauseCategory, pickCauseOfDeath } from '../data/causes';
import type { Grave, GraveInput } from '../types/grave';
import {
  encodeGraveInput,
  hashGraveInput,
  mixSeed,
  normalizeGraveInput,
} from './hash';

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

function formatUtcDayMonth(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS_SHORT[date.getUTCMonth()]}`;
}

function formatUtcDayMonthYear(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS_SHORT[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function formatPossessive(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'Their';
  return trimmed.endsWith('s') || trimmed.endsWith('S')
    ? `${trimmed}’`
    : `${trimmed}’s`;
}

/**
 * Pure deterministic calculation using UTC calendar math so every phone
 * in every timezone sees the identical death date.
 */
export function computeGrave(rawInput: GraveInput): Grave {
  const input = normalizeGraveInput(rawInput);
  const { seed, id } = hashGraveInput(input);
  const encoded = encodeGraveInput(input);

  // Jitter strictly between -3 and +3 derived from the input hash seed
  const jitter = (seed % 7) - 3;

  const rawSurvival =
    BASE_SURVIVAL_DAYS +
    DAYS_DELTA_MAP[input.daysPerWeek] +
    FAILED_DELTA_MAP[input.failedBefore] +
    MONDAY_DELTA_MAP[input.startingMonday] +
    jitter;

  const survivalDays = Math.max(
    MIN_SURVIVAL_DAYS,
    Math.min(MAX_SURVIVAL_DAYS, rawSurvival),
  );

  // Start date: 1 January 2027 (Fri), or 4 January 2027 (Mon) if starting Monday
  const startDayOfMonth = input.startingMonday === 'yes' ? 4 : 1;
  const startDate = new Date(Date.UTC(2027, 0, startDayOfMonth));
  const deathDate = new Date(Date.UTC(2027, 0, startDayOfMonth + survivalDays));

  const sameYear = startDate.getUTCFullYear() === deathDate.getUTCFullYear();
  const dateRangeLabel = sameYear
    ? `${formatUtcDayMonth(startDate)} – ${formatUtcDayMonth(deathDate)} ${deathDate.getUTCFullYear()}`
    : `${formatUtcDayMonthYear(startDate)} – ${formatUtcDayMonthYear(deathDate)}`;

  const category = detectCauseCategory(input.resolution);
  const causeOfDeath = pickCauseOfDeath(category, mixSeed(seed, 42));
  const autopsy = buildGraveAutopsy({
    seed,
    category,
    survivalDays,
    deathDate,
  });

  return {
    id,
    seed,
    input,
    encoded,
    startDateIso: startDate.toISOString().slice(0, 10),
    deathDateIso: deathDate.toISOString().slice(0, 10),
    startLabel: formatUtcDayMonth(startDate),
    deathLabel: formatUtcDayMonthYear(deathDate),
    dateRangeLabel,
    survivalDays,
    jitter,
    category,
    causeOfDeath,
    autopsy,
  };
}
