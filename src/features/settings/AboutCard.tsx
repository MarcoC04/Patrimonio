import { useState } from 'react';
import { buildId, checkForUpdates } from '../../app/updates';
import { lastRequest } from '../../data/requestStats';
import { Card } from '../../ui/Card';
import { secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';

/** Quale versione gira su questo dispositivo, e un controllo manuale degli aggiornamenti. */
export function AboutCard() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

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
      {done && (
        <p role="status" className="mt-3 text-sm text-fg">
          {strings.about.checked}
        </p>
      )}
    </Card>
  );
}
