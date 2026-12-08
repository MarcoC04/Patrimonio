import { useEffect, useRef, useState, type ReactNode } from 'react';

interface PopoverProps {
  /** Nome del pulsante per i lettori di schermo (il contenuto è solo un'icona). */
  buttonLabel: string;
  /** Nome del pannello che si apre. */
  panelLabel: string;
  /** Contenuto del pulsante circolare (icona ed eventuale indicatore). */
  button: ReactNode;
  /** Contenuto del pannello; riceve la funzione per chiuderlo. */
  children: (close: () => void) => ReactNode;
}

/** Pulsante circolare che apre un pannello a discesa. Si chiude con Esc o toccando fuori. */
export function Popover({ buttonLabel, panelLabel, button, children }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-label={buttonLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`relative grid size-11 place-items-center rounded-full border bg-surface-2 text-fg transition-colors hover:text-accent ${
          open ? 'border-accent text-accent' : 'border-control'
        }`}
      >
        {button}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={panelLabel}
          className="absolute right-0 top-full z-30 mt-2 max-h-[75dvh] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-line p-4 shadow-xl shadow-black/40 glass-panel"
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
