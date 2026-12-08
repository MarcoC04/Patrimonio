import { useMemo, useState } from 'react';
import { useData } from '../../app/DataProvider';
import type { Dataset } from '../../data/repository';
import { formatDateIt } from '../../domain/dates';
import { formatMoney } from '../../domain/money';
import { findTransferPairs, linkPairs, type TransferPair } from '../../domain/transferPairs';
import { Modal } from '../../ui/Modal';
import { userMessage } from '../../ui/errors';
import { alertClass, buttonClass, secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';

const t = strings.transactions.pairs;

/** Spiega perché la coppia è stata proposta: banche riconosciute, oppure solo importo e date. */
function reason(pair: TransferPair): string {
  if (pair.bankMatches > 0) return t.reasonBanks;
  return pair.confident ? t.reasonAmount : t.reasonCheck;
}

/**
 * Giroconti trovati tra i propri conti: un'uscita e un'entrata con lo stesso importo, a pochi
 * giorni. L'utente conferma le coppie (quelle sicure sono già selezionate) e i due lati diventano
 * un giroconto vero, in un solo salvataggio.
 */
export function TransferPairs({ data }: { data: Dataset }) {
  const { save } = useData();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const search = useMemo(
    () => findTransferPairs(data.transactions, data.accounts, data.categories),
    [data.transactions, data.accounts, data.categories],
  );
  const hasTransferCategory = data.categories.some((c) => c.kind === 'transfer');
  const accountName = (id: string) => data.accounts.find((a) => a.id === id)?.name ?? '?';

  const chosen = search.pairs.filter((p) => selected.has(p.out.id));

  const toggle = (id: string, include: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (include) next.add(id);
      else next.delete(id);
      return next;
    });

  const apply = async () => {
    if (chosen.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      await save({ transactions: { update: linkPairs(chosen, data.categories) } });
      setDone(t.done(chosen.length));
      setOpen(false);
    } catch (e) {
      setError(userMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!hasTransferCategory || (search.pairs.length === 0 && !open)) {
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
        <p className="mb-3 text-sm">{t.found(search.pairs.length)}</p>
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            setDone(null);
            // Le coppie sicure partono selezionate; quelle da controllare no.
            setSelected(new Set(search.pairs.filter((p) => p.confident).map((p) => p.out.id)));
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
        setError(null);
      }}
    >
      <section aria-label={t.title} className="mb-4 rounded-lg border border-line p-3">
        <h3 className="mb-1 font-semibold">{t.title}</h3>
        <p className="mb-3 text-sm text-muted">{t.hint}</p>
        {search.ambiguous > 0 && (
          <p className="mb-3 text-sm text-muted">{t.ambiguous(search.ambiguous)}</p>
        )}
        {error && (
          <p role="alert" className={`${alertClass} mb-3`}>
            {error}
          </p>
        )}

        <ul className="mb-3">
          {search.pairs.map((pair) => (
            <li key={pair.out.id} className="border-b border-line-soft last:border-b-0">
              <label className="flex min-h-11 items-start gap-3 py-2">
                <input
                  type="checkbox"
                  checked={selected.has(pair.out.id)}
                  onChange={(e) => toggle(pair.out.id, e.target.checked)}
                  className="mt-1 size-5 shrink-0 accent-[var(--color-accent)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {accountName(pair.out.account_id)} → {accountName(pair.into.account_id)}
                  </span>
                  <span className="block text-sm">
                    {formatMoney(Math.abs(pair.out.amount_minor), pair.out.currency)} ·{' '}
                    {pair.days === 0
                      ? formatDateIt(pair.out.date)
                      : `${formatDateIt(pair.out.date)} → ${formatDateIt(pair.into.date)}`}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {[pair.out.description, pair.into.description]
                      .filter((text) => text !== '')
                      .join(' · ')}
                  </span>
                  <span className="mt-1 inline-block rounded-md border border-line px-2 py-0.5 text-xs font-medium text-muted">
                    {reason(pair)}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass}
            disabled={busy || chosen.length === 0}
            onClick={() => void apply()}
          >
            {busy ? strings.common.saving : t.apply(chosen.length)}
          </button>
          <button
            type="button"
            className={secondaryButtonClass}
            disabled={busy}
            onClick={() => {
              setOpen(false);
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
