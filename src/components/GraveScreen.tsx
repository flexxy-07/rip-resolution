import { useState } from 'react';
import {
  buildShareUrl,
  copyToClipboard,
  downloadGravePng,
  shareGrave,
} from '../lib/share';
import type { Grave } from '../types/grave';
import { TombstoneCanvas } from './TombstoneCanvas';

interface GraveScreenProps {
  grave: Grave;
  onDigAnother: () => void;
}

export function GraveScreen({ grave, onDigAnother }: GraveScreenProps) {
  const [busy, setBusy] = useState<'share' | 'download' | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const handleShare = async () => {
    if (busy) return;
    setBusy('share');
    setStatus(null);
    try {
      const outcome = await shareGrave(grave);
      if (outcome.status === 'shared') {
        setStatus('Grave shared. Let the bets roll in.');
      } else if (outcome.status === 'fallback') {
        setStatus(
          outcome.copiedLink
            ? 'Poster saved & bet link copied.'
            : 'Poster saved. Copy the link below to share.',
        );
      }
    } catch {
      const copied = await copyToClipboard(buildShareUrl(grave));
      setStatus(
        copied
          ? 'Could not export image — bet link copied instead.'
          : 'Export failed. Please try Download.',
      );
    } finally {
      setBusy(null);
    }
  };

  const handleDownload = async () => {
    if (busy) return;
    setBusy('download');
    setStatus(null);
    try {
      await downloadGravePng(grave);
      setStatus('1080×1920 poster saved.');
    } catch {
      setStatus('Could not save PNG right now.');
    } finally {
      setBusy(null);
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(buildShareUrl(grave));
    setStatus(ok ? 'Bet link copied.' : 'Select the address bar to copy.');
  };

  return (
    <section aria-label="Your tombstone" className="space-y-4">
      <TombstoneCanvas grave={grave} animate />

      <div className="space-y-3 px-0.5">
        <div className="flex items-center justify-between text-[0.82rem] text-stone/70">
          <span className="uppercase tracking-[0.08em]">
            Grave #{grave.id.slice(0, 8)}
          </span>
          <span className="tabular-nums font-bold text-marigold-hi">
            {grave.survivalDays} days
          </span>
        </div>

        <button
          type="button"
          onClick={() => void handleShare()}
          disabled={busy !== null}
          className="btn-marigold flex h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-[1.08rem] font-bold"
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
            <polyline points="16 6 12 2 8 6" />
            <line x1="12" y1="2" x2="12" y2="15" />
          </svg>
          {busy === 'share' ? 'Carving PNG…' : 'Share grave'}
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={busy !== null}
            className="btn-stone flex h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl text-[0.95rem] font-bold"
          >
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            {busy === 'download' ? 'Saving…' : 'Download'}
          </button>

          <button
            type="button"
            onClick={onDigAnother}
            className="btn-ghost flex h-[48px] cursor-pointer items-center justify-center rounded-xl text-[0.95rem] font-bold"
          >
            Dig another
          </button>
        </div>

        <div className="flex flex-col items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="cursor-pointer text-[0.86rem] font-bold text-stone/80 underline decoration-marigold/60 underline-offset-4 transition-colors hover:text-marigold-hi"
          >
            Copy betting link
          </button>

          {status && (
            <p
              role="status"
              aria-live="polite"
              className="text-center text-[0.85rem] font-bold text-marigold-hi"
            >
              {status}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
