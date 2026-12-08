import { useState, type FormEvent } from 'react';
import { useData } from '../../app/DataProvider';
import type { Category, Transaction } from '../../data/schema';
import { Field } from '../../ui/Field';
import { Modal } from '../../ui/Modal';
import { useToast } from '../../ui/Toast';
import { userMessage } from '../../ui/errors';
import { alertClass, buttonClass, inputClass, secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';
import { categoryPath, sortedCategories } from '../categories/labels';

const t = strings.transactions.select;

/**
 * Assegna una categoria a più movimenti insieme. I giroconti selezionati non cambiano
 * (`skipped`): sono già "sistemati" e non hanno una categoria di spesa o di entrata.
 */
export function BulkCategoryModal({
  targets,
  skipped,
  categories,
  onClose,
  onDone,
}: {
  targets: readonly Transaction[];
  skipped: number;
  categories: readonly Category[];
  onClose: () => void;
  /** Dopo il salvataggio. */
  onDone: () => void;
}) {
  const { save } = useData();
  const { notify } = useToast();
  const [categoryId, setCategoryId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const groups = [
    {
      label: strings.categories.kinds.expense,
      items: sortedCategories([...categories], 'expense'),
    },
    { label: strings.categories.kinds.income, items: sortedCategories([...categories], 'income') },
  ];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (categoryId === '' || targets.length === 0) return;
    setBusy(true);
    setError(null);
    const now = new Date().toISOString();
    try {
      await save({
        transactions: {
          update: targets.map((tx) => ({ ...tx, category_id: categoryId, updated_at: now })),
        },
      });
      notify(t.categoryDone(targets.length));
      onDone();
    } catch (e) {
      setError(userMessage(e));
      setBusy(false);
    }
  };

  return (
    <Modal title={t.categoryTitle} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} className="space-y-3">
        {targets.length === 0 ? (
          <p className="text-sm text-muted">{t.noneEligible}</p>
        ) : (
          <>
            <p className="text-sm text-muted">{t.categoryHint(targets.length)}</p>
            {skipped > 0 && <p className="text-sm text-muted">{t.transfersSkipped(skipped)}</p>}
            <Field label={strings.transactions.category} htmlFor="bulk-category">
              <select
                id="bulk-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={inputClass}
              >
                <option value="">{t.pick}</option>
                {groups.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.items.map((category) => (
                      <option key={category.id} value={category.id}>
                        {categoryPath(category, [...categories])}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
          </>
        )}
        {error && (
          <p role="alert" className={alertClass}>
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            className={buttonClass}
            disabled={busy || categoryId === '' || targets.length === 0}
          >
            {t.apply(targets.length)}
          </button>
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            {strings.common.cancel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
