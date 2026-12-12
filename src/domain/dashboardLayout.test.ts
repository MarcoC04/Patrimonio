import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LAYOUT,
  LAYOUT_META_KEY,
  defaultLayout,
  layoutMetaKey,
  WIDGET_IDS,
  isDefaultLayout,
  moveWidget,
  moveWidgetTo,
  parseLayout,
  serializeLayout,
  setWidgetHidden,
  visibleWidgets,
  widgetsForView,
} from './dashboardLayout';

describe('parseLayout', () => {
  it('senza valore salvato, o con testo rovinato, torna l ordine iniziale', () => {
    expect(parseLayout(undefined)).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout('')).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout('non è json')).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout('42')).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout('null')).toEqual(DEFAULT_LAYOUT);
  });

  it('rilegge ciò che serializeLayout ha scritto', () => {
    const layout = setWidgetHidden(moveWidget(DEFAULT_LAYOUT, 'kpis', -1), 'income', true);
    expect(parseLayout(serializeLayout(layout))).toEqual(layout);
  });

  it('ignora riquadri sconosciuti e doppioni; i nuovi mancanti vanno in coda e restano visibili', () => {
    const raw = JSON.stringify({
      order: ['trend', 'sconosciuto', 'wealth', 'trend'],
      hidden: ['wealth', 'wealth', 'altro'],
    });
    const layout = parseLayout(raw);
    // trend e wealth nell'ordine scritto, poi gli altri nell'ordine iniziale.
    expect(layout.order.slice(0, 2)).toEqual(['trend', 'wealth']);
    expect(layout.order).toHaveLength(WIDGET_IDS.length);
    expect(new Set(layout.order).size).toBe(WIDGET_IDS.length);
    expect(layout.hidden).toEqual(['wealth']);
  });
});

describe('moveWidget e setWidgetHidden', () => {
  it('sposta di una posizione e non esce dai bordi', () => {
    const down = moveWidget(DEFAULT_LAYOUT, 'wealth', 1);
    expect(down.order.slice(0, 3)).toEqual(['wealthDonut', 'wealth', 'trend']);
    expect(moveWidget(DEFAULT_LAYOUT, 'wealth', -1)).toBe(DEFAULT_LAYOUT);
    const last = DEFAULT_LAYOUT.order[DEFAULT_LAYOUT.order.length - 1];
    if (!last) throw new Error('elenco vuoto');
    expect(moveWidget(DEFAULT_LAYOUT, last, 1)).toBe(DEFAULT_LAYOUT);
  });

  it('non modifica l oggetto di partenza', () => {
    const before = JSON.stringify(DEFAULT_LAYOUT);
    moveWidget(DEFAULT_LAYOUT, 'trend', 1);
    setWidgetHidden(DEFAULT_LAYOUT, 'trend', true);
    expect(JSON.stringify(DEFAULT_LAYOUT)).toBe(before);
  });

  it('nascondere e mostrare di nuovo non lascia doppioni', () => {
    const hidden = setWidgetHidden(setWidgetHidden(DEFAULT_LAYOUT, 'flow', true), 'flow', true);
    expect(hidden.hidden).toEqual(['flow']);
    expect(setWidgetHidden(hidden, 'flow', false).hidden).toEqual([]);
  });
});

describe('visibleWidgets e isDefaultLayout', () => {
  it('mostra i riquadri non nascosti nell ordine scelto', () => {
    const layout = setWidgetHidden(moveWidget(DEFAULT_LAYOUT, 'wealth', 1), 'drivers', true);
    const shown = visibleWidgets(layout);
    expect(shown).not.toContain('drivers');
    expect(shown.slice(0, 2)).toEqual(['wealthDonut', 'wealth']);
  });

  it('riconosce l ordine iniziale', () => {
    expect(isDefaultLayout(DEFAULT_LAYOUT)).toBe(true);
    expect(isDefaultLayout(moveWidget(DEFAULT_LAYOUT, 'trend', 1))).toBe(false);
    expect(isDefaultLayout(setWidgetHidden(DEFAULT_LAYOUT, 'trend', true))).toBe(false);
  });
});

describe('moveWidgetTo', () => {
  const order = DEFAULT_LAYOUT.order;

  it('porta un riquadro in una posizione precisa, spostando gli altri', () => {
    const moved = moveWidgetTo(DEFAULT_LAYOUT, 'kpis', 0);
    expect(moved.order.slice(0, 3)).toEqual(['kpis', order[0], order[1]]);
    expect(moved.order).toHaveLength(order.length);
  });

  it('verso il fondo e oltre i bordi si ferma all’ultimo posto', () => {
    const moved = moveWidgetTo(DEFAULT_LAYOUT, 'wealth', 999);
    expect(moved.order[moved.order.length - 1]).toBe('wealth');
    expect(moveWidgetTo(DEFAULT_LAYOUT, 'trend', -5).order[0]).toBe('trend');
  });

  it('stessa posizione o riquadro sconosciuto: nessun cambiamento', () => {
    expect(moveWidgetTo(DEFAULT_LAYOUT, 'wealth', 0)).toBe(DEFAULT_LAYOUT);
  });
});

describe('widgetsForView', () => {
  it('Generale: patrimonio, conti e confronto entrate/spese; con la classifica a confronto', () => {
    expect(widgetsForView(DEFAULT_LAYOUT.order, 'general')).toEqual([
      'wealth',
      'wealthDonut',
      'trend',
      'drivers',
      'kpis',
      'flow',
      'ranking',
      'accounts',
      'investments',
    ]);
  });

  it('Spese ed Entrate hanno gli stessi tipi di riquadro, nell ordine scelto', () => {
    const ids = DEFAULT_LAYOUT.order;
    expect(widgetsForView(ids, 'expenses')).toEqual(['expenses', 'month', 'ranking']);
    expect(widgetsForView(ids, 'income')).toEqual(['income', 'month', 'ranking']);
    expect(widgetsForView(['ranking', 'income', 'kpis'], 'income')).toEqual(['ranking', 'income']);
  });

  it('ogni riquadro compare in almeno una vista', () => {
    for (const id of WIDGET_IDS) {
      const seen = (['general', 'expenses', 'income'] as const).some((view) =>
        widgetsForView([id], view).includes(id),
      );
      expect(seen).toBe(true);
    }
  });
});

describe('layout per vista', () => {
  it('ogni vista ha solo i propri riquadri, nello stesso ordine in Spese ed Entrate', () => {
    expect(parseLayout(undefined, 'expenses').order).toEqual(['expenses', 'month', 'ranking']);
    expect(parseLayout(undefined, 'income').order).toEqual(['income', 'month', 'ranking']);
  });

  it('ignora i riquadri di altre viste e aggiunge in coda quelli mancanti', () => {
    const raw = JSON.stringify({ order: ['ranking', 'kpis', 'income'], hidden: ['kpis', 'month'] });
    const layout = parseLayout(raw, 'income');
    expect(layout.order).toEqual(['ranking', 'income', 'month']);
    expect(layout.hidden).toEqual(['month']);
  });

  it('chiavi diverse per vista, Generale con quella storica; ripristino per vista', () => {
    expect(layoutMetaKey('general')).toBe(LAYOUT_META_KEY);
    expect(layoutMetaKey('expenses')).not.toBe(layoutMetaKey('income'));
    expect(isDefaultLayout(defaultLayout('income'), 'income')).toBe(true);
    expect(isDefaultLayout(moveWidget(defaultLayout('income'), 'month', -1), 'income')).toBe(false);
  });
});
