// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import {
  divideRoundingHalfUp,
  fixedFromFloat,
  multiplyDivide,
  parseFixed,
  type Fixed,
} from './fixed-point.ts';

/** Dinheiro em centavos inteiros. */
export type Money = Fixed<'centavo'>;

/** Quantidade em décimos de milésimo da unidade: a nota traz até quatro casas. */
export type Quantity = Fixed<'0,0001 unidade'>;

/** Custo de uma unidade em décimos de milésimo de real: 24,90 ÷ 12 não cabe em centavos. */
export type UnitCost = Fixed<'0,0001 real'>;

/** Porcentagem em centésimos: 3000 é 30%. */
export type Rate = Fixed<'0,01%'>;

export const MONEY_DECIMALS = 2;
export const QUANTITY_DECIMALS = 4;
export const UNIT_COST_DECIMALS = 4;
export const RATE_DECIMALS = 2;

const CENTS_IN_REAL = 100;
const QUANTITY_SCALE = 10_000;
const UNIT_COST_SCALE = 10_000;
const FULL_RATE = 10_000;

/** Leva "centavos ÷ quantidade" para a escala do custo unitário: 100 pelo valor e 10.000 pela quantidade. */
export const UNIT_COST_FACTOR = (UNIT_COST_SCALE / CENTS_IN_REAL) * QUANTITY_SCALE;

export const ZERO_MONEY = 0 as Money;
export const ZERO_QUANTITY = 0 as Quantity;

export const cents = (value: number): Money => value as Money;
export const reais = (value: number): Money => fromLiteral(value, MONEY_DECIMALS) as Money;
export const units = (value: number): Quantity => fromLiteral(value, QUANTITY_DECIMALS) as Quantity;
export const percent = (value: number): Rate => fromLiteral(value, RATE_DECIMALS) as Rate;
export const costInReais = (value: number): UnitCost =>
  fromLiteral(value, UNIT_COST_DECIMALS) as UnitCost;

export function parseMoney(text: string): Money | null {
  return parseFixed(text, MONEY_DECIMALS) as Money | null;
}

export function parseQuantity(text: string): Quantity | null {
  return parseFixed(text, QUANTITY_DECIMALS) as Quantity | null;
}

export function sumMoney(values: Iterable<Money>): Money {
  let total = 0;
  for (const value of values) total += value;
  return cents(total);
}

export function addQuantity(a: Quantity, b: Quantity): Quantity {
  return (a + b) as Quantity;
}

/** 2 caixas × 12 unidades = 24 unidades. */
export function multiplyQuantity(a: Quantity, b: Quantity): Quantity {
  return multiplyDivide(a, b, QUANTITY_SCALE) as Quantity;
}

/** 24 unidades ÷ 2 caixas = 12 unidades por caixa. */
export function divideQuantity(total: Quantity, parts: Quantity): Quantity {
  return multiplyDivide(total, QUANTITY_SCALE, parts) as Quantity;
}

/** 6,480 kg × R$ 33,50, arredondado para o centavo. */
export function multiplyMoney(price: Money, quantity: Quantity): Money {
  return multiplyDivide(price, quantity, QUANTITY_SCALE) as Money;
}

export function costPerUnit(total: Money, quantity: Quantity): UnitCost {
  return multiplyDivide(total, UNIT_COST_FACTOR, quantity) as UnitCost;
}

/** Soma quantidade × custo de todos os produtos e só arredonda no fim. */
export function stockValue(lines: Iterable<{ quantity: Quantity; cost: UnitCost }>): Money {
  let total = 0n;
  for (const { quantity, cost } of lines) total += BigInt(quantity) * BigInt(cost);
  return Number(divideRoundingHalfUp(total, BigInt(UNIT_COST_FACTOR))) as Money;
}

/** De 8,00 para 9,00 é 12,5%. Sem valor anterior não há comparação. */
export function percentageChange(from: number, to: number): Rate | null {
  return from > 0 ? (multiplyDivide(to - from, FULL_RATE, from) as Rate) : null;
}

/** Quanto do preço sobra depois de pagar o custo: a margem sobre a venda. */
export function marginOverPrice(price: Money, cost: UnitCost): Rate | null {
  const priceAsCost = price * (UNIT_COST_SCALE / CENTS_IN_REAL);
  return price > 0 ? (multiplyDivide(priceAsCost - cost, FULL_RATE, priceAsCost) as Rate) : null;
}

/** Preço mínimo, em centavos, para que sobre a margem pedida sobre a venda. */
export function priceForMargin(cost: UnitCost, margin: Rate): Money {
  const costShareOfPrice = FULL_RATE - margin;
  return multiplyDivide(cost, FULL_RATE / CENTS_IN_REAL, costShareOfPrice) as Money;
}

function fromLiteral(value: number, decimalPlaces: number): number {
  const fixed = fixedFromFloat(value, decimalPlaces);
  if (fixed === null) throw new RangeError(`Número fora do que o Conferente calcula: ${value}`);
  return fixed;
}
