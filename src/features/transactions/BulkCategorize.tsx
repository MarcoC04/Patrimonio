import { useMemo, useState } from 'react';
import { MerchantAvatar } from '../../ui/Avatar';
import { useData } from '../../app/DataProvider';
import type { Dataset } from '../../data/repository';
import { formatDateIt } from '../../domain/dates';
import {
  applyProposals,
  needsCategory,
  proposeCategories,
  type Proposal,
} from '../../domain/recategorize';
import { Modal } from '../../ui/Modal';
import { userMessage } from '../../ui/errors';
import { signedMoney } from '../../ui/format';
import { alertClass, buttonClass, secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';
import { palette } from '../../ui/theme';
import { categoryPath } from '../categories/labels';

const t = strings.transactions.bulk;

/**
 * Applica le regole di categorizzazione ai movimenti già salvati senza categoria. Prima mostra
 * cosa cambierebbe (raggruppato per categoria, con ogni riga escludibile), poi salva tutto in
 * una sola scrittura. Non tocca importi, date o descrizioni.
 */
export function BulkCategorize({ data }: { data: Dataset }) {
  const { save } = useData();
  const [open, setOpen] = useState(false);
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const proposals = useMemo(
    () => proposeCategories(data.transactions, data.categories, data.categorizationRules),
    [data.transactions, data.categories, data.categorizationRules],
  );
  const candidates = data.transactions.filter((tx) => needsCategory(tx, data.categories)).length;

  const groups = useMemo(() => {
    const byCategory = new Map<string, Proposal[]>();
    for (const proposal of proposals) {
      byCategory.set(proposal.category.id, [
        ...(byCategory.get(proposal.category.id) ?? []),
        proposal,
      ]);
    }
    return [...byCategory.values()]
      .map((items) => ({ category: items[0]!.category, items }))
      .sort((a, b) => b.items.length - a.items.length);
  }, [proposals]);

  const selected = proposals.filter((p) => !excluded.has(p.transaction.id));

  const toggle = (id: string, include: boolean) =>
    setExcluded((current) => {
      const next = new Set(current);
      if (include) next.delete(id);
      else next.add(id);
      return next;
    });

  const apply = async () => {
    if (selected.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      const applied = applyProposals(selected);
      await save({
        transactions: { update: applied.transactions },
        categorizationRules: { update: applied.rules },
      });
      setDone(t.done(selected.length));
      setOpen(false);
      setExcluded(new Set());
    } catch (e) {
      setError(userMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!open && proposals.length === 0) {
    return done ? (
      <p
        role="status"
        className="mb-4 rounded-xl border border-income bg-surface-2 p-3 text-sm font-semibold text-income"
      >
        {done}
      </p>
    ) : null;
  }

  if (!open) {
    return (
      <section aria-label={t.title} className="mb-4 rounded-lg border border-line p-3">
        {done && (
          <p role="status" className="mb-2 text-sm font-semibold text-income">
            {done}
          </p>
        )}
        <p className="mb-3 text-sm">{t.found(proposals.length, candidates)}</p>
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            setDone(null);
            setOpen(true);
          }}
        >
          {t.title}
        </button>
      </section>
    );
  }

  return (
    <Modal
      title={t.title}
      onClose={() => {
        setOpen(false);
        setExcluded(new Set());
        setError(null);
      }}
    >
      <section aria-label={t.title} className="mb-4 rounded-lg border border-line p-3">
        <h3 className="mb-1 font-semibold">{t.title}</h3>
        <p className="mb-3 text-sm text-muted">{t.hint}</p>

        {error && (
          <p role="alert" className={`${alertClass} mb-3`}>
            {error}
          </p>
        )}

        <div className="mb-3 space-y-2">
          {groups.map(({ category, items }) => {
            const count = items.filter((p) => !excluded.has(p.transaction.id)).length;
            return (
              <details key={category.id} className="rounded-lg border border-line-soft">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-3 text-sm font-medium">
                  <span className="truncate">{categoryPath(category, data.categories)}</span>
                  <span className="shrink-0 text-muted">{t.groupCount(count, items.length)}</span>
                </summary>
                <ul className="px-3 pb-2">
                  {items.map(({ transaction }) => (
                    <li key={transaction.id} className="border-t border-line-soft">
                      <label className="flex min-h-11 items-center gap-3 py-1">
                        <input
                          type="checkbox"
                          checked={!excluded.has(transaction.id)}
                          onChange={(e) => toggle(transaction.id, e.target.checked)}
                          className="size-5 shrink-0 accent-[var(--color-accent)]"
                        />
                        <MerchantAvatar label={transaction.description} color={palette.muted} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm">{transaction.description}</span>
                          <span className="block text-xs text-muted">
                            {formatDateIt(transaction.date)}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 text-sm font-semibold ${
                            transaction.amount_minor < 0 ? 'text-expense' : 'text-income'
                          }`}
                        >
                          {signedMoney(transaction.amount_minor, transaction.currency)}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass}
            disabled={busy || selected.length === 0}
            onClick={() => void apply()}
          >
            {busy ? strings.common.saving : t.apply(selected.length)}
          </button>
          <button
            type="button"
            className={secondaryButtonClass}
            disabled={busy}
            onClick={() => {
              setOpen(false);
              setExcluded(new Set());
              setError(null);
            }}
          >
            {strings.common.cancel}
          </button>
        </div>
      </section>
    </Modal>
  );
}
