import { useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '../../ui/PageHeader';
import { buttonClass, secondaryButtonClass } from '../../ui/styles';
import { strings } from '../../ui/strings';
import { DataGate } from '../DataGate';
import { ImportFlow } from './ImportFlow';

const t = strings.importStatement;

/** Sezione "Importa": conto → file → controllo → conferma. Dopo la conferma si può ripartire. */
export function ImportPage() {
  const [success, setSuccess] = useState<string | null>(null);
  // Cambiando la chiave il flusso riparte da zero (nuovo file, nuovo conto).
  const [round, setRound] = useState(0);

  return (
    <>
      <PageHeader icon="import" title={strings.nav.import} subtitle={strings.subtitles.import} />
      <DataGate title={strings.nav.import}>
        {(data) =>
          success ? (
            <section className="rounded-lg border border-income bg-surface-2 p-4">
              <p role="status" className="mb-4 font-semibold text-income">
                {success}
              </p>
              <div className="flex flex-wrap gap-2">
                <Link to="/movimenti" className={`${buttonClass} no-underline`}>
                  {t.goToMovements}
                </Link>
                <button
                  type="button"
                  className={secondaryButtonClass}
                  onClick={() => {
                    setSuccess(null);
                    setRound((r) => r + 1);
                  }}
                >
                  {t.anotherOne}
                </button>
              </div>
            </section>
          ) : (
            <ImportFlow key={round} data={data} onDone={setSuccess} />
          )
        }
      </DataGate>
    </>
  );
}
