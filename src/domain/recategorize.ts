import type { CategorizationRule, Category, Transaction } from '../data/schema';
import { findRule } from './rules';

/**
 * Categorizzazione in blocco dei movimenti già salvati senza categoria (ARCHITECTURE.md §7.2).
 * Usa le stesse regole dell'import: la prima per priorità vince, e si considerano solo le regole
 * la cui categoria è adatta al segno (una spesa non diventa "Stipendio"). Le regole verso
 * "Trasferimento" non si applicano: un giroconto ha due lati e non si crea da un solo movimento.
 */

export interface Proposal {
  transaction: Transaction;
  category: Category;
  rule: CategorizationRule;
}

/** Movimenti senza categoria che almeno una regola sa categorizzare (giroconti esclusi). */
export function proposeCategories(
  transactions: readonly Transaction[],
  categories: readonly Category[],
  rules: readonly CategorizationRule[],
): Proposal[] {
  const kindOf = new Map(categories.map((c) => [c.id, c.kind] as const));
  const byKind = {
    expense: rules.filter((r) => kindOf.get(r.category_id) === 'expense'),
    income: rules.filter((r) => kindOf.get(r.category_id) === 'income'),
  };

  const proposals: Proposal[] = [];
  for (const transaction of transactions) {
    if (transaction.category_id !== null || transaction.transfer_group_id !== null) continue;
    if (transaction.amount_minor === 0) continue;
    const usable = transaction.amount_minor < 0 ? byKind.expense : byKind.income;
    const rule = findRule(usable, {
      description: transaction.description,
      rawDescription: transaction.raw_description,
      amountMinor: transaction.amount_minor,
      accountId: transaction.account_id,
    });
    const category = rule && categories.find((c) => c.id === rule.category_id);
    if (rule && category) proposals.push({ transaction, category, rule });
  }
  return proposals;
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
): AppliedProposals {
  const timestamp = now.toISOString();
  const hits = new Map<string, { rule: CategorizationRule; count: number }>();
  for (const { rule } of proposals) {
    const entry = hits.get(rule.id);
    if (entry) entry.count++;
    else hits.set(rule.id, { rule, count: 1 });
  }
  return {
    transactions: proposals.map(({ transaction, category }) => ({
      ...transaction,
      category_id: category.id,
      updated_at: timestamp,
    })),
    rules: [...hits.values()].map(({ rule, count }) => ({
      ...rule,
      hit_count: rule.hit_count + count,
      updated_at: timestamp,
    })),
  };
}
