export type DaysPerWeek = '1-2' | '3-4' | '5-6' | '7';
export type FailedBefore = 'never' | 'some' | 'lost';
export type StartingMonday = 'yes' | 'no';

export type CauseCategory =
  | 'gym'
  | 'study'
  | 'code'
  | 'sleep'
  | 'money'
  | 'phone'
  | 'other';

export interface GraveInput {
  nickname: string;
  resolution: string;
  daysPerWeek: DaysPerWeek;
  failedBefore: FailedBefore;
  startingMonday: StartingMonday;
}

/** Compact payload stored in URL-safe base64 inside the hash fragment. */
export interface EncodedGravePayload {
  n: string;
  r: string;
  d: DaysPerWeek;
  f: FailedBefore;
  m: StartingMonday;
}

export interface TimelineBeat {
  day: number;
  label: string;
}

export interface GraveAutopsy {
  plotLabel: string;
  plotCode: string;
  deathDayOfWeek: string;
  timeOfDeath: string;
  lastWords: string;
  backupExcuse: string;
  survivalPercentile: number;
  doomLabel: string;
  timeline: readonly [TimelineBeat, TimelineBeat, TimelineBeat];
  witnessNote: string;
}

export interface Grave {
  id: string;
  seed: number;
  input: GraveInput;
  encoded: string;
  startDateIso: string;
  deathDateIso: string;
  startLabel: string;
  deathLabel: string;
  dateRangeLabel: string;
  survivalDays: number;
  jitter: number;
  category: CauseCategory;
  causeOfDeath: string;
  autopsy: GraveAutopsy;
}

export type BetChoice = 'die' | 'survive';

export interface BetCounts {
  die: number;
  survive: number;
  total: number;
}

export interface UserBet {
  name: string;
  choice: BetChoice;
}

export type ScreenMode =
  | { view: 'dig'; notice?: string }
  | { view: 'grave'; grave: Grave }
  | { view: 'friend'; grave: Grave };
