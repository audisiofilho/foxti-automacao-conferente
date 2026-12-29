// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { isSameGtin } from './gtin.ts';
import type { InvoiceItem } from './invoice.ts';
import type { Product, SupplierLink } from './product.ts';

/** Procura o produto pelo código de barras e, sem ele, pelo código que este fornecedor já usou. */
export function findProduct(
  item: InvoiceItem,
  products: readonly Product[],
  itemLinks: readonly SupplierLink[],
): Product | null {
  return findByBarcode(item, products) ?? findBySupplierCode(products, itemLinks);
}

function findByBarcode(item: InvoiceItem, products: readonly Product[]): Product | null {
  for (const barcode of [item.taxed.barcode, item.sold.barcode]) {
    if (!barcode) continue;
    const product = products.find(
      (candidate) => candidate.barcode !== null && isSameGtin(candidate.barcode, barcode),
    );
    if (product) return product;
  }
  return null;
}

function findBySupplierCode(
  products: readonly Product[],
  itemLinks: readonly SupplierLink[],
): Product | null {
  const linkedCodes = new Set(itemLinks.map((link) => link.productCode));
  return products.find((product) => linkedCodes.has(product.code)) ?? null;
}
