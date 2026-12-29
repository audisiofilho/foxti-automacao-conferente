// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { cents, priceForMargin, type Money, type Rate, type UnitCost } from './money.ts';

/**
 * Terminação comercial do preço, em centavos. { step: 10, ending: 9 } dá 7,49 e 7,59;
 * { step: 100, ending: 90 } dá 7,90 e 8,90; { step: 1, ending: 0 } não arredonda.
 */
export interface PriceRounding {
  step: number;
  ending: number;
}

const FULL_MARGIN = 10_000;

export interface PriceBasis {
  lastCost: UnitCost | null;
  averageCost: UnitCost | null;
  margin: Rate | null;
}

/**
 * O preço se apoia no maior dos dois custos. Quando o fornecedor aumenta, o último já cobre a
 * próxima compra; quando ele baixa, o médio segura até o estoque caro sair.
 */
export function pricingCost(basis: PriceBasis): UnitCost | null {
  const highest = Math.max(basis.lastCost ?? 0, basis.averageCost ?? 0);
  return highest > 0 ? (highest as UnitCost) : null;
}

/** Preço que deixa a margem pedida, subindo até a próxima terminação comercial. */
export function suggestPrice(basis: PriceBasis, rounding: PriceRounding): Money | null {
  const cost = pricingCost(basis);
  if (cost === null || basis.margin === null || basis.margin >= FULL_MARGIN) return null;
  return roundUpToEnding(priceForMargin(cost, basis.margin), rounding);
}

function roundUpToEnding(price: Money, { step, ending }: PriceRounding): Money {
  const steps = Math.ceil((price - ending) / step);
  return cents(Math.max(0, steps) * step + ending);
}
