/**
 * Aspetto dell'app (stile "Liquid Glass"): superfici di vetro semitrasparente con sfocatura,
 * riflessi sui bordi e uno sfondo con aloni di colore da rifrangere. Sono solo preferenze di
 * aspetto, non dati finanziari: stanno nel browser del dispositivo (localStorage), quindi ogni
 * dispositivo può avere la sua. Funzioni pure per leggere e calcolare, più due funzioni che
 * toccano il documento.
 */

export type GlassIntensity = 'soft' | 'medium' | 'strong';

export interface Appearance {
  /** Superfici di vetro. Spento: riquadri pieni, come prima. */
  glass: boolean;
  /** Quanto vetro: sfocatura e trasparenza. */
  intensity: GlassIntensity;
  /** Riflesso chiaro sul bordo dei riquadri. */
  highlights: boolean;
  /** Aloni di colore sullo sfondo, che il vetro sfoca e rifrange. */
  glow: boolean;
}

export const DEFAULT_APPEARANCE: Appearance = {
  glass: true,
  intensity: 'medium',
  highlights: true,
  glow: true,
};

export const APPEARANCE_KEY = 'patrimonio_appearance';

export const INTENSITIES: readonly GlassIntensity[] = ['soft', 'medium', 'strong'];

/** Sfocatura (px), quota di colore pieno (più alta = più opaco) e saturazione per ogni livello. */
export const GLASS_LEVELS: Record<
  GlassIntensity,
  { blurPx: number; alpha: number; saturate: number }
> = {
  soft: { blurPx: 12, alpha: 0.64, saturate: 1.3 },
  medium: { blurPx: 22, alpha: 0.44, saturate: 1.6 },
  strong: { blurPx: 34, alpha: 0.3, saturate: 1.9 },
};

const isIntensity = (value: unknown): value is GlassIntensity =>
  typeof value === 'string' && (INTENSITIES as readonly string[]).includes(value);

/** Legge la scelta salvata; testo vuoto, rovinato o con valori strani → si riparte dai predefiniti. */
export function parseAppearance(raw: string | null | undefined): Appearance {
  if (!raw) return { ...DEFAULT_APPEARANCE };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Valore scritto a mano o rovinato: si usano i predefiniti invece di bloccare l'app.
    return { ...DEFAULT_APPEARANCE };
  }
  if (typeof parsed !== 'object' || parsed === null) return { ...DEFAULT_APPEARANCE };
  const value = parsed as Record<string, unknown>;
  return {
    glass: typeof value.glass === 'boolean' ? value.glass : DEFAULT_APPEARANCE.glass,
    intensity: isIntensity(value.intensity) ? value.intensity : DEFAULT_APPEARANCE.intensity,
    highlights:
      typeof value.highlights === 'boolean' ? value.highlights : DEFAULT_APPEARANCE.highlights,
    glow: typeof value.glow === 'boolean' ? value.glow : DEFAULT_APPEARANCE.glow,
  };
}

export function serializeAppearance(appearance: Appearance): string {
  return JSON.stringify(appearance);
}

/** Variabili CSS e attributi del documento che descrivono l'aspetto scelto. */
export function appearanceStyle(appearance: Appearance): {
  vars: Record<string, string>;
  attributes: Record<string, string>;
} {
  const level = GLASS_LEVELS[appearance.intensity];
  return {
    vars: {
      '--glass-blur': `${level.blurPx}px`,
      '--glass-alpha': String(level.alpha),
      '--glass-saturate': String(level.saturate),
      '--glass-highlight': appearance.highlights ? '1' : '0',
    },
    attributes: {
      'data-glass': appearance.glass ? 'on' : 'off',
      'data-glow': appearance.glow ? 'on' : 'off',
    },
  };
}

/** Legge l'aspetto salvato su questo dispositivo (senza archivio disponibile: predefiniti). */
export function loadAppearance(): Appearance {
  try {
    return parseAppearance(window.localStorage.getItem(APPEARANCE_KEY));
  } catch {
    // Archivio bloccato (navigazione privata, dati del sito disattivati): si usano i predefiniti.
    return { ...DEFAULT_APPEARANCE };
  }
}

export function saveAppearance(appearance: Appearance): void {
  try {
    window.localStorage.setItem(APPEARANCE_KEY, serializeAppearance(appearance));
  } catch {
    // Non si riesce a salvare: la scelta vale comunque fino alla chiusura dell'app.
  }
}

/** Applica l'aspetto al documento: subito, senza ricaricare la pagina. */
export function applyAppearance(appearance: Appearance): void {
  const { vars, attributes } = appearanceStyle(appearance);
  const root = document.documentElement;
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  for (const [name, value] of Object.entries(attributes)) root.setAttribute(name, value);
}
