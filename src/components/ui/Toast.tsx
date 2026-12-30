import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';

export function ToastStack() {
  const { toasts, dismissToast } = useAppData();

  return (
    <div className="pointer-events-none fixed bottom-20 right-4 z-50 flex flex-col gap-2 sm:bottom-5 sm:right-5">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.tone === 'error' ? AlertCircle : t.tone === 'info' ? Info : CheckCircle2;
          const styles =
            t.tone === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : t.tone === 'info'
                ? 'border-orange-200 bg-orange-50 text-orange-800'
                : 'border-orange-200 bg-orange-50 text-orange-900';

          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 24, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium shadow-lg ${styles}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="ml-1 rounded p-0.5 opacity-60 transition hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
