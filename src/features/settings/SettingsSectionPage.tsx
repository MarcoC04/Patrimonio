import { Link, Navigate, useParams } from 'react-router';
import { ActionIcon } from '../../ui/icons';
import { PageHeader } from '../../ui/PageHeader';
import { secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';
import { AccountsCard } from '../accounts/AccountsCard';
import { CategoriesCard } from '../categories/CategoriesCard';
import { DataGate } from '../DataGate';
import { AboutCard } from './AboutCard';
import { AppearanceCard } from './AppearanceCard';
import { ConnectionCard } from './ConnectionCard';
import { ExportCard } from './ExportCard';
import { PinCard } from './PinCard';
import { SETTINGS_SECTIONS, type SettingsSectionKey } from './sections';

/** Contenuto di ogni voce: i riquadri che prima stavano tutti insieme nella stessa pagina. */
function SectionBody({ section }: { section: SettingsSectionKey }) {
  switch (section) {
    case 'connection':
      return <ConnectionCard />;
    case 'accounts':
      return <DataGate title={strings.accounts.title}>{() => <AccountsCard />}</DataGate>;
    case 'categories':
      return <DataGate title={strings.categories.title}>{() => <CategoriesCard />}</DataGate>;
    case 'appearance':
      return <AppearanceCard />;
    case 'pin':
      return <PinCard />;
    case 'export':
      return <ExportCard />;
    case 'about':
      return <AboutCard />;
  }
}

/** Una voce delle Impostazioni, con il ritorno all'elenco. Un indirizzo sconosciuto torna all'elenco. */
export function SettingsSectionPage() {
  const { section: path } = useParams();
  const section = SETTINGS_SECTIONS.find((s) => s.path === path);
  if (!section) return <Navigate to="/impostazioni" replace />;

  const text = strings.settingsList.sections[section.key];
  return (
    <>
      <Link to="/impostazioni" className={`${secondaryButtonClass} mb-4 gap-1 no-underline`}>
        <ActionIcon name="back" />
        {strings.settingsList.back}
      </Link>
      <PageHeader icon="settings" title={text.title} />
      <SectionBody section={section.key} />
    </>
  );
}
