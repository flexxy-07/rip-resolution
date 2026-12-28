import type { CauseCategory } from '../types/grave';

/**
 * Excuse-only causes of death (minimum 8 per category; 10 provided each).
 * No jokes about body, weight, health, or addiction.
 */
export const CAUSES_BY_CATEGORY: Record<CauseCategory, readonly string[]> = {
  gym: [
    'It was cold.',
    'Leg day found them.',
    'Survived by one unused shaker.',
    'The shoes were “still being broken in.”',
    'Saw someone they knew by the treadmill.',
    'Rest day quietly became rest quarter.',
    'Forgot the headphones, cancelled January.',
    'Too crowded until February, allegedly.',
    'Paid the membership and called it effort.',
    'Out-negotiated by the 6:01 am alarm.',
  ],
  study: [
    '“Just one reel.”',
    'Highlighted everything, read nothing.',
    'Spent four hours building the timetable.',
    'Colour-coded the notes into retirement.',
    'Opened the PDF, took a decisive nap.',
    'Watched “how to focus” clips for three hours.',
    'Decided the desk needed reorganising first.',
    'Took a break to celebrate opening the book.',
    'Made tea and forgot the syllabus.',
    'Left chapter one for the final evening.',
  ],
  code: [
    'Started a new side project instead.',
    'Lost to a semicolon.',
    'Spent a week choosing a README font.',
    'Rewrote the folder structure six times.',
    'It worked on localhost, then vanished.',
    'Switched frameworks before feature one.',
    'Fell into a config-file ravine.',
    'Named it “final_v2_real” and logged off.',
    'Refactored the whole app to dodge one bug.',
    'Bought the domain and called it shipped.',
  ],
  sleep: [
    'One more episode.',
    'Died at 3:47 am, scrolling.',
    'Went to bed early, brought the laptop.',
    'Turned on dark mode and called it sleep.',
    'Started a penguin documentary at midnight.',
    'Lost a morning treaty with the snooze key.',
    'Checked one group chat at 11:58 pm.',
    'Replayed a 2019 debate on the ceiling.',
    'The pillow flipped to the warm side.',
    '“I’ll reset my schedule tomorrow.”',
  ],
  money: [
    'It was on sale.',
    'Killed by late-night food delivery.',
    '“Free shipping if I add one more item.”',
    'Forgot to cancel a seven-day free trial.',
    'Treated themselves for almost saving.',
    'Defeated by small convenience fees.',
    'Closed both eyes and tapped anyway.',
    'Mistook a cashback coupon for income.',
    'Celebrated budgeting by ordering takeout.',
    'Installed a budget app, never opened it.',
  ],
  phone: [
    'Checked the screen time on the phone.',
    'Checked the time, lost 42 minutes.',
    'Left it in another room, then moved there.',
    'Enabled silent mode, checked for alerts.',
    'Deleted the app, opened the website.',
    'Tapped “Ignore limit for today.”',
    'Had to reply “k” immediately.',
    'Grayscale mode felt weirdly aesthetic.',
    'Left one group chat, added to two more.',
    'Opened the comments and lost the year.',
  ],
  other: [
    'Said “from next Monday”.',
    'Natural causes: laziness.',
    'Waiting for the right vibe to start.',
    'Bought the gear, skipped the habit.',
    'Declared 2027 a soft-launch year.',
    'Promised to lock in after the weekend.',
    'Finished it in their head, stayed seated.',
    'Too many tabs open in the brain.',
    'Postponed pending better weather.',
    'Blamed January, rain, and Wi-Fi.',
  ],
};

/**
 * Ordered keyword matchers so specific excuses route cleanly.
 * Matches use case-insensitive word boundaries or multi-word phrases.
 */
const CATEGORY_RULES: readonly {
  category: CauseCategory;
  keywords: readonly string[];
}[] = [
  {
    category: 'code',
    keywords: [
      'code', 'coding', 'program', 'programming', 'dev', 'software',
      'build an app', 'build app', 'make an app', 'my app', 'web app',
      'mobile app', 'ios app', 'android app', 'website', 'web dev',
      'github', 'git', 'leetcode', 'dsa', 'python', 'javascript',
      'typescript', 'react', 'rust', 'project', 'ship', 'deploy',
      'commit', 'startup', 'portfolio', 'saas',
    ],
  },
  {
    category: 'gym',
    keywords: [
      'gym', 'workout', 'work out', 'exercise', 'run', 'running', 'jog',
      'lift', 'lifting', 'pushup', 'push-up', 'pullup', 'squat', 'cardio',
      'yoga', 'pilates', 'swim', 'walk', 'steps', 'hike', 'bike', 'cycle',
      'stretch', 'abs', 'deadlift', 'marathon', '5k', '10k', 'train',
      'fitness', 'sport', 'badminton', 'cricket', 'football', 'tennis',
      'bench', 'plank',
    ],
  },
  {
    category: 'study',
    keywords: [
      'study', 'read', 'reading', 'book', 'books', 'exam', 'exams', 'gpa',
      'grade', 'grades', 'class', 'college', 'school', 'homework', 'course',
      'learn', 'notes', 'library', 'math', 'maths', 'physics', 'essay',
      'thesis', 'journal', 'language', 'spanish', 'japanese', 'french',
      'german', 'korean', 'guitar', 'piano', 'practice', 'degree', 'quiz',
      'lecture', 'upsc', 'jee', 'neet', 'sat', 'gre',
    ],
  },
  {
    category: 'money',
    keywords: [
      'money', 'save', 'saving', 'savings', 'budget', 'spend', 'spending',
      'broke', 'invest', 'investing', 'sip', 'stock', 'stocks', 'shop',
      'shopping', 'buy', 'buying', 'order', 'orders', 'ordering', 'takeout',
      'delivery', 'food delivery', 'swiggy', 'zomato', 'uber', 'doordash',
      'amazon', 'coffee', 'thrift', 'debt', 'finance', 'frugal', 'rich',
      'expense', 'expenses', 'rupee', 'dollar',
    ],
  },
  {
    category: 'phone',
    keywords: [
      'phone', 'screen', 'screentime', 'screen time', 'scroll', 'scrolling',
      'doomscroll', 'instagram', 'insta', 'tiktok', 'reel', 'reels', 'shorts',
      'youtube', 'twitter', 'reddit', 'social media', 'social',
      'notification', 'notifications', 'wifi', 'offline', 'unplug',
      'snapchat', 'discord', 'gaming', 'game', 'games', 'video game',
      'netflix',
    ],
  },
  {
    category: 'sleep',
    keywords: [
      'sleep', 'asleep', 'bed', 'bedtime', 'wake', 'morning', 'early',
      'nap', 'alarm', 'midnight', '10pm', '11pm', '6am', '5am', '7am',
      'snooze', 'all-nighter', 'sleep schedule', 'sunrise',
    ],
  },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function detectCauseCategory(resolution: string): CauseCategory {
  const normalized = resolution.toLowerCase();

  for (const rule of CATEGORY_RULES) {
    for (const kw of rule.keywords) {
      const pattern = kw.includes(' ')
        ? new RegExp(escapeRegex(kw), 'i')
        : new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i');
      if (pattern.test(normalized)) {
        return rule.category;
      }
    }
  }

  return 'other';
}

export function pickCauseOfDeath(
  category: CauseCategory,
  mixedSeed: number,
): string {
  const lines = CAUSES_BY_CATEGORY[category];
  return lines[Math.abs(mixedSeed) % lines.length];
}
