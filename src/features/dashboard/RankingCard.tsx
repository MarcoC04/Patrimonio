import { useNavigate } from 'react-router';
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  LabelList,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Category } from '../../data/schema';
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
/** Quanti mesi mostrare nelle classifiche a colonne. */
const MONTHS = 12;

const colorOf = (kind: Kind): string =>
  kind === 'expense' ? chartColors.expense : chartColors.income;

interface BarRow {
  key: string;
  label: string;
  amount: number;
  /** Apre i movimenti collegati quando si tocca la colonna. */
  open?: () => void;
}

const shorten = (text: string, max = 9): string =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

/**
 * Classifica a colonne verticali: dalla più alta alla più bassa, da sinistra a destra. La prima è
 * piena, le altre tenui; l'importo sta sopra ogni colonna. Una linea tratteggiata segna la media.
 */
function RankingBars({
  rows,
  color,
  name,
  average,
  tableHeader,
}: {
  rows: BarRow[];
  color: string;
  name: string;
  average?: number;
  tableHeader: string;
}) {
  return (
    <div>
      <div role="img" aria-label={t.chartLabel(name)} className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ left: 0, right: 4, top: 22 }}>
            <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: chartColors.axis }}
              stroke={chartColors.grid}
              interval={0}
              tickFormatter={(value) => shorten(String(value))}
            />
            <YAxis hide />
            <Tooltip
              {...tooltipStyle}
              cursor={{ fill: 'transparent' }}
              formatter={(value) => formatMoney(Number(value))}
            />
            {average !== undefined && (
              <ReferenceLine
                y={average}
                stroke={chartColors.axis}
                strokeDasharray="4 4"
                label={{
                  value: t.average,
                  position: 'insideTopRight',
                  fontSize: 11,
                  fill: chartColors.axis,
                }}
              />
            )}
            <Bar
              dataKey="amount"
              name={name}
              radius={[6, 6, 0, 0]}
              isAnimationActive={false}
              cursor={rows.some((r) => r.open) ? 'pointer' : 'default'}
              onClick={(_bar, index) => rows[index]?.open?.()}
            >
              {rows.map((row, index) => (
                <Cell key={row.key} fill={color} fillOpacity={index === 0 ? 1 : 0.5} />
              ))}
              <LabelList
                dataKey="amount"
                position="top"
                fontSize={11}
                fill={chartColors.axis}
                formatter={(value) => formatEuroCompact(Number(value))}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable
        headers={[strings.dashboard.table.month, tableHeader]}
        rows={rows.map((r) => [r.label, formatMoney(r.amount)])}
      />
    </div>
  );
}

/** Mesi dal più alto al più basso (spese o entrate), il primo evidenziato. */
function MonthsRanking({ model, kind }: { model: OverviewModel; kind: Kind }) {
  const navigate = useNavigate();
  const ranked = model.ranking.months[kind].slice(0, MONTHS);
  const top = ranked[0];
  if (!top) return null;
  const average = Math.round(
    model.ranking.months[kind].reduce((sum, m) => sum + m.amountMinor, 0) /
      model.ranking.months[kind].length,
  );
  const rows: BarRow[] = ranked.map((m) => {
    const name = formatMonthLabel(m.month);
    return {
      key: m.month,
      label: formatMonthShort(`${m.month}-01`),
      amount: m.amountMinor,
      open: () => navigate('/movimenti', { state: monthLinkState(m.month, name, kind) }),
    };
  });
  return (
    <section aria-label={t[kind].months}>
      <h3 className="text-sm font-semibold">{t[kind].months}</h3>
      <p className="mb-1 text-sm">
        {t[kind].topMonth}: <strong>{formatMonthLabel(top.month)}</strong> ·{' '}
        <strong>{formatMoney(top.amountMinor)}</strong>
      </p>
      <RankingBars
        rows={rows}
        color={colorOf(kind)}
        name={t[kind].months}
        average={average}
        tableHeader={t[kind].months}
      />
    </section>
  );
}

/** Categorie dalla più alta: colonne verticali; toccandone una si aprono i movimenti. */
function CategoryRanking({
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
  const navigate = useNavigate();
  const ranked = model.ranking.categories[kind].slice(0, TOP);
  const rows: BarRow[] = ranked.map((r) => {
    const category = categories.find((c) => c.id === r.categoryId);
    const name =
      r.categoryId === UNCATEGORIZED || !category
        ? strings.dashboard.categories.uncategorized
        : categoryPath(category, categories);
    return {
      key: r.categoryId,
      label: name,
      amount: r.amountMinor,
      open: () =>
        navigate('/movimenti', {
          state: categoryLinkState({ name, categoryIds: [r.categoryId] }, kind),
        }),
    };
  });
  return (
    <section aria-label={title}>
      <h3 className="text-sm font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="py-3 text-sm text-muted">{t.empty}</p>
      ) : (
        <RankingBars rows={rows} color={colorOf(kind)} name={title} tableHeader={title} />
      )}
    </section>
  );
}

/**
 * Mesi messi a confronto: per ogni mese la colonna delle entrate e quella delle spese, in classifica
 * dal mese in cui si risparmia di più a quello in cui si risparmia di meno.
 */
function CompareMonths({ model }: { model: OverviewModel }) {
  const rows = model.months
    .filter((m) => m.incomeMinor !== 0 || m.expenseMinor !== 0)
    .map((m) => ({
      month: m.month,
      label: formatMonthShort(`${m.month}-01`),
      income: m.incomeMinor,
      expense: m.expenseMinor,
      net: m.incomeMinor - m.expenseMinor,
    }))
    .sort((a, b) => b.net - a.net || b.month.localeCompare(a.month))
    .slice(0, MONTHS);
  if (rows.length === 0) return null;
  return (
    <section aria-label={t.compareMonths}>
      <h3 className="text-sm font-semibold">{t.compareMonths}</h3>
      <p className="mb-1 text-sm text-muted">{t.compareMonthsHint}</p>
      <div role="img" aria-label={t.chartLabel(t.compareMonths)} className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ left: 0, right: 4, top: 8 }}>
            <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: chartColors.axis }}
              stroke={chartColors.grid}
              interval={0}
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
            <Legend />
            <Bar
              dataKey="income"
              name={t.income.short}
              fill={chartColors.income}
              radius={[6, 6, 0, 0]}
              isAnimationActive={false}
            />
            <Bar
              dataKey="expense"
              name={t.expense.short}
              fill={chartColors.expense}
              radius={[6, 6, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable
        headers={[
          strings.dashboard.table.month,
          t.income.short,
          t.expense.short,
          strings.overview.kpi.savings,
        ]}
        rows={rows.map((r) => [
          r.label,
          formatMoney(r.income),
          formatMoney(r.expense),
          signedMoney(r.net),
        ])}
      />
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
          <div className="space-y-6">
            <CompareMonths model={model} />
            <div className="grid gap-6 sm:grid-cols-2">
              <CategoryRanking
                title={t.expense.categories}
                kind="expense"
                model={model}
                categories={categories}
              />
              <CategoryRanking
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
          <MonthsRanking model={model} kind={kind} />
          <CategoryRanking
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
