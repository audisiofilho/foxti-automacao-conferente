// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { cents, type Money, type UnitCost } from './money.ts';
import { suggestPrice, type PriceRounding } from './pricing.ts';
import type { PriceOwner, Product } from './product.ts';

/** O que o Conferente fez com o preço de venda. Vira uma linha da aba Preços. */
export type PriceDecision =
  | 'raised' // subiu para manter a margem
  | 'kept' // continua como estava
  | 'store-changed' // a loja digitou um preço novo na planilha
  | 'store-kept' // o custo pede mais, mas o preço é da loja
  | 'could-drop' // o custo caiu e a loja decide se baixa
  | 'needs-price'; // produto sem preço de venda

export interface PriceRecord {
  code: string;
  name: string;
  costBefore: UnitCost | null;
  costAfter: UnitCost | null;
  priceBefore: Money | null;
  priceAfter: Money | null;
  suggested: Money | null;
  decision: PriceDecision;
}

export interface PriceReview {
  products: Product[];
  records: PriceRecord[];
  /** Produtos com etiqueta nova para imprimir. */
  labels: Product[];
}

/**
 * Passa os preços a limpo depois de mexer no estoque. O preço que é do Conferente sobe junto com o
 * custo e nunca desce sozinho: etiqueta mais baixa que o caixa obriga a loja a vender pelo menor.
 */
export function reviewPrices(
  before: readonly Product[],
  current: readonly Product[],
  rounding: PriceRounding,
): PriceReview {
  const beforeByCode = new Map(before.map((product) => [product.code, product]));
  const review: PriceReview = { products: [], records: [], labels: [] };

  for (const product of current) {
    const previous = beforeByCode.get(product.code) ?? null;
    const { reviewed, record } = reviewPrice(previous, product, rounding);
    const needsLabel = reviewed.salePrice !== null && reviewed.salePrice !== product.labelPrice;
    const labeled = needsLabel ? { ...reviewed, labelPrice: reviewed.salePrice } : reviewed;

    review.products.push(labeled);
    if (needsLabel) review.labels.push(labeled);
    if (isWorthRecording(record)) review.records.push(record);
  }
  return review;
}

function reviewPrice(
  previous: Product | null,
  product: Product,
  rounding: PriceRounding,
): { reviewed: Product; record: PriceRecord } {
  const isTyped = wasTypedByStore(product);
  const priceOwner: PriceOwner | null = isTyped ? 'store' : product.priceOwner;
  const suggested = suggestPrice(product, rounding);
  const salePrice =
    priceOwner === 'conferente' && suggested !== null
      ? cents(Math.max(suggested, product.salePrice ?? 0))
      : product.salePrice;

  const record: Omit<PriceRecord, 'decision'> = {
    code: product.code,
    name: product.name,
    costBefore: previous?.lastCost ?? null,
    costAfter: product.lastCost,
    priceBefore: isTyped ? product.labelPrice : product.salePrice,
    priceAfter: salePrice,
    suggested,
  };
  return {
    reviewed: { ...product, priceOwner, salePrice },
    record: { ...record, decision: isTyped ? 'store-changed' : decide(record, priceOwner) },
  };
}

/** Preço diferente do que saiu na última etiqueta foi digitado por alguém da loja. */
function wasTypedByStore(product: Product): boolean {
  return product.salePrice !== null && product.salePrice !== product.labelPrice;
}

function decide(
  record: Omit<PriceRecord, 'decision'>,
  priceOwner: PriceOwner | null,
): PriceDecision {
  const { costBefore, costAfter, priceBefore, priceAfter, suggested } = record;
  if (priceAfter === null) return 'needs-price';
  if (priceAfter !== priceBefore) return 'raised';
  if (suggested === null || costBefore === null || costAfter === null) return 'kept';
  if (priceOwner === 'store' && costAfter > costBefore && suggested > priceAfter) {
    return 'store-kept';
  }
  return costAfter < costBefore && suggested < priceAfter ? 'could-drop' : 'kept';
}

function isWorthRecording(record: PriceRecord): boolean {
  return record.costBefore !== record.costAfter || record.priceBefore !== record.priceAfter;
}
