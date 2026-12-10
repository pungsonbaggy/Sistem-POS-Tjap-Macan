import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface InteractiveCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  delay?: number;
  glowColor?: string;
}

/**
 * Interactive Card with subtle 3D tilt, radial hover spotlight ("card over"),
 * and spring elevation.
 */
export function InteractiveCard({
  children,
  className = '',
  onClick,
  delay = 0,
  glowColor = 'rgba(200, 29, 29, 0.08)',
}: InteractiveCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const ry = ((px - 50) / 50) * 3.2;
    const rx = -((py - 50) / 50) * 3.2;
    setSpot({ x: px, y: py, active: true });
    setTilt({ rx, ry });
  };

  const handleMouseLeave = () => {
    setSpot((s) => ({ ...s, active: false }));
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        rotateX: tilt.rx,
        rotateY: tilt.ry,
      }}
      whileHover={{ y: -3 }}
      whileTap={onClick ? { scale: 0.985 } : undefined}
      transition={{
        type: 'spring',
        stiffness: 320,
        damping: 26,
        delay,
      }}
      style={{ transformPerspective: 900 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl border border-[#785A3C]/14 bg-white shadow-[0_6px_24px_-10px_rgba(28,21,18,0.08)] transition-shadow duration-300 hover:border-[#C81D1D]/28 hover:shadow-[0_18px_36px_-14px_rgba(180,116,39,0.22)] ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${spot.x}% ${spot.y}%, ${glowColor}, transparent 72%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

interface AnimatedNumberProps {
  value: number;
  formatter?: (val: number) => string;
  durationMs?: number;
}

export function AnimatedNumber({
  value,
  formatter = (v) => Math.round(v).toLocaleString('id-ID'),
  durationMs = 650,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = value;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (endVal - startVal) * eased;
      setDisplay(current);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = endVal;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);

  return <span>{formatter(display)}</span>;
}
