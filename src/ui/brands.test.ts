import { describe, expect, it } from 'vitest';
import { brandFor, brandForAccount } from './brands';

describe('brandFor', () => {
  it('riconosce le descrizioni tipiche dell’estratto conto', () => {
    expect(brandFor('FACEBK *ADS 12345')?.name).toBe('Facebook');
    expect(brandFor('Pagamento NETFLIX.COM Amsterdam')?.name).toBe('Netflix');
    expect(brandFor('PayPal *SPOTIFY')?.name).toBe('PayPal');
  });

  it('la voce più specifica vince: Google Cloud e Gemini prima di Google', () => {
    expect(brandFor('GOOGLE *Cloud Platform')?.name).toBe('Google Cloud');
    expect(brandFor('GOOGLE *Gemini Advanced')?.name).toBe('Gemini');
    expect(brandFor('GOOGLE *Workspace')?.name).toBe('Google');
  });

  it('ignora maiuscole e accenti; il marchio deve iniziare una parola', () => {
    expect(brandFor('amazon eu sarl')?.name).toBe('Amazon');
    expect(brandFor('Ristorante DeFacebook')).toBeNull();
  });

  it('i marchi senza logo disponibile non hanno icona, ma hanno il colore', () => {
    const amazon = brandFor('AMZN Mktp IT');
    expect(amazon?.icon).toBeUndefined();
    expect(amazon?.color).toBe('#ff9900');
    expect(brandFor('Facebook')?.icon?.path.length).toBeGreaterThan(10);
  });

  it('riconosce i marchi richiesti: loghi a colori, tracciati e sigle', () => {
    expect(brandFor('EBAY COMMERCE UK')?.image).toBeTruthy();
    expect(brandFor('G2A.COM LIMITED')?.image).toBeTruthy();
    expect(brandFor('Kinguin.net')?.icon?.path.length).toBeGreaterThan(10);
    expect(brandFor('ELDORADO.GG')?.image).toBeTruthy();
    expect(brandFor('ALIPAY SINGAPORE')?.name).toBe('Alipay');
    expect(brandFor('Trade Republic Bank')?.image).toBeTruthy();
    expect(brandFor('COOPVOCE RICARICA')?.image).toBeTruthy();
    expect(brandFor('Very Mobile ricarica')?.image).toBeTruthy();
    expect(brandFor('MANGOPAY SA')?.name).toBe('Vinted');
  });

  it('un negozio sconosciuto non ha marchio', () => {
    expect(brandFor('Bar Mario Roma')).toBeNull();
    expect(brandFor('')).toBeNull();
  });
});

describe('altri marchi e logo del conto', () => {
  it('Alibaba e gli acquisti di ETF (MSCI) hanno un logo', () => {
    expect(brandFor('ALIBABA.COM SINGAPORE')?.icon?.path.length).toBeGreaterThan(10);
    expect(brandFor('Acquisto MSCI World ETF')?.name).toBe('MSCI');
    expect(brandFor('iShares Core MSCI')?.name).toBe('MSCI');
  });

  it('il logo del conto si ricava dal nome o dalla banca', () => {
    expect(brandForAccount({ name: 'Revolut' })?.name).toBe('Revolut');
    expect(brandForAccount({ name: 'Conto principale', institution: 'Fineco' })?.name).toBe(
      'Fineco',
    );
    expect(brandForAccount({ name: 'Trade Republic' })?.image).toBeTruthy();
    expect(brandForAccount({ name: 'Contanti', institution: '' })).toBeNull();
  });
});
