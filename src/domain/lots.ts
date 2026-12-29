// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from './calendar.ts';
import type { InvoiceItem } from './invoice.ts';
import { multiplyQuantity, type Quantity } from './money.ts';
import type { PackConversion } from './pack-conversion.ts';
import type { Product } from './product.ts';

/** Uma linha da aba Validades. */
export interface ProductLot {
  code: string;
  name: string;
  lot: string;
  quantity: Quantity;
  expiresOn: IsoDate;
}

export function lotsFrom(
  item: InvoiceItem,
  product: Product,
  conversion: PackConversion,
): ProductLot[] {
  const totalInLots = item.lots.reduce((sum, lot) => sum + lot.quantity, 0);
  // O leiaute não diz em que unidade vem o lote. Se a soma bate com as caixas, são caixas.
  const isInPacks = totalInLots === item.sold.quantity;
  return item.lots.flatMap((lot) =>
    lot.expiresOn === null
      ? []
      : {
          code: product.code,
          name: product.name,
          lot: lot.code,
          quantity: isInPacks
            ? multiplyQuantity(lot.quantity, conversion.unitsPerPack)
            : lot.quantity,
          expiresOn: lot.expiresOn,
        },
  );
}
