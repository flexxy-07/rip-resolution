import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { BetChoice, BetCounts, UserBet } from '../types/grave';
import { BETTOR_NAME_MAX_LENGTH } from '../data/questions';
import { sanitizeText } from './hash';

const DEVICE_STORAGE_KEY = 'rip_resolution_device_id';

let cachedClientPromise: Promise<SupabaseClient | null> | null = null;

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
  const key = (
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    import.meta.env.VITE_SUPABASE_ANON_KEY ??
    ''
  ).trim();

  if (!url || !key) return null;
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

/** Lazily imports @supabase/supabase-js only when env vars are configured. */
function getClient(): Promise<SupabaseClient | null> {
  if (cachedClientPromise) return cachedClientPromise;
  const config = getSupabaseConfig();
  if (!config) {
    cachedClientPromise = Promise.resolve(null);
    return cachedClientPromise;
  }

  cachedClientPromise = import('@supabase/supabase-js')
    .then(({ createClient }) =>
      createClient(config.url, config.key, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
    )
    .catch(() => null);

  return cachedClientPromise;
}

function fallbackRandomId(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing && existing.length >= 8 && existing.length <= 64) {
      return existing;
    }
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : fallbackRandomId();
    window.localStorage.setItem(DEVICE_STORAGE_KEY, created);
    return created;
  } catch {
    return fallbackRandomId();
  }
}

export interface BetSnapshot {
  available: boolean;
  counts: BetCounts;
  userBet: UserBet | null;
}

const EMPTY_COUNTS: BetCounts = { die: 0, survive: 0, total: 0 };

interface BetRow {
  device_id: string;
  name: string;
  choice: BetChoice;
}

export async function fetchBetSnapshot(
  graveId: string,
  deviceId: string,
): Promise<BetSnapshot> {
  const client = await getClient();
  if (!client) {
    return { available: false, counts: EMPTY_COUNTS, userBet: null };
  }

  try {
    const { data, error } = await client
      .from('bets')
      .select('device_id, name, choice')
      .eq('grave_id', graveId);

    if (error || !data) {
      return { available: false, counts: EMPTY_COUNTS, userBet: null };
    }

    let die = 0;
    let survive = 0;
    let userBet: UserBet | null = null;

    for (const row of data as BetRow[]) {
      if (row.choice === 'die') die += 1;
      else if (row.choice === 'survive') survive += 1;

      if (row.device_id === deviceId) {
        userBet = {
          name: sanitizeText(row.name, BETTOR_NAME_MAX_LENGTH),
          choice: row.choice,
        };
      }
    }

    return {
      available: true,
      counts: { die, survive, total: die + survive },
      userBet,
    };
  } catch {
    return { available: false, counts: EMPTY_COUNTS, userBet: null };
  }
}

export type SubmitBetResult =
  | { ok: true; snapshot: BetSnapshot }
  | { ok: false; reason: 'duplicate' | 'unavailable' | 'invalid'; snapshot?: BetSnapshot };

export async function submitBet(params: {
  graveId: string;
  deviceId: string;
  name: string;
  choice: BetChoice;
}): Promise<SubmitBetResult> {
  const client = await getClient();
  if (!client) return { ok: false, reason: 'unavailable' };

  const cleanName = sanitizeText(params.name, BETTOR_NAME_MAX_LENGTH);
  if (!cleanName) return { ok: false, reason: 'invalid' };

  try {
    const { error } = await client.from('bets').insert({
      grave_id: params.graveId,
      device_id: params.deviceId,
      name: cleanName,
      choice: params.choice,
    });

    if (error) {
      // Unique constraint violation on (grave_id, device_id)
      if (error.code === '23505') {
        const snapshot = await fetchBetSnapshot(params.graveId, params.deviceId);
        return { ok: false, reason: 'duplicate', snapshot };
      }
      return { ok: false, reason: 'unavailable' };
    }

    const snapshot = await fetchBetSnapshot(params.graveId, params.deviceId);
    return { ok: true, snapshot };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export function subscribeToGraveBets(
  graveId: string,
  onChange: () => void,
): () => void {
  let disposed = false;
  let activeClient: SupabaseClient | null = null;
  let channel: RealtimeChannel | null = null;

  void getClient().then((client) => {
    if (!client || disposed) return;
    activeClient = client;
    try {
      channel = client
        .channel(`bets:${graveId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'bets',
            filter: `grave_id=eq.${graveId}`,
          },
          () => {
            onChange();
          },
        )
        .subscribe();
    } catch {
      // Ignore realtime subscription errors gracefully
    }
  });

  return () => {
    disposed = true;
    if (activeClient && channel) {
      void activeClient.removeChannel(channel);
    }
  };
}
