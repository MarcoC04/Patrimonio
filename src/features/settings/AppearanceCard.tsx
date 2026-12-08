import { useState } from 'react';
import {
  DEFAULT_APPEARANCE,
  INTENSITIES,
  applyAppearance,
  loadAppearance,
  saveAppearance,
  type Appearance,
} from '../../ui/appearance';
import { Card } from '../../ui/Card';
import { secondaryButtonClass, segmentClass } from '../../ui/styles';
import { strings } from '../../ui/strings';

const t = strings.appearance;

/** Interruttore con etichetta e spiegazione: stato scritto ("Acceso"/"Spento"), non solo colorato. */
function Switch({
  label,
  hint,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={`flex min-h-14 items-center justify-between gap-4 border-b border-line-soft py-2 last:border-b-0 ${
        disabled ? 'opacity-50' : ''
      }`}
    >
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <span className="text-xs text-muted">{checked ? 'Acceso' : 'Spento'}</span>
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="size-6 accent-[var(--color-accent)]"
        />
      </span>
    </label>
  );
}

/** Impostazioni dell'aspetto (Liquid Glass): si applicano subito e si ricordano su questo dispositivo. */
export function AppearanceCard() {
  const [appearance, setAppearance] = useState<Appearance>(() => loadAppearance());

  const update = (patch: Partial<Appearance>) => {
    const next = { ...appearance, ...patch };
    setAppearance(next);
    applyAppearance(next);
    saveAppearance(next);
  };

  return (
    <>
      <Card title={t.title} className="mb-4">
        <p className="mb-3 text-sm text-muted">{t.intro}</p>

        <Switch
          label={t.glass}
          hint={t.glassHint}
          checked={appearance.glass}
          onChange={(glass) => update({ glass })}
        />

        <div className={`py-3 ${appearance.glass ? '' : 'opacity-50'}`}>
          <p className="font-medium">{t.intensity}</p>
          <p className="mb-2 text-xs text-muted">{t.intensityHint}</p>
          <div
            role="group"
            aria-label={t.intensity}
            className="flex gap-1 rounded-xl border border-line bg-surface-2 p-1"
          >
            {INTENSITIES.map((level) => (
              <button
                key={level}
                type="button"
                disabled={!appearance.glass}
                aria-pressed={appearance.intensity === level}
                className={`${segmentClass(appearance.intensity === level)} flex-1`}
                onClick={() => update({ intensity: level })}
              >
                {t.levels[level]}
              </button>
            ))}
          </div>
        </div>

        <Switch
          label={t.highlights}
          hint={t.highlightsHint}
          checked={appearance.highlights}
          disabled={!appearance.glass}
          onChange={(highlights) => update({ highlights })}
        />
        <Switch
          label={t.glow}
          hint={t.glowHint}
          checked={appearance.glow}
          onChange={(glow) => update({ glow })}
        />

        <p className="mt-3 text-xs text-muted">{t.systemNote}</p>
        <button
          type="button"
          className={`${secondaryButtonClass} mt-3`}
          onClick={() => update({ ...DEFAULT_APPEARANCE })}
        >
          {t.reset}
        </button>
      </Card>

      <Card title={t.preview}>
        <p className="text-sm text-muted">{t.previewText}</p>
      </Card>
    </>
  );
}
