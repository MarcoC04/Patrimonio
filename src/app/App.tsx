import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router';
import { ImportPage } from '../features/import/ImportPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { SettingsSectionPage } from '../features/settings/SettingsSectionPage';
import { TransactionsPage } from '../features/transactions/TransactionsPage';
import { ConfirmProvider } from '../ui/Confirm';
import { ToastProvider } from '../ui/Toast';
import { FiltersProvider } from '../features/filters/FiltersProvider';
import { DataProvider } from './DataProvider';
import { LockProvider } from './LockProvider';
import { LockGate } from './PinScreen';
import { LoadingState } from '../ui/LoadingState';
import { PrivacyProvider } from '../ui/privacy';
import { Shell } from './Shell';

// Le pagine con i grafici (Recharts, la parte più pesante) si scaricano a parte: l'app parte
// subito e i dati iniziano a caricarsi mentre il resto arriva.
const DashboardPage = lazy(() =>
  import('../features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const InvestmentsPage = lazy(() =>
  import('../features/investments/InvestmentsPage').then((m) => ({ default: m.InvestmentsPage })),
);

/**
 * HashRouter: funziona su hosting statico (GitHub Pages) senza regole di riscrittura.
 * LockGate sta fuori da DataProvider: quando l'app si blocca, i dati in memoria vengono scartati.
 */
export function App() {
  return (
    <PrivacyProvider>
      <ConfirmProvider>
        <LockProvider>
          <LockGate>
            <ToastProvider>
              <DataProvider>
                <FiltersProvider>
                  <HashRouter>
                    <Suspense fallback={<LoadingState />}>
                      <Routes>
                        <Route element={<Shell />}>
                          <Route index element={<DashboardPage />} />
                          <Route path="movimenti" element={<TransactionsPage />} />
                          <Route path="importa" element={<ImportPage />} />
                          <Route path="investimenti" element={<InvestmentsPage />} />
                          <Route path="impostazioni" element={<SettingsPage />} />
                          <Route path="impostazioni/:section" element={<SettingsSectionPage />} />
                        </Route>
                      </Routes>
                    </Suspense>
                  </HashRouter>
                </FiltersProvider>
              </DataProvider>
            </ToastProvider>
          </LockGate>
        </LockProvider>
      </ConfirmProvider>
    </PrivacyProvider>
  );
}
