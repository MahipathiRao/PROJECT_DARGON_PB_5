// Image with a soft 3D tilt that follows the pointer. It stays still when the user
// prefers reduced motion. The frame element receives the pointer events.
import { useRef, useState } from 'react';

export default function TiltImage({
  src,
  alt = '',
  className = '',
  frameClassName = '',
  imgClassName = '',
  maxTilt = 8,
  scale = 1.04,
}) {
  const frameRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });

  function handleMove(event) {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const frame = frameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * maxTilt, ry: px * maxTilt, active: true });
  }

  function reset() {
    setTilt((current) => (current.active ? { rx: 0, ry: 0, active: false } : current));
  }

  return (
    <div
      ref={frameRef}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      className={className}
      style={{ perspective: '1000px' }}
    >
      <div
        className={`transition-transform duration-200 ease-out will-change-transform ${frameClassName}`}
        style={{
          transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(${
            tilt.active ? scale : 1
          })`,
          transformStyle: 'preserve-3d',
        }}
      >
        <img
          src={src}
          alt={alt}
          aria-hidden={alt === '' ? 'true' : undefined}
          draggable={false}
          className={imgClassName}
        />
      </div>
    </div>
  );
}
