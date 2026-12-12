import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useData } from '../../app/DataProvider';
import { restore, softDelete, type Dataset } from '../../data/repository';
import type { Transaction } from '../../data/schema';
import { formatDateIt, todayIso } from '../../domain/dates';
import { oneSidedGroups } from '../../domain/movements';
import {
  UNCATEGORIZED,
  filterTransactions,
  groupByDay,
  searchTransactions,
  sortNewestFirst,
  totalsMinor,
  type TransactionFilter,
} from '../../domain/ledger';
import { formatMoney } from '../../domain/money';
import { AddButton } from '../../ui/AddButton';
import { Card, EmptyState } from '../../ui/Card';
import { useConfirm } from '../../ui/Confirm';
import { Modal } from '../../ui/Modal';
import { useToast } from '../../ui/Toast';
import { PageHeader } from '../../ui/PageHeader';
import { userMessage } from '../../ui/errors';
import { signedMoney } from '../../ui/format';
import { ActionIcon } from '../../ui/icons';
import { MerchantAvatar } from '../../ui/Avatar';
import {
  alertClass,
  buttonClass,
  dangerButtonClass,
  iconButtonClass,
  secondaryButtonClass,
} from '../../ui/styles';
import { strings } from '../../ui/strings';
import { categoryColorOf, categoryPath } from '../categories/labels';
import { DataGate } from '../DataGate';
import { FilterMenu } from '../filters/FilterMenu';
import { useFilters } from '../filters/FiltersProvider';
import { readCategoryLinkState } from '../dashboard/categoryRows';
import { BulkCategorize } from './BulkCategorize';
import { BulkCategoryModal } from './BulkCategoryModal';
import { dayHeading } from './dayLabel';
import { SearchField } from './SearchField';
import { TransferPairs } from './TransferPairs';
import { MovementForm } from './MovementForm';

const PAGE_SIZE = 100;

function Summary({ transactions }: { transactions: readonly Transaction[] }) {
  const totals = totalsMinor(transactions);
  const stat = 'flex-1 rounded-lg border border-line bg-surface-2 p-2 text-center';
  return (
    <section aria-label={strings.transactions.summary.net} className="mb-4">
      <dl className="flex gap-2">
        <div className={stat}>
          <dt className="text-xs text-muted">{strings.transactions.summary.income}</dt>
          <dd className="font-semibold text-income">{formatMoney(totals.incomeMinor)}</dd>
        </div>
        <div className={stat}>
          <dt className="text-xs text-muted">{strings.transactions.summary.expense}</dt>
          <dd className="font-semibold text-expense">{formatMoney(totals.expenseMinor)}</dd>
        </div>
        <div className={stat}>
          <dt className="text-xs text-muted">{strings.transactions.summary.net}</dt>
          <dd className="font-semibold">{signedMoney(totals.netMinor)}</dd>
        </div>
      </dl>
      <p className="mt-1 text-xs text-muted">{strings.transactions.summary.note}</p>
    </section>
  );
}

function TransactionsView({
  data,
  adding,
  onAddingChange,
  searching,
}: {
  data: Dataset;
  /** Il "+" dell'intestazione apre il modulo del nuovo movimento. */
  adding: boolean;
  onAddingChange: (adding: boolean) => void;
  /** La lente dell'intestazione mostra o nasconde il campo di ricerca. */
  searching: boolean;
}) {
  const { save } = useData();
  const confirm = useConfirm();
  const { notify } = useToast();
  const { range, accountIds, period, setPeriod, setAccountIds } = useFilters();
  const location = useLocation();
  const [categoryIds, setCategoryIdsState] = useState<readonly string[]>([]);
  // Arrivando da un grafico della dashboard: solo spese o solo entrate, con il nome da mostrare.
  const [linked, setLinked] = useState<{ direction: 'expense' | 'income'; label: string } | null>(
    null,
  );
  // Cambiando a mano le categorie, il filtro che arriva dalla dashboard non vale più.
  const setCategoryIds = (ids: readonly string[]) => {
    setLinked(null);
    setCategoryIdsState(ids);
  };
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [bulkCategory, setBulkCategory] = useState(false);
  // "Oggi" si calcola una volta per apertura della pagina.
  const today = useMemo(() => todayIso(), []);

  const accountNames = useMemo(
    () => new Map(data.accounts.map((a) => [a.id, a.name] as const)),
    [data.accounts],
  );

  // Per ogni giroconto "A → B": il lato negativo è il conto di partenza, quello positivo di arrivo.
  const transferLabels = useMemo(() => {
    const labels = new Map<string, string>();
    for (const tx of data.transactions) {
      if (tx.transfer_group_id === null || labels.has(tx.transfer_group_id)) continue;
      const sides = data.transactions.filter((t) => t.transfer_group_id === tx.transfer_group_id);
      // Un solo lato (come all'import): non c'è un conto di arrivo o di partenza da mostrare.
      if (sides.length === 1) {
        labels.set(tx.transfer_group_id, strings.transactions.transferOneSided);
        continue;
      }
      const from = sides.find((t) => t.amount_minor < 0);
      const to = sides.find((t) => t.amount_minor > 0);
      labels.set(
        tx.transfer_group_id,
        strings.transactions.transferLabel(
          accountNames.get(from?.account_id ?? '') ?? '?',
          accountNames.get(to?.account_id ?? '') ?? '?',
        ),
      );
    }
    return labels;
  }, [data.transactions, accountNames]);

  // I giroconti a un lato (import o "Giroconto tra i miei conti") si possono modificare.
  const oneSided = useMemo(() => oneSidedGroups(data.transactions), [data.transactions]);

  // Periodo e conti sono condivisi con la dashboard; le categorie valgono solo qui.
  // Con "Max" non c'è nemmeno il limite finale: si vedono anche i movimenti con data futura.
  const filter = useMemo<TransactionFilter>(
    () => ({
      ...(range.from === null ? {} : { from: range.from }),
      ...(period.preset === 'MAX' ? {} : { to: range.to }),
      accountIds,
      categoryIds,
      ...(linked ? { direction: linked.direction } : {}),
    }),
    [range.from, range.to, period.preset, accountIds, categoryIds, linked],
  );

  const categoryNames = useMemo(
    () => new Map(data.categories.map((cat) => [cat.id, cat.name] as const)),
    [data.categories],
  );

  const filtered = useMemo(() => {
    const byFilter = sortNewestFirst(filterTransactions(data.transactions, filter));
    return searchTransactions(byFilter, deferredQuery, {
      accountName: (id) => accountNames.get(id) ?? '',
      categoryName: (id) => (id === null ? '' : (categoryNames.get(id) ?? '')),
    });
  }, [data.transactions, filter, deferredQuery, accountNames, categoryNames]);

  // Dalla campanella: si vedono tutti i movimenti senza categoria, in ogni periodo e conto.
  useEffect(() => {
    const state: unknown = location.state;
    if (typeof state === 'object' && state !== null && 'showUncategorized' in state) {
      setLinked(null);
      setCategoryIdsState([UNCATEGORIZED]);
      setPeriod({ preset: 'MAX', from: '', to: '' });
      setAccountIds([]);
    }
    // Da una riga di un grafico per categoria: periodo e conti restano quelli scelti.
    const link = readCategoryLinkState(state);
    if (link) {
      setCategoryIdsState(link.ids);
      setLinked({ direction: link.direction, label: link.label });
      // Un mese della classifica: il periodo diventa quel mese.
      if (link.period) setPeriod({ preset: 'custom', ...link.period });
    }
  }, [location.key, location.state, setPeriod, setAccountIds]);

  // Chiudendo la ricerca si torna a vedere tutto.
  useEffect(() => {
    if (!searching) setQuery('');
  }, [searching]);

  // Cambiando filtro si riparte dalla prima pagina dell'elenco.
  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [filter, deferredQuery]);

  const remove = async (tx: Transaction) => {
    setNotice(null);
    const group = tx.transfer_group_id;
    // Un giroconto ha due lati: si eliminano sempre insieme, anche se uno è fuori dai filtri.
    const targets = group ? data.transactions.filter((t) => t.transfer_group_id === group) : [tx];
    const f = strings.feedback.movement;
    const ok = await confirm({
      title: group ? f.transferTitle : f.deleteTitle,
      message: group
        ? targets.length > 1
          ? f.transferTwoSides
          : f.transferOneSide
        : f.deleteMessage(
            tx.description,
            signedMoney(tx.amount_minor, tx.currency),
            formatDateIt(tx.date),
          ),
      confirmLabel: strings.common.delete,
      danger: true,
    });
    if (!ok) return;
    try {
      await save({ transactions: { update: targets.map((t) => softDelete(t)) } });
    } catch (error) {
      setNotice(userMessage(error));
      return;
    }
    notify(group ? f.transferDeleted : f.deleted, {
      action: {
        label: strings.feedback.undo,
        run: async () => {
          try {
            await save({ transactions: { update: targets.map((t) => restore(t)) } });
            notify(strings.feedback.undoDone);
          } catch (error) {
            setNotice(userMessage(error));
          }
        },
      },
    });
  };

  const shown = filtered.slice(0, visible);
  const days = useMemo(() => groupByDay(shown), [shown]);

  // Conta solo i selezionati ancora in elenco: cambiando filtro o ricerca la selezione non resta "nascosta".
  const selectedTxs = useMemo(
    () => filtered.filter((tx) => selected.has(tx.id)),
    [filtered, selected],
  );
  const categorizable = selectedTxs.filter((tx) => tx.transfer_group_id === null);

  const toggleSelected = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const stopSelecting = () => {
    setSelecting(false);
    setSelected(new Set());
  };

  const removeSelected = async () => {
    setNotice(null);
    // Un giroconto ha due lati: si eliminano sempre insieme.
    const groups = new Set(
      selectedTxs.flatMap((tx) => (tx.transfer_group_id ? [tx.transfer_group_id] : [])),
    );
    const ids = new Set(selectedTxs.map((tx) => tx.id));
    const targets = data.transactions.filter(
      (tx) => ids.has(tx.id) || (tx.transfer_group_id !== null && groups.has(tx.transfer_group_id)),
    );
    const f = strings.transactions.select;
    const ok = await confirm({
      title: f.deleteTitle(selectedTxs.length),
      message: f.deleteMessage,
      confirmLabel: strings.common.delete,
      danger: true,
    });
    if (!ok) return;
    try {
      await save({ transactions: { update: targets.map((t) => softDelete(t)) } });
    } catch (error) {
      setNotice(userMessage(error));
      return;
    }
    stopSelecting();
    notify(f.deleted(selectedTxs.length), {
      action: {
        label: strings.feedback.undo,
        run: async () => {
          try {
            await save({ transactions: { update: targets.map((t) => restore(t)) } });
            notify(strings.feedback.undoDone);
          } catch (error) {
            setNotice(userMessage(error));
          }
        },
      },
    });
  };

  return (
    <>
      {/* Nuovo movimento e modifica si aprono in una soprapagina, non dentro l'elenco */}
      {adding && (
        <Modal title={strings.transactions.formAdd} onClose={() => onAddingChange(false)}>
          <MovementForm data={data} editing={null} onDone={() => onAddingChange(false)} />
        </Modal>
      )}
      {editing !== null && (
        <Modal title={strings.transactions.formEdit} onClose={() => setEditing(null)}>
          <MovementForm
            key={editing.id}
            data={data}
            editing={editing}
            onDone={() => setEditing(null)}
          />
        </Modal>
      )}

      {bulkCategory && (
        <BulkCategoryModal
          targets={categorizable}
          skipped={selectedTxs.length - categorizable.length}
          categories={data.categories}
          onClose={() => setBulkCategory(false)}
          onDone={() => {
            setBulkCategory(false);
            stopSelecting();
          }}
        />
      )}

      <TransferPairs data={data} />
      <BulkCategorize data={data} />

      {notice && (
        <p role="alert" className={`${alertClass} mb-4`}>
          {notice}
        </p>
      )}

      <FilterMenu
        accounts={data.accounts}
        categoryFilter={{
          categories: data.categories,
          selected: categoryIds,
          onChange: setCategoryIds,
        }}
      />
      {linked && (
        <p className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 py-1 pl-4 pr-1 text-sm">
          <span className="min-w-0 truncate font-medium">
            {linked.direction === 'expense'
              ? strings.transactions.categoryLink.expense(linked.label)
              : strings.transactions.categoryLink.income(linked.label)}
          </span>
          <button
            type="button"
            aria-label={strings.transactions.categoryLink.remove}
            title={strings.transactions.categoryLink.remove}
            onClick={() => setCategoryIds([])}
            className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-fg"
          >
            <ActionIcon name="close" />
          </button>
        </p>
      )}
      {searching && <SearchField value={query} onChange={setQuery} />}
      <Summary transactions={filtered} />

      <Card
        title={strings.transactions.title}
        action={
          data.transactions.length > 0 && (
            <button
              type="button"
              className={secondaryButtonClass}
              aria-pressed={selecting}
              onClick={() => (selecting ? stopSelecting() : setSelecting(true))}
            >
              <ActionIcon name="select" />
              {selecting ? strings.transactions.select.done : strings.transactions.select.start}
            </button>
          )
        }
      >
        {data.transactions.length === 0 ? (
          <EmptyState message={strings.pages.transactions.empty}>
            <button type="button" className={buttonClass} onClick={() => onAddingChange(true)}>
              {strings.transactions.emptyActions.add}
            </button>
            <Link to="/importa" className={`${secondaryButtonClass} no-underline`}>
              {strings.transactions.emptyActions.importFile}
            </Link>
          </EmptyState>
        ) : filtered.length === 0 ? (
          query.trim() !== '' ? (
            <EmptyState message={strings.transactions.search.noResults(query.trim())}>
              <button type="button" className={secondaryButtonClass} onClick={() => setQuery('')}>
                {strings.transactions.search.clear}
              </button>
            </EmptyState>
          ) : (
            <EmptyState message={strings.transactions.empty} />
          )
        ) : (
          days.map((day) => (
            <section
              key={day.date}
              aria-label={dayHeading(day.date, today, strings.transactions.day)}
            >
              <header className="sticky top-0 z-10 -mx-1 flex items-baseline justify-between gap-3 px-1 pb-1 pt-3 glass-sticky">
                <h3 className="text-sm font-semibold text-fg">
                  {dayHeading(day.date, today, strings.transactions.day)}
                </h3>
                <span
                  className={`text-xs font-medium ${day.netMinor < 0 ? 'text-expense' : day.netMinor > 0 ? 'text-income' : 'text-muted'}`}
                >
                  {signedMoney(day.netMinor)}
                </span>
              </header>
              <ul>
                {day.items.map((tx) => {
                  const isTransfer = tx.transfer_group_id !== null;
                  const canEdit = !isTransfer || oneSided.has(tx.transfer_group_id ?? '');
                  const category = data.categories.find((cat) => cat.id === tx.category_id);
                  const detail = isTransfer
                    ? (transferLabels.get(tx.transfer_group_id ?? '') ?? '')
                    : category
                      ? categoryPath(category, data.categories)
                      : strings.transactions.toCategorize;
                  const name = tx.description || detail;
                  const body = (
                    <>
                      {/* Anche i giroconti mostrano il logo se nominano una banca (es. Trade Republic) */}
                      <MerchantAvatar
                        label={name}
                        color={categoryColorOf(tx.category_id, data.categories, isTransfer)}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{name}</p>
                        <p className="truncate text-xs text-muted">
                          {accountNames.get(tx.account_id) ?? '?'} · {detail}
                        </p>
                        {!canEdit && !selecting && (
                          <p className="text-xs text-muted">
                            {strings.transactions.transferEditHint}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <p
                          className={`font-semibold ${tx.amount_minor < 0 ? 'text-expense' : 'text-income'}`}
                        >
                          {signedMoney(tx.amount_minor, tx.currency)}
                        </p>
                        {tx.currency !== 'EUR' && (
                          <p className="text-xs text-muted">
                            {strings.transactions.inEuro(signedMoney(tx.amount_base_minor))}
                          </p>
                        )}
                      </div>
                    </>
                  );
                  if (selecting) {
                    return (
                      <li key={tx.id} className="border-b border-line-soft last:border-b-0">
                        <label className="grid min-h-14 cursor-pointer grid-cols-[auto_auto_1fr_auto] items-center gap-x-3 py-3">
                          <input
                            type="checkbox"
                            checked={selected.has(tx.id)}
                            onChange={() => toggleSelected(tx.id)}
                            aria-label={strings.transactions.select.row(name)}
                            className="size-5 accent-[var(--color-accent)]"
                          />
                          {body}
                        </label>
                      </li>
                    );
                  }
                  return (
                    <li
                      key={tx.id}
                      className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 border-b border-line-soft py-3 last:border-b-0 sm:grid-cols-[auto_1fr_auto_auto]"
                    >
                      {body}
                      <div className="col-span-3 flex justify-end sm:col-span-1">
                        {canEdit && (
                          <button
                            type="button"
                            className={iconButtonClass()}
                            aria-label={`${strings.common.edit}: ${name}`}
                            title={strings.common.edit}
                            onClick={() => setEditing(tx)}
                          >
                            <ActionIcon name="edit" />
                          </button>
                        )}
                        <button
                          type="button"
                          className={iconButtonClass(true)}
                          aria-label={`${strings.common.delete}: ${name}`}
                          title={strings.common.delete}
                          onClick={() => void remove(tx)}
                        >
                          <ActionIcon name="trash" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
        {filtered.length > visible && (
          <button
            type="button"
            className={`${secondaryButtonClass} mt-3`}
            onClick={() => setVisible((v) => v + PAGE_SIZE)}
          >
            {strings.transactions.showMore} ({filtered.length - visible})
          </button>
        )}
      </Card>

      {/* Barra delle azioni sulla selezione: resta in basso mentre si scorre l'elenco */}
      {selecting && (
        <div
          role="toolbar"
          aria-label={strings.transactions.select.start}
          className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 mt-3 rounded-2xl border border-control bg-surface-2 p-3 shadow-2xl shadow-black/50 md:bottom-4"
        >
          <p role="status" className="mb-2 text-sm font-semibold">
            {strings.transactions.select.count(selectedTxs.length)}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={buttonClass}
              disabled={selectedTxs.length === 0}
              onClick={() => setBulkCategory(true)}
            >
              {strings.transactions.select.changeCategory}
            </button>
            <button
              type="button"
              className={dangerButtonClass}
              disabled={selectedTxs.length === 0}
              onClick={() => void removeSelected()}
            >
              {strings.transactions.select.remove}
            </button>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() =>
                selectedTxs.length === filtered.length
                  ? setSelected(new Set())
                  : setSelected(new Set(filtered.map((tx) => tx.id)))
              }
            >
              {selectedTxs.length === filtered.length
                ? strings.transactions.select.none
                : strings.transactions.select.all(filtered.length)}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function TransactionsPage() {
  const { state } = useData();
  const [adding, setAdding] = useState(false);
  const [searching, setSearching] = useState(false);
  return (
    <>
      <PageHeader
        icon="transactions"
        title={strings.transactions.title}
        actions={
          <>
            <AddButton
              label={strings.transactions.add}
              disabled={state.status !== 'ready'}
              onClick={() => setAdding(true)}
            />
            <button
              type="button"
              aria-label={strings.transactions.search.label}
              title={strings.transactions.search.label}
              aria-pressed={searching}
              disabled={state.status !== 'ready'}
              onClick={() => setSearching((open) => !open)}
              className={`grid size-11 shrink-0 place-items-center rounded-full border transition-colors disabled:opacity-50 ${
                searching
                  ? 'border-accent bg-accent/15 text-fg'
                  : 'border-control bg-surface-2 text-muted hover:text-fg'
              }`}
            >
              <ActionIcon name="search" />
            </button>
          </>
        }
      />
      <DataGate title={strings.transactions.title}>
        {(data) => (
          <TransactionsView
            data={data}
            adding={adding}
            onAddingChange={setAdding}
            searching={searching}
          />
        )}
      </DataGate>
    </>
  );
}
