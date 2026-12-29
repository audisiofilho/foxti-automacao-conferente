// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { isSameGtin } from './gtin.ts';
import type { InvoiceItem, Measure } from './invoice.ts';
import { divideQuantity, multiplyQuantity, type Quantity } from './money.ts';
import type { Product, SupplierLink } from './product.ts';
import { isSameUnit } from './units.ts';

export interface PackConversion {
  /** Quantas unidades do estoque vêm em cada unidade vendida: 12, na caixa de 12. */
  unitsPerPack: Quantity;
  /** Quanto entra no estoque. */
  stockQuantity: Quantity;
  source: 'store' | 'invoice' | 'history';
}

type StockTarget = Pick<Product, 'unit' | 'barcode'>;

/**
 * Descobre quantas unidades da loja vieram em cada embalagem da nota. A ordem é a da confiança: o
 * que a loja corrigiu, o que a nota diz e o que já se aprendeu antes. Sem resposta, devolve null:
 * o Conferente não chuta.
 */
export function convertToStock(
  item: InvoiceItem,
  target: StockTarget,
  link: SupplierLink | null,
): PackConversion | null {
  if (link?.unitsFromStore) return byPackSize(item.sold, link.unitsFromStore, 'store');

  const measure = measureInStockUnit(item, target);
  if (measure) {
    return {
      unitsPerPack: divideQuantity(measure.quantity, item.sold.quantity),
      stockQuantity: measure.quantity,
      source: 'invoice',
    };
  }

  if (link?.unitsFromInvoice && isSameUnit(link.stockUnit, target.unit)) {
    return byPackSize(item.sold, link.unitsFromInvoice, 'history');
  }
  return null;
}

/**
 * A nota mede a mercadoria duas vezes, e uma das medidas costuma ser a da prateleira. O código de
 * barras decide quando só uma das duas tem o do produto; senão, decide o nome da unidade.
 */
function measureInStockUnit(item: InvoiceItem, target: StockTarget): Measure | null {
  const measures = [item.taxed, item.sold];
  const sameBarcode = measures.filter(
    ({ barcode }) => barcode && target.barcode && isSameGtin(barcode, target.barcode),
  );
  if (sameBarcode.length === 1 && sameBarcode[0]) return sameBarcode[0];

  const sameUnit = measures.find(({ unit }) => isSameUnit(unit, target.unit));
  return sameUnit ?? sameBarcode[0] ?? null;
}

function byPackSize(
  sold: Measure,
  unitsPerPack: Quantity,
  source: PackConversion['source'],
): PackConversion {
  return { unitsPerPack, stockQuantity: multiplyQuantity(sold.quantity, unitsPerPack), source };
}
