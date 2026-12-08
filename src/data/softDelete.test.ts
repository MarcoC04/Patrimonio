import { describe, expect, it } from 'vitest';
import { restore, softDelete } from './repository';

describe('softDelete e restore', () => {
  const row = { id: 'a', deleted: false, updated_at: '2026-01-01T00:00:00.000Z', name: 'Uno' };
  const NOW = new Date('2026-06-01T10:00:00.000Z');

  it('softDelete segna la riga cancellata senza toccare gli altri campi', () => {
    expect(softDelete(row, NOW)).toEqual({
      ...row,
      deleted: true,
      updated_at: '2026-06-01T10:00:00.000Z',
    });
  });

  it('restore annulla una cancellazione: la riga torna attiva con gli stessi dati', () => {
    const deleted = softDelete(row, NOW);
    const back = restore(deleted, new Date('2026-06-01T10:00:05.000Z'));
    expect(back).toEqual({ ...row, updated_at: '2026-06-01T10:00:05.000Z' });
    expect(back.deleted).toBe(false);
  });
});
