import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { strings } from './strings';

interface ModalProps {
  /** Nome della finestra per i lettori di schermo; il titolo visibile lo scrive il contenuto. */
  title: string;
  /** Chiusura dalla croce o con Esc. Un tocco fuori dalla finestra non chiude: si perderebbero i dati scritti. */
  onClose: () => void;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Soprapagina: sul telefono occupa tutto lo schermo, sul computer è una finestra al centro.
 * Blocca lo scorrimento della pagina sotto, tiene la tastiera dentro la finestra e, alla chiusura,
 * riporta il focus sull'elemento che l'aveva aperta.
 */
export function Modal({ title, onClose, children }: ModalProps) {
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
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/70 md:items-center md:p-6">
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex max-h-dvh w-full flex-col overflow-y-auto bg-surface outline-none md:max-w-xl md:rounded-2xl md:border md:border-line md:shadow-2xl md:shadow-black/50"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2">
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
        {/* I moduli portano già bordo e titolo: dentro la finestra si tolgono per non doppiare. */}
        <div className="p-4 [&>form]:mb-0 [&>form]:rounded-none [&>form]:border-0 [&>form]:p-0 [&>section]:mb-0 [&>section]:rounded-none [&>section]:border-0 [&>section]:p-0">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
