import { normalizeDescription } from '../domain/dedupe';
import type { ParserId } from './types';

/** Parole che, nel nome della banca o del conto, indicano il formato dell'estratto. */
const HINTS: readonly { id: ParserId; words: readonly string[] }[] = [
  { id: 'revolut', words: ['revolut'] },
  { id: 'fineco', words: ['fineco'] },
  { id: 'trade_republic', words: ['traderepublic'] },
];

/**
 * Propone il formato dell'estratto dal nome della banca e del conto ("Revolut", "Fineco",
 * "Trade Republic"). Serve solo come valore iniziale: l'utente può sempre cambiarlo.
 */
export function guessParserId(institution: string, accountName: string): ParserId | null {
  // Senza spazi: "Trade Republic" e "TradeRepublic" sono la stessa cosa.
  const text = normalizeDescription(`${institution} ${accountName}`).replace(/\s+/g, '');
  const hint = HINTS.find((h) => h.words.some((word) => text.includes(word)));
  return hint?.id ?? null;
}
