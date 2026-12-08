import type { Category } from '../../data/schema';
import { limitSpend, type CategorySpend } from '../../domain/dashboard';
import { changeOf, type Change } from '../../domain/overview';
import { strings } from '../../ui/strings';

export interface CategoryRow {
  key: string;
  name: string;
  amountMinor: number;
}

/**
 * Righe per i grafici per categoria: le prime `max` con il nome della categoria, poi "Altre
 * categorie" con la somma del resto. Senza categoria (o categoria cancellata): "Da categorizzare".
 */
export function categoryRows(
  spend: readonly CategorySpend[],
  categories: readonly Pick<Category, 'id' | 'name'>[],
  max: number,
): CategoryRow[] {
  const names = new Map(categories.map((c) => [c.id, c.name] as const));
  const { top, othersMinor } = limitSpend(spend, max);
  const rows = top.map((item) => ({
    key: item.categoryId ?? '__none__',
    name:
      (item.categoryId ? names.get(item.categoryId) : undefined) ??
      strings.dashboard.categories.uncategorized,
    amountMinor: item.amountMinor,
  }));
  if (othersMinor > 0) {
    rows.push({
      key: '__others__',
      name: strings.dashboard.categories.others,
      amountMinor: othersMinor,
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
  categories: readonly Pick<Category, 'id' | 'name'>[],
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
