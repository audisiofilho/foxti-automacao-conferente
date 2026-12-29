// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { fixedFromFloat, multiplyDivide, parseFixed } from './fixed-point.ts';

describe('conta com inteiros de casas fixas', () => {
  it('lê o número da nota sem passar por ponto flutuante', () => {
    expect(parseFixed('24.9000', 4)).toBe(249_000);
    expect(parseFixed('0.07', 2)).toBe(7);
    expect(parseFixed('12', 2)).toBe(1200);
    expect(parseFixed(' -3.50 ', 2)).toBe(-350);
  });

  it('arredonda o meio para cima quando a nota traz casas demais', () => {
    expect(parseFixed('2.0749999999', 2)).toBe(207);
    expect(parseFixed('2.075', 2)).toBe(208);
    expect(parseFixed('-2.075', 2)).toBe(-208);
  });

  it('recusa o que não é número decimal, ou passa do que dá para guardar', () => {
    for (const text of ['', 'dez', '1,50', '1.2.3', '1e5', 'NaN', '99999999999999999999']) {
      expect(parseFixed(text, 2), text).toBeNull();
    }
  });

  it('corrige o ruído do ponto flutuante do Excel', () => {
    expect(fixedFromFloat(0.1 + 0.2, 4)).toBe(3000);
    expect(fixedFromFloat(1.005, 2)).toBe(101);
    expect(fixedFromFloat(24.900000000000002, 2)).toBe(2490);
    expect(fixedFromFloat(0.0000001, 4)).toBe(0);
    expect(fixedFromFloat(Number.NaN, 2)).toBeNull();
  });

  it('multiplica e divide sem estourar o inteiro seguro', () => {
    const large = 9_000_000_000_000;
    expect(multiplyDivide(large, large, large)).toBe(large);
    expect(multiplyDivide(1, 1, 2)).toBe(1);
    expect(multiplyDivide(-1, 1, 2)).toBe(-1);
    expect(multiplyDivide(1, 1, 3)).toBe(0);
  });
});
