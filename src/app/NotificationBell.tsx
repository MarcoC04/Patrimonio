import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { ActionIcon } from '../ui/icons';
import { Popover } from '../ui/Popover';
import { buttonClass } from '../ui/styles';
import { strings } from '../ui/strings';
import { useData } from './DataProvider';

const t = strings.notifications;

/** Il numero sul pallino rosso non supera 99: oltre si scrive "99+". */
const MAX_SHOWN = 99;

/**
 * Campanella delle notifiche con il numero in rosso. Per ora segnala i movimenti senza categoria
 * (giroconti esclusi): dal pannello si va all'elenco già filtrato. Senza dati pronti non mostra
 * nessun numero.
 */
export function NotificationBell() {
  const { state } = useData();
  const navigate = useNavigate();

  const uncategorized = useMemo(
    () =>
      state.status === 'ready'
        ? state.data.transactions.filter(
            (tx) => tx.category_id === null && tx.transfer_group_id === null,
          ).length
        : 0,
    [state],
  );

  return (
    <Popover
      buttonLabel={uncategorized > 0 ? t.buttonWith(uncategorized) : t.button}
      panelLabel={t.title}
      button={
        <>
          <ActionIcon name="bell" />
          {uncategorized > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-expense px-1 text-[11px] font-bold leading-none text-on-accent"
            >
              {uncategorized > MAX_SHOWN ? `${MAX_SHOWN}+` : uncategorized}
            </span>
          )}
        </>
      }
    >
      {(close) => (
        <>
          <h2 className="mb-3 text-base font-semibold">{t.title}</h2>
          {uncategorized === 0 ? (
            <p className="text-sm text-muted">{t.none}</p>
          ) : (
            <div>
              <p className="font-semibold">{t.uncategorized(uncategorized)}</p>
              <p className="mb-3 text-sm text-muted">{t.uncategorizedText}</p>
              <button
                type="button"
                className={buttonClass}
                onClick={() => {
                  close();
                  navigate('/movimenti', { state: { showUncategorized: true } });
                }}
              >
                {t.open}
              </button>
            </div>
          )}
        </>
      )}
    </Popover>
  );
}
