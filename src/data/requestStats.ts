/**
 * Tempi delle richieste allo script in questa sessione: solo durate, mai dati. Servono a capire
 * dove si perde tempo quando l'app è lenta (Impostazioni → Informazioni).
 */

export interface RequestStat {
  action: string;
  /** Durata in millisecondi, risposta compresa. */
  ms: number;
}

const last = new Map<string, RequestStat>();

/** Registra la durata dell'ultima richiesta di quel tipo. */
export function recordRequest(action: string, ms: number): void {
  last.set(action, { action, ms: Math.round(ms) });
}

export function lastRequest(action: string): RequestStat | undefined {
  return last.get(action);
}

/** Per i test: azzera le statistiche. */
export function resetRequestStats(): void {
  last.clear();
}
