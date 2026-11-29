import { useCallback, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';

interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  maxTilt?: number;
}

export function Tilt3DCard({
  children,
  className = '',
  disabled = false,
  maxTilt = 8,
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const el = cardRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;

      el.style.setProperty('--spot-x', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--spot-y', `${(py * 100).toFixed(1)}%`);

      if (disabled) return;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      const rotateY = (px - 0.5) * maxTilt * 2;
      const rotateX = (0.5 - py) * maxTilt * 2;
      el.style.transform = `perspective(950px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -3px, 0)`;
    },
    [disabled, maxTilt],
  );

  const handlePointerLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = 'perspective(950px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)';
  }, []);

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`landing-spotlight-card transition-transform duration-300 ease-out ${className}`}
    >
      {children}
    </div>
  );
}
