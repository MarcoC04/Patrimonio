import type { Account, Category, Transaction } from '../data/schema';
import { normalizeDescription } from './dedupe';
import { needsCategory } from './recategorize';
import { uuidv7 } from './uuid7';

/**
 * Giroconti trovati in automatico tra i propri conti (ARCHITECTURE.md §7.1). Si cerca un'uscita e
 * un'entrata con lo stesso importo (e la stessa valuta) su due conti diversi, a pochi giorni di
 * distanza. Se la descrizione di un lato nomina la banca dell'altro ("Bonifico a Revolut") la
 * coppia è più affidabile e vince su altre possibili. Le coppie ambigue non si collegano da sole.
 */

/** Giorni di distanza massimi tra uscita ed entrata. */
export const MAX_PAIR_DAYS = 3;

export interface TransferPair {
  /** Il movimento in uscita (importo negativo). */
  out: Transaction;
  /** Il movimento in entrata (importo positivo). */
  into: Transaction;
  days: number;
  /** Quanti lati nominano la banca dell'altro conto nella descrizione (0, 1 o 2). */
  bankMatches: 0 | 1 | 2;
  /** Nessun altro movimento poteva fare coppia con nessuno dei due lati. */
  unique: boolean;
  /** Abbastanza sicura da proporla già selezionata. */
  confident: boolean;
}

export interface PairSearch {
  pairs: TransferPair[];
  /** Movimenti con almeno un possibile abbinamento rimasti senza coppia perché ambigui. */
  ambiguous: number;
}

interface Edge {
  out: Transaction;
  into: Transaction;
  days: number;
  bankMatches: 0 | 1 | 2;
  /** Più alto = migliore: le banche riconosciute contano più della vicinanza di date. */
  score: number;
}

function daysBetween(a: string, b: string): number {
  return Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000;
}

/** Nome con cui una banca compare nelle descrizioni: l'istituto, altrimenti il nome del conto. */
function bankName(account: Account): string {
  return normalizeDescription(account.institution.trim() || account.name);
}

function mentions(tx: Transaction, bank: string): boolean {
  if (bank.length < 3) return false;
  return normalizeDescription(`${tx.description} ${tx.raw_description}`).includes(bank);
}

/** Il migliore (strettamente) tra gli abbinamenti di un movimento, o null se ce ne sono a pari merito. */
function strictBest(edges: readonly Edge[]): Edge | null {
  const top = Math.max(...edges.map((e) => e.score));
  const best = edges.filter((e) => e.score === top);
  return best.length === 1 ? (best[0] ?? null) : null;
}

export function findTransferPairs(
  transactions: readonly Transaction[],
  accounts: readonly Account[],
  categories: readonly Category[],
  maxDays: number = MAX_PAIR_DAYS,
): PairSearch {
  const accountById = new Map(accounts.map((a) => [a.id, a] as const));
  const eligible = transactions.filter(
    (tx) => accountById.has(tx.account_id) && needsCategory(tx, categories),
  );

  // Uscite ed entrate con lo stesso importo assoluto e la stessa valuta.
  const outgoing = new Map<string, Transaction[]>();
  const incoming = new Map<string, Transaction[]>();
  for (const tx of eligible) {
    const key = `${tx.currency}|${Math.abs(tx.amount_minor)}`;
    const side = tx.amount_minor < 0 ? outgoing : incoming;
    side.set(key, [...(side.get(key) ?? []), tx]);
  }

  const edges: Edge[] = [];
  for (const [key, outs] of outgoing) {
    for (const out of outs) {
      for (const into of incoming.get(key) ?? []) {
        if (out.account_id === into.account_id) continue;
        const days = daysBetween(out.date, into.date);
        if (days > maxDays) continue;
        const from = accountById.get(out.account_id);
        const to = accountById.get(into.account_id);
        if (!from || !to) continue;
        const bankMatches = ((mentions(out, bankName(to)) ? 1 : 0) +
          (mentions(into, bankName(from)) ? 1 : 0)) as 0 | 1 | 2;
        edges.push({ out, into, days, bankMatches, score: bankMatches * 10 - days });
      }
    }
  }

  const byTransaction = new Map<string, Edge[]>();
  for (const edge of edges) {
    for (const id of [edge.out.id, edge.into.id]) {
      byTransaction.set(id, [...(byTransaction.get(id) ?? []), edge]);
    }
  }

  // Si collega solo se l'abbinamento è il migliore, senza pari merito, per entrambi i lati.
  const pairs: TransferPair[] = [];
  const paired = new Set<string>();
  for (const edge of edges) {
    const outEdges = byTransaction.get(edge.out.id) ?? [];
    const intoEdges = byTransaction.get(edge.into.id) ?? [];
    if (strictBest(outEdges) !== edge || strictBest(intoEdges) !== edge) continue;
    const unique = outEdges.length === 1 && intoEdges.length === 1;
    pairs.push({
      out: edge.out,
      into: edge.into,
      days: edge.days,
      bankMatches: edge.bankMatches,
      unique,
      confident: edge.bankMatches > 0 || (unique && edge.days <= 1),
    });
    paired.add(edge.out.id);
    paired.add(edge.into.id);
  }

  pairs.sort((a, b) => b.out.date.localeCompare(a.out.date));
  const ambiguous = [...byTransaction.keys()].filter((id) => !paired.has(id)).length;
  return { pairs, ambiguous };
}

/**
 * I due lati di ogni coppia diventano un giroconto vero (stesso `transfer_group_id`, categoria
 * Trasferimento). Senza la categoria Trasferimento non si fa nulla: restituisce una lista vuota.
 */
export function linkPairs(
  pairs: readonly TransferPair[],
  categories: readonly Category[],
  now: Date = new Date(),
  newId: () => string = () => uuidv7(now.getTime()),
): Transaction[] {
  const transfer = categories.find((c) => c.kind === 'transfer');
  if (!transfer) return [];
  const timestamp = now.toISOString();
  return pairs.flatMap((pair) => {
    const group = newId();
    return [pair.out, pair.into].map((tx) => ({
      ...tx,
      category_id: transfer.id,
      transfer_group_id: group,
      updated_at: timestamp,
    }));
  });
}
