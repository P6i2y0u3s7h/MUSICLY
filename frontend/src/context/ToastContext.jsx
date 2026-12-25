import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, ExternalLink, X } from 'lucide-react';

const ToastContext = createContext(null);

const ERROR_COOLDOWN_MS = 6000;
const DEFAULT_DURATION_MS = 3500;

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);
  const lastShownRef = useRef(new Map());

  const clearToasts = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((message, type = 'success', options = {}) => {
    if (!message) return;

    const now = Date.now();
    const cooldown = type === 'error' || type === 'warning' ? ERROR_COOLDOWN_MS : 1200;
    const lastTime = lastShownRef.current.get(message) || 0;

    // Deduplicate identical messages within cooldown window
    if (now - lastTime < cooldown) {
      return;
    }

    lastShownRef.current.set(message, now);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    const id = `toast-${now}`;
    const duration = options.duration || (options.action ? 5500 : DEFAULT_DURATION_MS);

    // Display only one notification at a time
    setToast({
      id,
      message,
      type,
      action: options.action || null,
    });

    timerRef.current = setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
      timerRef.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, clearToasts }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-24 z-50 flex max-w-[calc(100vw-2rem)] flex-col items-end sm:right-6"
      >
        <AnimatePresence mode="wait">
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl border border-white/15 bg-[#1a2220]/95 px-4 py-3 text-xs font-medium text-white shadow-2xl backdrop-blur-xl"
            >
              {toast.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              ) : toast.type === 'info' ? (
                <Info className="h-4 w-4 shrink-0 text-cyan-300" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1DB954]" />
              )}

              <span className="leading-snug">{toast.message}</span>

              {toast.action?.href && (
                <a
                  href={toast.action.href}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#1DB954] px-2.5 py-1 text-[11px] font-bold text-black transition-transform hover:scale-105"
                >
                  <span>{toast.action.label}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              <button
                type="button"
                onClick={clearToasts}
                aria-label="Dismiss notification"
                className="ml-0.5 rounded p-0.5 text-[#B3B3B3] hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
