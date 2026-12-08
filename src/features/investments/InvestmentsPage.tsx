import { useMemo, useState } from 'react';
import { useData } from '../../app/DataProvider';
import { restore, softDelete, type Dataset } from '../../data/repository';
import type { Asset } from '../../data/schema';
import { formatDateIt, todayIso } from '../../domain/dates';
import { formatDecimal } from '../../domain/decimal';
import {
  canDeleteAsset,
  canDeleteOperation,
  inRange,
  periodPerformance,
  portfolioPeriod,
  portfolioSummary,
  positionSummary,
  type OperationsRange,
  type PeriodPerformance,
  type PositionSummary,
} from '../../domain/investments';
import { formatMoney } from '../../domain/money';
import { AddButton } from '../../ui/AddButton';
import { Card, EmptyState } from '../../ui/Card';
import { useConfirm } from '../../ui/Confirm';
import { Modal } from '../../ui/Modal';
import { useToast } from '../../ui/Toast';
import { PageHeader } from '../../ui/PageHeader';
import { userMessage } from '../../ui/errors';
import { formatTenthsPercent, signedMoney } from '../../ui/format';
import { alertClass, dangerButtonClass, secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';
import { DataGate } from '../DataGate';
import { KpiTile } from '../dashboard/KpiTile';
import { RatesNotice } from '../dashboard/RatesNotice';
import { useLatestRates } from '../dashboard/useLatestRates';
import { FilterMenu } from '../filters/FilterMenu';
import { useFilters } from '../filters/FiltersProvider';
import { HoldingForm } from './HoldingForm';
import { PriceForm } from './PriceForm';
import { TradeForm } from './TradeForm';

type Panel =
  | { kind: 'holding' }
  | { kind: 'trade'; assetId: string; type: 'buy' | 'sell' }
  | { kind: 'price'; assetId: string }
  | null;

const t = strings.investments;

function AssetCard({
  summary,
  performance,
  data,
  range,
  onPanel,
  onNotice,
}: {
  summary: PositionSummary;
  /** Rendimento della posizione nel periodo scelto nei filtri. */
  performance: PeriodPerformance;
  data: Dataset;
  range: OperationsRange;
  onPanel: (panel: Panel) => void;
  onNotice: (message: string | null) => void;
}) {
  const { save } = useData();
  const confirm = useConfirm();
  const { notify } = useToast();
  const { asset } = summary;
  const allOperations = data.investmentTransactions.filter((o) => o.asset_id === asset.id);
  // L'elenco mostra solo le operazioni del periodo scelto nei filtri.
  const operations = allOperations
    .filter((o) => inRange(o.date, range))
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));

  const removeOperation = async (id: string) => {
    onNotice(null);
    if (!canDeleteOperation(id, asset.id, data.investmentTransactions)) {
      onNotice(t.operations.cannotDelete);
      return;
    }
    const target = operations.find((o) => o.id === id);
    if (!target) return;
    const f = strings.feedback.operation;
    const ok = await confirm({
      title: f.deleteTitle,
      message: f.deleteMessage,
      confirmLabel: strings.common.delete,
      danger: true,
    });
    if (!ok) return;
    try {
      await save({ investmentTransactions: { update: [softDelete(target)] } });
    } catch (error) {
      onNotice(userMessage(error));
      return;
    }
    notify(f.deleted, {
      action: {
        label: strings.feedback.undo,
        run: async () => {
          try {
            await save({ investmentTransactions: { update: [restore(target)] } });
            notify(strings.feedback.undoDone);
          } catch (error) {
            onNotice(userMessage(error));
          }
        },
      },
    });
  };

  const removeAsset = async () => {
    onNotice(null);
    if (!canDeleteAsset(asset.id, data.investmentTransactions)) {
      onNotice(t.operations.cannotDeleteAsset);
      return;
    }
    const f = strings.feedback.asset;
    const ok = await confirm({
      title: f.deleteTitle(asset.name),
      message: f.deleteMessage,
      confirmLabel: strings.common.delete,
      danger: true,
    });
    if (!ok) return;
    // L'asset e i suoi prezzi si eliminano insieme (e si ripristinano insieme).
    const prices = data.priceHistory.filter((p) => p.asset_id === asset.id);
    try {
      await save({
        assets: { update: [softDelete(asset)] },
        priceHistory: { update: prices.map((p) => softDelete(p)) },
      });
    } catch (error) {
      onNotice(userMessage(error));
      return;
    }
    notify(f.deleted, {
      action: {
        label: strings.feedback.undo,
        run: async () => {
          try {
            await save({
              assets: { update: [restore(asset)] },
              priceHistory: { update: prices.map((p) => restore(p)) },
            });
            notify(strings.feedback.undoDone);
          } catch (error) {
            onNotice(userMessage(error));
          }
        },
      },
    });
  };

  const gainTone =
    summary.gainMinor === null
      ? 'text-fg'
      : summary.gainMinor >= 0
        ? 'text-income'
        : 'text-expense';
  const periodTone =
    performance.gainMinor === null || performance.gainMinor === 0
      ? 'text-fg'
      : performance.gainMinor > 0
        ? 'text-income'
        : 'text-expense';
  const detail = [t.classes[asset.asset_class], asset.symbol, asset.isin, asset.currency]
    .filter((part) => part !== '')
    .join(' · ');

  return (
    <Card title={asset.name} className="mb-4">
      <p className="-mt-2 mb-3 text-xs text-muted">{detail}</p>

      {summary.status === 'no_price' && (
        <p role="alert" className={`${alertClass} mb-3`}>
          {t.position.noPrice}
        </p>
      )}
      {summary.status === 'no_rate' && (
        <p role="alert" className={`${alertClass} mb-3`}>
          {t.position.noRate}
        </p>
      )}

      <dl className="mb-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <dt className="text-muted">{t.position.quantity}</dt>
          <dd className="font-semibold text-fg">{formatDecimal(summary.quantity)}</dd>
        </div>
        <div>
          <dt className="text-muted">{t.position.price}</dt>
          <dd className="font-semibold text-fg">
            {summary.price ? (
              <>
                {formatDecimal(summary.price.price)} {asset.currency}
                <span className="block text-xs font-normal text-muted">
                  {t.position.priceDate(formatDateIt(summary.price.date))}
                </span>
              </>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted">{t.position.value}</dt>
          <dd className="font-semibold text-fg">
            {summary.valueMinor === null ? '—' : formatMoney(summary.valueMinor)}
          </dd>
        </div>
        <div>
          <dt className="text-muted">{t.position.paid}</dt>
          <dd className="font-semibold text-fg">{formatMoney(summary.investedMinor)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted">{t.position.periodGain}</dt>
          <dd className={`font-semibold ${periodTone}`}>
            {performance.gainMinor === null ? (
              <span className="font-normal text-muted">{t.position.periodMissing}</span>
            ) : (
              <>
                {signedMoney(performance.gainMinor)}
                {performance.roiTenthsPercent !== null &&
                  ` (${formatTenthsPercent(performance.roiTenthsPercent)})`}
              </>
            )}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted">{t.position.gain}</dt>
          <dd className={`font-semibold ${gainTone}`}>
            {summary.gainMinor === null ? '—' : signedMoney(summary.gainMinor)}
            {summary.roiTenthsPercent !== null &&
              ` (${formatTenthsPercent(summary.roiTenthsPercent)})`}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => onPanel({ kind: 'trade', assetId: asset.id, type: 'buy' })}
        >
          {t.actions.buy}
        </button>
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => onPanel({ kind: 'trade', assetId: asset.id, type: 'sell' })}
        >
          {t.actions.sell}
        </button>
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => onPanel({ kind: 'price', assetId: asset.id })}
        >
          {t.actions.updatePrice}
        </button>
        <button type="button" className={dangerButtonClass} onClick={() => void removeAsset()}>
          {t.actions.deleteAsset}
        </button>
      </div>

      {operations.length === 0 && allOperations.length > 0 && (
        <p className="mt-3 text-sm text-muted">{t.operations.noneInPeriod}</p>
      )}
      {operations.length > 0 && (
        <details className="mt-3">
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-fg">
            {t.operations.title} ({operations.length})
          </summary>
          <ul>
            {operations.map((operation) => (
              <li
                key={operation.id}
                className="flex items-center justify-between gap-2 border-t border-line-soft py-2 text-sm"
              >
                <span className="min-w-0 text-fg">
                  <span className="block text-xs text-muted">{formatDateIt(operation.date)}</span>
                  {t.operations.row(
                    operation.type === 'buy' ? t.operations.buy : t.operations.sell,
                    formatDecimal(operation.quantity),
                    `${formatDecimal(operation.unit_price)} ${operation.currency}`,
                  )}
                </span>
                <button
                  type="button"
                  className={dangerButtonClass}
                  onClick={() => void removeOperation(operation.id)}
                >
                  {strings.common.delete}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

function InvestmentsView({
  data,
  panel,
  onPanel,
}: {
  data: Dataset;
  panel: Panel;
  onPanel: (panel: Panel) => void;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const rates = useLatestRates(data.accounts, data.assets);
  const { range } = useFilters();
  const today = todayIso();
  // Il periodo finisce oggi, salvo una data finale personalizzata nel passato.
  const asOf = range.to < today ? range.to : today;
  const period = useMemo<OperationsRange>(
    () => ({ from: range.from, to: asOf }),
    [range.from, asOf],
  );

  const portfolio = useMemo(
    () => ({
      operations: data.investmentTransactions,
      prices: data.priceHistory,
    }),
    [data.investmentTransactions, data.priceHistory],
  );
  const summaries = useMemo(
    () =>
      data.assets
        .map((asset) => positionSummary(asset, portfolio, asOf, rates.rates))
        // I più grandi per primi; le posizioni senza valore in fondo.
        .sort((a, b) => (b.valueMinor ?? -1) - (a.valueMinor ?? -1)),
    [data.assets, portfolio, asOf, rates.rates],
  );
  const performances = useMemo(
    () =>
      new Map(data.assets.map((a) => [a.id, periodPerformance(a, portfolio, period, rates.rates)])),
    [data.assets, portfolio, period, rates.rates],
  );
  const totals = useMemo(() => portfolioSummary(summaries), [summaries]);
  const inPeriod = useMemo(() => portfolioPeriod([...performances.values()]), [performances]);
  const missing = [
    ...new Set(summaries.filter((s) => s.status === 'no_rate').map((s) => s.asset.currency)),
  ];

  const assetOf = (id: string): Asset | undefined => data.assets.find((a) => a.id === id);
  const close = () => onPanel(null);

  const activeAsset = panel && panel.kind !== 'holding' ? assetOf(panel.assetId) : undefined;
  const periodTone = inPeriod.gainMinor >= 0 ? 'income' : 'expense';
  const sinceTone = totals.gainMinor >= 0 ? 'text-income' : 'text-expense';

  return (
    <>
      {/* Aggiungere un asset o un'operazione apre una soprapagina, non un modulo nella pagina */}
      {panel?.kind === 'holding' && (
        <Modal title={t.addAsset} onClose={close}>
          <HoldingForm data={data} onDone={close} />
        </Modal>
      )}
      {panel?.kind === 'trade' && activeAsset && (
        <Modal
          title={`${panel.type === 'buy' ? t.actions.buy : t.actions.sell}: ${activeAsset.name}`}
          onClose={close}
        >
          <TradeForm
            key={`${panel.assetId}-${panel.type}`}
            data={data}
            asset={activeAsset}
            type={panel.type}
            onDone={close}
          />
        </Modal>
      )}
      {panel?.kind === 'price' && activeAsset && (
        <Modal title={`${t.actions.updatePrice}: ${activeAsset.name}`} onClose={close}>
          <PriceForm key={panel.assetId} data={data} asset={activeAsset} onDone={close} />
        </Modal>
      )}

      <FilterMenu />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          icon="netWorth"
          label={t.summary.periodValue}
          value={formatMoney(inPeriod.endMinor)}
        />
        <KpiTile
          icon="savings"
          label={t.summary.periodNet}
          value={signedMoney(inPeriod.buysMinor - inPeriod.sellsMinor)}
        />
        <KpiTile
          icon="income"
          label={t.summary.periodGain}
          value={signedMoney(inPeriod.gainMinor)}
          tone={periodTone}
        />
        <KpiTile
          icon="income"
          label={t.summary.periodRoi}
          value={
            inPeriod.roiTenthsPercent === null
              ? '—'
              : formatTenthsPercent(inPeriod.roiTenthsPercent)
          }
          tone={periodTone}
        />
      </div>
      <p className="mb-1 text-xs text-muted">
        {t.summary.activity(formatMoney(inPeriod.buysMinor), formatMoney(inPeriod.sellsMinor))}
        {asOf < today && ` ${t.summary.asOf(formatDateIt(asOf))}`}
      </p>
      <p className="mb-1 text-xs text-muted">
        {t.summary.sinceStart(formatMoney(totals.investedMinor))}{' '}
        <span className={`font-semibold ${sinceTone}`}>
          {signedMoney(totals.gainMinor)}
          {totals.roiTenthsPercent !== null && ` (${formatTenthsPercent(totals.roiTenthsPercent)})`}
        </span>
      </p>
      {inPeriod.excluded > 0 && (
        <p role="alert" className={`${alertClass} my-2`}>
          {t.summary.excluded(inPeriod.excluded)}
        </p>
      )}
      <p className="mb-2 text-xs text-muted">{t.summary.note}</p>
      <RatesNotice rates={rates} missing={missing} />

      {notice && (
        <p role="alert" className={`${alertClass} my-3`}>
          {notice}
        </p>
      )}

      <div className="mt-4">
        {summaries.length === 0 ? (
          <Card title={t.title}>
            <EmptyState message={t.empty} />
          </Card>
        ) : (
          summaries.map((summary) => {
            const performance = performances.get(summary.asset.id);
            if (!performance) return null;
            return (
              <AssetCard
                key={summary.asset.id}
                summary={summary}
                performance={performance}
                data={data}
                range={range}
                onPanel={(next) => {
                  setNotice(null);
                  onPanel(next);
                }}
                onNotice={setNotice}
              />
            );
          })
        )}
      </div>
    </>
  );
}

export function InvestmentsPage() {
  const { state } = useData();
  const [panel, setPanel] = useState<Panel>(null);
  return (
    <>
      <PageHeader
        icon="investments"
        title={t.title}
        actions={
          <AddButton
            label={t.addAsset}
            disabled={state.status !== 'ready'}
            onClick={() => setPanel({ kind: 'holding' })}
          />
        }
      />
      <DataGate title={t.title}>
        {(data) => <InvestmentsView data={data} panel={panel} onPanel={setPanel} />}
      </DataGate>
    </>
  );
}
