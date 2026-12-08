import { useState } from 'react';
import { AccountAvatar } from '../../ui/Avatar';
import { palette } from '../../ui/theme';
import { useData } from '../../app/DataProvider';
import type { Dataset } from '../../data/repository';
import { formatDateIt } from '../../domain/dates';
import { buildUndo } from '../../import/undo';
import { useConfirm } from '../../ui/Confirm';
import { userMessage } from '../../ui/errors';
import { alertClass, dangerButtonClass, inputClass } from '../../ui/styles';
import { strings } from '../../ui/strings';

const t = strings.importStatement.history;

interface Props {
  data: Dataset;
  /** Esito mostrato dopo un annullamento riuscito. */
  onUndone: (message: string) => void;
}

/** Importazioni già fatte (non annullate), dalla più recente: con "Annulla importazione". */
export function ImportHistory({ data, onUndone }: Props) {
  const { save } = useData();
  const confirm = useConfirm();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const batches = data.importBatches
    .filter((b) => b.status === 'committed')
    .sort((a, b) => b.imported_at.localeCompare(a.imported_at));
  if (batches.length === 0) return null;

  // Cerca nel nome del file, nel conto e nella data (gg/mm/aaaa o aaaa-mm-gg).
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = batches.filter((batch) => {
    const day = batch.imported_at.slice(0, 10);
    const text = [
      batch.filename,
      data.accounts.find((a) => a.id === batch.account_id)?.name ?? '',
      day,
      formatDateIt(day),
    ]
      .join(' ')
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });

  const accountName = (id: string) => data.accounts.find((a) => a.id === id)?.name ?? '?';

  const undo = async (batchId: string, filename: string) => {
    setError(null);
    const built = buildUndo(data, batchId);
    if (!built.ok) {
      setError(t.issues[built.issue]);
      return;
    }
    const { summary } = built;
    const ok = await confirm({
      title: strings.feedback.importUndo.title,
      message: t.confirm(filename, summary.transactions, summary.operations, summary.noRecord),
      confirmLabel: strings.feedback.importUndo.confirmLabel,
      danger: true,
    });
    if (!ok) return;
    setBusyId(batchId);
    try {
      await save(built.changes);
      onUndone(t.done(summary.transactions, summary.accountRestored, summary.noRecord));
    } catch (e) {
      setError(userMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <details className="mt-6 border-t border-line pt-2">
      <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-semibold">
        <span>{t.title}</span>
        <span className="text-xs font-normal text-muted">{t.count(batches.length)}</span>
      </summary>
      <div className="pt-2">
        {error && (
          <p role="alert" className={`${alertClass} mb-3`}>
            {error}
          </p>
        )}
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={t.search}
          placeholder={t.search}
          autoComplete="off"
          className={`${inputClass} mb-2`}
        />
        {shown.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">{t.noMatch}</p>
        ) : (
          <ul>
            {shown.map((batch) => {
              const account = data.accounts.find((a) => a.id === batch.account_id);
              return (
                <li
                  key={batch.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft py-2 last:border-b-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {account && <AccountAvatar account={account} color={palette.muted} size="sm" />}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{batch.filename || '—'}</p>
                      <p className="text-xs text-muted">
                        {accountName(batch.account_id)} ·{' '}
                        {t.item(batch.row_count, formatDateIt(batch.imported_at.slice(0, 10)))}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={dangerButtonClass}
                    disabled={busyId !== null}
                    onClick={() => void undo(batch.id, batch.filename)}
                  >
                    {busyId === batch.id ? strings.common.saving : t.undo}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </details>
  );
}
