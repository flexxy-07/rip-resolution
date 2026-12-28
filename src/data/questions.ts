import type { DaysPerWeek, FailedBefore, StartingMonday } from '../types/grave';

export interface QuestionOption<T extends string> {
  value: T;
  label: string;
  delta: number;
}

export const BASE_SURVIVAL_DAYS = 21;
export const MIN_SURVIVAL_DAYS = 2;
export const MAX_SURVIVAL_DAYS = 364;

export const DAYS_PER_WEEK_OPTIONS: readonly QuestionOption<DaysPerWeek>[] = [
  { value: '1-2', label: '1 to 2', delta: 10 },
  { value: '3-4', label: '3 to 4', delta: 4 },
  { value: '5-6', label: '5 to 6', delta: -4 },
  { value: '7', label: '7', delta: -10 },
];

export const FAILED_BEFORE_OPTIONS: readonly QuestionOption<FailedBefore>[] = [
  { value: 'never', label: 'Never', delta: 15 },
  { value: 'some', label: 'Once or twice', delta: 0 },
  { value: 'lost', label: 'Lost count', delta: -9 },
];

export const STARTING_MONDAY_OPTIONS: readonly QuestionOption<StartingMonday>[] = [
  { value: 'yes', label: 'Yes', delta: -4 },
  { value: 'no', label: 'No, 1 Jan', delta: 0 },
];

export const DAYS_DELTA_MAP: Record<DaysPerWeek, number> = {
  '1-2': 10,
  '3-4': 4,
  '5-6': -4,
  '7': -10,
};

export const FAILED_DELTA_MAP: Record<FailedBefore, number> = {
  never: 15,
  some: 0,
  lost: -9,
};

export const MONDAY_DELTA_MAP: Record<StartingMonday, number> = {
  yes: -4,
  no: 0,
};

export const NICKNAME_MAX_LENGTH = 16;
export const RESOLUTION_MAX_LENGTH = 60;
export const BETTOR_NAME_MAX_LENGTH = 20;
