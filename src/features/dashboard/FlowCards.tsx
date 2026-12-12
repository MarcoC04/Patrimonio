import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { percentOf } from '../../domain/dashboard';
import { portfolioSummary } from '../../domain/investments';
import { formatMoney } from '../../domain/money';
import { changeOf, type Change, type Merchant } from '../../domain/overview';
import { Card, EmptyState } from '../../ui/Card';
import { ImportLink } from '../../ui/EmptyLinks';
import { DataTable } from '../../ui/DataTable';
import {
  formatEuroCompact,
  formatMonthShort,
  formatTenthsPercent,
  signedMoney,
} from '../../ui/format';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { strings } from '../../ui/strings';
import { categoryColors, chartColors, palette, tooltipStyle } from '../../ui/theme';
import { DeltaBadge, Ring, StackedBar } from '../../ui/widgets';
import { categoryLinkState, type CategoryRow } from './categoryRows';
import type { OverviewModel } from './overviewModel';
import { MerchantList } from './ListCards';
import { sinceLabel } from './HeroCards';

const t = strings.overview;

function StatTile({
  label,
  value,
  tone = 'neutral',
  note,
  change,
  goodWhen,
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'income' | 'expense';
  note?: string;
  change?: Change | null;
  goodWhen?: 'up' | 'down';
}) {
  const color = tone === 'income' ? 'text-income' : tone === 'expense' ? 'text-expense' : 'text-fg';
  return (
    <div className="card flex flex-col gap-1.5 p-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted">{label}</p>
      <p className={`text-2xl font-bold leading-tight ${color}`}>{value}</p>
      {change != null && (
        <div className="flex flex-wrap items-center gap-2">
          <DeltaBadge change={change} {...(goodWhen ? { goodWhen } : {})} showPercent={false} />
        </div>
      )}
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
  );
}

/** Indicatori del periodo: entrate, spese, risparmio (con il confronto), tasso, spesa media, rendimento. */
export function KpiGrid({ model }: { model: OverviewModel }) {
  const { flow, previousFlow } = model;
  const vs = (current: number, previous: number | undefined) =>
    previous === undefined ? null : changeOf(current, previous);
  const summary = portfolioSummary(model.positions);
  const hasPositions = model.positions.length > 0;
  // Il confronto ha senso solo se nel periodo precedente c'erano movimenti.
  const hasPrevious =
    previousFlow !== null && (previousFlow.incomeMinor !== 0 || previousFlow.expenseMinor !== 0);
  const compared = hasPrevious ? previousFlow : null;
  const note = compared ? t.kpi.vsPrevious : undefined;

  return (
    <section aria-label={strings.dashboard.title} className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <StatTile
        label={t.kpi.income}
        value={formatMoney(flow.incomeMinor)}
        tone="income"
        change={vs(flow.incomeMinor, compared?.incomeMinor)}
        {...(note ? { note } : {})}
      />
      <StatTile
        label={t.kpi.expenses}
        value={formatMoney(flow.expenseMinor)}
        tone="expense"
        change={vs(flow.expenseMinor, compared?.expenseMinor)}
        goodWhen="down"
        {...(note ? { note } : {})}
      />
      <StatTile
        label={t.kpi.savings}
        value={signedMoney(flow.savingsMinor)}
        tone={flow.savingsMinor >= 0 ? 'income' : 'expense'}
        change={vs(flow.savingsMinor, compared?.savingsMinor)}
        {...(note ? { note } : {})}
      />
      <StatTile
        label={t.kpi.savingsRate}
        value={
          flow.savingsRateTenths === null
            ? '—'
            : formatTenthsPercent(flow.savingsRateTenths).replace('+', '')
        }
        tone={flow.savingsRateTenths !== null && flow.savingsRateTenths < 0 ? 'expense' : 'neutral'}
        note={t.kpi.ofIncome}
      />
      <StatTile
        label={t.kpi.avgExpense}
        value={formatMoney(flow.avgMonthlyExpenseMinor)}
        note={t.kpi.perMonth}
      />
      <StatTile
        label={t.kpi.roi}
        value={
          hasPositions && summary.roiTenthsPercent !== null
            ? formatTenthsPercent(summary.roiTenthsPercent)
            : '—'
        }
        tone={
          summary.roiTenthsPercent !== null && summary.roiTenthsPercent < 0
            ? 'expense'
            : summary.roiTenthsPercent !== null && summary.roiTenthsPercent > 0
              ? 'income'
              : 'neutral'
        }
        {...(hasPositions ? { note: signedMoney(summary.gainMinor) } : {})}
      />
    </section>
  );
}

/** Entrate e spese mese per mese (barre affiancate). */
function FlowCard({ model, switcher }: { model: OverviewModel; switcher: ReactNode }) {
  const rows = model.months.map((m) => ({
    label: formatMonthShort(`${m.month}-01`),
    income: m.incomeMinor,
    expense: m.expenseMinor,
  }));
  const hasData = rows.some((r) => r.income !== 0 || r.expense !== 0);
  const rangeText = sinceLabel(model);

  return (
    <Card
      title={t.flow.title}
      description={rangeText}
      action={
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {[
            [chartColors.income, t.flow.income],
            [chartColors.expense, t.flow.expense],
          ].map(([color, label]) => (
            <li key={label} className="flex items-center gap-2 text-sm text-fg">
              <span
                aria-hidden="true"
                className="size-3 rounded-full"
                style={{ backgroundColor: color }}
              />
              {label}
            </li>
          ))}
        </ul>
      }
    >
      {switcher}
      {!hasData ? (
        <EmptyState message={t.flow.empty}>
          <ImportLink />
        </EmptyState>
      ) : (
        <>
          <div role="img" aria-label={t.flow.chartLabel(rangeText)} className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ left: 0, right: 8, top: 8 }} barGap={4}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: chartColors.axis }}
                  stroke={chartColors.grid}
                />
                <YAxis
                  width={52}
                  tick={{ fontSize: 12, fill: chartColors.axis }}
                  stroke={chartColors.grid}
                  tickFormatter={(value) => formatEuroCompact(Number(value))}
                />
                <Tooltip
                  {...tooltipStyle}
                  cursor={{ fill: palette.surface2 }}
                  formatter={(value) => formatMoney(Number(value))}
                />
                <Bar
                  dataKey="income"
                  name={t.flow.income}
                  fill={chartColors.income}
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="expense"
                  name={t.flow.expense}
                  fill={chartColors.expense}
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <DataTable
            headers={[strings.dashboard.table.month, t.flow.income, t.flow.expense]}
            rows={rows.map((r) => [r.label, formatMoney(r.income), formatMoney(r.expense)])}
          />
        </>
      )}
    </Card>
  );
}

const rowColor = (row: CategoryRow, index: number): string =>
  row.key === '__others__'
    ? (categoryColors[categoryColors.length - 1] ?? palette.muted)
    : (categoryColors[index % (categoryColors.length - 1)] ?? palette.muted);

/**
 * Spese o entrate del periodo, a scelta per categoria (barra a segmenti, elenco con importo e
 * percentuale, righe cliccabili) o per azienda (le prime cinque, con logo).
 */
export function BreakdownCard({
  title,
  rows,
  totalLabel,
  totalMinor,
  emptyMessage,
  direction,
  merchants,
}: {
  title: string;
  rows: readonly (CategoryRow & { previousMinor?: number | null; change?: Change | null })[];
  totalLabel: string;
  totalMinor: number;
  emptyMessage: string;
  /** Spese o entrate: serve per aprire i Movimenti della categoria con lo stesso totale. */
  direction: 'expense' | 'income';
  merchants: readonly Merchant[];
}) {
  const [grouping, setGrouping] = useState<'category' | 'merchant'>('category');
  // Il confronto c'è solo per le spese e solo se esiste un periodo precedente.
  const compared = rows.some((r) => r.change != null);
  return (
    <Card
      title={title}
      {...(grouping === 'merchant'
        ? { description: t.split.topFive }
        : direction === 'expense'
          ? { description: t.expenses.hint }
          : {})}
    >
      <SegmentedControl
        label={t.split.label}
        value={grouping}
        onChange={setGrouping}
        options={[
          { value: 'category', label: t.split.category },
          { value: 'merchant', label: t.split.merchant },
        ]}
        className="mb-4 w-full sm:w-auto [&>button]:min-h-11"
      />
      {rows.length === 0 ? (
        <EmptyState message={emptyMessage}>
          <ImportLink />
        </EmptyState>
      ) : grouping === 'merchant' ? (
        <MerchantList
          merchants={merchants}
          barColor={direction === 'expense' ? chartColors.expense : chartColors.income}
        />
      ) : (
        <>
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <p className="text-sm text-muted">{totalLabel}</p>
            <p className="text-xl font-bold">{formatMoney(totalMinor)}</p>
          </div>
          <StackedBar
            label={`${title}: ${formatMoney(totalMinor)}`}
            segments={rows.map((r, i) => ({
              key: r.key,
              color: rowColor(r, i),
              amountMinor: r.amountMinor,
            }))}
          />
          {direction === 'expense' && !compared && (
            <p className="mt-3 text-xs text-muted">{t.expenses.noCompare}</p>
          )}
          <ul className="mt-3">
            {rows.map((row, index) => (
              <li key={row.key} className="border-t border-line-soft first:border-t-0">
                <Link
                  to="/movimenti"
                  state={categoryLinkState(row, direction)}
                  aria-label={strings.dashboard.categories.openMovements(row.name)}
                  className="-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm text-fg no-underline hover:bg-surface-2"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: rowColor(row, index) }}
                    />
                    <span className="truncate">{row.name}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1 text-right">
                    <span>
                      <strong>{formatMoney(row.amountMinor)}</strong>{' '}
                      <span className="text-muted">{percentOf(row.amountMinor, totalMinor)}%</span>
                    </span>
                    {row.change != null && (
                      <span className="flex items-center gap-2 text-xs text-muted">
                        {row.previousMinor != null &&
                          t.expenses.previous(formatMoney(row.previousMinor))}
                        <DeltaBadge change={row.change} goodWhen="down" showPercent />
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

/**
 * Spese (o entrate) del mese in corso a confronto con il mese scorso (al posto del budget, non
 * ancora disponibile). Per le spese salire è un male, per le entrate un bene.
 */
export function MonthCard({ model, kind }: { model: OverviewModel; kind: 'expense' | 'income' }) {
  const text = t.month[kind];
  const { currentMinor, previousToDateMinor, previousFullMinor } =
    kind === 'expense' ? model.monthCmp : model.incomeMonthCmp;
  const percent = previousFullMinor > 0 ? percentOf(currentMinor, previousFullMinor) : 0;
  const over = previousFullMinor > 0 && currentMinor > previousFullMinor;
  const ringColor =
    kind === 'expense'
      ? over
        ? chartColors.expense
        : chartColors.accent
      : over
        ? chartColors.income
        : chartColors.accent;
  return (
    <Card title={text.title} description={t.month.note}>
      {currentMinor === 0 && previousFullMinor === 0 ? (
        <EmptyState message={text.empty} />
      ) : (
        <div className="flex flex-col items-center gap-3">
          <Ring percent={percent} color={ringColor} label={text.ring(percent)}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                {text.title}
              </p>
              <p className="text-xl font-bold">{formatMoney(currentMinor)}</p>
              {previousFullMinor > 0 && (
                <p className="text-xs text-muted">{text.percentOfLast(percent)}</p>
              )}
            </div>
          </Ring>
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
            <DeltaBadge
              change={changeOf(currentMinor, previousToDateMinor)}
              goodWhen={kind === 'expense' ? 'down' : 'up'}
            />
            <span className="text-muted">{text.vsSameDay}</span>
          </div>
          <p className="text-sm text-muted">{text.lastMonth(formatMoney(previousFullMinor))}</p>
        </div>
      )}
    </Card>
  );
}

/** Quanto resta ogni mese (entrate − spese): barra verde se si risparmia, rossa se si spende di più. */
function SavingsCard({ model, switcher }: { model: OverviewModel; switcher: ReactNode }) {
  const rows = model.savings.map((m) => ({
    label: formatMonthShort(`${m.month}-01`),
    net: m.netMinor,
    rateTenths: m.rateTenths,
  }));
  const hasData = model.months.some((m) => m.incomeMinor !== 0 || m.expenseMinor !== 0);
  const rangeText = sinceLabel(model);

  return (
    <Card title={t.savings.title} description={rangeText}>
      {switcher}
      {!hasData ? (
        <EmptyState message={t.savings.empty}>
          <ImportLink />
        </EmptyState>
      ) : (
        <>
          <div role="img" aria-label={t.savings.chartLabel(rangeText)} className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: chartColors.axis }}
                  stroke={chartColors.grid}
                />
                <YAxis
                  width={52}
                  tick={{ fontSize: 12, fill: chartColors.axis }}
                  stroke={chartColors.grid}
                  tickFormatter={(value) => formatEuroCompact(Number(value))}
                />
                <Tooltip
                  {...tooltipStyle}
                  cursor={{ fill: palette.surface2 }}
                  formatter={(value) => signedMoney(Number(value))}
                />
                <Bar
                  dataKey="net"
                  name={t.savings.net}
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                >
                  {rows.map((row) => (
                    <Cell
                      key={row.label}
                      fill={row.net >= 0 ? chartColors.income : chartColors.expense}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <DataTable
            headers={[strings.dashboard.table.month, t.savings.net, t.savings.rate]}
            rows={rows.map((r) => [
              r.label,
              signedMoney(r.net),
              r.rateTenths === null ? '—' : formatTenthsPercent(r.rateTenths),
            ])}
          />
        </>
      )}
    </Card>
  );
}

/** Grafico mensile a scelta: entrate e spese affiancate, oppure quanto resta ogni mese. */
export function MonthlyCard({ model }: { model: OverviewModel }) {
  const [mode, setMode] = useState<'flow' | 'savings'>('flow');
  const switcher = (
    <SegmentedControl
      label={t.monthly.label}
      value={mode}
      onChange={setMode}
      options={[
        { value: 'flow', label: t.monthly.flow },
        { value: 'savings', label: t.monthly.savings },
      ]}
      className="mb-4 w-full sm:w-auto [&>button]:min-h-11"
    />
  );
  return mode === 'flow' ? (
    <FlowCard model={model} switcher={switcher} />
  ) : (
    <SavingsCard model={model} switcher={switcher} />
  );
}
