import { describe, expect, it } from 'vitest';
import {
  DEFAULT_APPEARANCE,
  GLASS_LEVELS,
  appearanceStyle,
  parseAppearance,
  serializeAppearance,
} from './appearance';

describe('parseAppearance', () => {
  it('senza scelta salvata, o con testo rovinato, vale quella predefinita', () => {
    expect(parseAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance('')).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance('{non json')).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance('42')).toEqual(DEFAULT_APPEARANCE);
  });

  it('legge quello che è stato salvato', () => {
    const chosen = { glass: false, intensity: 'strong', highlights: false, glow: false } as const;
    expect(parseAppearance(serializeAppearance(chosen))).toEqual(chosen);
  });

  it('un valore strano non rovina gli altri: si tiene il predefinito solo per quello', () => {
    const parsed = parseAppearance('{"glass":false,"intensity":"enorme","glow":"si"}');
    expect(parsed).toEqual({ ...DEFAULT_APPEARANCE, glass: false });
  });
});

describe('appearanceStyle', () => {
  it('il livello scelto decide sfocatura e trasparenza: più forte = più sfocato e più trasparente', () => {
    expect(GLASS_LEVELS.strong.blurPx).toBeGreaterThan(GLASS_LEVELS.medium.blurPx);
    expect(GLASS_LEVELS.medium.blurPx).toBeGreaterThan(GLASS_LEVELS.soft.blurPx);
    expect(GLASS_LEVELS.strong.alpha).toBeLessThan(GLASS_LEVELS.soft.alpha);
  });

  it('produce variabili CSS e attributi coerenti con la scelta', () => {
    const on = appearanceStyle(DEFAULT_APPEARANCE);
    expect(on.vars['--glass-blur']).toBe('22px');
    expect(on.vars['--glass-highlight']).toBe('1');
    expect(on.attributes).toEqual({ 'data-glass': 'on', 'data-glow': 'on' });

    const off = appearanceStyle({
      glass: false,
      intensity: 'soft',
      highlights: false,
      glow: false,
    });
    expect(off.vars['--glass-highlight']).toBe('0');
    expect(off.attributes).toEqual({ 'data-glass': 'off', 'data-glow': 'off' });
  });
});
