/**
 * Riquadri della Dashboard: ordine e visibilità scelti dall'utente. Funzioni pure. La scelta si
 * salva in `_meta` (chiave `dashboard_layout`, JSON) così è la stessa su PC e telefono; sono solo
 * preferenze di aspetto, non dati finanziari.
 */

export const WIDGET_IDS = [
  'wealth',
  'wealthDonut',
  'trend',
  'drivers',
  'kpis',
  'expenses',
  'income',
  'month',
  'flow',
  'ranking',
  'accounts',
  'investments',
] as const;

export type WidgetId = (typeof WIDGET_IDS)[number];

export interface DashboardLayout {
  /** Tutti i riquadri, nell'ordine scelto (anche quelli nascosti). */
  order: WidgetId[];
  /** Riquadri che non si mostrano. */
  hidden: WidgetId[];
}

export const LAYOUT_META_KEY = 'dashboard_layout';

export const DEFAULT_LAYOUT: DashboardLayout = { order: [...WIDGET_IDS], hidden: [] };

const isWidgetId = (value: unknown): value is WidgetId =>
  typeof value === 'string' && (WIDGET_IDS as readonly string[]).includes(value);

/**
 * Legge la scelta salvata. Tollerante: testo vuoto o rovinato → ordine iniziale; riquadri
 * sconosciuti (di una versione futura o passata) ignorati; riquadri nuovi, mancanti nella scelta,
 * messi in coda e visibili, così un aggiornamento dell'app non li nasconde.
 */
export function parseLayout(raw: string | undefined): DashboardLayout {
  if (!raw) return { order: [...DEFAULT_LAYOUT.order], hidden: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Valore scritto a mano o rovinato: si riparte dall'ordine iniziale invece di bloccare l'app.
    return { order: [...DEFAULT_LAYOUT.order], hidden: [] };
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return { order: [...DEFAULT_LAYOUT.order], hidden: [] };
  }
  const { order, hidden } = parsed as { order?: unknown; hidden?: unknown };
  const known = Array.isArray(order) ? order.filter(isWidgetId) : [];
  const unique = known.filter((id, index) => known.indexOf(id) === index);
  const missing = WIDGET_IDS.filter((id) => !unique.includes(id));
  const hiddenIds = Array.isArray(hidden) ? hidden.filter(isWidgetId) : [];
  return {
    order: [...unique, ...missing],
    hidden: hiddenIds.filter((id, index) => hiddenIds.indexOf(id) === index),
  };
}

export function serializeLayout(layout: DashboardLayout): string {
  return JSON.stringify({ order: layout.order, hidden: layout.hidden });
}

/** Sposta un riquadro di una posizione (-1 = prima, 1 = dopo) nell'elenco completo. */
export function moveWidget(
  layout: DashboardLayout,
  id: WidgetId,
  direction: -1 | 1,
): DashboardLayout {
  const from = layout.order.indexOf(id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= layout.order.length) return layout;
  const order = [...layout.order];
  const [moved] = order.splice(from, 1);
  if (moved === undefined) return layout;
  order.splice(to, 0, moved);
  return { ...layout, order };
}

/** Porta un riquadro in una posizione precisa dell'elenco (0 = primo); fuori misura si ferma ai bordi. */
export function moveWidgetTo(
  layout: DashboardLayout,
  id: WidgetId,
  toIndex: number,
): DashboardLayout {
  const from = layout.order.indexOf(id);
  if (from < 0) return layout;
  const to = Math.max(0, Math.min(layout.order.length - 1, toIndex));
  if (to === from) return layout;
  const order = [...layout.order];
  order.splice(from, 1);
  order.splice(to, 0, id);
  return { ...layout, order };
}

export function setWidgetHidden(
  layout: DashboardLayout,
  id: WidgetId,
  hide: boolean,
): DashboardLayout {
  const hidden = layout.hidden.filter((h) => h !== id);
  return { ...layout, hidden: hide ? [...hidden, id] : hidden };
}

/** I riquadri da mostrare, nell'ordine scelto. */
export function visibleWidgets(layout: DashboardLayout): WidgetId[] {
  return layout.order.filter((id) => !layout.hidden.includes(id));
}

export function isDefaultLayout(layout: DashboardLayout): boolean {
  return (
    layout.hidden.length === 0 &&
    layout.order.every((id, index) => id === DEFAULT_LAYOUT.order[index])
  );
}

/** Vista della Dashboard: tutto, solo le spese o solo le entrate. */
export const DASHBOARD_VIEWS = ['general', 'expenses', 'income'] as const;
export type DashboardView = (typeof DASHBOARD_VIEWS)[number];

/**
 * Riquadri di ogni vista. Generale: patrimonio, conti e il confronto entrate/spese; Spese ed
 * Entrate: il dettaglio di una sola cosa (spese per categoria o azienda, classifica, ecc.).
 */
const VIEW_WIDGETS: Record<DashboardView, readonly WidgetId[]> = {
  general: [
    'wealth',
    'wealthDonut',
    'trend',
    'drivers',
    'kpis',
    'flow',
    'ranking',
    'accounts',
    'investments',
  ],
  expenses: ['expenses', 'month', 'ranking'],
  income: ['income', 'month', 'ranking'],
};

/** Toglie dai riquadri visibili quelli che la vista scelta non prevede; l'ordine non cambia. */
export function widgetsForView(ids: readonly WidgetId[], view: DashboardView): WidgetId[] {
  const allowed = VIEW_WIDGETS[view];
  return ids.filter((id) => allowed.includes(id));
}

export const isDashboardView = (value: unknown): value is DashboardView =>
  typeof value === 'string' && (DASHBOARD_VIEWS as readonly string[]).includes(value);
