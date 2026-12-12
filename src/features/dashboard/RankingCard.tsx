import { Link } from 'react-router';
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Category } from '../../data/schema';
import { percentOf } from '../../domain/dashboard';
import { UNCATEGORIZED } from '../../domain/ledger';
import { formatMoney } from '../../domain/money';
import { Card, EmptyState } from '../../ui/Card';
import { DataTable } from '../../ui/DataTable';
import {
  formatEuroCompact,
  formatMonthLabel,
  formatMonthShort,
  signedMoney,
} from '../../ui/format';
import { strings } from '../../ui/strings';
import { chartColors, tooltipStyle } from '../../ui/theme';
import { categoryPath } from '../categories/labels';
import { categoryLinkState, monthLinkState } from './categoryRows';
import type { OverviewModel } from './overviewModel';

const t = strings.overview.ranking;

type Kind = 'expense' | 'income';

/** Quante categorie mostrare in ogni classifica. */
const TOP = 5;

const colorOf = (kind: Kind): string =>
  kind === 'expense' ? chartColors.expense : chartColors.income;

/**
 * Mese per mese, in ordine di calendario (così si legge l'andamento): la colonna del mese più alto
 * è piena e scritta in alto, le altre sono tenui. Una linea tratteggiata segna la media.
 */
function MonthsChart({ model, kind }: { model: OverviewModel; kind: Kind }) {
  const ranked = model.ranking.months[kind];
  const top = ranked[0];
  if (!top) return null;
  const average = Math.round(ranked.reduce((sum, m) => sum + m.amountMinor, 0) / ranked.length);
  const rows = model.months.map((m) => ({
    month: m.month,
    label: formatMonthShort(`${m.month}-01`),
    amount: kind === 'expense' ? m.expenseMinor : m.incomeMinor,
  }));
  const color = colorOf(kind);
  const topName = formatMonthLabel(top.month);

  return (
    <section aria-label={t[kind].months}>
      <h3 className="text-sm font-semibold">{t[kind].months}</h3>
      <p className="mt-1 text-sm">
        {t[kind].topMonth}: <strong>{topName}</strong> ·{' '}
        <strong>{formatMoney(top.amountMinor)}</strong>{' '}
        <Link
          to="/movimenti"
          state={monthLinkState(top.month, topName, kind)}
          className="whitespace-nowrap text-accent underline"
        >
          {t.openMovements}
        </Link>
      </p>
      <div role="img" aria-label={t.chartLabel(t[kind].months)} className="mt-2 h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ left: 0, right: 8, top: 16 }}>
            <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: chartColors.axis }}
              stroke={chartColors.grid}
              minTickGap={8}
            />
            <YAxis
              width={52}
              tick={{ fontSize: 12, fill: chartColors.axis }}
              stroke={chartColors.grid}
              tickFormatter={(value) => formatEuroCompact(Number(value))}
            />
            <Tooltip
              {...tooltipStyle}
              cursor={{ fill: 'transparent' }}
              formatter={(value) => formatMoney(Number(value))}
            />
            <ReferenceLine
              y={average}
              stroke={chartColors.axis}
              strokeDasharray="4 4"
              label={{
                value: t.average,
                position: 'insideTopLeft',
                fontSize: 11,
                fill: chartColors.axis,
              }}
            />
            <Bar
              dataKey="amount"
              name={t[kind].months}
              radius={[6, 6, 0, 0]}
              isAnimationActive={false}
            >
              {rows.map((row) => (
                <Cell
                  key={row.month}
                  fill={color}
                  fillOpacity={row.month === top.month ? 1 : 0.4}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable
        headers={[strings.dashboard.table.month, t[kind].months]}
        rows={rows.map((r) => [r.label, formatMoney(r.amount)])}
      />
    </section>
  );
}

/**
 * Categorie dal più alto, una per riga: posizione, nome, barra lunga quanto la quota sul totale e
 * importo con la percentuale. Ogni riga apre i movimenti. Il primo ha la barra piena.
 */
function CategoryBars({
  title,
  kind,
  model,
  categories,
}: {
  title: string;
  kind: Kind;
  model: OverviewModel;
  categories: readonly Category[];
}) {
  const total = kind === 'expense' ? model.flow.expenseMinor : model.flow.incomeMinor;
  const rows = model.ranking.categories[kind].slice(0, TOP);
  const color = colorOf(kind);
  return (
    <section aria-label={title}>
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="py-3 text-sm text-muted">{t.empty}</p>
      ) : (
        <ol>
          {rows.map((r, index) => {
            const category = categories.find((c) => c.id === r.categoryId);
            const name =
              r.categoryId === UNCATEGORIZED || !category
                ? strings.dashboard.categories.uncategorized
                : categoryPath(category, categories);
            const share = percentOf(r.amountMinor, total);
            return (
              <li key={r.categoryId}>
                <Link
                  to="/movimenti"
                  state={categoryLinkState({ name, categoryIds: [r.categoryId] }, kind)}
                  aria-label={strings.dashboard.categories.openMovements(name)}
                  className="-mx-2 block rounded-lg px-2 py-2 text-fg no-underline hover:bg-surface-2"
                >
                  <span className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">
                      <span className="mr-2 text-muted">{index + 1}</span>
                      <span className="font-medium">{name}</span>
                    </span>
                    <span className="shrink-0">
                      <strong>{formatMoney(r.amountMinor)}</strong>{' '}
                      <span className="text-muted">{share}%</span>
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-1.5 block h-2 w-full overflow-hidden rounded-full bg-line"
                  >
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${Math.max(share, 2)}%`,
                        backgroundColor: color,
                        opacity: index === 0 ? 1 : 0.55,
                      }}
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/** Mese in cui si è risparmiato di più e di meno (entrate meno spese): solo se i mesi sono almeno due. */
function BestWorstMonth({ model }: { model: OverviewModel }) {
  const active = new Set(
    model.months.filter((m) => m.incomeMinor !== 0 || m.expenseMinor !== 0).map((m) => m.month),
  );
  const rows = model.savings.filter((m) => active.has(m.month));
  if (rows.length < 2) return null;
  const sorted = [...rows].sort((a, b) => b.netMinor - a.netMinor);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  if (!best || !worst) return null;
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {[
        { key: 'best', label: t.bestMonth, item: best, tone: 'text-income' },
        { key: 'worst', label: t.worstMonth, item: worst, tone: 'text-expense' },
      ].map(({ key, label, item, tone }) => (
        <li key={key} className="rounded-xl border border-line bg-surface-2 p-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">{label}</p>
          <p className="font-medium">{formatMonthLabel(item.month)}</p>
          <p className={`text-sm font-semibold ${tone}`}>{signedMoney(item.netMinor)}</p>
        </li>
      ))}
    </ul>
  );
}

/**
 * Classifica. In Generale mette a confronto spese ed entrate: le categorie più alte di ciascuna
 * e il mese migliore e peggiore per risparmio. Nelle viste Spese ed Entrate mostra solo quella
 * cosa: i mesi (con il più alto in evidenza) e le categorie più alte.
 */
export function RankingCard({
  model,
  categories,
  view,
}: {
  model: OverviewModel;
  categories: readonly Category[];
  view: 'general' | 'expenses' | 'income';
}) {
  const empty = model.flow.incomeMinor === 0 && model.flow.expenseMinor === 0;

  if (view === 'general') {
    return (
      <Card title={t.compareTitle}>
        {empty ? (
          <EmptyState message={t.empty} />
        ) : (
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <CategoryBars
                title={t.expense.categories}
                kind="expense"
                model={model}
                categories={categories}
              />
              <CategoryBars
                title={t.income.categories}
                kind="income"
                model={model}
                categories={categories}
              />
            </div>
            <BestWorstMonth model={model} />
          </div>
        )}
      </Card>
    );
  }

  const kind: Kind = view === 'income' ? 'income' : 'expense';
  const hasData = model.ranking.months[kind].length > 0;
  return (
    <Card title={t[kind].title}>
      {!hasData ? (
        <EmptyState message={t.empty} />
      ) : (
        <div className="space-y-6">
          <MonthsChart model={model} kind={kind} />
          <CategoryBars
            title={t[kind].categories}
            kind={kind}
            model={model}
            categories={categories}
          />
        </div>
      )}
    </Card>
  );
}
