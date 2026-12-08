import type { Category } from '../data/schema';
import { uuidv7 } from './uuid7';

/** Categorie iniziali, modificabili dall'utente. */
export const DEFAULT_CATEGORIES: readonly { name: string; kind: Category['kind'] }[] = [
  { name: 'Alimentari', kind: 'expense' },
  { name: 'Casa', kind: 'expense' },
  { name: 'Trasporti', kind: 'expense' },
  { name: 'Salute', kind: 'expense' },
  { name: 'Svago', kind: 'expense' },
  { name: 'Ristoranti', kind: 'expense' },
  { name: 'Abbigliamento', kind: 'expense' },
  { name: 'Shopping', kind: 'expense' },
  { name: 'Abbonamenti', kind: 'expense' },
  { name: 'Tasse', kind: 'expense' },
  { name: 'Ads', kind: 'expense' },
  { name: 'Altro', kind: 'expense' },
  { name: 'Stipendio', kind: 'income' },
  { name: 'Interessi e dividendi', kind: 'income' },
  { name: 'Rimborsi', kind: 'income' },
  { name: 'Regalo', kind: 'income' },
  { name: 'Altro', kind: 'income' },
  { name: 'Trasferimento', kind: 'transfer' },
];

export function buildDefaultCategories(
  now: Date = new Date(),
  newId: () => string = () => uuidv7(now.getTime()),
): Category[] {
  const timestamp = now.toISOString();
  return DEFAULT_CATEGORIES.map(({ name, kind }) => ({
    id: newId(),
    created_at: timestamp,
    updated_at: timestamp,
    deleted: false,
    name,
    parent_id: null,
    kind,
    color: '',
    icon: '',
  }));
}

/**
 * Categorie aggiunte dopo il primo rilascio. Si creano una sola volta anche per chi usa già l'app
 * (`_meta default_categories_v3_seeded`), solo se mancano (stesso nome e tipo, senza badare alle
 * maiuscole): se l'utente le cancella, non tornano.
 */
export const LATER_CATEGORIES: readonly { name: string; kind: Category['kind'] }[] = [
  { name: 'Regalo', kind: 'income' },
];

export function buildMissingCategories(
  existing: readonly Category[],
  wanted: readonly { name: string; kind: Category['kind'] }[] = LATER_CATEGORIES,
  now: Date = new Date(),
  newId: () => string = () => uuidv7(now.getTime()),
): Category[] {
  const timestamp = now.toISOString();
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  return wanted
    .filter(({ name, kind }) => !existing.some((c) => c.kind === kind && same(c.name, name)))
    .map(({ name, kind }) => ({
      id: newId(),
      created_at: timestamp,
      updated_at: timestamp,
      deleted: false,
      name,
      parent_id: null,
      kind,
      color: '',
      icon: '',
    }));
}
