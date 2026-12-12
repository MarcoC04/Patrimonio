import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Category } from '../../data/schema';
import { formatMoney } from '../../domain/money';
import { UNCATEGORIZED } from '../../domain/ledger';
import { MerchantAvatar } from '../../ui/Avatar';
import { Card, EmptyState } from '../../ui/Card';
import { formatMonthLabel } from '../../ui/format';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { strings } from '../../ui/strings';
import { chartColors } from '../../ui/theme';
import { categoryPath } from '../categories/labels';
import { categoryLinkState, monthLinkState } from './categoryRows';
import { sliceColor } from './DonutCard';
import type { OverviewModel } from './overviewModel';

const t = strings.overview.ranking;

type Group = 'months' | 'categories' | 'merchants';
type Kind = 'expense' | 'income';

interface Item {
  key: string;
  name: string;
  amountMinor: number;
  note: string;
  leading?: ReactNode;
  /** Stato di navigazione verso i Movimenti; assente = riga non cliccabile. */
  link?: { state: unknown; label: string };
}

function itemsFor(
  group: Group,
  kind: Kind,
  model: OverviewModel,
  categories: readonly Category[],
): Item[] {
  const ranking = model.ranking;
  if (group === 'months') {
    return ranking.months[kind].map((m) => {
      const name = formatMonthLabel(m.month);
      return {
        key: m.month,
        name,
        amountMinor: m.amountMinor,
        note: m.vsAveragePercent === null ? '' : t.vsAverage(m.vsAveragePercent),
        link: { state: monthLinkState(m.month, name, kind), label: t.openMonth(name) },
      };
    });
  }
  if (group === 'categories') {
    return ranking.categories[kind].map((r) => {
      const category = categories.find((c) => c.id === r.categoryId);
      const name =
        r.categoryId === UNCATEGORIZED || !category
          ? strings.dashboard.categories.uncategorized
          : categoryPath(category, categories);
      return {
        key: r.categoryId,
        name,
        amountMinor: r.amountMinor,
        note: strings.overview.merchants.count(r.count),
        link: {
          state: categoryLinkState({ name, categoryIds: [r.categoryId] }, kind),
          label: strings.dashboard.categories.openMovements(name),
        },
      };
    });
  }
  return ranking.merchants[kind].map((m, index) => ({
    key: m.key,
    name: m.name,
    amountMinor: m.amountMinor,
    note: strings.overview.merchants.count(m.count),
    leading: <MerchantAvatar label={m.name} color={sliceColor(index)} />,
  }));
}

/**
 * Classifica dal più alto: mesi, categorie (sottocategorie separate) o aziende, per spese o per
 * entrate. Mesi e categorie aprono i Movimenti corrispondenti; le aziende no, perché raggruppano
 * descrizioni diverse. `fixedKind` è la vista della dashboard (spese o entrate); in Generale si sceglie.
 */
export function RankingCard({
  model,
  categories,
  fixedKind,
}: {
  model: OverviewModel;
  categories: readonly Category[];
  fixedKind: Kind | null;
}) {
  const [group, setGroup] = useState<Group>('months');
  const [picked, setPicked] = useState<Kind>('expense');
  const kind = fixedKind ?? picked;
  const items = itemsFor(group, kind, model, categories);
  const top = items[0]?.amountMinor ?? 0;
  const barColor = kind === 'expense' ? chartColors.expense : chartColors.income;
  const best = group === 'months' ? items[0] : undefined;

  return (
    <Card title={t.title}>
      <div className="mb-4 flex flex-wrap gap-2">
        <SegmentedControl
          label={t.group}
          value={group}
          onChange={setGroup}
          options={[
            { value: 'months', label: t.months },
            { value: 'categories', label: t.categories },
            { value: 'merchants', label: t.merchants },
          ]}
          className="w-full sm:w-auto [&>button]:min-h-11"
        />
        {fixedKind === null && (
          <SegmentedControl
            label={t.kind}
            value={picked}
            onChange={setPicked}
            options={[
              { value: 'expense', label: t.expense },
              { value: 'income', label: t.income },
            ]}
            className="w-full sm:w-auto [&>button]:min-h-11"
          />
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState message={t.empty} />
      ) : (
        <>
          {best && (
            <p className="mb-3 text-sm font-medium">
              {(kind === 'expense' ? t.topExpenseMonth : t.topIncomeMonth)(
                best.name,
                formatMoney(best.amountMinor),
              )}
            </p>
          )}
          <ol>
            {items.map((item, index) => {
              const row = (
                <>
                  <span className="w-7 shrink-0 text-sm font-semibold text-muted">
                    {t.position(index + 1)}
                  </span>
                  {item.leading}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item.name}</span>
                    {item.note && <span className="block text-xs text-muted">{item.note}</span>}
                    <span
                      aria-hidden="true"
                      className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-line"
                    >
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${top > 0 ? Math.round((item.amountMinor * 100) / top) : 0}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </span>
                  </span>
                  <strong className="shrink-0">{formatMoney(item.amountMinor)}</strong>
                </>
              );
              const rowClass = 'flex min-h-11 items-center gap-3 py-2';
              return (
                <li key={item.key} className="border-t border-line-soft first:border-t-0">
                  {item.link ? (
                    <Link
                      to="/movimenti"
                      state={item.link.state}
                      aria-label={item.link.label}
                      className={`${rowClass} -mx-2 rounded-lg px-2 text-fg no-underline hover:bg-surface-2`}
                    >
                      {row}
                    </Link>
                  ) : (
                    <div className={rowClass}>{row}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Card>
  );
}
