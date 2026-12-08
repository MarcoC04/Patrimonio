import { useId, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Asset, InvestmentTransaction } from '../../data/schema';
import { formatDateIt } from '../../domain/dates';
import { formatDecimal } from '../../domain/decimal';
import type { ClassAllocation, PeriodPerformance, ValuePoint } from '../../domain/investments';
import { daysBetween } from '../../domain/period';
import { formatMoney } from '../../domain/money';
import { Card, EmptyState } from '../../ui/Card';
import { DataTable } from '../../ui/DataTable';
import { formatEuroCompact, formatTenthsPercent, signedMoney } from '../../ui/format';
import { segmentClass } from '../../ui/styles';
import { strings } from '../../ui/strings';
import { chartColors, tooltipStyle } from '../../ui/theme';
import { DonutCard, type Slice } from '../dashboard/DonutCard';

const t = strings.investments;

/** Etichetta corta di una data per l'asse: "05/10" per il dettaglio, "ott 26" quando i punti sono mensili. */
function axisLabel(date: string, monthly: boolean): string {
  const [year = '', month = '', day = ''] = date.split('-');
  if (!monthly) return `${day}/${month}`;
  const names = [
    'gen',
    'feb',
    'mar',
    'apr',
    'mag',
    'giu',
    'lug',
    'ago',
    'set',
    'ott',
    'nov',
    'dic',
  ];
  return `${names[Number(month) - 1] ?? month} ${year.slice(2)}`;
}

/** Valore degli investimenti nel tempo, con la stessa tabella dei dati degli altri grafici. */
export function InvestmentTrendCard({
  points,
  rangeText,
}: {
  points: readonly ValuePoint[];
  rangeText: string;
}) {
  // useId produce ":r1:": nei riferimenti url(#...) dell'SVG si tolgono i due punti.
  const gradient = `iv-${useId().replace(/:/g, '')}`;
  const first = points[0]?.date;
  const last = points[points.length - 1]?.date;
  const monthly = first !== undefined && last !== undefined && daysBetween(first, last) > 190;
  const rows = points.map((p) => ({
    label: axisLabel(p.date, monthly),
    value: p.valueMinor,
    cost: p.costMinor,
  }));

  return (
    <Card title={t.trend.title} description={rangeText}>
      {points.length < 2 ? (
        <EmptyState message={t.trend.empty} />
      ) : (
        <>
          <div role="img" aria-label={t.trend.chartLabel(rangeText)} className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={rows} margin={{ left: 0, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chartColors.investments} stopOpacity={0.5} />
                    <stop offset="100%" stopColor={chartColors.investments} stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: chartColors.axis }}
                  stroke={chartColors.grid}
                  minTickGap={24}
                />
                <YAxis
                  width={52}
                  tick={{ fontSize: 12, fill: chartColors.axis }}
                  stroke={chartColors.grid}
                  tickFormatter={(value) => formatEuroCompact(Number(value))}
                />
                <Tooltip {...tooltipStyle} formatter={(value) => formatMoney(Number(value))} />
                <Area
                  type="monotone"
                  dataKey="value"
                  name={t.trend.value}
                  stroke={chartColors.investments}
                  strokeWidth={2.5}
                  fill={`url(#${gradient})`}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="cost"
                  name={t.trend.cost}
                  stroke={chartColors.axis}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                  isAnimationActive={false}
                />
                <Legend wrapperStyle={{ fontSize: 12, color: chartColors.axis }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <DataTable
            headers={[t.trend.date, t.trend.value, t.trend.cost]}
            rows={points.map((p) => [
              formatDateIt(p.date),
              formatMoney(p.valueMinor),
              formatMoney(p.costMinor),
            ])}
          />
        </>
      )}
    </Card>
  );
}

/** Ripartizione del valore: per tipo di asset oppure per singolo asset. */
export function AllocationCard({
  byClass,
  byAsset,
}: {
  byClass: readonly ClassAllocation[];
  byAsset: readonly Slice[];
}) {
  const [mode, setMode] = useState<'class' | 'asset'>('class');
  const slices: Slice[] =
    mode === 'class'
      ? byClass.map((c) => ({
          key: c.assetClass,
          name: t.classes[c.assetClass],
          amountMinor: c.valueMinor,
        }))
      : [...byAsset];

  return (
    <DonutCard
      title={t.allocation.title}
      slices={slices}
      emptyMessage={t.allocation.empty}
      chartLabel={t.allocation.chartLabel}
      centerLabel={t.allocation.center}
      footer={
        <div
          role="group"
          aria-label={t.allocation.title}
          className="flex flex-wrap justify-center gap-1 rounded-xl border border-line bg-surface-2 p-1"
        >
          {(['class', 'asset'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              className={segmentClass(mode === value)}
              onClick={() => setMode(value)}
            >
              {value === 'class' ? t.allocation.byClass : t.allocation.byAsset}
            </button>
          ))}
        </div>
      }
    />
  );
}

/** Chi ha reso di più (o di meno) nel periodo: importo e rendimento, con barre e testo. */
export function PerformanceCard({ rows }: { rows: readonly PeriodPerformance[] }) {
  const ranked = rows
    .filter((r) => r.gainMinor !== null)
    .sort((a, b) => (b.gainMinor ?? 0) - (a.gainMinor ?? 0));
  const largest = Math.max(1, ...ranked.map((r) => Math.abs(r.gainMinor ?? 0)));

  return (
    <Card title={t.ranking.title} description={t.ranking.hint}>
      {ranked.length === 0 ? (
        <EmptyState message={t.ranking.empty} />
      ) : (
        <ul>
          {ranked.map((row) => {
            const gain = row.gainMinor ?? 0;
            const tone = gain === 0 ? 'text-fg' : gain > 0 ? 'text-income' : 'text-expense';
            const bar = gain >= 0 ? 'bg-income' : 'bg-expense';
            return (
              <li key={row.asset.id} className="border-b border-line-soft py-2 last:border-b-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate font-medium">{row.asset.name}</span>
                  <span className={`shrink-0 font-semibold ${tone}`}>
                    {signedMoney(gain)}
                    {row.roiTenthsPercent !== null && (
                      <span className="ml-1 text-sm font-medium">
                        ({formatTenthsPercent(row.roiTenthsPercent)})
                      </span>
                    )}
                  </span>
                </div>
                <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
                  <div
                    className={`h-full rounded-full ${bar}`}
                    style={{ width: `${Math.max(2, (Math.abs(gain) / largest) * 100)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** Le ultime operazioni su tutti gli asset, dalla più recente. */
export function RecentOperationsCard({
  operations,
  assets,
  limit = 8,
}: {
  operations: readonly InvestmentTransaction[];
  assets: readonly Asset[];
  limit?: number;
}) {
  const latest = [...operations]
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
  const nameOf = (id: string) => assets.find((a) => a.id === id)?.name ?? '?';

  return (
    <Card title={t.recent.title}>
      {latest.length === 0 ? (
        <EmptyState message={t.recent.empty} />
      ) : (
        <ul>
          {latest.map((op) => (
            <li
              key={op.id}
              className="flex items-center justify-between gap-3 border-b border-line-soft py-2 last:border-b-0"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {op.type === 'buy' ? t.operations.buy : t.operations.sell} · {nameOf(op.asset_id)}
                </span>
                <span className="block text-xs text-muted">
                  {formatDateIt(op.date)} · {formatDecimal(op.quantity)} ×{' '}
                  {formatDecimal(op.unit_price)} {op.currency}
                </span>
              </span>
              <span
                className={`shrink-0 font-semibold ${op.type === 'buy' ? 'text-expense' : 'text-income'}`}
              >
                {op.type === 'buy' ? '−' : '+'}
                {formatMoney(op.amount_base_minor)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
