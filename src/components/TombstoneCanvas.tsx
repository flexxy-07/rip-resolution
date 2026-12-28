import { useEffect, useRef } from 'react';
import {
  ensureCanvasFonts,
  renderTombstonePreview,
} from '../lib/tombstoneCanvas';
import type { Grave } from '../types/grave';

interface TombstoneCanvasProps {
  grave: Grave;
  /** Play the signature rise → chisel → single firework sequence on mount. */
  animate?: boolean;
  /** Increment to replay the signature animation on demand. */
  replayKey?: number;
  /** Optional click handler (e.g., tap the stone to replay). */
  onTap?: () => void;
}

const RISE_START = 0;
const RISE_END = 640;
const CHISEL_START = 520;
const CHISEL_END = 1440;
const FIREWORK_START = 1360;
const FIREWORK_END = 2420;

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function phase(elapsed: number, start: number, end: number): number {
  if (elapsed <= start) return 0;
  if (elapsed >= end) return 1;
  return (elapsed - start) / (end - start);
}

export function TombstoneCanvas({
  grave,
  animate = true,
  replayKey = 0,
  onTap,
}: TombstoneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = frameRef.current;
    if (!canvas || !container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const shouldAnimate = animate && !prefersReducedMotion;
    let rafId: number | null = null;
    let cancelled = false;
    let animationDone = !shouldAnimate;

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const cssW = Math.max(260, Math.round(rect.width));
      const cssH = Math.round(cssW * 1.12);

      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    const drawFinal = () => {
      syncCanvasSize();
      renderTombstonePreview(canvas, grave, {
        rise: 1,
        chisel: 1,
        firework: 0,
      });
    };

    const start = async () => {
      await ensureCanvasFonts();
      if (cancelled) return;

      syncCanvasSize();

      if (!shouldAnimate) {
        drawFinal();
        return;
      }

      const startTime = performance.now();

      const tick = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;

        const rise = easeOutCubic(phase(elapsed, RISE_START, RISE_END));
        const chisel = phase(elapsed, CHISEL_START, CHISEL_END);
        const firework = phase(elapsed, FIREWORK_START, FIREWORK_END);

        renderTombstonePreview(canvas, grave, {
          rise,
          chisel,
          firework,
        });

        if (elapsed < FIREWORK_END) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          animationDone = true;
          rafId = null;
          renderTombstonePreview(canvas, grave, {
            rise: 1,
            chisel: 1,
            firework: 0,
          });
        }
      };

      rafId = window.requestAnimationFrame(tick);
    };

    void start();

    const handleResize = () => {
      if (animationDone) {
        drawFinal();
      } else {
        syncCanvasSize();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [grave, animate, replayKey]);

  const ariaSummary = `Tombstone for ${grave.input.nickname}’s resolution: ${grave.input.resolution}. ${grave.dateRangeLabel}. Survived ${grave.survivalDays} days. Died at ${grave.autopsy.timeOfDeath}. Cause of death: ${grave.causeOfDeath}`;

  return (
    <div
      ref={frameRef}
      onClick={onTap}
      onKeyDown={(e) => {
        if (onTap && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onTap();
        }
      }}
      role={onTap ? 'button' : 'img'}
      tabIndex={onTap ? 0 : undefined}
      title={onTap ? 'Tap to replay reveal' : undefined}
      aria-label={onTap ? `${ariaSummary}. Tap to replay animation.` : ariaSummary}
      className={`relative mx-auto w-full max-w-[392px] overflow-hidden rounded-[22px] ${
        onTap ? 'cursor-pointer' : ''
      }`}
    >
      <canvas
        ref={canvasRef}
        className="block aspect-[1/1.12] w-full"
        style={{ display: 'block' }}
      />
    </div>
  );
}
