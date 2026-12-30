import { AlertTriangle, Database, Radio, WifiOff } from 'lucide-react';

export type LiveHealthMode = 'live' | 'unconfigured' | 'offline' | 'loading' | 'local';

export function SyncBadge({ mode }: { mode: LiveHealthMode }) {
  if (mode === 'live') {
    return (
      <span
        title="Backend health check passed — live search active"
        className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-[#C2410C]"
      >
        <Radio className="h-3 w-3" />
        Live Search Ready
      </span>
    );
  }
  if (mode === 'loading') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-700">
        <Database className="h-3 w-3 animate-pulse" />
        Checking Search…
      </span>
    );
  }
  if (mode === 'unconfigured') {
    return (
      <span
        title="Missing live shopping API credentials on server"
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800"
      >
        <AlertTriangle className="h-3 w-3" />
        Live Key Missing
      </span>
    );
  }
  return (
    <span
      title="Backend search health check failed or unreachable"
      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700"
    >
      <WifiOff className="h-3 w-3" />
      Search Offline
    </span>
  );
}
