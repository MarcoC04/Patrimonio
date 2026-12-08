import { Link } from 'react-router';
import { ActionIcon } from '../../ui/icons';
import { PageHeader } from '../../ui/PageHeader';
import { strings } from '../../ui/strings';
import { SETTINGS_SECTIONS } from './sections';

/** Impostazioni come elenco: toccando una voce si apre la schermata con la sua funzione. */
export function SettingsPage() {
  return (
    <>
      <PageHeader
        icon="settings"
        title={strings.pages.settings.title}
        subtitle={strings.subtitles.settings}
      />
      <nav aria-label={strings.pages.settings.title}>
        <ul className="card divide-y divide-line-soft overflow-hidden">
          {SETTINGS_SECTIONS.map((section) => {
            const text = strings.settingsList.sections[section.key];
            return (
              <li key={section.path}>
                <Link
                  to={`/impostazioni/${section.path}`}
                  className="flex min-h-16 items-center gap-3 px-4 py-3 text-fg no-underline transition-colors hover:bg-surface-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{text.title}</span>
                    <span className="block text-sm text-muted">{text.description}</span>
                  </span>
                  <span className="text-muted">
                    <ActionIcon name="chevron" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
