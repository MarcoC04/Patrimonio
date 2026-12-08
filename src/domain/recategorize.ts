import type { CategorizationRule, Category, Transaction } from '../data/schema';
import { normalizeDescription } from './dedupe';
import { findRule, matchesRule } from './rules';
import { uuidv7 } from './uuid7';

/**
 * Categorizzazione dei movimenti già salvati (ARCHITECTURE.md §7.2): in blocco con le regole, e
 * "applica ai simili" quando l'utente corregge un movimento. Usa le stesse regole dell'import: la
 * prima per priorità vince, e si considerano solo le regole la cui categoria è adatta al segno
 * (una spesa non diventa "Stipendio"). Quelle verso "Trasferimento" valgono per entrambi i segni
 * e rendono il movimento un giroconto a un lato (come all'import), escluso da entrate e spese.
 */

/** Categoria "jolly" (Altro): un movimento qui dentro si riesamina come se fosse senza categoria. */
function isCatchAll(category: Category | undefined): boolean {
  return (
    category !== undefined &&
    category.kind !== 'transfer' &&
    normalizeDescription(category.name) === 'altro'
  );
}

/** Movimento da categorizzare: senza categoria oppure in "Altro". I giroconti sono esclusi. */
export function needsCategory(tx: Transaction, categories: readonly Category[]): boolean {
  if (tx.transfer_group_id !== null || tx.amount_minor === 0) return false;
  if (tx.category_id === null) return true;
  return isCatchAll(categories.find((c) => c.id === tx.category_id));
}

export interface Proposal {
  transaction: Transaction;
  category: Category;
  rule: CategorizationRule;
}

/** Le regole adatte al segno dell'importo: della sua categoria, più quelle dei giroconti. */
function usableRules(
  amountMinor: number,
  rulesByKind: Record<Category['kind'], CategorizationRule[]>,
): CategorizationRule[] {
  return [...(amountMinor < 0 ? rulesByKind.expense : rulesByKind.income), ...rulesByKind.transfer];
}

function groupByKind(
  categories: readonly Category[],
  rules: readonly CategorizationRule[],
): Record<Category['kind'], CategorizationRule[]> {
  const kindOf = new Map(categories.map((c) => [c.id, c.kind] as const));
  return {
    expense: rules.filter((r) => kindOf.get(r.category_id) === 'expense'),
    income: rules.filter((r) => kindOf.get(r.category_id) === 'income'),
    transfer: rules.filter((r) => kindOf.get(r.category_id) === 'transfer'),
  };
}

/** Movimenti da categorizzare che almeno una regola sa assegnare a una categoria diversa. */
export function proposeCategories(
  transactions: readonly Transaction[],
  categories: readonly Category[],
  rules: readonly CategorizationRule[],
): Proposal[] {
  const byKind = groupByKind(categories, rules);
  const proposals: Proposal[] = [];
  for (const transaction of transactions) {
    if (!needsCategory(transaction, categories)) continue;
    const rule = findRule(usableRules(transaction.amount_minor, byKind), {
      description: transaction.description,
      rawDescription: transaction.raw_description,
      amountMinor: transaction.amount_minor,
      accountId: transaction.account_id,
    });
    const category = rule && categories.find((c) => c.id === rule.category_id);
    // Se la regola porta alla stessa categoria in cui già sta (es. Altro → Altro) non cambia nulla.
    if (rule && category && category.id !== transaction.category_id) {
      proposals.push({ transaction, category, rule });
    }
  }
  return proposals;
}

/**
 * Movimenti da categorizzare che la regola riconosce: per "applica ai simili". Si limita a quelli
 * senza categoria o in "Altro": non si toglie un movimento da una categoria scelta a mano.
 */
export function similarTo(
  rule: CategorizationRule,
  transactions: readonly Transaction[],
  categories: readonly Category[],
  excludeId: string,
): Transaction[] {
  const kind = categories.find((c) => c.id === rule.category_id)?.kind;
  if (kind === undefined) return [];
  return transactions.filter((tx) => {
    if (tx.id === excludeId || !needsCategory(tx, categories)) return false;
    // Una regola di spesa non vale per un'entrata (e viceversa); i giroconti valgono per entrambi.
    if (kind !== 'transfer' && kind !== (tx.amount_minor < 0 ? 'expense' : 'income')) return false;
    return matchesRule(rule, {
      description: tx.description,
      rawDescription: tx.raw_description,
      amountMinor: tx.amount_minor,
      accountId: tx.account_id,
    });
  });
}

/** Assegna la categoria; per "Trasferimento" il movimento diventa un giroconto a un lato. */
export function withCategory(
  transaction: Transaction,
  category: Category,
  timestamp: string,
  newId: () => string,
): Transaction {
  return {
    ...transaction,
    category_id: category.id,
    transfer_group_id: category.kind === 'transfer' ? newId() : transaction.transfer_group_id,
    updated_at: timestamp,
  };
}

export interface AppliedProposals {
  transactions: Transaction[];
  /** Le regole usate, con il contatore delle applicazioni aumentato. */
  rules: CategorizationRule[];
}

/** Assegna le categorie proposte e aggiorna le statistiche (`hit_count`) delle regole usate. */
export function applyProposals(
  proposals: readonly Proposal[],
  now: Date = new Date(),
  newId: () => string = () => uuidv7(now.getTime()),
): AppliedProposals {
  const timestamp = now.toISOString();
  const hits = new Map<string, { rule: CategorizationRule; count: number }>();
  for (const { rule } of proposals) {
    const entry = hits.get(rule.id);
    if (entry) entry.count++;
    else hits.set(rule.id, { rule, count: 1 });
  }
  return {
    transactions: proposals.map(({ transaction, category }) =>
      withCategory(transaction, category, timestamp, newId),
    ),
    rules: [...hits.values()].map(({ rule, count }) => ({
      ...rule,
      hit_count: rule.hit_count + count,
      updated_at: timestamp,
    })),
  };
}
