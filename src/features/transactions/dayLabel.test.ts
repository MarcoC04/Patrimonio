import { describe, expect, it } from 'vitest';
import { dayHeading } from './dayLabel';

const labels = { today: 'Oggi', yesterday: 'Ieri' };

describe('dayHeading', () => {
  it('oggi e ieri', () => {
    expect(dayHeading('2026-03-10', '2026-03-10', labels)).toBe('Oggi');
    expect(dayHeading('2026-03-09', '2026-03-10', labels)).toBe('Ieri');
  });

  it('ieri vale anche a cavallo del mese', () => {
    expect(dayHeading('2026-02-28', '2026-03-01', labels)).toBe('Ieri');
  });

  it('un altro giorno dello stesso anno: giorno della settimana, numero e mese', () => {
    // Il 2 marzo 2026 è un lunedì.
    expect(dayHeading('2026-03-02', '2026-03-10', labels)).toBe('Lunedì 2 marzo');
  });

  it('un altro anno: si aggiunge l’anno', () => {
    // Il 31 dicembre 2025 è un mercoledì.
    expect(dayHeading('2025-12-31', '2026-03-10', labels)).toBe('Mercoledì 31 dicembre 2025');
  });
});
