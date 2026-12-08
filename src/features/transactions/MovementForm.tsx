import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useData } from '../../app/DataProvider';
import type { ChangeSet, Dataset } from '../../data/repository';
import type { Transaction } from '../../data/schema';
import { isIsoDate, todayIso } from '../../domain/dates';
import { BASE_CURRENCY, formatPlain, minorExponentOr } from '../../domain/money';
import {
  createMovement,
  createTransfer,
  oneSidedGroups,
  updateMovement,
  type MovementInput,
  type MovementIssue,
  type MovementKind,
} from '../../domain/movements';
import { similarTo, withCategory } from '../../domain/recategorize';
import { learnableText, learnRule } from '../../domain/rules';
import { uuidv7 } from '../../domain/uuid7';
import { userMessage } from '../../ui/errors';
import { Field } from '../../ui/Field';
import { FormIssues } from '../../ui/FormIssues';
import { alertClass, buttonClass, inputClass, secondaryButtonClass } from '../../ui/styles';
import { useToast } from '../../ui/Toast';
import { strings } from '../../ui/strings';
import { categoryPath, sortedCategories } from '../categories/labels';

type FormKind = MovementKind | 'transfer';

/** Valore del menu per "Giroconto tra i miei conti" (non è una categoria di spesa o entrata). */
const TRANSFER_VALUE = '__transfer__';

interface Props {
  data: Dataset;
  /** Movimento da modificare; null per un movimento nuovo. */
  editing: Transaction | null;
  onDone: () => void;
}

export function MovementForm({ data, editing, onDone }: Props) {
  const { save, rateFor } = useData();
  const { notify } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const accounts = data.accounts.filter((a) => !a.is_archived || a.id === editing?.account_id);

  const [kind, setKind] = useState<FormKind>(
    editing ? (editing.amount_minor < 0 ? 'expense' : 'income') : 'expense',
  );
  const [amountText, setAmountText] = useState(
    editing ? formatPlain(Math.abs(editing.amount_minor), minorExponentOr(editing.currency)) : '',
  );
  const [date, setDate] = useState(editing?.date ?? todayIso());
  const [accountId, setAccountId] = useState(editing?.account_id ?? accounts[0]?.id ?? '');
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id ?? '');
  const initialCategory = editing
    ? editing.transfer_group_id !== null
      ? TRANSFER_VALUE
      : (editing.category_id ?? '')
    : '';
  const [categoryId, setCategoryId] = useState(initialCategory);
  // "Ricorda e applica ai simili": solo modificando un movimento e cambiandone la categoria.
  const [learn, setLearn] = useState(false);
  const [learnPattern, setLearnPattern] = useState('');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [issues, setIssues] = useState<MovementIssue[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Sul telefono il modulo si apre in cima all'elenco: lo si porta in vista.
  useEffect(() => {
    formRef.current?.scrollIntoView({ block: 'start' });
  }, []);

  const ctx = {
    accounts: data.accounts,
    categories: data.categories,
    oneSidedTransfers: oneSidedGroups(data.transactions),
  };
  const transferCategory = data.categories.find((c) => c.kind === 'transfer');
  const chosenCategory =
    categoryId === TRANSFER_VALUE
      ? transferCategory
      : data.categories.find((c) => c.id === categoryId);
  const categoryChanged = editing !== null && categoryId !== initialCategory && chosenCategory;
  const showLearn = Boolean(categoryChanged) && learnableText(description) !== null;

  // Quanti altri movimenti (senza categoria o in "Altro") la regola riconoscerebbe.
  const similarCount = useMemo(() => {
    if (!learn || !editing || !chosenCategory || learnPattern.trim() === '') return 0;
    const draft = learnRule(
      { pattern: learnPattern, categoryId: chosenCategory.id, accountId: null },
      [],
    );
    if (!draft.ok || draft.value.kind !== 'insert') return 0;
    return similarTo(draft.value.rule, data.transactions, data.categories, editing.id).length;
  }, [learn, learnPattern, editing, chosenCategory, data.transactions, data.categories]);
  const categoryOptions = kind === 'transfer' ? [] : sortedCategories(data.categories, kind);

  const selectedAccount = data.accounts.find((a) => a.id === accountId);
  const currency = selectedAccount?.currency ?? BASE_CURRENCY;

  /** Tasso del giorno per un conto in valuta estera (dalla cache o dal servizio); undefined per l'EUR. */
  const resolveRate = async (): Promise<string | undefined> => {
    if (!selectedAccount || selectedAccount.currency === BASE_CURRENCY || !isIsoDate(date)) {
      return undefined;
    }
    // Modifica senza cambiare conto né data: si tiene il tasso già registrato col movimento.
    if (editing && editing.account_id === accountId && editing.date === date) {
      return editing.fx_rate;
    }
    return rateFor(date, selectedAccount.currency);
  };

  const submit = async () => {
    setBusy(true);
    try {
      const fxRate = await resolveRate();
      let toSave: Transaction[];
      let isUpdate = false;

      if (kind === 'transfer') {
        const result = createTransfer(
          { fromAccountId: accountId, toAccountId, amountText, date, description, fxRate },
          ctx,
        );
        if (!result.ok) {
          setIssues(result.issues);
          setError(null);
          return;
        }
        toSave = result.value;
      } else {
        const input: MovementInput = {
          kind,
          amountText,
          date,
          accountId,
          categoryId: categoryId === '' || categoryId === TRANSFER_VALUE ? null : categoryId,
          asTransfer: categoryId === TRANSFER_VALUE,
          description,
          notes,
          fxRate,
        };
        const result = editing ? updateMovement(editing, input, ctx) : createMovement(input, ctx);
        if (!result.ok) {
          setIssues(result.issues);
          setError(null);
          return;
        }
        toSave = [result.value];
        isUpdate = editing !== null;
      }

      setIssues([]);
      const changes: ChangeSet = {
        transactions: isUpdate ? { update: toSave } : { insert: toSave },
      };
      // Ricorda la scelta e la applica ai movimenti simili: tutto nello stesso salvataggio.
      if (isUpdate && editing && learn && chosenCategory && learnPattern.trim() !== '') {
        const now = new Date();
        const learned = learnRule(
          { pattern: learnPattern, categoryId: chosenCategory.id, accountId: null },
          data.categorizationRules,
          now,
        );
        if (learned.ok && learned.value.kind !== 'none') {
          changes.categorizationRules =
            learned.value.kind === 'insert'
              ? { insert: [learned.value.rule] }
              : { update: [learned.value.rule] };
        }
        const draft = learnRule(
          { pattern: learnPattern, categoryId: chosenCategory.id, accountId: null },
          [],
          now,
        );
        if (draft.ok && draft.value.kind === 'insert') {
          const similar = similarTo(
            draft.value.rule,
            data.transactions,
            data.categories,
            editing.id,
          ).map((tx) =>
            withCategory(tx, chosenCategory, now.toISOString(), () => uuidv7(now.getTime())),
          );
          changes.transactions = { update: [...toSave, ...similar] };
        }
      }
      await save(changes);
      notify(isUpdate ? strings.feedback.movement.updated : strings.feedback.movement.saved);
      onDone();
    } catch (e) {
      setError(userMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (accounts.length === 0) {
    return (
      <div className="mb-4 rounded-lg border border-line p-3">
        <p className="mb-3 text-sm">{strings.transactions.noAccounts}</p>
        <div className="flex flex-wrap gap-2">
          <Link to="/impostazioni/conti" className={`${buttonClass} no-underline`}>
            {strings.common.goToSettings}
          </Link>
          <button type="button" className={secondaryButtonClass} onClick={onDone}>
            {strings.common.cancel}
          </button>
        </div>
      </div>
    );
  }

  const kinds: FormKind[] = editing ? [kind] : ['expense', 'income', 'transfer'];

  return (
    <form
      ref={formRef}
      className="mb-4 rounded-lg border border-line p-3"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h3 className="mb-3 font-semibold">
        {editing ? strings.transactions.formEdit : strings.transactions.formAdd}
      </h3>
      <FormIssues messages={issues.map((issue) => strings.transactions.issues[issue])} />
      {error && (
        <p role="alert" className={`${alertClass} mb-3`}>
          {error}
        </p>
      )}

      <fieldset className="mb-3">
        <legend className="mb-1 text-sm font-medium">{strings.transactions.kind}</legend>
        <div className="grid grid-cols-3 gap-2">
          {kinds.map((value) => (
            <label
              key={value}
              className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-2 text-sm font-medium ${
                kind === value
                  ? 'border-accent bg-surface-2 text-accent underline decoration-2 underline-offset-4'
                  : 'border-control bg-surface-2'
              }`}
            >
              <input
                type="radio"
                name="movement-kind"
                value={value}
                checked={kind === value}
                disabled={editing !== null}
                onChange={() => {
                  setKind(value);
                  setCategoryId('');
                }}
                className="sr-only"
              />
              {strings.transactions.kinds[value]}
            </label>
          ))}
        </div>
      </fieldset>

      <Field
        label={`${strings.transactions.amount} (${currency})`}
        htmlFor="movement-amount"
        hint={
          currency === BASE_CURRENCY
            ? strings.transactions.amountHint
            : `${strings.transactions.amountHint} ${strings.transactions.fxHint}`
        }
      >
        <input
          id="movement-amount"
          inputMode="decimal"
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
          className={inputClass}
          autoComplete="off"
        />
      </Field>

      <Field label={strings.transactions.date} htmlFor="movement-date">
        <input
          id="movement-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field
        label={
          kind === 'transfer' ? strings.transactions.fromAccount : strings.transactions.account
        }
        htmlFor="movement-account"
      >
        <select
          id="movement-account"
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
          className={inputClass}
        >
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </select>
      </Field>

      {kind === 'transfer' ? (
        <Field label={strings.transactions.toAccount} htmlFor="movement-to-account">
          <select
            id="movement-to-account"
            value={toAccountId}
            onChange={(e) => setToAccountId(e.target.value)}
            className={inputClass}
          >
            <option value="">{strings.common.noneOption}</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </Field>
      ) : (
        <Field label={strings.transactions.category} htmlFor="movement-category">
          <select
            id="movement-category"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              // Corretta la categoria, "Ricorda" parte attivo (come nell'import): si può togliere.
              setLearn(e.target.value !== initialCategory && e.target.value !== '');
              setLearnPattern(learnableText(description) ?? '');
            }}
            className={inputClass}
          >
            <option value="">{strings.transactions.toCategorize}</option>
            {transferCategory && (
              <option value={TRANSFER_VALUE}>{strings.transactions.transferOption}</option>
            )}
            {categoryOptions.map((category) => (
              <option key={category.id} value={category.id}>
                {categoryPath(category, data.categories)}
              </option>
            ))}
          </select>
        </Field>
      )}

      {kind !== 'transfer' && showLearn && (
        <div className="mb-3 rounded-lg border border-line p-3">
          <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={learn}
              onChange={(e) => setLearn(e.target.checked)}
              className="size-5 accent-[var(--color-accent)]"
            />
            {strings.transactions.similar.label}
          </label>
          {learn && (
            <>
              <Field label={strings.transactions.similar.pattern} htmlFor="movement-pattern">
                <input
                  id="movement-pattern"
                  value={learnPattern}
                  onChange={(e) => setLearnPattern(e.target.value)}
                  className={inputClass}
                  autoComplete="off"
                />
              </Field>
              <p role="status" className="text-sm text-muted">
                {strings.transactions.similar.count(similarCount)}
              </p>
            </>
          )}
        </div>
      )}

      <Field label={strings.transactions.description} htmlFor="movement-description">
        <input
          id="movement-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputClass}
          autoComplete="off"
        />
      </Field>

      {kind !== 'transfer' && (
        <Field label={strings.transactions.notes} htmlFor="movement-notes">
          <input
            id="movement-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={inputClass}
            autoComplete="off"
          />
        </Field>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? strings.common.saving : strings.common.save}
        </button>
        <button type="button" onClick={onDone} disabled={busy} className={secondaryButtonClass}>
          {strings.common.cancel}
        </button>
      </div>
    </form>
  );
}
