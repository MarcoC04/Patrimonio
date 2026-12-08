import type { Account, Transaction } from '../data/schema';
import { sumMinor } from './money';

/** Valore speciale nel filtro per categoria: i movimenti "da categorizzare". */
export const UNCATEGORIZED = '__none__';

/** I giroconti (due lati con lo stesso transfer_group_id) non sono spese né entrate. */
export function isTransfer(transaction: Pick<Transaction, 'transfer_group_id'>): boolean {
  return transaction.transfer_group_id !== null;
}

/**
 * Saldo di un conto = saldo iniziale + somma di tutti i suoi movimenti (giroconti compresi:
 * spostano denaro tra conti). Importi in centesimi, nella valuta del conto.
 */
export function accountBalanceMinor(
  account: Pick<Account, 'id' | 'opening_balance_minor'>,
  transactions: readonly Pick<Transaction, 'account_id' | 'amount_minor'>[],
): number {
  return sumMinor([
    account.opening_balance_minor,
    ...transactions.filter((t) => t.account_id === account.id).map((t) => t.amount_minor),
  ]);
}

export interface Totals {
  /** Somma delle entrate, in centesimi EUR. */
  incomeMinor: number;
  /** Somma delle spese come valore POSITIVO, in centesimi EUR. */
  expenseMinor: number;
  /** Entrate − spese. */
  netMinor: number;
}

/**
 * Entrate e spese in EUR (snapshot `amount_base_minor`), **esclusi i giroconti**.
 * Un importo positivo è un'entrata, uno negativo una spesa.
 */
export function totalsMinor(
  transactions: readonly Pick<Transaction, 'amount_base_minor' | 'transfer_group_id'>[],
): Totals {
  const real = transactions.filter((t) => !isTransfer(t));
  const incomeMinor = sumMinor(
    real.filter((t) => t.amount_base_minor > 0).map((t) => t.amount_base_minor),
  );
  // Si sommano le spese già rese positive: negare la somma darebbe -0 quando non ce ne sono.
  const expenseMinor = sumMinor(
    real.filter((t) => t.amount_base_minor < 0).map((t) => -t.amount_base_minor),
  );
  return { incomeMinor, expenseMinor, netMinor: incomeMinor - expenseMinor };
}

export interface TransactionFilter {
  /** Data minima inclusa (YYYY-MM-DD). */
  from?: string;
  /** Data massima inclusa (YYYY-MM-DD). */
  to?: string;
  /** Una o più categorie; UNCATEGORIZED per i movimenti senza categoria. Vuoto o assente = tutte. */
  categoryIds?: readonly string[];
  /** Solo uscite o solo entrate (come nei totali per categoria della dashboard). Assente = entrambe. */
  direction?: 'expense' | 'income';
  /** Un solo conto (per compatibilità); per più conti usa `accountIds`. */
  accountId?: string;
  /** Uno o più conti. Vuoto o assente = tutti. */
  accountIds?: readonly string[];
}

/** Applica i filtri insieme (AND). Le date ISO si confrontano come testo. */
export function filterTransactions<
  T extends Pick<Transaction, 'date' | 'category_id' | 'account_id'> &
    Partial<Pick<Transaction, 'amount_base_minor' | 'transfer_group_id'>>,
>(transactions: readonly T[], filter: TransactionFilter): T[] {
  const categories =
    filter.categoryIds && filter.categoryIds.length > 0 ? new Set(filter.categoryIds) : null;
  const accounts =
    filter.accountIds && filter.accountIds.length > 0 ? new Set(filter.accountIds) : null;
  return transactions.filter((t) => {
    if (filter.from && t.date < filter.from) return false;
    if (filter.to && t.date > filter.to) return false;
    if (filter.accountId && t.account_id !== filter.accountId) return false;
    if (accounts && !accounts.has(t.account_id)) return false;
    if (categories && !categories.has(t.category_id ?? UNCATEGORIZED)) return false;
    if (filter.direction) {
      // Come nei totali per categoria: i giroconti non sono né spese né entrate.
      if (t.transfer_group_id != null) return false;
      const amount = t.amount_base_minor ?? 0;
      if (filter.direction === 'expense' ? amount >= 0 : amount <= 0) return false;
    }
    return true;
  });
}

/** Dal più recente: data, poi creazione, poi id (ordine stabile e deterministico). */
export function sortNewestFirst<T extends Pick<Transaction, 'date' | 'created_at' | 'id'>>(
  transactions: readonly T[],
): T[] {
  return [...transactions].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      b.created_at.localeCompare(a.created_at) ||
      b.id.localeCompare(a.id),
  );
}

// ---------------------------------------------------------------------------------------------
// Ricerca, raggruppamento per giorno e modifiche in blocco
// ---------------------------------------------------------------------------------------------

/** Minuscolo e senza accenti: "Caffè" e "caffe" si trovano a vicenda. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * "12,50", "12.5", "100" → centesimi (1250, 1250, 10000); null se il testo non è un importo.
 * Il segno si ignora: si cerca per valore assoluto, spese ed entrate insieme.
 */
export function parseSearchAmount(text: string): number | null {
  const match = /^[-+]?(\d+)(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const whole = Number(match[1]);
  const cents = Number((match[2] ?? '').padEnd(2, '0'));
  return whole * 100 + cents;
}

export interface SearchContext {
  accountName: (accountId: string) => string;
  /** Nome della categoria, o "" se il movimento non ne ha. */
  categoryName: (categoryId: string | null) => string;
}

/**
 * Cerca nei movimenti: ogni parola deve trovarsi (AND) nella descrizione, nelle note, nel nome del
 * conto o della categoria; una parola che è un importo ("12,50", "100") trova anche i movimenti di
 * quell'importo, nella valuta del conto o in euro.
 */
export function searchTransactions<
  T extends Pick<
    Transaction,
    'description' | 'notes' | 'account_id' | 'category_id' | 'amount_minor' | 'amount_base_minor'
  >,
>(transactions: readonly T[], query: string, context: SearchContext): T[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...transactions];
  return transactions.filter((t) => {
    const haystack = fold(
      [
        t.description,
        t.notes,
        context.accountName(t.account_id),
        context.categoryName(t.category_id),
      ].join(' '),
    );
    return words.every((word) => {
      if (haystack.includes(word)) return true;
      const amount = parseSearchAmount(word);
      return (
        amount !== null &&
        (Math.abs(t.amount_minor) === amount || Math.abs(t.amount_base_minor) === amount)
      );
    });
  });
}

export interface DayGroup<T> {
  date: string;
  items: T[];
  /** Entrate − spese del giorno in EUR, giroconti esclusi. */
  netMinor: number;
}

/** Raggruppa per giorno mantenendo l'ordine di arrivo (già dal più recente). */
export function groupByDay<
  T extends Pick<Transaction, 'date' | 'amount_base_minor' | 'transfer_group_id'>,
>(transactions: readonly T[]): DayGroup<T>[] {
  const groups: DayGroup<T>[] = [];
  for (const tx of transactions) {
    const last = groups[groups.length - 1];
    if (last && last.date === tx.date) last.items.push(tx);
    else groups.push({ date: tx.date, items: [tx], netMinor: 0 });
  }
  for (const group of groups) group.netMinor = totalsMinor(group.items).netMinor;
  return groups;
}
