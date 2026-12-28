import { BrandHeader } from './components/BrandHeader';
import { DigScreen } from './components/DigScreen';
import { FriendScreen } from './components/FriendScreen';
import { GraveScreen } from './components/GraveScreen';
import { NightBackdrop } from './components/NightBackdrop';
import { useGraveRoute } from './hooks/useGraveRoute';

export default function App() {
  const { screen, digGrave, goToDig } = useGraveRoute();
  const isCompactHeader = screen.view !== 'dig';

  return (
    <div className="relative min-h-[100svh] overflow-x-hidden">
      <NightBackdrop />

      <main className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-[420px] flex-col px-4 pb-8 pt-2">
        <BrandHeader compact={isCompactHeader} />

        <div className="mt-2 flex-1">
          {screen.view === 'dig' && (
            <DigScreen onDig={digGrave} notice={screen.notice} />
          )}

          {screen.view === 'grave' && (
            <GraveScreen grave={screen.grave} onDigAnother={goToDig} />
          )}

          {screen.view === 'friend' && (
            <FriendScreen grave={screen.grave} onDigOwn={goToDig} />
          )}
        </div>

        <footer className="mt-7 text-center text-[0.76rem] tracking-[0.04em] text-stone/50">
          Est. 31 Dec 2026 · Built for broken promises
        </footer>
      </main>
    </div>
  );
}
