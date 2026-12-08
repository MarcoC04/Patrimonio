import { useState } from 'react';
import { DASHBOARD_VIEWS, isDashboardView, type DashboardView } from '../../domain/dashboardLayout';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { strings } from '../../ui/strings';

/** Preferenza di aspetto (non sono dati finanziari): resta sul dispositivo. */
const STORAGE_KEY = 'patrimonio_dashboard_view';

function loadView(): DashboardView {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isDashboardView(stored) ? stored : 'general';
  } catch {
    // Archivio bloccato (navigazione privata): si parte dalla vista generale.
    return 'general';
  }
}

function saveView(view: DashboardView): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, view);
  } catch {
    // Non si riesce a salvare: la scelta vale comunque finché l'app resta aperta.
  }
}

/** Vista scelta (generale, spese, entrate) e il suo selettore a tre pulsanti. */
export function useDashboardView(): [DashboardView, (view: DashboardView) => void] {
  const [view, setView] = useState<DashboardView>(loadView);
  const change = (next: DashboardView) => {
    setView(next);
    saveView(next);
  };
  return [view, change];
}

export function ViewSwitch({
  view,
  onChange,
}: {
  view: DashboardView;
  onChange: (view: DashboardView) => void;
}) {
  return (
    <SegmentedControl
      label={strings.dashboard.views.label}
      value={view}
      onChange={onChange}
      options={DASHBOARD_VIEWS.map((v) => ({ value: v, label: strings.dashboard.views[v] }))}
      className="w-full sm:w-auto [&>button]:min-h-11"
    />
  );
}
