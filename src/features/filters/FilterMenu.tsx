import type { Account, Category } from '../../data/schema';
import { formatDateIt } from '../../domain/dates';
import { PERIOD_PRESETS, type PeriodFilter, type PeriodPreset } from '../../domain/period';
import { BrandBadge } from '../../ui/Avatar';
import { brandForAccount } from '../../ui/brands';
import { ActionIcon } from '../../ui/icons';
import { Popover } from '../../ui/Popover';
import { inputClass, secondaryButtonClass, segmentClass } from '../../ui/styles';
import { strings } from '../../ui/strings';
import { MovementFilters } from '../transactions/MovementFilters';
import { useFilters } from './FiltersProvider';

const t = strings.filters;

/** Periodo in parole, per il riepilogo accanto al pulsante. */
function periodLabel(period: PeriodFilter): string {
  if (period.preset !== 'custom') return t.presetNames[period.preset];
  if (period.from && period.to) return `${formatDateIt(period.from)} – ${formatDateIt(period.to)}`;
  if (period.from) return t.sinceDate(formatDateIt(period.from));
  if (period.to) return t.untilDate(formatDateIt(period.to));
  return t.presetNames.custom;
}

/**
 * Filtri condivisi (periodo e, se si passano i conti, anche i conti) dietro un pulsante circolare:
 * il pannello si apre sotto il pulsante. Accanto resta scritto in parole cosa è selezionato, così
 * lo stato dei filtri si legge anche a menu chiuso.
 */
export function FilterMenu({
  accounts,
  categoryFilter,
}: {
  accounts?: readonly Account[];
  /** Filtro per categoria (solo Movimenti): le scelte stanno nella pagina, non sono condivise. */
  categoryFilter?: {
    categories: readonly Category[];
    selected: readonly string[];
    onChange: (categoryIds: readonly string[]) => void;
  };
}) {
  const {
    period,
    accountIds,
    setPeriod,
    setAccountIds,
    reset,
    isFiltered: sharedFiltered,
  } = useFilters();
  const categoriesSelected = categoryFilter?.selected.length ?? 0;
  const isFiltered = sharedFiltered || categoriesSelected > 0;
  const visible = (accounts ?? []).filter((a) => !a.is_archived || accountIds.includes(a.id));
  const showAccounts = visible.length > 0;

  const toggleAccount = (id: string) =>
    setAccountIds(
      accountIds.includes(id) ? accountIds.filter((x) => x !== id) : [...accountIds, id],
    );

  const summary = [
    periodLabel(period),
    ...(showAccounts
      ? [accountIds.length === 0 ? t.allAccounts : t.accountsCount(accountIds.length)]
      : []),
    ...(categoriesSelected > 0
      ? [strings.transactions.filters.selectedCategories(categoriesSelected)]
      : []),
  ].join(' · ');

  return (
    <div className="mb-4 flex items-center justify-end gap-3">
      <p className="min-w-0 truncate text-sm text-muted" aria-live="polite">
        {summary}
      </p>
      <Popover
        buttonLabel={`${t.open}: ${summary}`}
        panelLabel={t.title}
        button={
          <>
            <ActionIcon name="filter" />
            {isFiltered && (
              <span
                aria-hidden="true"
                className="absolute right-0.5 top-0.5 size-2.5 rounded-full border border-surface-2 bg-accent"
              />
            )}
          </>
        }
      >
        {() => (
          <div className="space-y-4">
            <div>
              <h2 className="mb-2 text-sm font-semibold">{t.period}</h2>
              <div
                role="group"
                aria-label={t.period}
                className="flex flex-wrap gap-1 rounded-xl border border-line bg-surface-2 p-1"
              >
                {PERIOD_PRESETS.map((preset: PeriodPreset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={period.preset === preset}
                    className={segmentClass(period.preset === preset)}
                    onClick={() => setPeriod({ ...period, preset })}
                  >
                    {t.presets[preset]}
                  </button>
                ))}
              </div>

              {period.preset === 'custom' && (
                <div className="mt-3 grid grid-cols-2 gap-3 [&>*]:min-w-0">
                  <div>
                    <label htmlFor="filter-from" className="mb-1 block text-xs font-medium">
                      {t.from}
                    </label>
                    <input
                      id="filter-from"
                      type="date"
                      value={period.from}
                      max={period.to || undefined}
                      onChange={(e) => setPeriod({ ...period, from: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="filter-to" className="mb-1 block text-xs font-medium">
                      {t.to}
                    </label>
                    <input
                      id="filter-to"
                      type="date"
                      value={period.to}
                      min={period.from || undefined}
                      onChange={(e) => setPeriod({ ...period, to: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}
            </div>

            {showAccounts && (
              <div>
                <h2 className="mb-2 text-sm font-semibold">{t.accounts}</h2>
                <div role="group" aria-label={t.accounts} className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={accountIds.length === 0}
                    className={chip(accountIds.length === 0)}
                    onClick={() => setAccountIds([])}
                  >
                    {accountIds.length === 0 && <Check />}
                    {t.allAccounts}
                  </button>
                  {visible.map((account) => {
                    const active = accountIds.includes(account.id);
                    const brand = brandForAccount(account);
                    return (
                      <button
                        key={account.id}
                        type="button"
                        aria-pressed={active}
                        aria-label={account.name}
                        title={account.name}
                        className={chip(active)}
                        onClick={() => toggleAccount(account.id)}
                      >
                        {active && <Check />}
                        {/* Con un logo noto si mostra solo quello (il nome resta per i lettori di schermo) */}
                        {brand ? <BrandBadge brand={brand} size="sm" /> : account.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {categoryFilter && (
              <div>
                <h2 className="mb-2 text-sm font-semibold">
                  {strings.transactions.filters.categories}
                </h2>
                <MovementFilters
                  categoryIds={categoryFilter.selected}
                  categories={categoryFilter.categories}
                  onChange={categoryFilter.onChange}
                />
              </div>
            )}

            {isFiltered && (
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => {
                  reset();
                  categoryFilter?.onChange([]);
                }}
              >
                {t.reset}
              </button>
            )}
          </div>
        )}
      </Popover>
    </div>
  );
}

function Check() {
  return (
    <span aria-hidden="true" className="text-accent">
      ✓
    </span>
  );
}

/** Chip a scelta: selezionata = riempita e con la spunta (non solo il colore cambia). */
const chip = (active: boolean) =>
  `inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors ${
    active
      ? 'border-accent bg-accent/15 font-semibold text-fg'
      : 'border-control bg-surface-2 text-muted hover:text-fg'
  }`;
