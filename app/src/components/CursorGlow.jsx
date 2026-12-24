// Background cursor animation: a soft purple light and a small spark follow the pointer.
// It is off on touch screens and when the user prefers reduced motion.
import { useEffect, useRef } from 'react';

export default function CursorGlow() {
  const glowRef = useRef(null);
  const sparkRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = window.matchMedia('(pointer: coarse)');
    if (reduce.matches || coarse.matches) return undefined;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight * 0.35;
    let glowX = targetX;
    let glowY = targetY;
    let sparkX = targetX;
    let sparkY = targetY;
    let shown = false;
    let raf = 0;

    function render() {
      glowX += (targetX - glowX) * 0.07;
      glowY += (targetY - glowY) * 0.07;
      sparkX += (targetX - sparkX) * 0.24;
      sparkY += (targetY - sparkY) * 0.24;
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${glowX.toFixed(1)}px, ${glowY.toFixed(1)}px, 0)`;
      }
      if (sparkRef.current) {
        sparkRef.current.style.transform = `translate3d(${sparkX.toFixed(1)}px, ${sparkY.toFixed(1)}px, 0)`;
      }
      raf = requestAnimationFrame(render);
    }

    function onMove(event) {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!shown) {
        shown = true;
        glowX = targetX;
        glowY = targetY;
        sparkX = targetX;
        sparkY = targetY;
        glowRef.current?.classList.add('is-on');
        sparkRef.current?.classList.add('is-on');
      }
    }

    function onLeave() {
      glowRef.current?.classList.remove('is-on');
      sparkRef.current?.classList.remove('is-on');
      shown = false;
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    raf = requestAnimationFrame(render);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div ref={glowRef} className="cursor-glow" />
      <div ref={sparkRef} className="cursor-spark" />
    </div>
  );
}
