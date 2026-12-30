import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface TiltCard3DProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  glowColor?: string;
}

/**
 * Lightweight GPU-accelerated mouse-following 3D tilt card with specular sheen.
 */
export function TiltCard3D({
  children,
  className = '',
  intensity = 7,
  glowColor = 'rgba(255,122,0, 0.22)',
}: TiltCard3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * intensity * 2,
      ry: (px - 0.5) * intensity * 2,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div className="perspective-1000 h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        animate={{
          rotateX: tilt.rx,
          rotateY: tilt.ry,
          scale: tilt.active ? 1.015 : 1,
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 24, mass: 0.6 }}
        className={`relative h-full overflow-hidden will-change-transform ${className}`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {tilt.active && (
          <div
            className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] transition-opacity duration-200"
            style={{
              background: `radial-gradient(240px circle at ${tilt.gx}% ${tilt.gy}%, ${glowColor}, transparent 68%)`,
            }}
          />
        )}
        <div className="relative z-20 h-full">{children}</div>
      </motion.div>
    </div>
  );
}

/**
 * Lightweight glowing ambient particles for hero, dark headers & AI copilot stage.
 */
export function GlowParticles({ count = 12 }: { count?: number }) {
  const palette = ['#FF7A00', '#E85D04', '#FFB000', '#FF7A00'];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: count }, (_, i) => {
        const left = ((i * 19 + 7) % 94) + 3;
        const top = ((i * 29 + 11) % 82) + 12;
        const size = 4 + (i % 3) * 3;
        const delay = (i * 0.45).toFixed(2);
        const dur = (5.5 + (i % 4) * 1.4).toFixed(2);
        const color = palette[i % palette.length];
        return (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: `${size}px`,
              height: `${size}px`,
              backgroundColor: color,
              boxShadow: `0 0 ${size * 3}px ${color}`,
              opacity: 0,
              animation: `particleDrift ${dur}s ease-in-out ${delay}s infinite`,
            }}
          />
        );
      })}
    </div>
  );
}

/**
 * Sculpted CSS 3D Floating Coin (Zero extra WebGL context overhead).
 */
export function FloatingCoin3D({
  symbol = '₹',
  size = 'md',
  className = '',
}: {
  symbol?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const dim =
    size === 'sm' ? 'h-10 w-10 text-base' : size === 'lg' ? 'h-16 w-16 text-2xl' : 'h-12 w-12 text-lg';
  return (
    <div
      className={`animate-float-coin relative flex items-center justify-center rounded-full border-2 border-amber-200/70 bg-gradient-to-br from-[#FFB000] via-[#FF7A00] to-[#E85D04] font-display font-extrabold text-white shadow-[0_12px_28px_-6px_rgba(255,122,0,0.65),inset_0_2px_6px_rgba(255,255,255,0.55)] ${dim} ${className}`}
    >
      <span className="drop-shadow-sm">{symbol}</span>
      <span className="pointer-events-none absolute inset-1 rounded-full border border-white/35" />
    </div>
  );
}

/**
 * Sculpted 3D Credit Card Illustration (pure CSS + SVG sheen).
 */
export function FloatingCreditCard3D({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-float-gentle relative h-40 w-64 overflow-hidden rounded-2xl border border-amber-300/35 bg-gradient-to-br from-[#1C130C] via-[#2b2a6e] to-[#E85D04] p-5 text-white shadow-[0_28px_60px_-18px_rgba(255,122,0,0.65)] ${className}`}
      style={{ transform: 'rotateY(-12deg) rotateX(6deg)' }}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#FFB000]/35 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-[#FF7A00]/30 blur-2xl" />
      <div className="relative flex items-center justify-between">
        <span className="font-display text-sm font-bold tracking-tight">
          SmartSpend <span className="text-[#FFB000]">AI</span>
        </span>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
          Elite
        </span>
      </div>
      <div className="relative mt-5 h-7 w-10 rounded-md border border-amber-200/60 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 shadow-inner" />
      <p className="relative mt-4 font-mono text-sm tracking-[0.2em] text-white/90">
        •••• •••• •••• 4829
      </p>
      <div className="relative mt-2 flex items-center justify-between text-[10px] text-white/65">
        <span>FAMILY SMART LIMIT</span>
        <span className="font-bold text-[#FF7A00]">PROTECTED</span>
      </div>
    </div>
  );
}

/**
 * Sculpted 3D Shopping Basket Illustration (SVG + glowing layered aura).
 */
export function ShoppingBasket3D({ className = '' }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <div className="animate-pulse-aura absolute h-24 w-24 rounded-full bg-gradient-to-tr from-[#FF7A00]/45 via-[#E85D04]/35 to-[#FFB000]/45 blur-xl" />
      <div className="animate-float-gentle relative flex h-20 w-20 items-center justify-center rounded-2xl border border-white/25 bg-gradient-to-br from-[#FF7A00] via-[#E85D04] to-[#FFB000] shadow-[0_18px_38px_-10px_rgba(255,122,0,0.65)]">
        <svg viewBox="0 0 48 48" className="h-11 w-11 text-white drop-shadow-md" fill="none">
          <path
            d="M14 20l6-11m14 11l-6-11"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <rect
            x="6"
            y="19"
            width="36"
            height="6"
            rx="3"
            fill="rgba(255,255,255,0.95)"
          />
          <path
            d="M10 25l3.2 14a3 3 0 002.9 2.3h15.8a3 3 0 002.9-2.3L38 25H10z"
            fill="rgba(255,255,255,0.22)"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M19 29v7m5-7v7m5-7v7"
            stroke="#FF7A00"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#FF7A00] text-[10px] font-extrabold text-white shadow-md">
          ₹
        </span>
      </div>
    </div>
  );
}

/**
 * Futuristic Glowing AI Assistant Core Orb (pure CSS 3D gyroscopic rings).
 */
export function GlowingAiCore({ thinking = false, size = 'md' }: { thinking?: boolean; size?: 'sm' | 'md' }) {
  const outer = size === 'sm' ? 'h-10 w-10' : 'h-16 w-16';
  const inner = size === 'sm' ? 'h-6 w-6' : 'h-9 w-9';
  return (
    <div className={`relative flex shrink-0 items-center justify-center ${outer}`}>
      <div
        className={`animate-pulse-aura absolute inset-0 rounded-full bg-gradient-to-tr from-[#FF7A00] via-[#E85D04] to-[#FFB000] blur-md ${
          thinking ? 'opacity-95' : 'opacity-65'
        }`}
      />
      <div
        className={`absolute inset-0 rounded-full border border-[#FFB000]/65 ${
          thinking ? 'animate-spin' : ''
        }`}
        style={{ animationDuration: '2.2s', transform: 'rotateX(58deg)' }}
      />
      <div
        className={`relative rounded-full bg-gradient-to-br from-[#FFB000] via-[#FF7A00] to-[#E85D04] shadow-[inset_0_2px_8px_rgba(255,255,255,0.65),0_0_20px_rgba(232,93,4,0.75)] ${inner}`}
      />
    </div>
  );
}
