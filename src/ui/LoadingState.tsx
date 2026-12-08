import { strings } from './strings';

/**
 * Attesa del caricamento: un cerchio che gira al centro e la sola parola "Caricamento". Senza
 * timer né calcoli, così non pesa sul caricamento. Con "riduci movimento" il cerchio resta fermo.
 */
export function LoadingState() {
  return (
    <div role="status" aria-live="polite" className="grid min-h-[60dvh] place-items-center p-6">
      <div className="flex flex-col items-center gap-4">
        <span
          aria-hidden="true"
          className="size-16 rounded-full border-4 border-line border-t-accent motion-safe:animate-spin"
        />
        <p className="text-sm font-medium text-muted">{strings.common.loading}</p>
      </div>
    </div>
  );
}
