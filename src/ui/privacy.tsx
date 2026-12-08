import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { setMoneyMasked } from '../domain/money';
import { ActionIcon } from './icons';
import { strings } from './strings';

/** Preferenza di aspetto (non sono dati finanziari): resta sul dispositivo. */
const STORAGE_KEY = 'patrimonio_hide_values';

/** Legge se i valori erano nascosti all'ultima chiusura (senza archivio: visibili). */
export function loadHideValues(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    // Archivio bloccato (navigazione privata, dati del sito disattivati): si parte con i valori visibili.
    return false;
  }
}

function saveHideValues(hidden: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, hidden ? '1' : '0');
  } catch {
    // Non si riesce a salvare: la scelta vale comunque fino alla chiusura dell'app.
  }
}

interface PrivacyApi {
  hidden: boolean;
  toggle(): void;
}

const PrivacyContext = createContext<PrivacyApi | null>(null);

/** Tiene lo stato "valori nascosti" e lo applica agli importi di tutta l'app. */
export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(() => {
    const initial = loadHideValues();
    // Va impostato prima del primo disegno, altrimenti gli importi comparirebbero per un istante.
    setMoneyMasked(initial);
    return initial;
  });

  const toggle = useCallback(() => {
    setHidden((current) => {
      const next = !current;
      setMoneyMasked(next);
      saveHideValues(next);
      return next;
    });
  }, []);

  const api = useMemo(() => ({ hidden, toggle }), [hidden, toggle]);
  return <PrivacyContext.Provider value={api}>{children}</PrivacyContext.Provider>;
}

export function usePrivacy(): PrivacyApi {
  const context = useContext(PrivacyContext);
  if (!context) throw new Error('usePrivacy va usato dentro PrivacyProvider.');
  return context;
}

/** Occhio per nascondere o mostrare gli importi. Lo stato è scritto nel nome, non solo nell'icona. */
export function PrivacyToggle() {
  const { hidden, toggle } = usePrivacy();
  const label = hidden ? strings.privacy.show : strings.privacy.hide;
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={hidden}
      title={label}
      onClick={toggle}
      className={`grid size-11 shrink-0 place-items-center rounded-full border transition-colors ${
        hidden
          ? 'border-accent bg-accent/15 text-fg'
          : 'border-control bg-surface-2 text-muted hover:text-fg'
      }`}
    >
      <ActionIcon name={hidden ? 'eyeOff' : 'eye'} />
    </button>
  );
}
