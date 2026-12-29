// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { barsToPath, totalWidth } from './bars.ts';
import { encodeCode128 } from './code-128.ts';
import { encodeEan } from './ean.ts';

const SYMBOL_WIDTH = 11;
const STOP_WIDTH = 13;

describe('código de barras da chave (CODE 128)', () => {
  it('põe dois algarismos por símbolo quando a chave é só de números', () => {
    // Início + 22 pares + verificador, de 11 módulos cada, e a parada de 13.
    const key = '23261299220187000104550010000183421452502980';
    expect(totalWidth(encodeCode128(key))).toBe(24 * SYMBOL_WIDTH + STOP_WIDTH);
  });

  it('calcula o símbolo verificador como a norma', () => {
    // Início C (105) + 12 × 1 + 12 × 2 = 141, e 141 mod 103 = 38, que se desenha 132311.
    expect(encodeCode128('1212').join('')).toBe(
      ['211232', '112232', '112232', '132311', '2331112'].join(''),
    );
  });

  it('troca de conjunto no meio da chave com letras e fica maior', () => {
    const withLetters = encodeCode128('35250412ABC34501DE35550010000012341123456788');
    expect(totalWidth(withLetters)).toBeGreaterThan(24 * SYMBOL_WIDTH + STOP_WIDTH);
    expect((totalWidth(withLetters) - STOP_WIDTH) % SYMBOL_WIDTH).toBe(0);
  });
});

describe('código de barras do produto (EAN)', () => {
  it('desenha 95 módulos no EAN-13 e 67 no EAN-8', () => {
    expect(totalWidth(encodeEan('9520000100018') ?? [])).toBe(95);
    expect(totalWidth(encodeEan('96385074') ?? [])).toBe(67);
  });

  it('aceita o UPC de 12 e recusa a caixa (14) e o dígito errado', () => {
    expect(encodeEan('036000291452')).toEqual(encodeEan('0036000291452'));
    expect(encodeEan('19520000100015')).toBeNull();
    expect(encodeEan('9520000100019')).toBeNull();
  });
});

describe('desenho das barras', () => {
  it('desenha só as barras, e anda também nos espaços', () => {
    expect(barsToPath([1, 2, 3], 10)).toBe('M0 0h1v10h-1zM3 0h3v10h-3z');
  });
});
