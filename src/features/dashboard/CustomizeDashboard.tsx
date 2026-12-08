import { useState } from 'react';
import { useData } from '../../app/DataProvider';
import {
  DEFAULT_LAYOUT,
  LAYOUT_META_KEY,
  isDefaultLayout,
  moveWidget,
  serializeLayout,
  setWidgetHidden,
  type DashboardLayout,
  type WidgetId,
} from '../../domain/dashboardLayout';
import { userMessage } from '../../ui/errors';
import { ActionIcon } from '../../ui/icons';
import { Modal } from '../../ui/Modal';
import { alertClass, buttonClass, secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';
import { useToast } from '../../ui/Toast';

const t = strings.dashboard.customize;

/**
 * Riquadro in fondo alla dashboard: apre una soprapagina dove si scelgono i riquadri da mostrare e
 * il loro ordine. Si usano frecce e spunte (non il trascinamento): funzionano anche col dito e con
 * la tastiera. La scelta si salva nel foglio, quindi è la stessa su PC e telefono.
 */
export function CustomizeDashboard({ layout }: { layout: DashboardLayout }) {
  const { save } = useData();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(layout);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = () => {
    setDraft(layout);
    setError(null);
    setOpen(true);
  };

  const apply = async () => {
    setBusy(true);
    setError(null);
    try {
      await save({ meta: { [LAYOUT_META_KEY]: serializeLayout(draft) } });
      notify(t.saved);
      setOpen(false);
    } catch (e) {
      setError(userMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        className="card flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-surface-2"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-surface-2 text-accent">
          <ActionIcon name="sliders" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{t.open}</span>
          <span className="block text-sm text-muted">{t.hint}</span>
        </span>
        <span className="text-muted">
          <ActionIcon name="chevron" />
        </span>
      </button>

      {open && (
        <Modal title={t.title} onClose={() => setOpen(false)}>
          <div>
            <h2 className="mb-1 text-lg font-semibold">{t.title}</h2>
            <p className="mb-3 text-sm text-muted">{t.intro}</p>
            {error && (
              <p role="alert" className={`${alertClass} mb-3`}>
                {error}
              </p>
            )}
            <ul className="mb-4">
              {draft.order.map((id: WidgetId, index) => {
                const name = strings.dashboard.widgets[id];
                const hidden = draft.hidden.includes(id);
                return (
                  <li
                    key={id}
                    className="flex items-center gap-2 border-b border-line-soft py-1 last:border-b-0"
                  >
                    <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
                      <input
                        type="checkbox"
                        checked={!hidden}
                        onChange={(e) => setDraft(setWidgetHidden(draft, id, !e.target.checked))}
                        className="size-5 shrink-0 accent-[var(--color-accent)]"
                        aria-label={`${t.show}: ${name}`}
                      />
                      <span className={`min-w-0 truncate ${hidden ? 'text-muted' : ''}`}>
                        {name}
                        {hidden && <span className="ml-2 text-xs">({t.hiddenTag})</span>}
                      </span>
                    </label>
                    <button
                      type="button"
                      aria-label={t.moveUp(name)}
                      disabled={index === 0}
                      onClick={() => setDraft(moveWidget(draft, id, -1))}
                      className="grid size-11 shrink-0 place-items-center rounded-full border border-control bg-surface-2 disabled:opacity-35"
                    >
                      <ActionIcon name="up" />
                    </button>
                    <button
                      type="button"
                      aria-label={t.moveDown(name)}
                      disabled={index === draft.order.length - 1}
                      onClick={() => setDraft(moveWidget(draft, id, 1))}
                      className="grid size-11 shrink-0 place-items-center rounded-full border border-control bg-surface-2 disabled:opacity-35"
                    >
                      <ActionIcon name="down" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonClass}
                disabled={busy}
                onClick={() => void apply()}
              >
                {busy ? strings.common.saving : strings.common.save}
              </button>
              <button
                type="button"
                className={secondaryButtonClass}
                disabled={busy || isDefaultLayout(draft)}
                onClick={() => setDraft(DEFAULT_LAYOUT)}
              >
                {t.reset}
              </button>
              <button
                type="button"
                className={secondaryButtonClass}
                disabled={busy}
                onClick={() => setOpen(false)}
              >
                {strings.common.cancel}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
