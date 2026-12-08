import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { useData } from '../../app/DataProvider';
import { restore, softDelete, type Dataset } from '../../data/repository';
import type { Transaction } from '../../data/schema';
import { formatDateIt } from '../../domain/dates';
import { oneSidedGroups } from '../../domain/movements';
import {
  UNCATEGORIZED,
  filterTransactions,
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
import { Avatar } from '../../ui/Avatar';
import { alertClass, iconButtonClass, secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';
import { categoryColorOf, categoryPath } from '../categories/labels';
import { DataGate } from '../DataGate';
import { FilterMenu } from '../filters/FilterMenu';
import { useFilters } from '../filters/FiltersProvider';
import { BulkCategorize } from './BulkCategorize';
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
}: {
  data: Dataset;
  /** Il "+" dell'intestazione apre il modulo del nuovo movimento. */
  adding: boolean;
  onAddingChange: (adding: boolean) => void;
}) {
  const { save } = useData();
  const confirm = useConfirm();
  const { notify } = useToast();
  const { range, accountIds, period, setPeriod, setAccountIds } = useFilters();
  const location = useLocation();
  const [categoryIds, setCategoryIds] = useState<readonly string[]>([]);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [notice, setNotice] = useState<string | null>(null);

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
    }),
    [range.from, range.to, period.preset, accountIds, categoryIds],
  );

  const filtered = useMemo(
    () => sortNewestFirst(filterTransactions(data.transactions, filter)),
    [data.transactions, filter],
  );

  // Dalla campanella: si vedono tutti i movimenti senza categoria, in ogni periodo e conto.
  useEffect(() => {
    const state: unknown = location.state;
    if (typeof state === 'object' && state !== null && 'showUncategorized' in state) {
      setCategoryIds([UNCATEGORIZED]);
      setPeriod({ preset: 'MAX', from: '', to: '' });
      setAccountIds([]);
    }
  }, [location.key, location.state, setPeriod, setAccountIds]);

  // Cambiando filtro si riparte dalla prima pagina dell'elenco.
  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [filter]);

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
      <Summary transactions={filtered} />

      <Card title={strings.transactions.title}>
        {data.transactions.length === 0 ? (
          <EmptyState message={strings.pages.transactions.empty} />
        ) : filtered.length === 0 ? (
          <EmptyState message={strings.transactions.empty} />
        ) : (
          <ul>
            {shown.map((tx) => {
              const isTransfer = tx.transfer_group_id !== null;
              const canEdit = !isTransfer || oneSided.has(tx.transfer_group_id ?? '');
              const category = data.categories.find((c) => c.id === tx.category_id);
              const detail = isTransfer
                ? (transferLabels.get(tx.transfer_group_id ?? '') ?? '')
                : category
                  ? categoryPath(category, data.categories)
                  : strings.transactions.toCategorize;
              return (
                <li
                  key={tx.id}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 border-b border-line-soft py-3 last:border-b-0 sm:grid-cols-[auto_1fr_auto_auto]"
                >
                  <Avatar
                    label={tx.description || detail}
                    color={categoryColorOf(tx.category_id, data.categories, isTransfer)}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{tx.description || detail}</p>
                    <p className="truncate text-xs text-muted">
                      {formatDateIt(tx.date)} · {accountNames.get(tx.account_id) ?? '?'} · {detail}
                    </p>
                    {!canEdit && (
                      <p className="text-xs text-muted">{strings.transactions.transferEditHint}</p>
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
                  <div className="col-span-3 flex justify-end sm:col-span-1">
                    {canEdit && (
                      <button
                        type="button"
                        className={iconButtonClass()}
                        aria-label={`${strings.common.edit}: ${tx.description || detail}`}
                        title={strings.common.edit}
                        onClick={() => setEditing(tx)}
                      >
                        <ActionIcon name="edit" />
                      </button>
                    )}
                    <button
                      type="button"
                      className={iconButtonClass(true)}
                      aria-label={`${strings.common.delete}: ${tx.description || detail}`}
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
    </>
  );
}

export function TransactionsPage() {
  const { state } = useData();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHeader
        icon="transactions"
        showBell
        title={strings.transactions.title}
        actions={
          <AddButton
            label={strings.transactions.add}
            disabled={state.status !== 'ready'}
            onClick={() => setAdding(true)}
          />
        }
      />
      <DataGate title={strings.transactions.title}>
        {(data) => <TransactionsView data={data} adding={adding} onAddingChange={setAdding} />}
      </DataGate>
    </>
  );
}
