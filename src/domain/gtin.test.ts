// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { gtinCheckDigit, isSameGtin, parseGtin } from './gtin.ts';

describe('código de barras do produto', () => {
  it('confere o dígito verificador', () => {
    expect(gtinCheckDigit('952000010001')).toBe('8');
    expect(parseGtin('9520000100018')).toBe('9520000100018');
    expect(parseGtin('9520000100019')).toBeNull();
  });

  it('trata "SEM GTIN" e vazio como produto sem código', () => {
    expect(parseGtin('SEM GTIN')).toBeNull();
    expect(parseGtin('')).toBeNull();
  });

  it('reconhece o mesmo código sem os zeros da frente', () => {
    expect(isSameGtin('0012345678905', '12345678905')).toBe(true);
    expect(isSameGtin('9520000100018', '9520000100025')).toBe(false);
  });
});
