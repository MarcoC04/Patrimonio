import { describe, expect, it } from 'vitest';
import { strings } from '../../ui/strings';
import { SETTINGS_SECTIONS } from './sections';

describe('SETTINGS_SECTIONS', () => {
  it('percorsi e chiavi sono univoci', () => {
    expect(new Set(SETTINGS_SECTIONS.map((s) => s.path)).size).toBe(SETTINGS_SECTIONS.length);
    expect(new Set(SETTINGS_SECTIONS.map((s) => s.key)).size).toBe(SETTINGS_SECTIONS.length);
  });

  it('ogni voce ha titolo e descrizione in italiano', () => {
    for (const section of SETTINGS_SECTIONS) {
      const text = strings.settingsList.sections[section.key];
      expect(text.title).toBeTruthy();
      expect(text.description).toBeTruthy();
    }
  });

  it('i percorsi non entrano in conflitto con la pagina elenco', () => {
    expect(SETTINGS_SECTIONS.every((s) => !s.path.includes('/'))).toBe(true);
  });
});
