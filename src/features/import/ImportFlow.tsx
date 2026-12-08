import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useData } from '../../app/DataProvider';
import type { Dataset } from '../../data/repository';
import { normalizeDescription } from '../../domain/dedupe';
import { formatDateIt } from '../../domain/dates';
import { formatMoney, formatPlain, parseMoney } from '../../domain/money';
import { suggestPattern } from '../../domain/rules';
import {
  buildImport,
  buildPlan,
  previewBalance,
  type PlannedRow,
  type RowIssue,
} from '../../import/plan';
import { guessParserId } from '../../import/guessFormat';
import { getParser, isParserId, PARSERS } from '../../import/parsers';
import { readStatement } from '../../import/readStatement';
import type { ParserId } from '../../import/types';
import { AccountAvatar } from '../../ui/Avatar';
import { userMessage } from '../../ui/errors';
import { Field } from '../../ui/Field';
import { Modal } from '../../ui/Modal';
import { alertClass, buttonClass, inputClass, secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';
import { palette } from '../../ui/theme';
import { ImportHistory } from './ImportHistory';
import { ImportRowEditor } from './ImportRowEditor';

const t = strings.importStatement;

interface Props {
  data: Dataset;
  /** Chiamata a importazione (o annullamento) riuscita, con il messaggio da mostrare. */
  onDone: (message: string) => void;
}

/** Riga che richiede un'occhiata: da controllare, oppure senza categoria. Le già importate no. */
function needsAttention(row: PlannedRow): boolean {
  return (
    !row.duplicate &&
    (row.warnings.length > 0 || (!row.trade && !row.transfer && row.categoryId === null))
  );
}

interface Loaded {
  parserId: ParserId;
  filename: string;
  fileHash: string;
  rows: PlannedRow[];
  fileAlreadyImported: boolean;
  skipped: number;
  /** Saldo a fine estratto: letto dal file (Revolut) o scritto dall'utente. */
  declaredText: string;
  /** Il file riporta il saldo (il campo è già compilato). */
  balanceFromFile: boolean;
  /** Il saldo scritto è quello a inizio o a fine estratto. */
  balanceMode: 'start' | 'end';
  /** Il conto ha già un saldo ricavato da estratti: il saldo prosegue da solo. */
  alreadyAnchored: boolean;
  anchorDate: string | null;
  startDate: string | null;
}

/**
 * Importazione guidata: 1) per quale conto (e quindi con quale formato leggere il file);
 * 2) scelta del file; 3) anteprima modificabile; 4) conferma con un solo salvataggio atomico.
 * Il file resta in memoria solo il tempo della lettura e non viene mai salvato.
 */
export function ImportFlow({ data, onDone }: Props) {
  const { save } = useData();
  const accounts = data.accounts.filter((a) => !a.is_archived);
  const fileInput = useRef<HTMLInputElement>(null);

  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const account = accounts.find((a) => a.id === accountId);
  const remembered = data.meta[`import_format:${accountId}`] ?? '';
  // Se la banca si riconosce dal nome del conto, il formato è già scelto.
  const guessed = account ? (guessParserId(account.institution, account.name) ?? '') : '';
  // Il formato scelto a mano vale per il conto in cui è stato scelto; altrimenti quello ricordato,
  // altrimenti quello indovinato dal nome.
  const [picked, setPicked] = useState<{ accountId: string; value: string } | null>(null);
  const [changingFormat, setChangingFormat] = useState(false);
  const formatValue = picked?.accountId === accountId ? picked.value : remembered || guessed;
  const parserId = isParserId(formatValue) ? formatValue : null;
  const parser = parserId ? getParser(parserId) : undefined;

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  // Chiavi delle righe mostrate quando si filtra "solo da sistemare" (null = tutte).
  const [attentionKeys, setAttentionKeys] = useState<ReadonlySet<number> | null>(null);
  const [problems, setProblems] = useState<Map<number, string[]>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'reading' | 'saving' | null>(null);
  // Menu che scende dall'alto per scegliere il file del conto toccato.
  const [sheetOpen, setSheetOpen] = useState(false);

  const categories = data.categories;

  const readFile = async (file: File) => {
    if (!parserId) return;
    setError(null);
    setBusy('reading');
    try {
      const parsed = await readStatement(file, parserId);
      const planned = await buildPlan({
        accountId,
        rows: parsed.rows,
        fileHash: parsed.fileHash,
        dataset: data,
      });
      if (!planned.ok) {
        setError(t.planIssues[planned.issue]);
        return;
      }
      if (planned.plan.rows.length === 0) {
        setError(strings.errors.import.noRows);
        return;
      }
      setProblems(new Map());
      setAttentionKeys(null);
      setSheetOpen(false);
      setLoaded({
        parserId,
        filename: file.name,
        fileHash: parsed.fileHash,
        rows: planned.plan.rows,
        fileAlreadyImported: planned.plan.fileAlreadyImported,
        skipped: parsed.skipped.length,
        declaredText:
          planned.plan.endBalanceMinor === null ? '' : formatPlain(planned.plan.endBalanceMinor),
        balanceFromFile: planned.plan.endBalanceMinor !== null,
        // Senza saldo nel file e con conto nuovo si chiede quello iniziale (poi prosegue da solo).
        balanceMode:
          planned.plan.endBalanceMinor === null && !planned.plan.alreadyAnchored ? 'start' : 'end',
        alreadyAnchored: planned.plan.alreadyAnchored,
        anchorDate: planned.plan.anchorDate,
        startDate: planned.plan.startDate,
      });
    } catch (e) {
      setError(userMessage(e));
    } finally {
      setBusy(null);
      // Permette di scegliere di nuovo lo stesso file dopo una correzione.
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const updateRow = (key: number, patch: Partial<PlannedRow>) => {
    setLoaded((current) => {
      if (!current) return current;
      const source = current.rows.find((r) => r.key === key);
      // Scegliendo una categoria la si propone anche alle altre righe simili ancora senza categoria.
      const similarText =
        source && !source.trade && typeof patch.categoryId === 'string'
          ? suggestPattern(source.description)
          : null;
      const wanted = similarText === null ? '' : normalizeDescription(similarText);
      // Un giroconto vale per entrate e uscite; una categoria solo per righe dello stesso segno.
      const toTransfer = patch.transfer === true;
      const sameKind = (r: PlannedRow) =>
        toTransfer || r.amountMinor < 0 === (source?.amountMinor ?? 0) < 0;
      return {
        ...current,
        rows: current.rows.map((r) => {
          if (r.key === key) return { ...r, ...patch };
          const similar =
            wanted !== '' &&
            !r.trade &&
            r.categoryId === null &&
            sameKind(r) &&
            normalizeDescription(r.description).includes(wanted);
          return similar ? { ...r, categoryId: patch.categoryId ?? null, transfer: toTransfer } : r;
        }),
      };
    });
    setProblems((current) => {
      if (!current.has(key)) return current;
      const next = new Map(current);
      next.delete(key);
      return next;
    });
  };

  const selected = useMemo(() => loaded?.rows.filter((r) => r.include) ?? [], [loaded]);
  const netMinor = selected.reduce((sum, r) => sum + r.amountMinor, 0);
  const duplicates = loaded?.rows.filter((r) => r.duplicate).length ?? 0;
  const toCheck = loaded?.rows.filter((r) => !r.duplicate && r.warnings.length > 0).length ?? 0;
  const attentionCount = loaded?.rows.filter(needsAttention).length ?? 0;
  const shownRows =
    loaded === null
      ? []
      : attentionKeys === null
        ? loaded.rows
        : loaded.rows.filter((r) => attentionKeys.has(r.key));

  const declaredText = loaded?.declaredText.trim() ?? '';
  const typedMinor = declaredText === '' ? null : parseMoney(declaredText);
  const declaredInvalid = declaredText !== '' && typedMinor === null;
  const declaredMinor = loaded?.balanceMode === 'end' ? typedMinor : null;
  const initialMinor = loaded?.balanceMode === 'start' ? typedMinor : null;
  const balance = loaded
    ? previewBalance({
        dataset: data,
        accountId,
        rows: loaded.rows,
        declaredMinor,
        initialMinor,
        anchorDate: loaded.anchorDate,
        statementStart: loaded.startDate,
      })
    : null;
  // Saldo del conto dopo l'importazione: saldo iniziale + tutti i movimenti (vecchi e nuovi).
  const balanceAfter =
    balance === null
      ? null
      : balance.openingBalanceMinor +
        data.transactions
          .filter((tx) => tx.account_id === accountId)
          .reduce((n, tx) => n + tx.amount_minor, 0) +
        netMinor;

  const confirm = async () => {
    if (!loaded) return;
    setError(null);
    if (declaredInvalid) {
      setError(t.balance.invalid);
      return;
    }
    // Senza righe nuove si può comunque riallineare il saldo (es. file già importato).
    if (selected.length === 0 && !balance?.changed) {
      setError(t.nothingSelected);
      return;
    }
    const built = buildImport({
      accountId,
      parserId: loaded.parserId,
      filename: loaded.filename,
      fileHash: loaded.fileHash,
      rows: loaded.rows,
      dataset: data,
      declaredMinor,
      initialMinor,
      anchorDate: loaded.anchorDate,
      statementStart: loaded.startDate,
    });
    if (!built.ok) {
      const byRow = new Map<number, string[]>();
      for (const { key, issue } of built.rowIssues) {
        byRow.set(key, [...(byRow.get(key) ?? []), t.rowIssues[issue satisfies RowIssue]]);
      }
      setProblems(byRow);
      setError(t.fixRows(byRow.size));
      return;
    }
    setBusy('saving');
    try {
      await save(built.changes);
      onDone(t.done(built.summary.transactions, built.summary.trades));
    } catch (e) {
      setError(userMessage(e));
    } finally {
      setBusy(null);
    }
  };

  if (accounts.length === 0) {
    return (
      <div className="mb-4 rounded-lg border border-line p-3">
        <p className="mb-3 text-sm">{t.noAccounts}</p>
        <Link to="/impostazioni/conti" className={`${buttonClass} no-underline`}>
          {strings.common.goToSettings}
        </Link>
      </div>
    );
  }

  if (loaded) {
    const accountName = accounts.find((a) => a.id === accountId)?.name ?? '';
    return (
      <section aria-label={t.previewTitle} className="mb-4 rounded-lg border border-line p-3">
        <h3 className="mb-1 font-semibold">{t.previewTitle}</h3>
        <p className="mb-1 text-sm text-muted">
          {accountName} · {getParser(loaded.parserId)?.label}
        </p>
        <p className="mb-3 text-sm text-muted">{t.previewHint}</p>

        {loaded.fileAlreadyImported && (
          <p role="alert" className={`${alertClass} mb-3`}>
            {t.fileAlready}
          </p>
        )}
        {loaded.skipped > 0 && (
          <p className="mb-3 text-sm text-muted">{t.skipped(loaded.skipped)}</p>
        )}

        <p className="font-medium">{t.summary(selected.length, loaded.rows.length)}</p>
        <p className="mb-3 text-sm text-muted">
          {[
            duplicates > 0 ? t.duplicates(duplicates) : null,
            toCheck > 0 ? t.toCheck(toCheck) : null,
            `${t.netTotal}: ${formatMoney(netMinor)}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>

        {error && (
          <p role="alert" className={`${alertClass} mb-3`}>
            {error}
          </p>
        )}

        <section aria-label={t.balance.title} className="mb-4 rounded-lg border border-line p-3">
          <h4 className="mb-2 text-sm font-semibold">{t.balance.title}</h4>
          {declaredInvalid && (
            <p className="mb-2 text-sm font-semibold text-expense">{t.balance.invalid}</p>
          )}
          {balance && !declaredInvalid && (
            <ul className="mb-2 space-y-1 text-sm">
              {balance.backdated && (
                <li>{t.balance.backdated(formatDateIt(balance.openingDate))}</li>
              )}
              {balance.anchored && balanceAfter !== null && (
                <li className="font-medium">{t.balance.after(formatMoney(balanceAfter))}</li>
              )}
              {balance.differenceMeaningful && balance.differenceMinor === 0 && (
                <li>{t.balance.matches}</li>
              )}
              {balance.differenceMeaningful && balance.differenceMinor !== 0 && (
                <li role="alert" className="font-semibold text-expense">
                  {t.balance.mismatch(formatMoney(balance.differenceMinor ?? 0))}
                </li>
              )}
              {balance.anchored && !balance.differenceMeaningful && (
                <li className="text-muted">
                  {t.balance.openingDerived(formatMoney(balance.openingBalanceMinor))}
                </li>
              )}
              {!balance.anchored && <li className="text-muted">{t.balance.notAnchored}</li>}
            </ul>
          )}
          {/* Aperto solo quando serve: file senza saldo e conto senza saldo ricavato dagli estratti. */}
          <details open={!loaded.balanceFromFile && !loaded.alreadyAnchored}>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-accent">
              {!loaded.balanceFromFile && !loaded.alreadyAnchored
                ? t.balance.summaryNeeded
                : t.balance.summaryOptional}
            </summary>
            <div
              role="radiogroup"
              aria-label={t.balance.modeLabel}
              className="mb-3 grid grid-cols-2 gap-2"
            >
              {(['start', 'end'] as const).map((mode) => (
                <label
                  key={mode}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-2 text-center text-sm font-medium ${
                    loaded.balanceMode === mode
                      ? 'border-accent bg-surface-2 text-accent underline decoration-2 underline-offset-4'
                      : 'border-control bg-surface-2'
                  }`}
                >
                  <input
                    type="radio"
                    name="import-balance-mode"
                    checked={loaded.balanceMode === mode}
                    onChange={() =>
                      setLoaded((current) =>
                        current ? { ...current, balanceMode: mode } : current,
                      )
                    }
                    className="sr-only"
                  />
                  {t.balance.modes[mode]}
                </label>
              ))}
            </div>
            <Field
              label={loaded.balanceMode === 'start' ? t.balance.labelStart : t.balance.label}
              htmlFor="import-end-balance"
              hint={
                loaded.balanceFromFile && loaded.balanceMode === 'end'
                  ? t.balance.hintFromFile
                  : loaded.balanceMode === 'start'
                    ? t.balance.hintStart
                    : loaded.alreadyAnchored
                      ? t.balance.hintContinues
                      : t.balance.hintManual
              }
            >
              <input
                id="import-end-balance"
                inputMode="decimal"
                value={loaded.declaredText}
                aria-invalid={declaredInvalid}
                onChange={(e) =>
                  setLoaded((current) =>
                    current ? { ...current, declaredText: e.target.value } : current,
                  )
                }
                className={`${inputClass} ${declaredInvalid ? 'border-expense' : ''}`}
                autoComplete="off"
              />
            </Field>
          </details>
        </section>

        {attentionCount > 0 && (
          <label className="mb-2 flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={attentionKeys !== null}
              onChange={(e) =>
                setAttentionKeys(
                  e.target.checked
                    ? new Set(loaded.rows.filter(needsAttention).map((r) => r.key))
                    : null,
                )
              }
              className="size-5 accent-[var(--color-accent)]"
            />
            {t.onlyToFix(attentionCount)}
          </label>
        )}

        <ul>
          {shownRows.map((row) => (
            <ImportRowEditor
              key={row.key}
              row={row}
              categories={categories}
              problems={problems.get(row.key) ?? []}
              onChange={(patch) => updateRow(row.key, patch)}
            />
          ))}
        </ul>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass}
            disabled={busy !== null}
            onClick={() => void confirm()}
          >
            {busy === 'saving'
              ? strings.common.saving
              : selected.length === 0 && balance?.changed
                ? t.confirmBalanceOnly
                : t.confirm(selected.length)}
          </button>
          <button
            type="button"
            className={secondaryButtonClass}
            disabled={busy !== null}
            onClick={() => {
              setLoaded(null);
              setError(null);
            }}
          >
            {t.back}
          </button>
        </div>
      </section>
    );
  }

  const errorBox = error && (
    <p role="alert" className={`${alertClass} mb-3`}>
      {error}
    </p>
  );

  return (
    <section aria-label={t.title} className="mb-4 rounded-lg border border-line p-3">
      <h3 className="mb-3 font-semibold">{t.pickAccount}</h3>
      {!sheetOpen && errorBox}

      {/* Un pulsante con il logo per ogni conto: toccandolo si apre il menu per scegliere il file */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {accounts.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-label={a.name}
            onClick={() => {
              setAccountId(a.id);
              setChangingFormat(false);
              setError(null);
              setSheetOpen(true);
            }}
            className="glass-control flex min-h-32 min-w-0 flex-col items-center justify-center gap-3 rounded-2xl border border-control bg-surface-2 p-4 transition-colors hover:border-accent hover:bg-line"
          >
            <AccountAvatar account={a} color={palette.muted} size="lg" />
            <span className="line-clamp-2 max-w-full break-words text-center font-medium">
              {a.name}
            </span>
          </button>
        ))}
      </div>

      {sheetOpen && account && (
        <Modal title={t.sheetTitle(account.name)} fromTop onClose={() => setSheetOpen(false)}>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <AccountAvatar account={account} color={palette.muted} size="lg" />
              <div className="min-w-0">
                <h3 className="truncate text-lg font-semibold">{account.name}</h3>
                {parser && (
                  <p className="text-sm text-muted">
                    {t.formatName(parser.label, parser.fileKind)}
                  </p>
                )}
              </div>
            </div>
            {errorBox}

            {parser && !changingFormat ? (
              <>
                <p className="text-sm text-muted">{t.sheetIntro(parser.label)}</p>
                <button
                  type="button"
                  className="min-h-11 text-sm font-medium text-accent underline"
                  onClick={() => setChangingFormat(true)}
                >
                  {t.formatChange}
                </button>
              </>
            ) : (
              <Field label={t.format} htmlFor="import-format" hint={t.formatHint}>
                <select
                  id="import-format"
                  value={parserId ?? ''}
                  onChange={(e) => setPicked({ accountId, value: e.target.value })}
                  className={inputClass}
                >
                  <option value="">{t.chooseFormat}</option>
                  {PARSERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {t.formatName(p.label, p.fileKind)}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            <input
              ref={fileInput}
              id="import-file"
              type="file"
              accept={parser?.accept}
              disabled={!parser || busy !== null}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void readFile(file);
              }}
              className="sr-only"
              tabIndex={-1}
              aria-label={t.file}
            />
            <button
              type="button"
              className={`${buttonClass} w-full`}
              disabled={!parser || busy !== null}
              onClick={() => fileInput.current?.click()}
            >
              {busy === 'reading' ? t.reading : t.chooseFile}
            </button>
            {!parser && <p className="text-sm text-muted">{t.needFormat}</p>}
          </div>
        </Modal>
      )}

      <ImportHistory data={data} onUndone={(message) => onDone(message)} />
    </section>
  );
}
