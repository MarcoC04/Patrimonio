import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { strings } from './strings';

interface ToastOptions {
  /** Se c'è, compare un pulsante (di solito "Annulla") che esegue questa azione. */
  action?: { label: string; run: () => void | Promise<void> };
  /** Millisecondi prima che sparisca; di più se c'è un'azione, per darle il tempo di essere letta. */
  durationMs?: number;
}

interface ToastApi {
  notify: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

interface Active extends ToastOptions {
  id: number;
  message: string;
}

/** Messaggi brevi in basso ("Movimento eliminato · Annulla"). Uno alla volta, annunciati ai lettori di schermo. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<Active | null>(null);
  const counter = useRef(0);

  const notify = useCallback((message: string, options: ToastOptions = {}) => {
    counter.current += 1;
    setActive({ id: counter.current, message, ...options });
  }, []);
  const api = useMemo<ToastApi>(() => ({ notify }), [notify]);

  useEffect(() => {
    if (!active) return;
    const wait = active.durationMs ?? (active.action ? 8000 : 4000);
    const timer = window.setTimeout(() => setActive(null), wait);
    return () => window.clearTimeout(timer);
  }, [active]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 md:bottom-6"
      >
        {active && (
          <div className="pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border border-control bg-surface-2 py-1 pl-4 pr-1 text-sm shadow-xl shadow-black/40">
            <span className="py-2">{active.message}</span>
            {active.action && (
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-xl px-3 font-semibold text-accent hover:bg-surface"
                onClick={() => {
                  const run = active.action?.run;
                  setActive(null);
                  void run?.();
                }}
              >
                {active.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label={strings.common.close}
              className="grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:text-fg"
              onClick={() => setActive(null)}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast va usato dentro ToastProvider.');
  return api;
}
