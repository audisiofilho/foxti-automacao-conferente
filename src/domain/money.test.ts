// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import {
  costInReais,
  costPerUnit,
  divideQuantity,
  marginOverPrice,
  multiplyQuantity,
  percent,
  percentageChange,
  priceForMargin,
  reais,
  stockValue,
  sumMoney,
  units,
} from './money.ts';

describe('dinheiro, quantidade e porcentagem', () => {
  it('soma dez centavos com vinte e dá trinta', () => {
    expect(sumMoney([reais(0.1), reais(0.2)])).toBe(reais(0.3));
  });

  it('divide o valor da caixa pelas unidades com quatro casas', () => {
    expect(costPerUnit(reais(24.9), units(12))).toBe(costInReais(2.075));
    expect(costPerUnit(reais(10), units(3))).toBe(costInReais(3.3333));
  });

  it('calcula o custo de produto vendido por quilo', () => {
    expect(costPerUnit(reais(498.75), units(12.5))).toBe(costInReais(39.9));
  });

  it('converte caixa em unidade e volta', () => {
    expect(multiplyQuantity(units(2), units(12))).toBe(units(24));
    expect(divideQuantity(units(24), units(2))).toBe(units(12));
  });

  it('soma o valor do estoque e só arredonda no fim', () => {
    const line = { quantity: units(1), cost: costInReais(0.004) };
    expect(stockValue([line, line, line])).toBe(reais(0.01));
    expect(stockValue([{ quantity: units(24), cost: costInReais(2.075) }])).toBe(reais(49.8));
  });

  it('mede o aumento em porcentagem, e não compara com zero', () => {
    expect(percentageChange(reais(8), reais(9))).toBe(percent(12.5));
    expect(percentageChange(reais(9), reais(8))).toBe(percent(-11.11));
    expect(percentageChange(0, reais(8))).toBeNull();
  });

  it('calcula a margem sobre a venda, não sobre o custo', () => {
    expect(marginOverPrice(reais(10), costInReais(7))).toBe(percent(30));
    expect(marginOverPrice(reais(10), costInReais(12))).toBe(percent(-20));
    expect(priceForMargin(costInReais(7), percent(30))).toBe(reais(10));
  });
});
