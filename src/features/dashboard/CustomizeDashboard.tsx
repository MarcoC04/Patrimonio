import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useData } from '../../app/DataProvider';
import {
  defaultLayout,
  isDefaultLayout,
  layoutMetaKey,
  moveWidgetTo,
  serializeLayout,
  setWidgetHidden,
  type DashboardLayout,
  type DashboardView,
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
 * Soprapagina per scegliere i riquadri da mostrare (spunta) e il loro ordine: si trascina la
 * maniglia a sinistra del nome (anche col dito); da tastiera, frecce su e giù sulla maniglia. La
 * scelta si salva nel foglio, quindi è la stessa su PC e telefono.
 */
export function CustomizeDashboardModal({
  layout,
  view,
  onClose,
}: {
  layout: DashboardLayout;
  view: DashboardView;
  onClose: () => void;
}) {
  const { save } = useData();
  const { notify } = useToast();
  const [draft, setDraft] = useState(layout);
  const [dragging, setDragging] = useState<WidgetId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  const apply = async () => {
    setBusy(true);
    setError(null);
    try {
      await save({ meta: { [layoutMetaKey(view)]: serializeLayout(draft) } });
      notify(t.saved);
      onClose();
    } catch (e) {
      setError(userMessage(e));
    } finally {
      setBusy(false);
    }
  };

  /** Posizione sotto il dito: la prima riga il cui centro sta sotto il puntatore. */
  const indexAt = (clientY: number): number => {
    const rows = [...(list.current?.children ?? [])];
    const found = rows.findIndex((row) => {
      const box = row.getBoundingClientRect();
      return clientY < box.top + box.height / 2;
    });
    return found < 0 ? rows.length - 1 : found;
  };

  const onMove = (event: PointerEvent<HTMLButtonElement>, id: WidgetId) => {
    if (dragging !== id) return;
    // Vicino al bordo della finestra si scorre da soli, per arrivare a righe fuori vista.
    const panel = event.currentTarget.closest<HTMLElement>('[role="dialog"]');
    if (panel) {
      const box = panel.getBoundingClientRect();
      if (event.clientY < box.top + 70) panel.scrollBy({ top: -14 });
      else if (event.clientY > box.bottom - 70) panel.scrollBy({ top: 14 });
    }
    setDraft((current) => moveWidgetTo(current, id, indexAt(event.clientY)));
  };

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, id: WidgetId, index: number) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    setDraft((current) => moveWidgetTo(current, id, index + (event.key === 'ArrowUp' ? -1 : 1)));
    // Dopo lo spostamento la riga è un'altra: si riporta il focus sulla sua maniglia.
    requestAnimationFrame(() =>
      list.current?.querySelector<HTMLElement>(`[data-handle="${id}"]`)?.focus(),
    );
  };

  return (
    <Modal title={t.title} onClose={onClose}>
      <div>
        <h2 className="mb-1 text-lg font-semibold">
          {t.title}: {strings.dashboard.views[view]}
        </h2>
        <p className="mb-3 text-sm text-muted">{t.intro}</p>
        {error && (
          <p role="alert" className={`${alertClass} mb-3`}>
            {error}
          </p>
        )}
        <ul ref={list} className="mb-4">
          {draft.order.map((id: WidgetId, index) => {
            const name = strings.dashboard.widgets[id];
            const hidden = draft.hidden.includes(id);
            const active = dragging === id;
            return (
              <li
                key={id}
                className={`flex items-center gap-1 border-b border-line-soft py-1 last:border-b-0 ${
                  active ? 'rounded-xl bg-surface-2 ring-1 ring-accent' : ''
                }`}
              >
                <button
                  type="button"
                  data-handle={id}
                  aria-label={t.drag(name)}
                  title={t.drag(name)}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setDragging(id);
                  }}
                  onPointerMove={(event) => onMove(event, id)}
                  onPointerUp={() => setDragging(null)}
                  onPointerCancel={() => setDragging(null)}
                  onKeyDown={(event) => onKey(event, id, index)}
                  className="grid size-11 shrink-0 cursor-grab touch-none select-none place-items-center rounded-xl text-muted hover:text-fg active:cursor-grabbing"
                >
                  <ActionIcon name="grip" />
                </button>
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
            disabled={busy || isDefaultLayout(draft, view)}
            onClick={() => setDraft(defaultLayout(view))}
          >
            {t.reset}
          </button>
          <button type="button" className={secondaryButtonClass} disabled={busy} onClick={onClose}>
            {strings.common.cancel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
