import { useCallback, useEffect, useRef, useState } from 'react';

interface IntroSplashProps {
  onComplete: () => void;
}

const PARTICLES = [
  { left: '14%', top: '26%', size: 5, color: '#2E8BFF', delay: '0.1s', dur: '2.8s' },
  { left: '84%', top: '24%', size: 6, color: '#FF7A00', delay: '0.3s', dur: '2.9s' },
  { left: '22%', top: '72%', size: 4, color: '#FFB000', delay: '0.45s', dur: '2.6s' },
  { left: '78%', top: '70%', size: 5, color: '#00B4FF', delay: '0.2s', dur: '3.0s' },
  { left: '34%', top: '18%', size: 3.5, color: '#FFB000', delay: '0.6s', dur: '2.5s' },
  { left: '66%', top: '16%', size: 4, color: '#2E8BFF', delay: '0.5s', dur: '2.7s' },
  { left: '10%', top: '52%', size: 3, color: '#FF7A00', delay: '0.7s', dur: '2.6s' },
  { left: '90%', top: '50%', size: 3.5, color: '#38BDF8', delay: '0.4s', dur: '2.8s' },
  { left: '42%', top: '82%', size: 4, color: '#FF7A00', delay: '0.25s', dur: '2.7s' },
  { left: '58%', top: '84%', size: 3.5, color: '#2E8BFF', delay: '0.55s', dur: '2.6s' },
  { left: '28%', top: '42%', size: 3, color: '#38BDF8', delay: '0.8s', dur: '2.4s' },
  { left: '72%', top: '40%', size: 3, color: '#FFB000', delay: '0.65s', dur: '2.5s' },
];

/**
 * Full-screen ~7-second animated SmartSpend AI opening screen.
 * Plays once on initial site load (never on in-app route navigation),
 * respects prefers-reduced-motion, and transitions smoothly into the homepage.
 */
export function IntroSplash({ onComplete }: IntroSplashProps) {
  const [exiting, setExiting] = useState(false);
  const finishedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  const triggerExit = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    doneTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, 800);
  }, [onComplete]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      onComplete();
      return;
    }

    // Hold completed logo briefly, then smoothly fade/scale into homepage (~7.0s total)
    exitTimerRef.current = window.setTimeout(() => {
      triggerExit();
    }, 6200);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      if (doneTimerRef.current) window.clearTimeout(doneTimerRef.current);
    };
  }, [onComplete, triggerExit]);

  return (
    <div
      role="presentation"
      onClick={triggerExit}
      className={`ss-intro-overlay fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#070D1F] px-6 select-none ${
        exiting ? 'ss-intro-exit' : ''
      }`}
    >
      {/* Subtle Ambient Electric Blue & Bright Orange Background Blooms */}
      <div className="ss-intro-bloom-blue pointer-events-none absolute -left-24 top-1/4 h-[360px] w-[360px] rounded-full bg-[#2E8BFF]/22 blur-[120px]" />
      <div className="ss-intro-bloom-orange pointer-events-none absolute -right-24 bottom-1/4 h-[360px] w-[360px] rounded-full bg-[#FF7A00]/24 blur-[120px]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,28,62,0.55)_0%,rgba(7,13,31,0.96)_68%)]" />

      {/* Subtle Glowing Blue & Orange Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="ss-intro-particle absolute rounded-full"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              boxShadow: `0 0 ${p.size * 3.5}px ${p.color}`,
              animationDelay: p.delay,
              animationDuration: p.dur,
            }}
          />
        ))}
      </div>

      {/* Circular SmartSpend AI Logo Stage */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
          {/* Outer Pulsing Ambient Halo */}
          <div className="ss-intro-halo pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_180deg,rgba(46,139,255,0.42),rgba(255,122,0,0.48),rgba(255,176,0,0.32),rgba(46,139,255,0.42))] blur-2xl" />

          {/* Rotating Soft Specular Ring */}
          <svg
            viewBox="0 0 220 220"
            className="ss-intro-ring-svg relative h-full w-full drop-shadow-[0_0_24px_rgba(46,139,255,0.45)]"
          >
            <defs>
              <linearGradient id="ssIntroBlueOrange" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00B4FF" />
                <stop offset="38%" stopColor="#2E8BFF" />
                <stop offset="68%" stopColor="#FF7A00" />
                <stop offset="100%" stopColor="#FFB000" />
              </linearGradient>
              <linearGradient id="ssIntroBlueArc" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#00D2FF" />
                <stop offset="100%" stopColor="#2E8BFF" />
              </linearGradient>
              <linearGradient id="ssIntroOrangeArc" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFB000" />
                <stop offset="100%" stopColor="#FF5A00" />
              </linearGradient>
              <radialGradient id="ssIntroCore" cx="50%" cy="42%" r="60%">
                <stop offset="0%" stopColor="#14234B" />
                <stop offset="100%" stopColor="#080F24" />
              </radialGradient>
            </defs>

            {/* Dark Navy Inner Medallion */}
            <circle
              cx="110"
              cy="110"
              r="82"
              fill="url(#ssIntroCore)"
              className="ss-intro-core"
            />

            {/* Subtle Inner Guide Ring */}
            <circle
              cx="110"
              cy="110"
              r="82"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1.5"
            />

            {/* Glowing Main Dual Blue-to-Orange Ring (draws smoothly in) */}
            <circle
              cx="110"
              cy="110"
              r="90"
              fill="none"
              stroke="url(#ssIntroBlueOrange)"
              strokeWidth="5.5"
              strokeLinecap="round"
              className="ss-intro-ring-main"
              transform="rotate(-90 110 110)"
            />

            {/* Counter-Rotating Outer Accent Arcs */}
            <g className="ss-intro-arcs">
              <circle
                cx="110"
                cy="110"
                r="100"
                fill="none"
                stroke="url(#ssIntroBlueArc)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="150 478"
              />
              <circle
                cx="110"
                cy="110"
                r="100"
                fill="none"
                stroke="url(#ssIntroOrangeArc)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="150 478"
                strokeDashoffset="-314"
              />
            </g>

            {/* Center Shopping Cart + Percentage Price Tag Symbol */}
            <g transform="translate(64, 65)">
              <g className="ss-intro-symbol">
                {/* Shopping Cart */}
                <g
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="4.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M8 22h11l9 38h44l9-28H24" />
                  <circle cx="35" cy="73" r="5" fill="#FFFFFF" stroke="none" />
                  <circle cx="67" cy="73" r="5" fill="#FFFFFF" stroke="none" />
                </g>

                {/* Glowing Electric Blue Cart Accent Line */}
                <path
                  d="M27 46h46"
                  fill="none"
                  stroke="#2E8BFF"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  opacity="0.85"
                />

                {/* Percentage Price Tag Badge */}
                <g transform="translate(52, 2)">
                  <g className="ss-intro-tag">
                    <path
                      d="M4 12 L16 0 L34 0 Q38 0 38 4 L38 22 L26 34 Q22 38 18 34 L4 20 Q0 16 4 12 Z"
                      fill="url(#ssIntroOrangeArc)"
                      style={{ filter: 'drop-shadow(0 0 10px rgba(255,122,0,0.75))' }}
                    />
                    <circle cx="30" cy="8" r="2.6" fill="#0B1224" />
                    {/* % symbol */}
                    <circle cx="15" cy="14" r="2.7" fill="#FFFFFF" />
                    <circle cx="24" cy="24" r="2.7" fill="#FFFFFF" />
                    <line
                      x1="14"
                      y1="25"
                      x2="25"
                      y2="13"
                      stroke="#FFFFFF"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </g>
                </g>
              </g>
            </g>
          </svg>

          {/* Subtle Light Sweep Flash across the completed medallion */}
          <div className="ss-intro-sweep pointer-events-none absolute inset-4 overflow-hidden rounded-full">
            <div className="ss-intro-sweep-bar h-full w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
          </div>
        </div>

        {/* Brand Wordmark Reveal: White "Smart Spend" + Orange "AI" */}
        <h1 className="ss-intro-title mt-7 font-display text-[clamp(2rem,5.5vw,3.1rem)] font-extrabold tracking-tight">
          <span className="text-white drop-shadow-[0_4px_20px_rgba(46,139,255,0.28)]">
            Smart Spend{' '}
          </span>
          <span className="bg-gradient-to-r from-[#FF7A00] via-[#FF9A00] to-[#FFB000] bg-clip-text text-transparent drop-shadow-[0_0_20px_rgba(255,122,0,0.55)]">
            AI
          </span>
        </h1>

        <p className="ss-intro-sub mt-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-slate-400 sm:text-xs">
          Intelligent Price Comparison
        </p>
      </div>
    </div>
  );
}
