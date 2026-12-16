import React, { useEffect, useRef } from 'react';

interface HomeNewsTickerProps {
  text: string;
}

export const HomeNewsTicker: React.FC<HomeNewsTickerProps> = ({ text }) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const item1Ref = useRef<HTMLDivElement | null>(null);
  const item2Ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const item1 = item1Ref.current;
    const item2 = item2Ref.current;
    if (!viewport || !item1 || !item2) return;

    let rafId = 0;
    let lastTs = 0;
    let posPx = 0;
    let loopWidth = 0;
    let isMousePaused = false;
    let disposed = false;

    const measure = () => {
      if (disposed) return;
      const vw = viewport.clientWidth;
      if (vw <= 0) {
        loopWidth = 0;
        return;
      }
      const minW = `${vw}px`;
      if (item1.style.minWidth !== minW) item1.style.minWidth = minW;
      if (item2.style.minWidth !== minW) item2.style.minWidth = minW;
      const nextWidth = item1.getBoundingClientRect().width;
      loopWidth = Number.isFinite(nextWidth) && nextWidth > 0 ? nextWidth : 0;
      if (loopWidth > 0) {
        posPx = posPx % loopWidth;
      } else {
        posPx = 0;
      }
      viewport.scrollLeft = posPx;
    };

    posPx = 0;
    viewport.scrollLeft = 0;
    measure();

    const step = (ts: number) => {
      if (disposed) return;
      if (lastTs === 0) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      if (!isMousePaused && loopWidth > 0 && dt > 0) {
        const speedPxPerSec = viewport.clientWidth < 640 ? 54 : 62;
        posPx += speedPxPerSec * dt;
        if (posPx >= loopWidth) {
          posPx -= loopWidth;
        }
        viewport.scrollLeft = posPx;
      }

      rafId = requestAnimationFrame(step);
    };

    const handlePointerEnter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        isMousePaused = true;
      }
    };
    const handlePointerLeave = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        isMousePaused = false;
        lastTs = 0;
      }
    };

    viewport.addEventListener('pointerenter', handlePointerEnter);
    viewport.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('resize', measure, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        measure();
      });
      resizeObserver.observe(viewport);
      resizeObserver.observe(item1);
    }

    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) measure();
      });
    }

    rafId = requestAnimationFrame(step);

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      viewport.removeEventListener('pointerenter', handlePointerEnter);
      viewport.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', measure);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [text]);

  return (
    <div ref={viewportRef} className="news-ticker-viewport flex-1 min-w-0">
      <div className="news-ticker-track text-xs sm:text-sm font-semibold text-amber-950">
        <div ref={item1Ref} className="news-ticker-item">
          {text}
        </div>
        <div ref={item2Ref} className="news-ticker-item" aria-hidden="true">
          {text}
        </div>
      </div>
    </div>
  );
};
