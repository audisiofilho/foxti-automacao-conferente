// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Bill } from './bills.ts';
import type { IsoDate } from './calendar.ts';
import type { Invoice, InvoiceItem } from './invoice.ts';
import type { LandedCost } from './landed-cost.ts';
import type { ProductLot } from './lots.ts';
import type { Money, Quantity, Rate, UnitCost } from './money.ts';
import type { PackConversion } from './pack-conversion.ts';
import type { PriceRecord } from './price-review.ts';
import type { Product, SupplierLink } from './product.ts';

/** Tudo o que uma nota mudou na loja. É daqui que saem a planilha, o resumo e as etiquetas. */
export interface Receipt {
  invoice: Invoice;
  receivedOn: IsoDate;
  items: ReceivedItem[];
  /** O estoque inteiro depois da nota. */
  products: Product[];
  links: SupplierLink[];
  prices: PriceRecord[];
  labels: Product[];
  bills: Bill[];
  lots: ProductLot[];
  notices: Notice[];
}

/** Uma linha da aba Entradas, com a conta da caixa para a unidade à vista. */
export interface ReceivedItem {
  item: InvoiceItem;
  code: string;
  name: string;
  stockUnit: string;
  isNew: boolean;
  isBonus: boolean;
  conversion: PackConversion;
  cost: LandedCost;
  unitCost: UnitCost;
}

/** O que o dono precisa saber. A frase de cada aviso é escrita no resumo. */
export type Notice =
  | {
      kind: 'new-product';
      code: string;
      name: string;
      suggested: Money | null;
      similar: string | null;
    }
  | { kind: 'without-price'; code: string; name: string; suggested: Money | null }
  | { kind: 'sold-by-package'; code: string; name: string; unit: string; guess: number | null }
  | {
      kind: 'cost-increase';
      code: string;
      name: string;
      before: UnitCost;
      after: UnitCost;
      change: Rate;
    }
  | {
      kind: 'store-price-kept';
      code: string;
      name: string;
      price: Money;
      suggested: Money;
      margin: Rate;
    }
  | { kind: 'price-could-drop'; code: string; name: string; price: Money; suggested: Money }
  | {
      kind: 'pack-size-changed';
      code: string;
      name: string;
      unit: string;
      before: Quantity;
      after: Quantity;
    }
  | { kind: 'barcode-conflict'; code: string; name: string; linkedCode: string }
  | { kind: 'items-mismatch'; stated: Money; found: Money }
  | { kind: 'installments-mismatch'; stated: Money; found: Money }
  | { kind: 'no-installments'; amount: Money }
  | { kind: 'expired'; name: string; lot: string; expiresOn: IsoDate }
  | { kind: 'expires-soon'; name: string; lot: string; expiresOn: IsoDate; daysLeft: number };
