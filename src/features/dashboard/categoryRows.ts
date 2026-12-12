import type { Category } from '../../data/schema';
import { limitSpend, monthBounds, type CategorySpend } from '../../domain/dashboard';
import { UNCATEGORIZED } from '../../domain/ledger';
import { changeOf, type Change } from '../../domain/overview';
import { strings } from '../../ui/strings';

export interface CategoryRow {
  key: string;
  name: string;
  amountMinor: number;
  /** Categorie da filtrare nei Movimenti per vedere questa riga: la madre e le sue sottocategorie. */
  categoryIds: string[];
}

type NamedCategory = Pick<Category, 'id' | 'name'> & Partial<Pick<Category, 'parent_id'>>;

/**
 * Righe per i grafici per categoria: le prime `max` con il nome della categoria, poi "Altre
 * categorie" con la somma del resto. Senza categoria (o categoria cancellata): "Da categorizzare".
 */
export function categoryRows(
  spend: readonly CategorySpend[],
  categories: readonly NamedCategory[],
  max: number,
): CategoryRow[] {
  const names = new Map(categories.map((c) => [c.id, c.name] as const));
  const { top, othersMinor } = limitSpend(spend, max);
  // Una categoria di primo livello comprende le sue sottocategorie (come nei totali).
  const idsOf = (categoryId: string | null): string[] =>
    categoryId === null
      ? [UNCATEGORIZED]
      : [categoryId, ...categories.filter((c) => c.parent_id === categoryId).map((c) => c.id)];
  const rows = top.map((item) => ({
    key: item.categoryId ?? '__none__',
    name:
      (item.categoryId ? names.get(item.categoryId) : undefined) ??
      strings.dashboard.categories.uncategorized,
    amountMinor: item.amountMinor,
    categoryIds: idsOf(item.categoryId),
  }));
  if (othersMinor > 0) {
    rows.push({
      key: '__others__',
      name: strings.dashboard.categories.others,
      amountMinor: othersMinor,
      categoryIds: spend.slice(max).flatMap((item) => idsOf(item.categoryId)),
    });
  }
  return rows;
}

export interface CategoryChangeRow extends CategoryRow {
  /** Spesa della stessa categoria nel periodo precedente; null se non c'è un periodo di confronto. */
  previousMinor: number | null;
  change: Change | null;
}

/**
 * Le prime `max` categorie del periodo, ognuna con la spesa del periodo precedente e la
 * variazione. Senza periodo di confronto (`previous` null) le variazioni restano vuote.
 */
export function categoryChangeRows(
  current: readonly CategorySpend[],
  previous: readonly CategorySpend[] | null,
  categories: readonly NamedCategory[],
  max: number,
): CategoryChangeRow[] {
  const before = new Map((previous ?? []).map((p) => [p.categoryId, p.amountMinor] as const));
  return categoryRows(current, categories, max)
    .filter((row) => row.key !== '__others__')
    .map((row) => {
      const previousMinor =
        previous === null ? null : (before.get(row.key === '__none__' ? null : row.key) ?? 0);
      return {
        ...row,
        previousMinor,
        change: previousMinor === null ? null : changeOf(row.amountMinor, previousMinor),
      };
    });
}

/** Cosa passare ai Movimenti cliccando una riga: categorie, direzione e nome da mostrare. */
export interface CategoryLinkState {
  categoryFilter: {
    ids: string[];
    direction: 'expense' | 'income';
    label: string;
    /** Per i mesi della classifica: il periodo da impostare in Movimenti. */
    period?: { from: string; to: string };
  };
}

export function categoryLinkState(
  row: Pick<CategoryRow, 'name' | 'categoryIds'>,
  direction: 'expense' | 'income',
): CategoryLinkState {
  return { categoryFilter: { ids: row.categoryIds, direction, label: row.name } };
}

/** Legge lo stato di navigazione verso i Movimenti; null se non è un filtro per categoria valido. */
export function readCategoryLinkState(state: unknown): CategoryLinkState['categoryFilter'] | null {
  if (typeof state !== 'object' || state === null || !('categoryFilter' in state)) return null;
  const f = (state as { categoryFilter?: unknown }).categoryFilter;
  if (typeof f !== 'object' || f === null) return null;
  const { ids, direction, label, period } = f as Record<string, unknown>;
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) return null;
  if (direction !== 'expense' && direction !== 'income') return null;
  if (typeof label !== 'string') return null;
  const dates = period as { from?: unknown; to?: unknown } | undefined;
  if (
    dates !== undefined &&
    (typeof dates !== 'object' ||
      dates === null ||
      typeof dates.from !== 'string' ||
      typeof dates.to !== 'string')
  ) {
    return null;
  }
  return {
    ids: ids as string[],
    direction,
    label,
    ...(dates ? { period: { from: dates.from as string, to: dates.to as string } } : {}),
  };
}

/** Cliccando un mese della classifica: tutti i movimenti di spesa (o entrata) di quel mese. */
export function monthLinkState(
  month: string,
  label: string,
  direction: 'expense' | 'income',
): CategoryLinkState {
  return { categoryFilter: { ids: [], direction, label, period: monthBounds(month) } };
}
