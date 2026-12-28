import { useState, type FormEvent } from 'react';
import {
  DAYS_PER_WEEK_OPTIONS,
  FAILED_BEFORE_OPTIONS,
  NICKNAME_MAX_LENGTH,
  RESOLUTION_MAX_LENGTH,
  STARTING_MONDAY_OPTIONS,
} from '../data/questions';
import type {
  DaysPerWeek,
  FailedBefore,
  GraveInput,
  StartingMonday,
} from '../types/grave';

interface DigScreenProps {
  onDig: (input: GraveInput) => void;
  notice?: string;
}

interface PillGroupProps<T extends string> {
  label: string;
  name: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  columns: 2 | 3;
  onChange: (value: T) => void;
}

function PillGroup<T extends string>({
  label,
  name,
  options,
  value,
  columns,
  onChange,
}: PillGroupProps<T>) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-[0.95rem] font-bold text-stone-hi">
        {label}
      </legend>
      <div
        className={`grid gap-2 ${
          columns === 2 ? 'grid-cols-2' : 'grid-cols-3'
        }`}
        role="radiogroup"
        aria-label={label}
      >
        {options.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              name={name}
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.value)}
              className={`min-h-[46px] cursor-pointer rounded-xl border-2 px-2 py-2 text-center text-[0.9rem] leading-tight font-bold transition-colors ${
                selected
                  ? 'border-ink bg-marigold text-ink shadow-[0_3px_0_#B57600]'
                  : 'border-stone/25 bg-[#131031] text-stone hover:border-marigold/70 hover:text-stone-hi'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function DigScreen({ onDig, notice }: DigScreenProps) {
  const [nickname, setNickname] = useState('');
  const [resolution, setResolution] = useState('');
  const [daysPerWeek, setDaysPerWeek] = useState<DaysPerWeek | null>(null);
  const [failedBefore, setFailedBefore] = useState<FailedBefore | null>(null);
  const [startingMonday, setStartingMonday] = useState<StartingMonday | null>(null);
  const [error, setError] = useState<string | null>(null);

  const nickLen = Array.from(nickname).length;
  const resLen = Array.from(resolution).length;

  const isComplete =
    nickname.trim().length > 0 &&
    resolution.trim().length > 0 &&
    daysPerWeek !== null &&
    failedBefore !== null &&
    startingMonday !== null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!nickname.trim()) {
      setError('Give the stone a nickname first.');
      return;
    }
    if (!resolution.trim()) {
      setError('Write the resolution we’re burying.');
      return;
    }
    if (!daysPerWeek || !failedBefore || !startingMonday) {
      setError('Tap all three honesty checks.');
      return;
    }

    setError(null);
    onDig({
      nickname: nickname.trim(),
      resolution: resolution.trim(),
      daysPerWeek,
      failedBefore,
      startingMonday,
    });
  };

  return (
    <section aria-label="Dig your resolution grave" className="space-y-4">
      {notice && (
        <div
          role="status"
          className="rounded-xl border border-marigold/45 bg-night-deep/90 px-3.5 py-2.5 text-center text-[0.88rem] text-marigold-hi"
        >
          {notice}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="ledger-panel space-y-5 rounded-2xl p-4 sm:p-5"
      >
        {/* Nickname */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="nickname"
              className="text-[0.95rem] font-bold text-stone-hi"
            >
              Nickname
            </label>
            <span className="text-[0.78rem] tabular-nums text-stone/60">
              {nickLen}/{NICKNAME_MAX_LENGTH}
            </span>
          </div>
          <input
            id="nickname"
            type="text"
            value={nickname}
            maxLength={NICKNAME_MAX_LENGTH}
            onChange={(e) => {
              setNickname(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Ravi"
            autoComplete="nickname"
            className="ledger-input h-[48px] w-full rounded-xl px-3.5 text-[1rem]"
          />
        </div>

        {/* Resolution */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="resolution"
              className="text-[0.95rem] font-bold text-stone-hi"
            >
              2027 resolution
            </label>
            <span className="text-[0.78rem] tabular-nums text-stone/60">
              {resLen}/{RESOLUTION_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id="resolution"
            rows={2}
            value={resolution}
            maxLength={RESOLUTION_MAX_LENGTH}
            onChange={(e) => {
              setResolution(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Go to the gym every morning"
            className="ledger-input min-h-[72px] w-full resize-none rounded-xl px-3.5 py-2.5 text-[1rem] leading-snug"
          />
        </div>

        <div className="carved-rule" />

        {/* Three tap questions */}
        <div className="space-y-4">
          <PillGroup
            label="Days a week?"
            name="daysPerWeek"
            options={DAYS_PER_WEEK_OPTIONS}
            value={daysPerWeek}
            columns={2}
            onChange={(v) => {
              setDaysPerWeek(v);
              if (error) setError(null);
            }}
          />

          <PillGroup
            label="Failed this before?"
            name="failedBefore"
            options={FAILED_BEFORE_OPTIONS}
            value={failedBefore}
            columns={3}
            onChange={(v) => {
              setFailedBefore(v);
              if (error) setError(null);
            }}
          />

          <PillGroup
            label="Starting Monday?"
            name="startingMonday"
            options={STARTING_MONDAY_OPTIONS}
            value={startingMonday}
            columns={2}
            onChange={(v) => {
              setStartingMonday(v);
              if (error) setError(null);
            }}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="text-center text-[0.88rem] font-bold text-[#FF8BB8]"
          >
            {error}
          </p>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={!isComplete}
            className="btn-marigold flex h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-[1.08rem] font-bold tracking-[0.01em]"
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
              <path d="M12 3v12" />
              <path d="M9 3h6" />
              <path d="M8 15h8l-1 4a3 3 0 0 1-6 0z" />
            </svg>
            Dig my grave
          </button>

          {!isComplete && !error && (
            <p className="mt-2.5 text-center text-[0.82rem] text-stone/65">
              Same inputs always carve the same stone.
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
