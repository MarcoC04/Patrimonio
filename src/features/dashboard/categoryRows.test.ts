import { describe, expect, it } from 'vitest';
import { categoryChangeRows, categoryRows } from './categoryRows';

const categories = [
  { id: 'a', name: 'Alimentari' },
  { id: 'b', name: 'Casa' },
  { id: 'c', name: 'Svago' },
];

describe('categoryRows', () => {
  it('dà il nome alle categorie e mantiene l’ordine ricevuto', () => {
    const rows = categoryRows(
      [
        { categoryId: 'b', amountMinor: 5000 },
        { categoryId: 'a', amountMinor: 3000 },
      ],
      categories,
      6,
    );
    expect(rows).toEqual([
      { key: 'b', name: 'Casa', amountMinor: 5000 },
      { key: 'a', name: 'Alimentari', amountMinor: 3000 },
    ]);
  });

  it('senza categoria o con categoria sconosciuta è "Da categorizzare"', () => {
    const rows = categoryRows(
      [
        { categoryId: null, amountMinor: 700 },
        { categoryId: 'cancellata', amountMinor: 200 },
      ],
      categories,
      6,
    );
    expect(rows.map((r) => r.name)).toEqual(['Da categorizzare', 'Da categorizzare']);
  });

  it('oltre il massimo il resto confluisce in "Altre categorie": 20,00 + 10,00 = 30,00 €', () => {
    const rows = categoryRows(
      [
        { categoryId: 'a', amountMinor: 5000 },
        { categoryId: 'b', amountMinor: 2000 },
        { categoryId: 'c', amountMinor: 1000 },
      ],
      categories,
      1,
    );
    expect(rows).toEqual([
      { key: 'a', name: 'Alimentari', amountMinor: 5000 },
      { key: '__others__', name: 'Altre categorie', amountMinor: 3000 },
    ]);
  });

  it('senza dati restituisce un elenco vuoto', () => {
    expect(categoryRows([], categories, 6)).toEqual([]);
  });
});

describe('categoryChangeRows', () => {
  const current = [
    { categoryId: 'b', amountMinor: 6000 },
    { categoryId: 'a', amountMinor: 3000 },
    { categoryId: null, amountMinor: 500 },
  ];

  it('confronta ogni categoria con il periodo precedente', () => {
    // Casa: 6000 contro 5000 → +1000 (+20,0%). Alimentari: 3000 contro 4000 → -1000 (-25,0%).
    // Senza categoria: 500 contro nulla → +500, percentuale non definita.
    const rows = categoryChangeRows(
      current,
      [
        { categoryId: 'a', amountMinor: 4000 },
        { categoryId: 'b', amountMinor: 5000 },
      ],
      categories,
      6,
    );
    expect(rows.map((r) => [r.name, r.previousMinor, r.change])).toEqual([
      ['Casa', 5000, { deltaMinor: 1000, tenthsPercent: 200 }],
      ['Alimentari', 4000, { deltaMinor: -1000, tenthsPercent: -250 }],
      ['Da categorizzare', 0, { deltaMinor: 500, tenthsPercent: null }],
    ]);
  });

  it('senza periodo di confronto le variazioni restano vuote', () => {
    const rows = categoryChangeRows(current, null, categories, 2);
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.previousMinor === null && r.change === null)).toBe(true);
  });

  it('non include la voce "Altre categorie"', () => {
    const rows = categoryChangeRows(current, [], categories, 1);
    expect(rows.map((r) => r.name)).toEqual(['Casa']);
  });
});
