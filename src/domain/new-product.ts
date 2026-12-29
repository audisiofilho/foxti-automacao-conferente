// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { chooseCategory } from './categories.ts';
import type { InvoiceItem } from './invoice.ts';
import { ZERO_QUANTITY } from './money.ts';
import type { Product } from './product.ts';
import type { StoreSettings } from './settings.ts';
import { isSameUnit, shelfMeasure } from './units.ts';

/** Cadastra o produto que a loja ainda não tem. O preço de venda fica em branco de propósito. */
export function createProduct(
  item: InvoiceItem,
  existingCodes: Iterable<string>,
  settings: StoreSettings,
): Product {
  const category = chooseCategory(item.ncm, settings);
  return {
    code: nextCode(existingCodes),
    ...shelfMeasure(item),
    name: item.description,
    category: category.name,
    quantity: ZERO_QUANTITY,
    minimum: null,
    lastCost: null,
    averageCost: null,
    margin: category.margin,
    salePrice: null,
    priceOwner: null,
    labelPrice: null,
    supplier: null,
    lastEntry: null,
  };
}

/** Preenche o código de barras que faltava. O que a loja já digitou fica como está. */
export function learnBarcode(product: Product, item: InvoiceItem): Product {
  const shelf = shelfMeasure(item);
  const canLearn = product.barcode === null && isSameUnit(shelf.unit, product.unit);
  return canLearn ? { ...product, barcode: shelf.barcode } : product;
}

function nextCode(existingCodes: Iterable<string>): string {
  const numericCodes = Array.from(existingCodes, Number).filter(Number.isSafeInteger);
  return String(Math.max(0, ...numericCodes) + 1);
}
