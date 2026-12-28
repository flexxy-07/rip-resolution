import type {
  CauseCategory,
  DaysPerWeek,
  FailedBefore,
  GraveAutopsy,
  StartingMonday,
} from '../types/grave';
import {
  DAYS_DELTA_MAP,
  FAILED_DELTA_MAP,
  MONDAY_DELTA_MAP,
} from './questions';
import { mixSeed } from '../lib/hash';

export const CATEGORY_META: Record<
  CauseCategory,
  { plotLabel: string; code: string; shortTag: string }
> = {
  gym: { plotLabel: 'Iron & Excuses Plot', code: 'G', shortTag: 'Gym' },
  study: { plotLabel: 'Open-Tab Scholar Wing', code: 'S', shortTag: 'Study' },
  code: { plotLabel: 'Localhost Memorial', code: 'C', shortTag: 'Code' },
  sleep: { plotLabel: '3 AM Lantern Quarter', code: 'Z', shortTag: 'Sleep' },
  money: { plotLabel: 'Checkout Lane Crypt', code: 'M', shortTag: 'Money' },
  phone: { plotLabel: 'Infinite Scroll Garden', code: 'P', shortTag: 'Phone' },
  other: { plotLabel: 'Next-Monday Terrace', code: 'X', shortTag: 'Chaos' },
};

/** One-tap starter resolutions to get a tombstone in under 10 seconds. */
export const STARTER_RESOLUTIONS: readonly { label: string; text: string }[] = [
  { label: '5 AM gym', text: 'Go to the gym at 5 AM every day' },
  { label: 'Ship an app', text: 'Code and ship my side project' },
  { label: 'No reels', text: 'Cut screen time under 1 hour' },
  { label: 'Save money', text: 'Stop ordering late-night food delivery' },
  { label: 'Sleep early', text: 'Be asleep by 11 PM every night' },
];

const TIMES_OF_DEATH: Record<CauseCategory, readonly string[]> = {
  gym: ['6:01 AM', '6:04 AM', '5:59 AM', '7:12 PM', '6:18 AM', '5:32 AM'],
  study: ['11:48 PM', '1:14 AM', '4:22 PM', '9:07 PM', '12:36 AM', '6:45 PM'],
  code: ['2:18 AM', '11:55 PM', '3:09 AM', '1:42 AM', '4:11 PM', '10:29 PM'],
  sleep: ['3:47 AM', '2:53 AM', '4:06 AM', '1:39 AM', '3:12 AM', '2:28 AM'],
  money: ['11:52 PM', '12:08 AM', '9:41 PM', '1:17 AM', '10:56 PM', '8:33 PM'],
  phone: ['12:41 AM', '2:07 AM', '9:18 AM', '3:26 AM', '11:19 PM', '1:05 AM'],
  other: ['11:11 AM', '4:04 PM', '12:01 AM', '6:30 PM', '9:15 AM', '2:45 PM'],
};

const LAST_WORDS: Record<CauseCategory, readonly string[]> = {
  gym: [
    '“I’ll do a double session tomorrow.”',
    '“Stretching counts as showing up.”',
    '“My socks aren’t dry anyway.”',
    '“Honestly, today feels like a rest day.”',
  ],
  study: [
    '“Just a 5-minute break.”',
    '“Let me find a better playlist first.”',
    '“I’ll read twice as fast in the morning.”',
    '“I retain more after a nap.”',
  ],
  code: [
    '“Quick 10-minute refactor.”',
    '“Wait, let me try a cleaner stack.”',
    '“Let me just buy the domain first.”',
    '“I’ll write the docs tomorrow.”',
  ],
  sleep: [
    '“One last video, I swear.”',
    '“Let me just turn down the brightness.”',
    '“I’m wide awake anyway.”',
    '“Starting the sleep fix on Sunday.”',
  ],
  money: [
    '“It’s basically an investment.”',
    '“I earned this little treat.”',
    '“It’s free money if it’s 30% off.”',
    '“No-spend month starts tomorrow.”',
  ],
  phone: [
    '“I’m just replying to one text.”',
    '“Need to check if it rained.”',
    '“I’ll uninstall it after tonight.”',
    '“Just seeing why that trended.”',
  ],
  other: [
    '“Monday has better energy.”',
    '“I’m easing into it softly.”',
    '“Let’s revisit this in February.”',
    '“Technically I haven’t quit yet.”',
  ],
};

const BACKUP_EXCUSES: Record<CauseCategory, readonly string[]> = {
  gym: [
    '“Keeping it light during mercury retrograde.”',
    '“Switching to an outdoor vibe in spring.”',
    '“Focusing on passive mobility this week.”',
  ],
  study: [
    '“Doing deep background research first.”',
    '“Pivoting to audio-only learning.”',
    '“Waiting for the revised syllabus.”',
  ],
  code: [
    '“Stealth mode — can’t push to public yet.”',
    '“Architected v2 in my notebook instead.”',
    '“Paused pending better naming inspiration.”',
  ],
  sleep: [
    '“Running on global startup timezone.”',
    '“My peak creativity hits after 2 AM.”',
    '“Experimenting with afternoon naps.”',
  ],
  money: [
    '“Boosting the local economy on purpose.”',
    '“Pre-paid for future happiness.”',
    '“Cost-per-wear is practically zero.”',
  ],
  phone: [
    '“Staying informed for my community.”',
    '“Curating my algorithm for science.”',
    '“Needed the flashlight, stayed for memes.”',
  ],
  other: [
    '“Soft-launching the habit in Q2.”',
    '“Waiting for a clean calendar month.”',
    '“Mentally already on day 30.”',
  ],
};

const WITNESS_NOTES: Record<CauseCategory, readonly string[]> = {
  gym: [
    'Witness reports sneakers were never untied.',
    'Last spotted ordering chai right outside.',
    'Gym bag achieved full-time furniture status.',
  ],
  study: [
    'Three highlighter caps left open at scene.',
    'Study lamp burned bright over an empty tab.',
    'Notes aesthetic rated 10/10; chapters read: 0.',
  ],
  code: [
    'Final commit message: “will fix tmrw”.',
    'Six new folders created; zero routes wired.',
    'README badges polished to mirror finish.',
  ],
  sleep: [
    'Phone charger stretched to its final millimeter.',
    'Three alarms dismissed without opening eyes.',
    'Ceiling tiles counted twice before midnight.',
  ],
  money: [
    'Receipt longer than the monthly budget.',
    'Delivery driver greeted them by first name.',
    'Three unused coupons found in the rubble.',
  ],
  phone: [
    'Screen-time report quietly swiped away.',
    'Thumb still scrolling by pure muscle memory.',
    'Do Not Disturb betrayed within 4 minutes.',
  ],
  other: [
    'Seen writing a fresh checklist for next week.',
    'Energy peaked sharply during announcement phase.',
    'Notebook page one remains boldly underlined.',
  ],
};

const MID_BEATS: Record<CauseCategory, readonly string[]> = {
  gym: ['Bought new shaker', 'Took mirror photo', 'Checked crowd online'],
  study: ['Made colour-coded plan', 'Cleaned the whole desk', 'Opened 14 PDFs'],
  code: ['Named the repo', 'Tweaked Tailwind theme', 'Rebuilt folder tree'],
  sleep: ['Bought eye mask', 'Turned on night shift', 'Watched “one clip”'],
  money: ['Deleted delivery app', 'Browsed “just to look”', 'Checked bank balance'],
  phone: ['Set app timer', 'Moved icon to page 3', 'Checked notifications'],
  other: ['Told 4 friends', 'Wrote bold checklist', 'Picked a Monday'],
};

const START_BEATS = [
  'Fresh shoes & hype',
  'Loud confidence',
  'Zero doubt energy',
  'Main-character start',
] as const;

const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

function pick<T>(list: readonly T[], value: number): T {
  return list[Math.abs(value) % list.length];
}

/** Deterministic Doom preview shown live on the Dig screen (never spoils exact date). */
export function computeDoomPreview(params: {
  daysPerWeek: DaysPerWeek | null;
  failedBefore: FailedBefore | null;
  startingMonday: StartingMonday | null;
}): { label: string; level: 1 | 2 | 3 | 4; score: number } | null {
  const { daysPerWeek, failedBefore, startingMonday } = params;
  if (!daysPerWeek && !failedBefore && !startingMonday) return null;

  let delta = 0;
  if (daysPerWeek) delta += DAYS_DELTA_MAP[daysPerWeek];
  if (failedBefore) delta += FAILED_DELTA_MAP[failedBefore];
  if (startingMonday) delta += MONDAY_DELTA_MAP[startingMonday];

  // Range when all answered: -23 (doomed) to +25 (iron-willed)
  if (delta <= -10) return { label: 'Already digging', level: 4, score: delta };
  if (delta <= 0) return { label: 'Wobbly as hell', level: 3, score: delta };
  if (delta <= 12) return { label: 'Mild delusion', level: 2, score: delta };
  return { label: 'Might live a bit', level: 1, score: delta };
}

/** Realistic-feeling skewed survival percentile based purely on survivalDays. */
function computeSurvivalPercentile(survivalDays: number): number {
  if (survivalDays <= 2) return 4;
  if (survivalDays <= 5) return 11 + survivalDays * 2;
  if (survivalDays <= 14) return 20 + Math.round((survivalDays - 5) * 3.1);
  if (survivalDays <= 30) return 48 + Math.round((survivalDays - 14) * 2.1);
  if (survivalDays <= 60) return 81 + Math.round((survivalDays - 30) * 0.5);
  return Math.min(99, 96 + Math.round((survivalDays - 60) / 100));
}

function getDoomLabel(survivalDays: number): string {
  if (survivalDays <= 4) return 'Instant casualty';
  if (survivalDays <= 9) return 'Blink and miss it';
  if (survivalDays <= 16) return 'First-week tragedy';
  if (survivalDays <= 28) return 'Classic January fade';
  if (survivalDays <= 45) return 'February survivor';
  return 'Unsettlingly resilient';
}

export function buildGraveAutopsy(params: {
  seed: number;
  category: CauseCategory;
  survivalDays: number;
  deathDate: Date;
}): GraveAutopsy {
  const { seed, category, survivalDays, deathDate } = params;
  const meta = CATEGORY_META[category];

  const rowNum = 1 + (mixSeed(seed, 501) % 19);
  const slotNum = 10 + (mixSeed(seed, 502) % 89);
  const plotCode = `${meta.code}-${String(rowNum).padStart(2, '0')} · #${slotNum}`;

  const midDay = Math.max(1, Math.min(survivalDays - 1, Math.round(survivalDays * 0.55)));
  const deathDayOfWeek = DAYS_OF_WEEK[deathDate.getUTCDay()];

  return {
    plotLabel: meta.plotLabel,
    plotCode,
    deathDayOfWeek,
    timeOfDeath: pick(TIMES_OF_DEATH[category], mixSeed(seed, 601)),
    lastWords: pick(LAST_WORDS[category], mixSeed(seed, 602)),
    backupExcuse: pick(BACKUP_EXCUSES[category], mixSeed(seed, 603)),
    witnessNote: pick(WITNESS_NOTES[category], mixSeed(seed, 604)),
    survivalPercentile: computeSurvivalPercentile(survivalDays),
    doomLabel: getDoomLabel(survivalDays),
    timeline: [
      { day: 1, label: pick(START_BEATS, mixSeed(seed, 701)) },
      { day: midDay, label: pick(MID_BEATS[category], mixSeed(seed, 702)) },
      { day: survivalDays, label: `Gone (${deathDayOfWeek})` },
    ],
  };
}
