import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Modal } from './Modal';
import { dangerButtonClass, buttonClass, secondaryButtonClass } from './styles';
import { strings } from './strings';

export interface ConfirmOptions {
  /** La domanda, chiara su cosa succede ("Eliminare il movimento?"). */
  title: string;
  /** Dettagli e conseguenze (cosa viene toccato, se si può annullare). */
  message?: string;
  /** Testo del pulsante di conferma: il verbo dell'azione ("Elimina"), non un generico "Sì". */
  confirmLabel?: string;
  /** Azione distruttiva: il pulsante di conferma è rosso e il focus parte su "Annulla". */
  danger?: boolean;
}

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

/**
 * Conferme nell'app al posto delle finestre grigie del browser: stesso stile del resto, testo
 * che spiega cosa succede, pulsante col verbo giusto. `useConfirm()` restituisce una funzione che
 * si attende (`if (!(await confirm({...}))) return;`).
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<{
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
  } | null>(null);

  const confirm = useCallback<Confirm>(
    (options) => new Promise<boolean>((resolve) => setPending({ options, resolve })),
    [],
  );
  const value = useMemo(() => confirm, [confirm]);

  const finish = (answer: boolean) => {
    pending?.resolve(answer);
    setPending(null);
  };

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {pending && (
        <Modal title={pending.options.title} compact onClose={() => finish(false)}>
          <div role="alertdialog" aria-label={pending.options.title}>
            <h2 className="mb-2 text-lg font-semibold">{pending.options.title}</h2>
            {pending.options.message && (
              <p className="mb-5 text-sm text-muted">{pending.options.message}</p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className={secondaryButtonClass}
                autoFocus={pending.options.danger === true}
                onClick={() => finish(false)}
              >
                {strings.feedback.cancel}
              </button>
              <button
                type="button"
                className={pending.options.danger ? dangerButtonClass : buttonClass}
                onClick={() => finish(true)}
              >
                {pending.options.confirmLabel ?? strings.feedback.confirm}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm va usato dentro ConfirmProvider.');
  return confirm;
}
