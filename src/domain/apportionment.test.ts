// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { apportion } from './apportionment.ts';
import { cents, reais, sumMoney } from './money.ts';

describe('rateio', () => {
  it('divide na proporção do valor de cada item', () => {
    expect(apportion(reais(10), [reais(75), reais(25)])).toEqual([reais(7.5), reais(2.5)]);
  });

  it('dá o centavo que sobra a quem teve a maior fração cortada', () => {
    // 100 centavos em partes de 2/6, 1/6 e 3/6: 33,33 + 16,67 + 50,00.
    expect(apportion(cents(100), [2, 1, 3])).toEqual([33, 17, 50]);
  });

  it('no empate, o centavo que sobra fica com o primeiro', () => {
    expect(apportion(cents(100), [1, 1, 1])).toEqual([34, 33, 33]);
  });

  it('não perde nem inventa centavo, qualquer que seja a divisão', () => {
    for (let total = 0; total <= 250; total += 7) {
      for (const weights of [[3, 5, 7], [1, 999], [0, 4, 4, 4], [13]]) {
        expect(sumMoney(apportion(cents(total), weights))).toBe(total);
      }
    }
  });

  it('sem peso nenhum, ninguém recebe nada', () => {
    expect(apportion(reais(5), [0, 0])).toEqual([0, 0]);
  });
});
