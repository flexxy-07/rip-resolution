import { useCallback, useEffect, useState } from 'react';
import { computeGrave } from '../lib/deathDate';
import { decodeGraveHash } from '../lib/hash';
import type { Grave, GraveInput, ScreenMode } from '../types/grave';

function resolveInitialScreen(): ScreenMode {
  if (typeof window === 'undefined') return { view: 'dig' };

  const hash = window.location.hash;
  if (!hash || hash === '#') {
    return { view: 'dig' };
  }

  const decoded = decodeGraveHash(hash);
  if (!decoded) {
    // Clean invalid hash without polluting history
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${window.location.search}`,
    );
    return {
      view: 'dig',
      notice: 'That grave link looked cursed — dig a fresh one.',
    };
  }

  const grave = computeGrave(decoded);
  const state = window.history.state as { createdGraveId?: string } | null;
  if (state?.createdGraveId === grave.id) {
    return { view: 'grave', grave };
  }

  return { view: 'friend', grave };
}

export function useGraveRoute() {
  const [screen, setScreen] = useState<ScreenMode>(resolveInitialScreen);

  useEffect(() => {
    const syncFromUrl = () => {
      setScreen(resolveInitialScreen());
    };

    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  const digGrave = useCallback((input: GraveInput): Grave => {
    const grave = computeGrave(input);
    const nextUrl = `${window.location.pathname}${window.location.search}#${grave.encoded}`;
    window.history.pushState({ createdGraveId: grave.id }, '', nextUrl);
    window.scrollTo({ top: 0, behavior: 'auto' });
    setScreen({ view: 'grave', grave });
    return grave;
  }, []);

  const goToDig = useCallback(() => {
    const nextUrl = `${window.location.pathname}${window.location.search}`;
    window.history.pushState({}, '', nextUrl);
    window.scrollTo({ top: 0, behavior: 'auto' });
    setScreen({ view: 'dig' });
  }, []);

  return { screen, digGrave, goToDig };
}
