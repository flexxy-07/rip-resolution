import { useState } from 'react';
import { BETTOR_NAME_MAX_LENGTH } from '../data/questions';
import { useBets } from '../hooks/useBets';
import { formatPossessive } from '../lib/deathDate';
import type { Grave } from '../types/grave';
import { AutopsyDossier } from './AutopsyDossier';
import { TombstoneCanvas } from './TombstoneCanvas';

interface FriendScreenProps {
  grave: Grave;
  onDigOwn: () => void;
}

export function FriendScreen({ grave, onDigOwn }: FriendScreenProps) {
  const bets = useBets(grave.id);
  const [bettorName, setBettorName] = useState('');
  const [replayKey, setReplayKey] = useState(0);

  const showBetting = bets.available && !bets.loading;
  const diePct =
    bets.counts.total > 0
      ? Math.round((bets.counts.die / bets.counts.total) * 100)
      : 50;
  const survivePct = bets.counts.total > 0 ? 100 - diePct : 50;
  const possessive = formatPossessive(grave.input.nickname);

  return (
    <section aria-label={`${possessive} tombstone`} className="space-y-4">
      <div className="space-y-1.5">
        <TombstoneCanvas
          grave={grave}
          animate
          replayKey={replayKey}
          onTap={() => setReplayKey((k) => k + 1)}
        />
        <div className="flex items-center justify-between px-1 text-[0.76rem] text-stone/65">
          <span className="uppercase tracking-[0.08em]">
            Official verdict · {grave.survivalDays} days
          </span>
          <button
            type="button"
            onClick={() => setReplayKey((k) => k + 1)}
            className="cursor-pointer font-bold text-stone/75 underline decoration-stone/35 underline-offset-4 transition-colors hover:text-marigold-hi hover:decoration-marigold"
          >
            Replay reveal
          </button>
        </div>
      </div>

      {showBetting && (
        <div className="ledger-panel space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="space-y-1 text-center">
            <h2 className="text-[1.08rem] font-bold text-stone-hi">
              Will {possessive} resolution make it?
            </h2>
            <p className="text-[0.84rem] text-stone/70 tabular-nums">
              {bets.counts.total === 0
                ? 'No bets yet — call it first.'
                : `${bets.counts.die} say it dies · ${bets.counts.survive} say it survives`}
            </p>
          </div>

          <div
            className="flex h-3 w-full overflow-hidden rounded-full border border-ink bg-night-deep"
            role="meter"
            aria-label="Current bet split"
            aria-valuemin={0}
            aria-valuemax={Math.max(1, bets.counts.total)}
            aria-valuenow={bets.counts.die}
          >
            <div
              className="h-full bg-rani transition-[width] duration-300"
              style={{ width: `${diePct}%` }}
            />
            <div
              className="h-full bg-moss transition-[width] duration-300"
              style={{ width: `${survivePct}%` }}
            />
          </div>

          {bets.userBet ? (
            <div className="rounded-xl border border-stone/25 bg-night-deep/80 px-4 py-3 text-center">
              <p className="text-[0.84rem] text-stone/70">
                Bet locked in as{' '}
                <span className="font-bold text-stone-hi">
                  {bets.userBet.name}
                </span>
              </p>
              <p
                className={`mt-1 text-[1rem] font-bold ${
                  bets.userBet.choice === 'die'
                    ? 'text-[#FF7EB2]'
                    : 'text-[#89C49B]'
                }`}
              >
                {bets.userBet.choice === 'die'
                  ? 'You bet: They’ll die'
                  : 'You bet: They’ll survive'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="bettor-name"
                  className="block text-[0.88rem] font-bold text-stone-hi"
                >
                  Your name
                </label>
                <input
                  id="bettor-name"
                  type="text"
                  value={bettorName}
                  maxLength={BETTOR_NAME_MAX_LENGTH}
                  onChange={(e) => setBettorName(e.target.value)}
                  placeholder="Enter your name"
                  autoComplete="name"
                  className="ledger-input h-[46px] w-full rounded-xl px-3.5 text-[0.98rem]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={bets.submitting}
                  onClick={() => void bets.placeBet(bettorName, 'die')}
                  className="btn-rani h-[48px] cursor-pointer rounded-xl text-[0.96rem] font-bold"
                >
                  They’ll die
                </button>
                <button
                  type="button"
                  disabled={bets.submitting}
                  onClick={() => void bets.placeBet(bettorName, 'survive')}
                  className="btn-moss h-[48px] cursor-pointer rounded-xl text-[0.96rem] font-bold"
                >
                  They’ll survive
                </button>
              </div>
            </div>
          )}

          {bets.feedback && (
            <p
              role="status"
              aria-live="polite"
              className="text-center text-[0.85rem] font-bold text-marigold-hi"
            >
              {bets.feedback}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onDigOwn}
        className={`${
          showBetting ? 'btn-stone' : 'btn-marigold'
        } flex h-[52px] w-full cursor-pointer items-center justify-center rounded-xl text-[1.04rem] font-bold`}
      >
        Dig your own
      </button>

      {/* Autopsy dossier gives friends the full story even before betting */}
      <AutopsyDossier grave={grave} />
    </section>
  );
}
