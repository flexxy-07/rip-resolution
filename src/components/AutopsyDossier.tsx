import { useState } from 'react';
import { copyToClipboard } from '../lib/share';
import type { Grave } from '../types/grave';

interface AutopsyDossierProps {
  grave: Grave;
  allowCopyExcuse?: boolean;
}

export function AutopsyDossier({
  grave,
  allowCopyExcuse = false,
}: AutopsyDossierProps) {
  const { autopsy } = grave;
  const [copiedExcuse, setCopiedExcuse] = useState(false);

  const handleCopyExcuse = async () => {
    const ok = await copyToClipboard(autopsy.backupExcuse.replace(/^[“"]|[”"]$/g, ''));
    if (ok) {
      setCopiedExcuse(true);
      window.setTimeout(() => setCopiedExcuse(false), 1800);
    }
  };

  return (
    <article
      aria-label="Coroner's report"
      className="dossier-card space-y-4 rounded-2xl p-4 sm:p-5"
    >
      {/* Header stamp */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-marigold">
            Coroner’s Report
          </p>
          <h2 className="mt-0.5 text-[1rem] font-bold text-stone-hi">
            {autopsy.plotLabel}
          </h2>
        </div>
        <span className="doom-stamp rounded-md px-2 py-1 text-[0.7rem] font-bold uppercase">
          {autopsy.doomLabel}
        </span>
      </div>

      {/* 2x2 Key Vitals */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-stone/18 bg-night-deep/75 px-3 py-2.5">
          <p className="text-[0.68rem] uppercase tracking-[0.1em] text-stone/55">
            Time of death
          </p>
          <p className="mt-0.5 text-[1rem] font-bold tabular-nums text-stone-hi">
            {autopsy.timeOfDeath}
          </p>
        </div>

        <div className="rounded-xl border border-stone/18 bg-night-deep/75 px-3 py-2.5">
          <p className="text-[0.68rem] uppercase tracking-[0.1em] text-stone/55">
            Falls on a
          </p>
          <p className="mt-0.5 text-[1rem] font-bold text-stone-hi">
            {autopsy.deathDayOfWeek}
          </p>
        </div>

        <div className="rounded-xl border border-stone/18 bg-night-deep/75 px-3 py-2.5">
          <p className="text-[0.68rem] uppercase tracking-[0.1em] text-stone/55">
            Outlasts
          </p>
          <p className="mt-0.5 text-[1rem] font-bold tabular-nums text-marigold-hi">
            {autopsy.survivalPercentile}% of 2027
          </p>
        </div>

        <div className="rounded-xl border border-stone/18 bg-night-deep/75 px-3 py-2.5">
          <p className="text-[0.68rem] uppercase tracking-[0.1em] text-stone/55">
            Plot number
          </p>
          <p className="mt-0.5 text-[1rem] font-bold tabular-nums text-stone-hi">
            {autopsy.plotCode}
          </p>
        </div>
      </div>

      {/* Survival Timeline */}
      <div className="space-y-2.5 pt-0.5">
        <p className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-stone/60">
          Projected Decay Timeline
        </p>

        <div className="relative px-1">
          <div
            aria-hidden="true"
            className="absolute top-[7px] right-4 left-4 h-[2px] bg-gradient-to-r from-moss via-marigold to-rani opacity-80"
          />
          <ol className="relative grid grid-cols-3 gap-2">
            {autopsy.timeline.map((beat, idx) => {
              const dotColor =
                idx === 0
                  ? 'bg-moss-hi ring-moss/35'
                  : idx === 1
                    ? 'bg-marigold ring-marigold/35'
                    : 'bg-rani ring-rani/35';
              return (
                <li key={idx} className="text-center">
                  <span
                    className={`mx-auto block h-4 w-4 rounded-full border-2 border-night-deep ring-4 ${dotColor}`}
                  />
                  <p className="mt-2 text-[0.72rem] font-bold uppercase tracking-[0.06em] text-stone/70 tabular-nums">
                    Day {beat.day}
                  </p>
                  <p className="mt-0.5 text-[0.76rem] leading-snug text-stone-hi">
                    {beat.label}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <div className="carved-rule" />

      {/* Last words & witness note */}
      <div className="space-y-2.5 text-[0.88rem] leading-snug">
        <div>
          <span className="text-[0.7rem] font-bold uppercase tracking-[0.1em] text-stone/55">
            Final Words
          </span>
          <p className="mt-0.5 italic text-stone-hi">{autopsy.lastWords}</p>
        </div>

        <div>
          <span className="text-[0.7rem] font-bold uppercase tracking-[0.1em] text-stone/55">
            Witness Statement
          </span>
          <p className="mt-0.5 text-stone/85">{autopsy.witnessNote}</p>
        </div>

        <div className="rounded-xl border border-marigold/28 bg-marigold/[0.06] px-3 py-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-marigold">
                Emergency Backup Excuse
              </span>
              <p className="mt-0.5 text-[0.86rem] italic text-stone-hi">
                {autopsy.backupExcuse}
              </p>
            </div>
            {allowCopyExcuse && (
              <button
                type="button"
                onClick={() => void handleCopyExcuse()}
                className="shrink-0 cursor-pointer rounded-lg border border-marigold/45 px-2.5 py-1 text-[0.72rem] font-bold text-marigold-hi transition-colors hover:bg-marigold/15"
              >
                {copiedExcuse ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
