import { describe, expect, it } from 'vitest';
import type { CategorizationRule, Category, Transaction } from '../data/schema';
import {
  applyProposals,
  needsCategory,
  proposeCategories,
  similarTo,
  withCategory,
} from './recategorize';

const TS = '2026-01-02T03:04:05.000Z';
const LATER = new Date('2026-06-01T10:00:00.000Z');

const category = (id: string, kind: Category['kind'], name: string = id): Category => ({
  id,
  created_at: TS,
  updated_at: TS,
  deleted: false,
  name,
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

  it('salta i giroconti già registrati', () => {
    expect(proposeCategories([tx({ transfer_group_id: 'g1' })], categories, [rule({})])).toEqual(
      [],
    );
  });

  it('una regola verso Trasferimento vale per entrate e uscite', () => {
    const giro = rule({ category_id: 'giro', pattern: 'bonifico mio' });
    const out = proposeCategories([tx({ description: 'Bonifico mio' })], categories, [giro]);
    const inn = proposeCategories(
      [tx({ description: 'Bonifico mio', amount_minor: 900 })],
      categories,
      [giro],
    );
    expect(out[0]?.category.id).toBe('giro');
    expect(inn[0]?.category.id).toBe('giro');
  });

  it('riesamina anche i movimenti in "Altro", ma non quelli già nella categoria giusta', () => {
    const cats = [...categories, category('altro', 'expense', 'Altro')];
    const inAltro = tx({ id: 'a', category_id: 'altro' });
    const already = tx({ id: 'b', category_id: 'spesa' });
    const result = proposeCategories([inAltro, already], cats, [rule({})]);
    expect(result.map((p) => p.transaction.id)).toEqual(['a']);
    // Una regola che porta di nuovo in "Altro" non cambia nulla.
    expect(proposeCategories([inAltro], cats, [rule({ category_id: 'altro' })])).toEqual([]);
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

describe('applyProposals: giroconti', () => {
  it('con una regola verso Trasferimento il movimento diventa un giroconto a un lato', () => {
    const giro = rule({ category_id: 'giro' });
    const proposals = proposeCategories([tx({ id: 't1' })], categories, [giro]);
    const [changed] = applyProposals(proposals, LATER, () => 'gruppo-1').transactions;
    expect(changed?.category_id).toBe('giro');
    expect(changed?.transfer_group_id).toBe('gruppo-1');
  });
});

describe('needsCategory', () => {
  const cats = [...categories, category('altro', 'expense', 'Altro')];

  it('vale per senza categoria e per "Altro", non per giroconti, importo zero o altre categorie', () => {
    expect(needsCategory(tx({}), cats)).toBe(true);
    expect(needsCategory(tx({ category_id: 'altro' }), cats)).toBe(true);
    expect(needsCategory(tx({ category_id: 'spesa' }), cats)).toBe(false);
    expect(needsCategory(tx({ transfer_group_id: 'g' }), cats)).toBe(false);
    expect(needsCategory(tx({ amount_minor: 0 }), cats)).toBe(false);
  });
});

describe('similarTo', () => {
  const cats = [...categories, category('altro', 'expense', 'Altro')];
  const ads = rule({ id: 'ads', pattern: 'facebook', category_id: 'spesa' });

  it('trova i simili senza categoria o in "Altro", escluso il movimento corretto', () => {
    const list = [
      tx({ id: 'edited', description: 'Facebook Ads', category_id: 'spesa' }),
      tx({ id: 'a', description: 'FACEBOOK *123' }),
      tx({ id: 'b', description: 'Facebook', category_id: 'altro' }),
      tx({ id: 'c', description: 'Facebook Marketplace', category_id: 'spesa' }), // scelta dell'utente
      tx({ id: 'd', description: 'Altro negozio' }), // non corrisponde
      tx({ id: 'e', description: 'Facebook rimborso', amount_minor: 800 }), // entrata: segno diverso
    ];
    expect(similarTo(ads, list, cats, 'edited').map((t) => t.id)).toEqual(['a', 'b']);
  });

  it('con una regola di giroconto vale per entrambi i segni', () => {
    const giro = rule({ category_id: 'giro', pattern: 'facebook' });
    const list = [
      tx({ id: 'a', description: 'Facebook' }),
      tx({ id: 'b', description: 'Facebook', amount_minor: 800 }),
    ];
    expect(similarTo(giro, list, cats, 'x').map((t) => t.id)).toEqual(['a', 'b']);
  });
});

describe('withCategory', () => {
  it('assegna la categoria e conserva il gruppo di un giroconto già esistente', () => {
    const cat = category('spesa', 'expense');
    const changed = withCategory(
      tx({ transfer_group_id: 'g' }),
      cat,
      LATER.toISOString(),
      () => 'n',
    );
    expect(changed.category_id).toBe('spesa');
    expect(changed.transfer_group_id).toBe('g');
  });
});
