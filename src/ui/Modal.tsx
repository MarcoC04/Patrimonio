import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { strings } from './strings';

interface ModalProps {
  /** Nome della finestra per i lettori di schermo; il titolo visibile lo scrive il contenuto. */
  title: string;
  /** Chiusura dalla croce o con Esc. Un tocco fuori dalla finestra non chiude: si perderebbero i dati scritti. */
  onClose: () => void;
  /** Finestra piccola al centro anche sul telefono (conferme), senza barra del titolo. */
  compact?: boolean;
  /** Finestra che scende dall'alto (menu di scelta rapida), come un foglio. */
  fromTop?: boolean;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Soprapagina: sul telefono occupa tutto lo schermo, sul computer è una finestra al centro.
 * Blocca lo scorrimento della pagina sotto, tiene la tastiera dentro la finestra e, alla chiusura,
 * riporta il focus sull'elemento che l'aveva aperta.
 */
export function Modal({ title, onClose, compact = false, fromTop = false, children }: ModalProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  // Sempre l'ultima funzione di chiusura, senza rimontare gli effetti a ogni render.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === panel.current)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, []);

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-black/70 ${
        compact
          ? 'items-center p-4'
          : fromTop
            ? 'items-start md:p-6'
            : 'items-stretch md:items-center md:p-6'
      }`}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={compact ? undefined : titleId}
        aria-label={compact ? title : undefined}
        tabIndex={-1}
        className={`relative flex w-full flex-col overflow-y-auto outline-none glass-panel ${
          fromTop
            ? 'sheet-down max-h-[88dvh] rounded-b-3xl border-b border-line shadow-2xl shadow-black/50 md:max-w-xl md:rounded-3xl md:border'
            : ''
        } ${
          compact
            ? 'max-h-[85dvh] max-w-sm rounded-2xl border border-line shadow-2xl shadow-black/50'
            : fromTop
              ? ''
              : 'max-h-dvh md:max-w-xl md:rounded-2xl md:border md:border-line md:shadow-2xl md:shadow-black/50'
        }`}
      >
        {!compact && (
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line px-4 py-2 glass-sticky">
            <p id={titleId} className="min-w-0 truncate font-semibold">
              {title}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label={strings.common.close}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-control bg-surface-2 text-lg leading-none hover:text-accent"
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        )}
        {/* I moduli portano già bordo e titolo: dentro la finestra si tolgono per non doppiare. */}
        <div className="p-4 [&>form]:mb-0 [&>form]:rounded-none [&>form]:border-0 [&>form]:p-0 [&>section]:mb-0 [&>section]:rounded-none [&>section]:border-0 [&>section]:p-0">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
