// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from './calendar.ts';
import { divideRoundingHalfUp } from './fixed-point.ts';
import {
  addQuantity,
  costPerUnit,
  UNIT_COST_FACTOR,
  type Money,
  type Quantity,
  type UnitCost,
} from './money.ts';
import type { Product } from './product.ts';

export interface StockEntry {
  quantity: Quantity;
  cost: Money;
  supplier: string;
  receivedOn: IsoDate;
}

/** Soma a entrada ao produto. Mercadoria sem custo baixa o custo médio, mas não muda o último. */
export function addToStock(product: Product, entry: StockEntry): Product {
  return {
    ...product,
    quantity: addQuantity(product.quantity, entry.quantity),
    lastCost: entry.cost > 0 ? costPerUnit(entry.cost, entry.quantity) : product.lastCost,
    averageCost: weightedAverageCost(product, entry),
    supplier: entry.supplier,
    lastEntry: entry.receivedOn,
  };
}

function weightedAverageCost(product: Product, entry: StockEntry): UnitCost {
  const previousCost = product.averageCost ?? product.lastCost;
  // Estoque negativo é venda sem baixa da entrada: não tem custo que valha a pena misturar.
  const previousQuantity = previousCost === null ? 0 : Math.max(0, product.quantity);

  const previousValue = BigInt(previousQuantity) * BigInt(previousCost ?? 0);
  const entryValue = BigInt(entry.cost) * BigInt(UNIT_COST_FACTOR);
  const totalQuantity = BigInt(previousQuantity + entry.quantity);
  return Number(divideRoundingHalfUp(previousValue + entryValue, totalQuantity)) as UnitCost;
}
