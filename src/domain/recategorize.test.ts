import { describe, expect, it } from 'vitest';
import type { CategorizationRule, Category, Transaction } from '../data/schema';
import { applyProposals, proposeCategories } from './recategorize';

const TS = '2026-01-02T03:04:05.000Z';
const LATER = new Date('2026-06-01T10:00:00.000Z');

const category = (id: string, kind: Category['kind']): Category => ({
  id,
  created_at: TS,
  updated_at: TS,
  deleted: false,
  name: id,
  parent_id: null,
  kind,
  color: '',
  icon: '',
});

const rule = (overrides: Partial<CategorizationRule>): CategorizationRule => ({
  id: 'r',
  created_at: TS,
  updated_at: TS,
  deleted: false,
  priority: 1,
  field: 'description',
  match_type: 'contains',
  pattern: 'negozio',
  category_id: 'spesa',
  account_id: null,
  amount_min_minor: null,
  amount_max_minor: null,
  source: 'manual',
  hit_count: 0,
  is_enabled: true,
  ...overrides,
});

const tx = (overrides: Partial<Transaction>): Transaction => ({
  id: 't',
  created_at: TS,
  updated_at: TS,
  deleted: false,
  account_id: 'acc',
  date: '2026-03-01',
  description: 'Negozio Uno',
  raw_description: '',
  amount_minor: -500,
  currency: 'EUR',
  fx_rate: '1',
  amount_base_minor: -500,
  category_id: null,
  transfer_group_id: null,
  recurring_rule_id: null,
  import_batch_id: null,
  dedupe_hash: null,
  notes: '',
  ...overrides,
});

const categories = [
  category('spesa', 'expense'),
  category('stipendio', 'income'),
  category('giro', 'transfer'),
];

describe('proposeCategories', () => {
  it('propone la categoria della regola per un movimento senza categoria', () => {
    const [proposal] = proposeCategories([tx({})], categories, [rule({})]);
    expect(proposal?.category.id).toBe('spesa');
    expect(proposal?.rule.id).toBe('r');
  });

  it('salta i movimenti che hanno già una categoria', () => {
    const result = proposeCategories([tx({ category_id: 'stipendio' })], categories, [rule({})]);
    expect(result).toEqual([]);
  });

  it('salta i giroconti e non applica le regole verso Trasferimento', () => {
    expect(proposeCategories([tx({ transfer_group_id: 'g1' })], categories, [rule({})])).toEqual(
      [],
    );
    expect(proposeCategories([tx({})], categories, [rule({ category_id: 'giro' })])).toEqual([]);
  });

  it('una regola di spesa non vale per un’entrata (un rimborso non diventa spesa)', () => {
    expect(proposeCategories([tx({ amount_minor: 500 })], categories, [rule({})])).toEqual([]);
  });

  it('vince la regola con priorità più bassa tra quelle adatte al segno', () => {
    const rules = [
      rule({ id: 'a', priority: 5, category_id: 'spesa' }),
      rule({ id: 'b', priority: 1, category_id: 'stipendio' }), // entrata: non adatta a una spesa
      rule({ id: 'c', priority: 3, category_id: 'spesa', pattern: 'uno' }),
    ];
    const [proposal] = proposeCategories([tx({})], categories, rules);
    expect(proposal?.rule.id).toBe('c');
  });

  it('ignora le regole disattivate e i movimenti a importo zero', () => {
    expect(proposeCategories([tx({})], categories, [rule({ is_enabled: false })])).toEqual([]);
    expect(proposeCategories([tx({ amount_minor: 0 })], categories, [rule({})])).toEqual([]);
  });
});

describe('applyProposals', () => {
  it('assegna la categoria e conta le applicazioni di ogni regola', () => {
    // 2 movimenti per la regola "a" (già usata 4 volte), 1 per la regola "b".
    const rules = [
      rule({ id: 'a', pattern: 'negozio', hit_count: 4 }),
      rule({ id: 'b', pattern: 'bar', category_id: 'spesa', priority: 2 }),
    ];
    const transactions = [
      tx({ id: 't1' }),
      tx({ id: 't2', description: 'Negozio Due' }),
      tx({ id: 't3', description: 'Bar Centrale' }),
    ];
    const applied = applyProposals(proposeCategories(transactions, categories, rules), LATER);

    expect(applied.transactions.map((t) => [t.id, t.category_id])).toEqual([
      ['t1', 'spesa'],
      ['t2', 'spesa'],
      ['t3', 'spesa'],
    ]);
    expect(applied.transactions.every((t) => t.updated_at === LATER.toISOString())).toBe(true);
    expect(Object.fromEntries(applied.rules.map((r) => [r.id, r.hit_count]))).toEqual({
      a: 6,
      b: 1,
    });
  });

  it('non cambia importi, date e descrizioni', () => {
    const original = tx({ id: 't1', amount_minor: -1234, amount_base_minor: -1234 });
    const [changed] = applyProposals(
      proposeCategories([original], categories, [rule({})]),
    ).transactions;
    expect({ ...changed, category_id: null, updated_at: TS }).toEqual(original);
  });
});
