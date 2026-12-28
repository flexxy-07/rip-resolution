interface BrandHeaderProps {
  compact?: boolean;
}

export function BrandHeader({ compact = false }: BrandHeaderProps) {
  return (
    <header className={`text-center ${compact ? 'pt-3 pb-1' : 'pt-6 pb-4'}`}>
      <h1
        className={`font-display leading-[0.94] font-bold tracking-tight text-stone-hi drop-shadow-[0_3px_0_rgba(18,15,46,0.9)] ${
          compact ? 'text-[2.45rem]' : 'text-[3.15rem]'
        }`}
      >
        RIP Resolution
      </h1>
      <p
        className={`mt-1.5 font-bold tracking-[0.02em] text-marigold ${
          compact ? 'text-[0.95rem]' : 'text-[1.05rem]'
        }`}
      >
        Know when you’ll quit.
      </p>
    </header>
  );
}
