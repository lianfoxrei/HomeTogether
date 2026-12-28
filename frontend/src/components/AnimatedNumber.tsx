import React, { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap';

interface AnimatedNumberProps {
  value: number;
  formatter?: (val: number) => string;
  duration?: number;
  delay?: number;
  className?: string;
}

/**
 * GSAP-powered smooth count-up from 0 -> value on mount, reload, or value change.
 * Respects prefers-reduced-motion automatically.
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  formatter,
  duration = 1.35,
  delay = 0.12,
  className = '',
}) => {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [display, setDisplay] = useState(0);
  const proxyRef = useRef({ v: 0 });

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || safeTarget === 0) {
      proxyRef.current.v = safeTarget;
      setDisplay(safeTarget);
      return;
    }

    proxyRef.current.v = 0;
    setDisplay(0);
    const tween = gsap.to(proxyRef.current, {
      v: safeTarget,
      duration,
      delay,
      ease: 'power2.out',
      onUpdate: () => {
        setDisplay(Math.round(proxyRef.current.v));
      },
      onComplete: () => {
        setDisplay(safeTarget);
      },
    });
    return () => {
      tween.kill();
    };
  }, [safeTarget, duration, delay]);

  return (
    <span className={`tabular-nums ${className}`}>
      {formatter ? formatter(display) : display.toLocaleString()}
    </span>
  );
};
