import { describe, expect, it } from 'vitest';
import { guessParserId } from './guessFormat';

describe('guessParserId', () => {
  it('riconosce la banca dal nome dell’istituto, senza badare a maiuscole', () => {
    expect(guessParserId('Revolut', 'Conto principale')).toBe('revolut');
    expect(guessParserId('FINECO', 'Conto')).toBe('fineco');
  });

  it('riconosce Trade Republic con o senza spazio', () => {
    expect(guessParserId('Trade Republic', 'Deposito')).toBe('trade_republic');
    expect(guessParserId('', 'TradeRepublic')).toBe('trade_republic');
  });

  it('usa anche il nome del conto se l’istituto è vuoto', () => {
    expect(guessParserId('', 'Revolut risparmi')).toBe('revolut');
  });

  it('restituisce null se non riconosce la banca', () => {
    expect(guessParserId('Banca Sconosciuta', 'Conto')).toBeNull();
    expect(guessParserId('', '')).toBeNull();
  });
});
