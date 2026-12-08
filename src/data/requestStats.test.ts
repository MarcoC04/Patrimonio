import { beforeEach, describe, expect, it } from 'vitest';
import { lastRequest, recordRequest, resetRequestStats } from './requestStats';

describe('requestStats', () => {
  beforeEach(() => resetRequestStats());

  it('ricorda solo l ultima durata di ogni tipo di richiesta, arrotondata ai millisecondi', () => {
    recordRequest('read', 1234.6);
    recordRequest('read', 800.2);
    recordRequest('ping', 90);
    expect(lastRequest('read')).toEqual({ action: 'read', ms: 800 });
    expect(lastRequest('ping')?.ms).toBe(90);
    expect(lastRequest('fx')).toBeUndefined();
  });
});
