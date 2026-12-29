// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { costInReais, percent, reais } from './money.ts';
import { suggestPrice, type PriceRounding } from './pricing.ts';

const ENDS_IN_9: PriceRounding = { step: 10, ending: 9 };
const at = (lastCost: number, averageCost: number | null = null) => ({
  lastCost: costInReais(lastCost),
  averageCost: averageCost === null ? null : costInReais(averageCost),
  margin: percent(30),
});

describe('preço sugerido', () => {
  it('garante a margem sobre a venda e sobe até terminar em 9', () => {
    // 5,00 ÷ 0,70 = 7,142...: o primeiro preço que termina em 9 é 7,19.
    expect(suggestPrice(at(5), ENDS_IN_9)).toBe(reais(7.19));
  });

  it('não sobe quando a conta já termina em 9', () => {
    // 5,243 ÷ 0,70 = 7,49.
    expect(suggestPrice(at(5.243), ENDS_IN_9)).toBe(reais(7.49));
    expect(suggestPrice(at(5.25), ENDS_IN_9)).toBe(reais(7.59));
  });

  it('respeita a terminação que a loja escolheu', () => {
    const endings: [PriceRounding, number][] = [
      [{ step: 100, ending: 90 }, 7.9],
      [{ step: 100, ending: 99 }, 7.99],
      [{ step: 5, ending: 0 }, 7.15],
      [{ step: 1, ending: 0 }, 7.14],
    ];
    for (const [rounding, price] of endings) {
      expect(suggestPrice(at(5), rounding)).toBe(reais(price));
    }
  });

  it('se apoia no maior custo entre o último e o médio', () => {
    expect(suggestPrice(at(6, 5), ENDS_IN_9)).toBe(suggestPrice(at(6), ENDS_IN_9));
    expect(suggestPrice(at(4, 5), ENDS_IN_9)).toBe(suggestPrice(at(5), ENDS_IN_9));
  });

  it('não inventa preço sem custo ou sem margem', () => {
    expect(suggestPrice({ ...at(5), lastCost: null }, ENDS_IN_9)).toBeNull();
    expect(suggestPrice({ ...at(5), margin: null }, ENDS_IN_9)).toBeNull();
    expect(suggestPrice({ ...at(5), margin: percent(100) }, ENDS_IN_9)).toBeNull();
  });

  it('nunca sugere menos que a margem pedida', () => {
    for (let cost = 0.01; cost < 30; cost += 0.37) {
      const price = suggestPrice(at(cost), ENDS_IN_9) ?? 0;
      expect(price * 100 * 0.7).toBeGreaterThanOrEqual(costInReais(cost) - 50);
      expect(price % 10).toBe(9);
    }
  });
});
