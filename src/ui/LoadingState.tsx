import { useEffect, useState } from 'react';
import { lastRequest } from '../data/requestStats';
import { strings } from './strings';

const t = strings.loading;

/** Dopo quanti secondi si avvisa che sta andando più lento del solito. */
const SLOW_AFTER_SECONDS = 15;
/** Durata della barra se non c'è ancora una misura delle letture precedenti. */
const DEFAULT_SECONDS = 20;

/**
 * Attesa del caricamento dei dati: barra che avanza in proporzione al tempo che la lettura è
 * durata l'ultima volta (se noto), secondi trascorsi e blocchi grigi al posto dei riquadri. La
 * barra è solo CSS e il conteggio è un solo timer al secondo: non rallenta la lettura.
 */
export function LoadingState() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - started) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const lastMs = lastRequest('load')?.ms;
  const lastSeconds = lastMs === undefined ? null : Math.max(1, Math.round(lastMs / 1000));
  const barSeconds = lastSeconds === null ? DEFAULT_SECONDS : Math.min(60, lastSeconds + 3);

  return (
    <div role="status" className="py-2">
      <p className="text-sm font-semibold text-fg">{t.title}</p>
      <p className="mt-0.5 text-xs text-muted">
        {seconds >= SLOW_AFTER_SECONDS ? t.slow : t.hint}
        {lastSeconds !== null && ` ${t.lastTime(lastSeconds)}`}
      </p>
      <div
        role="progressbar"
        aria-label={t.progressLabel}
        aria-valuetext={t.elapsed(seconds)}
        className="mt-3 h-2 overflow-hidden rounded-full bg-line"
      >
        <div
          className="load-bar h-full rounded-full bg-accent"
          style={{ animationDuration: `${barSeconds}s` }}
        />
      </div>
      <p className="mt-1 text-right text-xs text-muted">{t.elapsed(seconds)}</p>
      <div aria-hidden="true" className="mt-3 space-y-3">
        {[0, 1, 2].map((n) => (
          <div key={n} className="h-12 rounded-xl bg-surface-2 motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
