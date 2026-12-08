import { describe, expect, it } from 'vitest';
import type { Account, Category, Transaction } from '../data/schema';
import { findTransferPairs, linkPairs } from './transferPairs';

const TS = '2026-01-02T03:04:05.000Z';
const LATER = new Date('2026-06-01T10:00:00.000Z');
const common = { created_at: TS, updated_at: TS, deleted: false };

const account = (id: string, institution: string, currency = 'EUR'): Account => ({
  ...common,
  id,
  name: `Conto ${id}`,
  institution,
  type: 'checking',
  currency,
  opening_balance_minor: 0,
  opening_date: '2026-01-01',
  is_archived: false,
});

const category = (id: string, kind: Category['kind'], name = id): Category => ({
  ...common,
  id,
  name,
  parent_id: null,
  kind,
  color: '',
  icon: '',
});

let n = 0;
const tx = (overrides: Partial<Transaction>): Transaction => ({
  ...common,
  id: `t${++n}`,
  account_id: 'rev',
  date: '2026-03-10',
  description: 'Bonifico',
  raw_description: '',
  amount_minor: -10000,
  currency: 'EUR',
  fx_rate: '1',
  amount_base_minor: -10000,
  category_id: null,
  transfer_group_id: null,
  recurring_rule_id: null,
  import_batch_id: null,
  dedupe_hash: null,
  notes: '',
  ...overrides,
});

const accounts = [
  account('rev', 'Revolut'),
  account('fin', 'Fineco'),
  account('usd', 'Wise', 'USD'),
];
const categories = [
  category('spesa', 'expense'),
  category('altro', 'expense', 'Altro'),
  category('giro', 'transfer'),
];

describe('findTransferPairs', () => {
  it('abbina uscita ed entrata di pari importo su due conti, a un giorno di distanza', () => {
    // 100,00 € escono da Revolut il 10 e arrivano su Fineco l'11: unico abbinamento possibile.
    const out = tx({ id: 'o', account_id: 'rev', date: '2026-03-10', amount_minor: -10000 });
    const into = tx({ id: 'i', account_id: 'fin', date: '2026-03-11', amount_minor: 10000 });
    const { pairs, ambiguous } = findTransferPairs([out, into], accounts, categories);
    expect(pairs).toHaveLength(1);
    expect(pairs[0]).toMatchObject({ days: 1, bankMatches: 0, unique: true, confident: true });
    expect(pairs[0]?.out.id).toBe('o');
    expect(pairs[0]?.into.id).toBe('i');
    expect(ambiguous).toBe(0);
  });

  it('non abbina importi diversi, conti uguali, valute diverse o date oltre 3 giorni', () => {
    const out = tx({ id: 'o', account_id: 'rev', amount_minor: -10000 });
    expect(
      findTransferPairs([out, tx({ account_id: 'fin', amount_minor: 10001 })], accounts, categories)
        .pairs,
    ).toEqual([]);
    expect(
      findTransferPairs([out, tx({ account_id: 'rev', amount_minor: 10000 })], accounts, categories)
        .pairs,
    ).toEqual([]);
    expect(
      findTransferPairs(
        [out, tx({ account_id: 'usd', currency: 'USD', amount_minor: 10000 })],
        accounts,
        categories,
      ).pairs,
    ).toEqual([]);
    expect(
      findTransferPairs(
        [out, tx({ account_id: 'fin', date: '2026-03-14', amount_minor: 10000 })],
        accounts,
        categories,
      ).pairs,
    ).toEqual([]);
    // Esattamente 3 giorni: ancora valido.
    expect(
      findTransferPairs(
        [out, tx({ account_id: 'fin', date: '2026-03-13', amount_minor: 10000 })],
        accounts,
        categories,
      ).pairs,
    ).toHaveLength(1);
  });

  it('considera solo movimenti senza categoria o in "Altro", non giroconti né altre categorie', () => {
    const into = tx({ account_id: 'fin', amount_minor: 10000 });
    const base = { account_id: 'rev', amount_minor: -10000 };
    expect(
      findTransferPairs([tx({ ...base, category_id: 'spesa' }), into], accounts, categories).pairs,
    ).toEqual([]);
    expect(
      findTransferPairs([tx({ ...base, transfer_group_id: 'g' }), into], accounts, categories)
        .pairs,
    ).toEqual([]);
    expect(
      findTransferPairs([tx({ ...base, category_id: 'altro' }), into], accounts, categories).pairs,
    ).toHaveLength(1);
  });

  it('con due candidati sceglie quello che nomina la banca: la descrizione decide', () => {
    // Due uscite da 50 € lo stesso giorno; una dice "a Fineco". Un'entrata su Fineco da 50 €.
    const generic = tx({
      id: 'g',
      account_id: 'rev',
      amount_minor: -5000,
      description: 'Pagamento',
    });
    const toFineco = tx({
      id: 'f',
      account_id: 'rev',
      amount_minor: -5000,
      description: 'Trasferimento a Fineco',
    });
    const into = tx({ id: 'i', account_id: 'fin', amount_minor: 5000 });
    const { pairs, ambiguous } = findTransferPairs([generic, toFineco, into], accounts, categories);
    expect(pairs).toHaveLength(1);
    expect(pairs[0]?.out.id).toBe('f');
    expect(pairs[0]).toMatchObject({ bankMatches: 1, unique: false, confident: true });
    expect(ambiguous).toBe(1); // l'uscita generica resta fuori
  });

  it('riconosce la banca anche sul lato in entrata e conta 2 se la nominano entrambi', () => {
    const out = tx({
      id: 'o',
      account_id: 'rev',
      amount_minor: -2000,
      description: 'Bonifico a Fineco',
    });
    const into = tx({ id: 'i', account_id: 'fin', amount_minor: 2000, description: 'Da Revolut' });
    expect(findTransferPairs([out, into], accounts, categories).pairs[0]?.bankMatches).toBe(2);
  });

  it('a pari merito (due uscite e due entrate identiche) non collega nulla da solo', () => {
    const list = [
      tx({ account_id: 'rev', amount_minor: -3000 }),
      tx({ account_id: 'rev', amount_minor: -3000 }),
      tx({ account_id: 'fin', amount_minor: 3000 }),
      tx({ account_id: 'fin', amount_minor: 3000 }),
    ];
    const { pairs, ambiguous } = findTransferPairs(list, accounts, categories);
    expect(pairs).toEqual([]);
    expect(ambiguous).toBe(4);
  });

  it('con date diverse tra i candidati vince il più vicino', () => {
    const out = tx({ id: 'o', account_id: 'rev', date: '2026-03-10', amount_minor: -700 });
    const near = tx({ id: 'near', account_id: 'fin', date: '2026-03-10', amount_minor: 700 });
    const far = tx({ id: 'far', account_id: 'fin', date: '2026-03-12', amount_minor: 700 });
    const { pairs } = findTransferPairs([out, near, far], accounts, categories);
    expect(pairs.map((p) => p.into.id)).toEqual(['near']);
  });

  it('senza banca nominata e con 2-3 giorni di distanza la coppia si propone ma non è sicura', () => {
    const out = tx({ account_id: 'rev', date: '2026-03-10', amount_minor: -900 });
    const into = tx({ account_id: 'fin', date: '2026-03-12', amount_minor: 900 });
    expect(findTransferPairs([out, into], accounts, categories).pairs[0]).toMatchObject({
      days: 2,
      confident: false,
    });
  });
});

describe('linkPairs', () => {
  it('collega i due lati con lo stesso gruppo e la categoria Trasferimento', () => {
    const out = tx({ id: 'o', account_id: 'rev', amount_minor: -10000 });
    const into = tx({ id: 'i', account_id: 'fin', amount_minor: 10000 });
    const { pairs } = findTransferPairs([out, into], accounts, categories);
    const linked = linkPairs(pairs, categories, LATER, () => 'gruppo-1');
    expect(linked.map((t) => [t.id, t.category_id, t.transfer_group_id])).toEqual([
      ['o', 'giro', 'gruppo-1'],
      ['i', 'giro', 'gruppo-1'],
    ]);
    expect(linked.every((t) => t.updated_at === LATER.toISOString())).toBe(true);
    // Importi e date non cambiano.
    expect(linked[0]?.amount_minor).toBe(-10000);
    expect(linked[1]?.amount_minor).toBe(10000);
  });

  it('ogni coppia ha il suo gruppo; senza categoria Trasferimento non fa nulla', () => {
    const list = [
      tx({ account_id: 'rev', amount_minor: -100 }),
      tx({ account_id: 'fin', amount_minor: 100 }),
      tx({ account_id: 'rev', amount_minor: -200, date: '2026-04-01' }),
      tx({ account_id: 'fin', amount_minor: 200, date: '2026-04-01' }),
    ];
    const { pairs } = findTransferPairs(list, accounts, categories);
    let k = 0;
    const linked = linkPairs(pairs, categories, LATER, () => `g${++k}`);
    expect(new Set(linked.map((t) => t.transfer_group_id)).size).toBe(2);
    expect(linkPairs(pairs, [category('spesa', 'expense')], LATER)).toEqual([]);
  });
});
