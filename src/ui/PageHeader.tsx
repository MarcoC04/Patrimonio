import type { ReactNode } from 'react';
import type { NavKey } from '../app/navigation';
import { NotificationBell } from '../app/NotificationBell';
import { todayLongIt } from '../domain/dates';
import { NavIcon } from './icons';
import { PrivacyToggle } from './privacy';

interface PageHeaderProps {
  /** Icona della sezione (la stessa della navigazione). */
  icon: NavKey;
  title: string;
  /** Mostra la campanella delle notifiche: solo nelle sezioni dove serve (Dashboard e Movimenti). */
  showBell?: boolean;
  /** Pulsanti circolari di azione (es. aggiungi), subito a sinistra della campanella. */
  actions?: ReactNode;
  /** Elemento a destra (di solito la data); se manca si mostra la data di oggi. */
  right?: ReactNode;
}

/** Intestazione di pagina: icona e titolo a sinistra; a destra, sulla stessa riga, la data di oggi e (dove serve) la campanella. */
export function PageHeader({ icon, title, showBell = false, actions, right }: PageHeaderProps) {
  return (
    <header className="mb-5 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-surface-2 text-accent">
          <NavIcon name={icon} />
        </span>
        <h1 className="truncate text-2xl font-bold leading-tight">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {right ?? (
          <p className="hidden rounded-xl border border-line bg-surface px-3 py-2 text-sm text-muted md:block">
            {todayLongIt()}
          </p>
        )}
        {actions}
        {/* Nelle Impostazioni non ci sono importi da nascondere */}
        {icon !== 'settings' && <PrivacyToggle />}
        {showBell && <NotificationBell />}
      </div>
    </header>
  );
}
