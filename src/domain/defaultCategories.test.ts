import { describe, expect, it } from 'vitest';
import type { Category } from '../data/schema';
import { buildMissingCategories } from './defaultCategories';

const NOW = new Date('2026-06-01T10:00:00.000Z');
const existing = (name: string, kind: Category['kind']): Category => ({
  id: name,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  deleted: false,
  name,
  parent_id: null,
  kind,
  color: '',
  icon: '',
});

describe('buildMissingCategories', () => {
  it('crea Regalo (entrata) se manca', () => {
    const created = buildMissingCategories(
      [existing('Stipendio', 'income')],
      undefined,
      NOW,
      () => 'n1',
    );
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({ id: 'n1', name: 'Regalo', kind: 'income', parent_id: null });
  });

  it('non la crea se c è già, anche con maiuscole diverse o spazi', () => {
    expect(buildMissingCategories([existing('regalo', 'income')], undefined, NOW)).toEqual([]);
    expect(buildMissingCategories([existing(' REGALO ', 'income')], undefined, NOW)).toEqual([]);
  });

  it('una categoria Regalo di spesa non conta: serve quella di entrata', () => {
    expect(buildMissingCategories([existing('Regalo', 'expense')], undefined, NOW)).toHaveLength(1);
  });
});
