import { useMemo, type ReactNode } from 'react';
import type { Dataset } from '../../data/repository';
import { todayIso } from '../../domain/dates';
import {
  LAYOUT_META_KEY,
  parseLayout,
  visibleWidgets,
  type WidgetId,
} from '../../domain/dashboardLayout';
import { PageHeader } from '../../ui/PageHeader';
import { strings } from '../../ui/strings';
import { DataGate } from '../DataGate';
import { FilterMenu } from '../filters/FilterMenu';
import { useFilters } from '../filters/FiltersProvider';
import { CustomizeDashboard } from './CustomizeDashboard';
import { BreakdownCard, FlowCard, KpiGrid, MonthCard, MoversCard, SavingsCard } from './FlowCards';
import { HeroCard, RecentCard, TrendCard, WealthDonutCard } from './HeroCards';
import { AccountsBalanceCard, InvestmentsOverviewCard, MerchantsCard } from './ListCards';
import { buildOverview } from './overviewModel';
import { useLatestRates } from './useLatestRates';

const t = strings.overview;

function DashboardView({ data }: { data: Dataset }) {
  const { range, accountIds } = useFilters();
  const rates = useLatestRates(data.accounts, data.assets);
  // "Oggi" si calcola una volta per apertura: il periodo e i confronti restano coerenti.
  const today = useMemo(() => todayIso(), []);

  const model = useMemo(
    () => buildOverview({ data, range, accountIds, rates: rates.rates, today }),
    [data, range, accountIds, rates.rates, today],
  );
  const layout = useMemo(() => parseLayout(data.meta[LAYOUT_META_KEY]), [data.meta]);

  // Larghezza di ogni riquadro su schermo grande (3 colonne); sul telefono sono tutti a tutta larghezza.
  const widgets: Record<WidgetId, { span: 'full' | 'wide' | 'normal'; node: ReactNode }> = {
    wealth: {
      span: 'wide',
      node: <HeroCard model={model} accounts={data.accounts} rates={rates} data={data} />,
    },
    wealthDonut: {
      span: 'normal',
      node: <WealthDonutCard model={model} accounts={data.accounts} />,
    },
    trend: {
      span: 'wide',
      node: <TrendCard model={model} hasAccounts={model.accounts.length > 0} />,
    },
    recent: { span: 'normal', node: <RecentCard model={model} /> },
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
        />
      ),
    },
    month: { span: 'normal', node: <MonthCard model={model} /> },
    flow: { span: 'wide', node: <FlowCard model={model} /> },
    savings: { span: 'wide', node: <SavingsCard model={model} /> },
    movers: { span: 'normal', node: <MoversCard model={model} /> },
    income: {
      span: 'normal',
      node: (
        <BreakdownCard
          title={t.income.title}
          rows={model.incomeRows}
          totalLabel={t.income.total}
          totalMinor={model.flow.incomeMinor}
          emptyMessage={t.income.empty}
        />
      ),
    },
    accounts: { span: 'normal', node: <AccountsBalanceCard model={model} /> },
    merchants: { span: 'normal', node: <MerchantsCard model={model} /> },
    investments: { span: 'normal', node: <InvestmentsOverviewCard model={model} data={data} /> },
  };
  const spanClass = { full: 'lg:col-span-3', wide: 'lg:col-span-2', normal: '' } as const;
  const shown = visibleWidgets(layout);

  return (
    <div className="space-y-4">
      {/* I movimenti senza categoria si segnalano con la campanella accanto al titolo */}
      <FilterMenu accounts={data.accounts} />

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

      {/* Sempre in fondo: da qui si scelgono i riquadri da vedere e il loro ordine */}
      <CustomizeDashboard layout={layout} />
    </div>
  );
}

export function DashboardPage() {
  return (
    <>
      <PageHeader icon="dashboard" showBell title={strings.dashboard.title} />
      <DataGate title={strings.dashboard.title}>{(data) => <DashboardView data={data} />}</DataGate>
    </>
  );
}
