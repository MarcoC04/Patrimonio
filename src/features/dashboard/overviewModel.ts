import type { Account, Category } from '../../data/schema';
import type { Dataset } from '../../data/repository';
import {
  balanceBaseAt,
  incomeByCategory,
  spendByCategory,
  type RateMap,
} from '../../domain/dashboard';
import { addDaysIso } from '../../domain/dates';
import { positionSummary, type Portfolio, type PositionSummary } from '../../domain/investments';
import {
  changeOf,
  earliestDate,
  flowSummary,
  monthComparison,
  monthlyFlowRange,
  monthlySavings,
  portfolioForAccounts,
  rankCategories,
  rankMonths,
  sampleDates,
  selectAccounts,
  topMerchants,
  uncategorizedCount,
  wealthByAccount,
  wealthDrivers,
  wealthSeries,
  type Change,
  type FlowSummary,
  type Merchant,
  type MonthComparison,
  type MonthFlow,
  type MonthSavings,
  type RankedCategory,
  type RankedMonth,
  type WealthDrivers,
  type WealthPoint,
  type WealthSlice,
} from '../../domain/overview';
import { previousRange, type DateRange } from '../../domain/period';
import {
  categoryChangeRows,
  categoryRows,
  type CategoryChangeRow,
  type CategoryRow,
} from './categoryRows';
import { compareDecimals } from '../../domain/decimal';

const MAX_CATEGORY_ROWS = 6;
const MAX_MERCHANTS = 5;
const MAX_RANKING = 10;

/** Per spese e per entrate: i mesi, le (sotto)categorie e le aziende dal più alto. */
export interface Ranking {
  months: Record<'expense' | 'income', RankedMonth[]>;
  categories: Record<'expense' | 'income', RankedCategory[]>;
  merchants: Record<'expense' | 'income', Merchant[]>;
}

export interface AccountBalance {
  account: Account;
  balanceMinor: number;
}

export interface OverviewModel {
  range: DateRange;
  previous: DateRange | null;
  /** Primo giorno effettivo del periodo (per "Max": il primo dato). */
  start: string;
  asOf: string;
  accounts: Account[];
  /** Patrimonio alla fine del periodo e variazione rispetto all'inizio. */
  wealth: { totalMinor: number; accountsMinor: number; investmentsMinor: number };
  wealthChange: Change;
  series: WealthPoint[];
  slices: WealthSlice[];
  /** Da dove viene la variazione del patrimonio: risparmio e resto. */
  drivers: WealthDrivers;
  ranking: Ranking;
  flow: FlowSummary;
  previousFlow: FlowSummary | null;
  months: MonthFlow[];
  savings: MonthSavings[];
  /** Categorie di spesa, ognuna con la spesa e la variazione rispetto al periodo precedente. */
  expenseRows: CategoryChangeRow[];
  incomeRows: CategoryRow[];
  merchants: Merchant[];
  incomeMerchants: Merchant[];
  uncategorized: number;
  monthCmp: MonthComparison;
  balances: AccountBalance[];
  positions: PositionSummary[];
  /** Valute senza cambio e asset senza prezzo: esclusi dai totali, da segnalare. */
  missing: string[];
  unpriced: string[];
}

export interface OverviewInput {
  data: Dataset;
  range: DateRange;
  accountIds: readonly string[];
  rates: RateMap;
  today: string;
}

/** Le categorie di spesa con il confronto; "Altre categorie" non ha un confronto proprio. */
function expenseRowsWithChanges(
  current: Parameters<typeof categoryChangeRows>[0],
  previous: Parameters<typeof categoryChangeRows>[1],
  names: Parameters<typeof categoryChangeRows>[2],
): CategoryChangeRow[] {
  const changes = new Map(
    categoryChangeRows(current, previous, names, MAX_CATEGORY_ROWS).map((r) => [r.key, r] as const),
  );
  return categoryRows(current, names, MAX_CATEGORY_ROWS).map(
    (row) => changes.get(row.key) ?? { ...row, previousMinor: null, change: null },
  );
}

/** Tutti i numeri della panoramica per il periodo e i conti scelti. Funzione pura. */
export function buildOverview({
  data,
  range,
  accountIds,
  rates,
  today,
}: OverviewInput): OverviewModel {
  const accounts = selectAccounts(data.accounts, accountIds);
  const fullPortfolio: Portfolio = {
    assets: data.assets,
    operations: data.investmentTransactions,
    prices: data.priceHistory,
  };
  const portfolio = portfolioForAccounts(fullPortfolio, accountIds);
  const txs = data.transactions;
  const asOf = range.to;
  const first = range.from ?? earliestDate(accounts, txs) ?? asOf;
  const start = first > asOf ? asOf : first;

  // Patrimonio: grafico, valore finale e variazione rispetto al giorno prima dell'inizio.
  const dates = sampleDates(start, asOf);
  const trend = wealthSeries(accounts, txs, portfolio, dates, rates);
  const before = wealthSeries(accounts, txs, portfolio, [addDaysIso(start, -1)], rates);
  const end = trend.points[trend.points.length - 1];
  const baseline = before.points[0]?.totalMinor ?? 0;
  const wealth = {
    totalMinor: end?.totalMinor ?? 0,
    accountsMinor: end?.accountsMinor ?? 0,
    investmentsMinor: end?.investmentsMinor ?? 0,
  };

  const split = wealthByAccount(accounts, txs, portfolio, asOf, rates);

  const previous = previousRange(range);
  const flow = flowSummary(txs, range, accountIds);
  const previousFlow = previous ? flowSummary(txs, previous, accountIds) : null;

  const scopedTxs =
    accountIds.length === 0 ? txs : txs.filter((t) => accountIds.includes(t.account_id));
  const catRange = { from: range.from ?? '0000-01-01', to: range.to };
  const names: readonly Pick<Category, 'id' | 'name' | 'parent_id'>[] = data.categories;

  const previousCatRange =
    previous && previous.from ? { from: previous.from, to: previous.to } : null;
  const expenseSpend = spendByCategory(scopedTxs, names, catRange);
  const months = monthlyFlowRange(txs, range, accountIds);

  // Saldi dei conti alla fine del periodo
  const balances: AccountBalance[] = [];
  const missing = new Set([...trend.missing, ...split.missing]);
  for (const account of accounts) {
    const value = balanceBaseAt(account, txs, asOf, rates);
    if (value === null) missing.add(account.currency);
    else if (!account.is_archived || value !== 0) balances.push({ account, balanceMinor: value });
  }
  balances.sort((a, b) => b.balanceMinor - a.balanceMinor);

  // Posizioni aperte alla fine del periodo
  const positions = portfolio.assets
    .map((asset) => positionSummary(asset, portfolio, asOf, rates))
    .filter((p) => compareDecimals(p.quantity, '0') > 0)
    .sort((a, b) => (b.valueMinor ?? 0) - (a.valueMinor ?? 0));

  return {
    range,
    previous,
    start,
    asOf,
    accounts,
    wealth,
    wealthChange: changeOf(wealth.totalMinor, baseline),
    series: trend.points,
    slices: split.slices,
    drivers: wealthDrivers(wealth.totalMinor - baseline, flow.savingsMinor),
    ranking: {
      months: { expense: rankMonths(months, 'expense'), income: rankMonths(months, 'income') },
      categories: {
        expense: rankCategories(txs, range, accountIds, 'expense', MAX_RANKING),
        income: rankCategories(txs, range, accountIds, 'income', MAX_RANKING),
      },
      merchants: {
        expense: topMerchants(txs, range, accountIds, MAX_RANKING),
        income: topMerchants(txs, range, accountIds, MAX_RANKING, 'income'),
      },
    },
    flow,
    previousFlow,
    months,
    savings: monthlySavings(months),
    expenseRows: expenseRowsWithChanges(
      expenseSpend,
      previousCatRange ? spendByCategory(scopedTxs, names, previousCatRange) : null,
      names,
    ),
    incomeRows: categoryRows(
      incomeByCategory(scopedTxs, names, catRange),
      names,
      MAX_CATEGORY_ROWS,
    ),
    merchants: topMerchants(txs, range, accountIds, MAX_MERCHANTS),
    incomeMerchants: topMerchants(txs, range, accountIds, MAX_MERCHANTS, 'income'),
    uncategorized: uncategorizedCount(txs, range, accountIds),
    monthCmp: monthComparison(txs, today, accountIds),
    balances,
    positions,
    missing: [...missing].sort(),
    unpriced: [...new Set([...trend.unpriced, ...split.unpriced])].sort(),
  };
}
