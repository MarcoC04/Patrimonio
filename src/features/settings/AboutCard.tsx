import { useState } from 'react';
import { buildId, checkForUpdates } from '../../app/updates';
import { connection } from '../../app/connection';
import { lastRequest } from '../../data/requestStats';
import type { TabProfile } from '../../data/scriptRepository';
import { userMessage } from '../../ui/errors';
import { Card } from '../../ui/Card';
import { secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';

/** Quale versione gira su questo dispositivo, e un controllo manuale degli aggiornamenti. */
export function AboutCard() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [profile, setProfile] = useState<TabProfile[] | null>(null);
  const [profiling, setProfiling] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const measure = async () => {
    if (!connection.ok) return;
    setProfiling(true);
    setProfileError(null);
    try {
      setProfile(await connection.repository.profileTabs());
    } catch (error) {
      setProfileError(userMessage(error));
    } finally {
      setProfiling(false);
    }
  };

  const check = async () => {
    setBusy(true);
    setDone(false);
    try {
      await checkForUpdates();
      setDone(true);
    } finally {
      setBusy(false);
    }
  };

  const total = lastRequest('load');
  const read = lastRequest('read');
  const ping = lastRequest('ping');
  const readScript = lastRequest('read_script');

  return (
    <Card title={strings.about.title} className="mb-4">
      <p className="mb-3 text-sm">{strings.about.version(buildId())}</p>
      {total && (
        <p className="mb-3 text-sm text-muted">
          {strings.about.loadTimes(total.ms, read?.ms ?? null, ping?.ms ?? null)}
        </p>
      )}
      {readScript && (
        <p className="mb-3 text-sm text-muted">{strings.about.scriptTime(readScript.ms)}</p>
      )}
      <button
        type="button"
        className={secondaryButtonClass}
        disabled={busy}
        onClick={() => void check()}
      >
        {busy ? strings.about.checking : strings.about.check}
      </button>
      {connection.ok && (
        <div className="mt-4">
          <button
            type="button"
            className={secondaryButtonClass}
            disabled={profiling}
            onClick={() => void measure()}
          >
            {profiling ? strings.about.measuring : strings.about.measure}
          </button>
          {profileError && <p className="mt-2 text-sm text-expense">{profileError}</p>}
          {profile && (
            <table className="mt-3 w-full text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="py-1 font-medium">{strings.about.tabColumn}</th>
                  <th className="py-1 text-right font-medium">{strings.about.rowsColumn}</th>
                  <th className="py-1 text-right font-medium">{strings.about.totalColumn}</th>
                  <th className="py-1 text-right font-medium">{strings.about.scriptColumn}</th>
                </tr>
              </thead>
              <tbody>
                {profile.map((row) => (
                  <tr key={row.name} className="border-t border-line-soft">
                    <td className="py-1">{row.name}</td>
                    <td className="py-1 text-right">{row.rows}</td>
                    <td className="py-1 text-right">
                      {(row.ms / 1000).toFixed(1).replace('.', ',')}
                    </td>
                    <td className="py-1 text-right">
                      {row.scriptMs === null
                        ? '—'
                        : (row.scriptMs / 1000).toFixed(1).replace('.', ',')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {done && (
        <p role="status" className="mt-3 text-sm text-fg">
          {strings.about.checked}
        </p>
      )}
    </Card>
  );
}
