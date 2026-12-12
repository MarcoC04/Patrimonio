import { Link, useNavigate } from 'react-router';
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import type { Category } from '../../data/schema';
import { UNCATEGORIZED } from '../../domain/ledger';
import { formatMoney } from '../../domain/money';
import { Card, EmptyState } from '../../ui/Card';
import { formatMonthLabel, formatMonthShort } from '../../ui/format';
import { strings } from '../../ui/strings';
import { chartColors } from '../../ui/theme';
import { categoryPath } from '../categories/labels';
import { categoryLinkState, monthLinkState } from './categoryRows';
import type { OverviewModel } from './overviewModel';

const t = strings.overview.ranking;

type Kind = 'expense' | 'income';

/** Quante barre mostrare per ogni classifica. */
const TOP = 6;

interface Item {
  key: string;
  name: string;
  /** Etichetta per l'asse del grafico (più corta del nome). */
  axisName: string;
  amountMinor: number;
  note: string;
  /** Stato di navigazione verso i Movimenti e nome per i lettori di schermo. */
  link: { state: unknown; label: string };
}

const shortName = (name: string): string => (name.length > 16 ? `${name.slice(0, 15)}…` : name);

function monthItems(model: OverviewModel, kind: Kind): Item[] {
  return model.ranking.months[kind].slice(0, TOP).map((m) => {
    const name = formatMonthLabel(m.month);
    return {
      key: m.month,
      name,
      axisName: formatMonthShort(`${m.month}-01`),
      amountMinor: m.amountMinor,
      note: m.vsAveragePercent === null ? '' : t.vsAverage(m.vsAveragePercent),
      link: { state: monthLinkState(m.month, name, kind), label: t.openMonth(name) },
    };
  });
}

function categoryItems(model: OverviewModel, kind: Kind, categories: readonly Category[]): Item[] {
  return model.ranking.categories[kind].slice(0, TOP).map((r) => {
    const category = categories.find((c) => c.id === r.categoryId);
    const name =
      r.categoryId === UNCATEGORIZED || !category
        ? strings.dashboard.categories.uncategorized
        : categoryPath(category, categories);
    return {
      key: r.categoryId,
      name,
      axisName: shortName(name),
      amountMinor: r.amountMinor,
      note: strings.overview.merchants.count(r.count),
      link: {
        state: categoryLinkState({ name, categoryIds: [r.categoryId] }, kind),
        label: strings.dashboard.categories.openMovements(name),
      },
    };
  });
}

/** Un grafico a barre orizzontali dal più alto; il primo è pieno, gli altri più tenui. */
function RankingChart({
  title,
  items,
  kind,
  average,
}: {
  title: string;
  items: readonly Item[];
  kind: Kind;
  /** Importo medio, per la linea tratteggiata (solo per i mesi). */
  average: number | null;
}) {
  const navigate = useNavigate();
  const barColor = kind === 'expense' ? chartColors.expense : chartColors.income;
  return (
    <section aria-label={title}>
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      <div
        role="img"
        aria-label={t.chartLabel(title, items.length)}
        style={{ height: items.length * 36 + 32 }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={items.map((item) => ({ name: item.axisName, amount: item.amountMinor }))}
            layout="vertical"
            margin={{ left: 0, right: 76, top: 20, bottom: 4 }}
            barCategoryGap={6}
          >
            <XAxis type="number" hide domain={[0, 'dataMax']} />
            <YAxis
              type="category"
              dataKey="name"
              width={104}
              interval={0}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: chartColors.axis }}
            />
            {average !== null && (
              <ReferenceLine
                x={average}
                stroke={chartColors.axis}
                strokeDasharray="4 4"
                label={{ value: t.average, position: 'top', fontSize: 11, fill: chartColors.axis }}
              />
            )}
            <Bar
              dataKey="amount"
              radius={[0, 6, 6, 0]}
              isAnimationActive={false}
              style={{ cursor: 'pointer' }}
              onClick={(_, index) => {
                const item = items[index];
                if (item) void navigate('/movimenti', { state: item.link.state });
              }}
            >
              {items.map((item, index) => (
                <Cell key={item.key} fill={barColor} fillOpacity={index === 0 ? 1 : 0.55} />
              ))}
              <LabelList
                dataKey="amount"
                position="right"
                fontSize={12}
                fill={chartColors.axis}
                formatter={(value) => formatMoney(Number(value))}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Stesso contenuto in elenco: per la tastiera, i lettori di schermo e i nomi interi */}
      <details>
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-fg">
          {t.showList}
        </summary>
        <ol>
          {items.map((item, index) => (
            <li key={item.key} className="border-t border-line-soft first:border-t-0">
              <Link
                to="/movimenti"
                state={item.link.state}
                aria-label={item.link.label}
                className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 py-2 text-fg no-underline hover:bg-surface-2"
              >
                <span className="w-7 shrink-0 text-sm font-semibold text-muted">
                  {t.position(index + 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.name}</span>
                  {item.note && <span className="block text-xs text-muted">{item.note}</span>}
                </span>
                <strong className="shrink-0">{formatMoney(item.amountMinor)}</strong>
              </Link>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}

/**
 * Classifica senza scelte da fare: i mesi e le categorie dove spendi di più. Segue la vista
 * della dashboard (in "Entrate" classifica le entrate) e il suo periodo e i suoi conti.
 */
export function RankingCard({
  model,
  categories,
  kind,
}: {
  model: OverviewModel;
  categories: readonly Category[];
  kind: Kind;
}) {
  const months = monthItems(model, kind);
  const cats = categoryItems(model, kind, categories);
  // Media su tutti i mesi con movimenti, non solo sui primi mostrati.
  const all = model.ranking.months[kind];
  const average =
    all.length > 1 ? Math.round(all.reduce((sum, m) => sum + m.amountMinor, 0) / all.length) : null;
  const text = kind === 'expense' ? t.expense : t.income;

  return (
    <Card title={text.title}>
      {months.length === 0 ? (
        <EmptyState message={t.empty} />
      ) : (
        <div className="space-y-6">
          <RankingChart title={text.months} items={months} kind={kind} average={average} />
          <RankingChart title={text.categories} items={cats} kind={kind} average={null} />
        </div>
      )}
    </Card>
  );
}
