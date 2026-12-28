import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchBetSnapshot,
  getOrCreateDeviceId,
  isSupabaseConfigured,
  submitBet,
  subscribeToGraveBets,
} from '../lib/bets';
import type { BetChoice, BetCounts, UserBet } from '../types/grave';

export interface UseBetsState {
  /** False when Supabase env vars are missing or requests fail (hide betting). */
  available: boolean;
  loading: boolean;
  submitting: boolean;
  counts: BetCounts;
  userBet: UserBet | null;
  feedback: string | null;
  placeBet: (name: string, choice: BetChoice) => Promise<void>;
}

const EMPTY_COUNTS: BetCounts = { die: 0, survive: 0, total: 0 };

export function useBets(graveId: string): UseBetsState {
  const configured = isSupabaseConfigured();
  const deviceId = useMemo(() => getOrCreateDeviceId(), []);

  const [available, setAvailable] = useState<boolean>(configured);
  const [loading, setLoading] = useState<boolean>(configured);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [counts, setCounts] = useState<BetCounts>(EMPTY_COUNTS);
  const [userBet, setUserBet] = useState<UserBet | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!configured) {
      setAvailable(false);
      setLoading(false);
      return;
    }

    const snapshot = await fetchBetSnapshot(graveId, deviceId);
    setAvailable(snapshot.available);
    setCounts(snapshot.counts);
    setUserBet(snapshot.userBet);
    setLoading(false);
  }, [configured, deviceId, graveId]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!configured) {
        if (active) {
          setAvailable(false);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      const snapshot = await fetchBetSnapshot(graveId, deviceId);
      if (!active) return;

      setAvailable(snapshot.available);
      setCounts(snapshot.counts);
      setUserBet(snapshot.userBet);
      setLoading(false);
    };

    void load();

    if (!configured) return () => {
      active = false;
    };

    const unsubscribe = subscribeToGraveBets(graveId, () => {
      if (active) void refresh();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [configured, deviceId, graveId, refresh]);

  const placeBet = useCallback(
    async (name: string, choice: BetChoice) => {
      if (!configured || submitting || userBet) return;

      const trimmed = name.trim();
      if (!trimmed) {
        setFeedback('Drop your name first.');
        return;
      }

      setSubmitting(true);
      setFeedback(null);

      const result = await submitBet({
        graveId,
        deviceId,
        name: trimmed,
        choice,
      });

      setSubmitting(false);

      if (result.ok) {
        setAvailable(result.snapshot.available);
        setCounts(result.snapshot.counts);
        setUserBet(result.snapshot.userBet);
        setFeedback(null);
        return;
      }

      if (result.reason === 'duplicate' && result.snapshot) {
        setCounts(result.snapshot.counts);
        setUserBet(result.snapshot.userBet);
        setFeedback('You already locked in a bet from this device.');
        return;
      }

      if (result.reason === 'invalid') {
        setFeedback('Drop your name first.');
        return;
      }

      // Supabase unreachable: hide betting cleanly per spec
      setAvailable(false);
    },
    [configured, deviceId, graveId, submitting, userBet],
  );

  return {
    available,
    loading,
    submitting,
    counts,
    userBet,
    feedback,
    placeBet,
  };
}
