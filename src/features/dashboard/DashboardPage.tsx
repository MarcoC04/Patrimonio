import { useMemo, useState, type ReactNode } from 'react';
import type { Dataset } from '../../data/repository';
import { todayIso } from '../../domain/dates';
import {
  LAYOUT_META_KEY,
  parseLayout,
  visibleWidgets,
  widgetsForView,
  type WidgetId,
} from '../../domain/dashboardLayout';
import { useData } from '../../app/DataProvider';
import { ActionIcon } from '../../ui/icons';
import { PageHeader } from '../../ui/PageHeader';
import { strings } from '../../ui/strings';
import { DataGate } from '../DataGate';
import { FilterMenu } from '../filters/FilterMenu';
import { useFilters } from '../filters/FiltersProvider';
import { CustomizeDashboardModal } from './CustomizeDashboard';
import { ViewSwitch, useDashboardView } from './ViewSwitch';
import { BreakdownCard, KpiGrid, MonthCard, MonthlyCard } from './FlowCards';
import { DriversCard, HeroCard, TrendCard, WealthDonutCard } from './HeroCards';
import { AccountsBalanceCard, InvestmentsOverviewCard } from './ListCards';
import { RankingCard } from './RankingCard';
import { buildOverview } from './overviewModel';
import { useLatestRates } from './useLatestRates';

const t = strings.overview;

function DashboardView({
  data,
  customizing,
  onCustomizingChange,
}: {
  data: Dataset;
  customizing: boolean;
  onCustomizingChange: (open: boolean) => void;
}) {
  const { range, accountIds } = useFilters();
  const rates = useLatestRates(data.accounts, data.assets);
  // "Oggi" si calcola una volta per apertura: il periodo e i confronti restano coerenti.
  const today = useMemo(() => todayIso(), []);

  const model = useMemo(
    () => buildOverview({ data, range, accountIds, rates: rates.rates, today }),
    [data, range, accountIds, rates.rates, today],
  );
  const [view, setView] = useDashboardView();
  const layout = useMemo(() => parseLayout(data.meta[LAYOUT_META_KEY]), [data.meta]);

  // Larghezza di ogni riquadro su schermo grande (3 colonne); sul telefono sono tutti a tutta larghezza.
  const widgets: Record<WidgetId, { span: 'full' | 'wide' | 'normal'; node: ReactNode }> = {
    wealth: {
      span: 'wide',
      node: <HeroCard model={model} rates={rates} data={data} />,
    },
    wealthDonut: {
      span: 'normal',
      node: <WealthDonutCard model={model} accounts={data.accounts} />,
    },
    trend: {
      span: 'wide',
      node: <TrendCard model={model} hasAccounts={model.accounts.length > 0} />,
    },
    drivers: { span: 'normal', node: <DriversCard model={model} /> },
    kpis: { span: 'full', node: <KpiGrid model={model} /> },
    expenses: {
      span: 'wide',
      node: (
        <BreakdownCard
          title={t.expenses.title}
          rows={model.expenseRows}
          totalLabel={t.expenses.total}
          totalMinor={model.flow.expenseMinor}
          emptyMessage={t.expenses.empty}
          direction="expense"
          merchants={model.merchants}
        />
      ),
    },
    month: { span: 'normal', node: <MonthCard model={model} /> },
    flow: { span: 'wide', node: <MonthlyCard model={model} /> },
    ranking: {
      span: 'wide',
      node: (
        <RankingCard
          model={model}
          categories={data.categories}
          kind={view === 'income' ? 'income' : 'expense'} // visibile solo in Spese ed Entrate
        />
      ),
    },
    income: {
      span: 'normal',
      node: (
        <BreakdownCard
          title={t.income.title}
          rows={model.incomeRows}
          totalLabel={t.income.total}
          totalMinor={model.flow.incomeMinor}
          emptyMessage={t.income.empty}
          direction="income"
          merchants={model.incomeMerchants}
        />
      ),
    },
    accounts: { span: 'normal', node: <AccountsBalanceCard model={model} /> },
    investments: { span: 'normal', node: <InvestmentsOverviewCard model={model} data={data} /> },
  };
  const spanClass = { full: 'lg:col-span-3', wide: 'lg:col-span-2', normal: '' } as const;
  // La vista (generale, spese, entrate) filtra i riquadri senza toccare ordine e visibilità salvati.
  const shown = widgetsForView(visibleWidgets(layout), view);

  return (
    <div className="space-y-4">
      {/* I movimenti senza categoria si segnalano con la campanella accanto al titolo */}
      <FilterMenu accounts={data.accounts} />
      <ViewSwitch view={view} onChange={setView} />

      {shown.length === 0 && (
        <p className="card p-4 text-sm text-muted">{strings.dashboard.customize.allHidden}</p>
      )}
      <div className="grid grid-flow-dense grid-cols-1 gap-4 lg:grid-cols-3">
        {shown.map((id) => (
          <div key={id} className={`min-w-0 [&>section]:h-full ${spanClass[widgets[id].span]}`}>
            {widgets[id].node}
          </div>
        ))}
      </div>

      {customizing && (
        <CustomizeDashboardModal layout={layout} onClose={() => onCustomizingChange(false)} />
      )}
    </div>
  );
}

export function DashboardPage() {
  const { state } = useData();
  const [customizing, setCustomizing] = useState(false);
  return (
    <>
      <PageHeader
        icon="dashboard"
        showBell
        title={strings.dashboard.title}
        actions={
          <button
            type="button"
            aria-label={strings.dashboard.customize.open}
            title={strings.dashboard.customize.open}
            disabled={state.status !== 'ready'}
            onClick={() => setCustomizing(true)}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-control bg-surface-2 text-muted transition-colors hover:text-fg disabled:opacity-50"
          >
            <ActionIcon name="sliders" />
          </button>
        }
      />
      <DataGate title={strings.dashboard.title}>
        {(data) => (
          <DashboardView
            data={data}
            customizing={customizing}
            onCustomizingChange={setCustomizing}
          />
        )}
      </DataGate>
    </>
  );
}
