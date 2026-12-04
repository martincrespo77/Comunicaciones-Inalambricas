import { useEffect, useState } from 'react';

type FrameScheduler = (cb: (now: number) => void) => number;

function getScheduler(): { request: FrameScheduler; cancel: (id: number) => void } {
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    return { request: (cb) => window.requestAnimationFrame(cb), cancel: (id) => window.cancelAnimationFrame(id) };
  }
  return {
    request: (cb) => window.setTimeout(() => cb(performance.now()), 16),
    cancel: (id) => window.clearTimeout(id),
  };
}

/** Segundos de animación acumulados mientras `playing` es true. */
export function useAnimationClock(playing: boolean): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!playing) return undefined;
    const { request, cancel } = getScheduler();
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      setElapsed((prev) => prev + dt);
      frame = request(tick);
    };
    frame = request(tick);
    return () => cancel(frame);
  }, [playing]);
  return elapsed;
}

/** Autoplay solo si el navegador informa preferencias y no se pidió movimiento reducido. */
export function shouldAutoplayAnimations(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
