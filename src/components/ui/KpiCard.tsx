import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { TiltCard3D } from './Motion3D';

interface KpiCardProps {
  label: string;
  value: string;
  subtitle?: string;
  trend?: string;
  trendTone?: 'positive' | 'negative' | 'neutral';
  icon: LucideIcon;
  accent?: 'emerald' | 'blue' | 'indigo' | 'amber' | 'rose' | 'cyan';
  delay?: number;
}

const ACCENT_MAP: Record<
  NonNullable<KpiCardProps['accent']>,
  { well: string; glow: string; line: string }
> = {
  emerald: {
    well: 'bg-gradient-to-br from-[#FF7A00] to-[#0ea572] text-white shadow-[0_8px_20px_-6px_rgba(22,199,132,0.55)]',
    glow: 'rgba(22, 199, 132, 0.22)',
    line: 'from-[#FF7A00] via-[#FFB000] to-transparent',
  },
  blue: {
    well: 'bg-gradient-to-br from-[#FF7A00] to-[#2557d6] text-white shadow-[0_8px_20px_-6px_rgba(255,122,0,0.55)]',
    glow: 'rgba(255,122,0, 0.24)',
    line: 'from-[#FF7A00] via-[#FFB000] to-transparent',
  },
  indigo: {
    well: 'bg-gradient-to-br from-[#E85D04] to-[#5e34d4] text-white shadow-[0_8px_20px_-6px_rgba(232,93,4,0.55)]',
    glow: 'rgba(232,93,4, 0.24)',
    line: 'from-[#E85D04] via-[#FF7A00] to-transparent',
  },
  cyan: {
    well: 'bg-gradient-to-br from-[#FFB000] to-[#FF7A00] text-white shadow-[0_8px_20px_-6px_rgba(255,176,0,0.55)]',
    glow: 'rgba(255,176,0, 0.24)',
    line: 'from-[#FFB000] via-[#FF7A00] to-transparent',
  },
  amber: {
    well: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-[0_8px_20px_-6px_rgba(245,158,11,0.5)]',
    glow: 'rgba(245, 158, 11, 0.2)',
    line: 'from-amber-400 via-orange-400 to-transparent',
  },
  rose: {
    well: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-[0_8px_20px_-6px_rgba(244,63,94,0.5)]',
    glow: 'rgba(244, 63, 94, 0.2)',
    line: 'from-rose-500 via-pink-400 to-transparent',
  },
};

const TREND_MAP = {
  positive: 'bg-[#FF7A00]/12 text-[#0c8a5a] border border-[#FF7A00]/25',
  negative: 'bg-rose-50 text-rose-700 border border-rose-200',
  neutral: 'bg-[#FF7A00]/10 text-[#2b58cc] border border-[#FF7A00]/20',
};

export function KpiCard({
  label,
  value,
  subtitle,
  trend,
  trendTone = 'neutral',
  icon: Icon,
  accent = 'blue',
  delay = 0,
}: KpiCardProps) {
  const style = ACCENT_MAP[accent];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay, ease: [0.22, 1, 0.36, 1] }}
      className="h-full"
    >
      <TiltCard3D className="ss-card p-5" intensity={6} glowColor={style.glow}>
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${style.line}`}
        />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {label}
            </p>
            <p className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#1C130C] tabular-nums sm:text-[27px]">
              {value}
            </p>
          </div>
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${style.well}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
        {(subtitle || trend) && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
            {trend && (
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TREND_MAP[trendTone]}`}
              >
                {trend}
              </span>
            )}
            {subtitle && <span className="truncate text-slate-500">{subtitle}</span>}
          </div>
        )}
      </TiltCard3D>
    </motion.div>
  );
}
