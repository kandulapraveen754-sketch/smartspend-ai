import { Sparkles } from 'lucide-react';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF7A00] via-[#E85D04] to-[#FFB000] text-white shadow-[0_6px_18px_-4px_rgba(255,122,0,0.5)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4 17l5-5 4 4 7-8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 8h4v4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <Sparkles className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-white p-[1px] text-[#E85D04] shadow-xs" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="font-display text-[17px] font-bold tracking-tight text-slate-900">
            SmartSpend <span className="text-[#FF7A00]">AI</span>
          </span>
          <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-500">
            Decision Intelligence
          </span>
        </div>
      )}
    </div>
  );
}
