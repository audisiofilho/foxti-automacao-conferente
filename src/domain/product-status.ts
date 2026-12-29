// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Money } from './money.ts';
import type { Product } from './product.ts';

export type ProductStatus = 'needs-price' | 'restock' | 'wrong-label' | 'below-suggested' | 'ok';

/** O que o produto pede agora, do mais urgente para o menos. */
export function productStatus(product: Product, suggested: Money | null): ProductStatus {
  const { salePrice, quantity, minimum, labelPrice } = product;
  if (salePrice === null) return 'needs-price';
  if (minimum !== null && quantity <= minimum) return 'restock';
  if (salePrice !== labelPrice) return 'wrong-label';
  return suggested !== null && salePrice < suggested ? 'below-suggested' : 'ok';
}
