import { addDaysIso } from '../../domain/dates';

/**
 * Titolo di un giorno nell'elenco dei movimenti: "Oggi", "Ieri", poi "Lunedì 2 marzo"
 * (con l'anno se non è quello in corso). `labels` porta le due parole fisse dalle stringhe.
 */
export function dayHeading(
  iso: string,
  today: string,
  labels: { today: string; yesterday: string },
): string {
  if (iso === today) return labels.today;
  if (iso === addDaysIso(today, -1)) return labels.yesterday;
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number);
  const sameYear = iso.slice(0, 4) === today.slice(0, 4);
  const text = new Intl.DateTimeFormat('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
