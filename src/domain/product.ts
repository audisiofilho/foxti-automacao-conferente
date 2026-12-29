// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from './calendar.ts';
import type { Money, Quantity, Rate, UnitCost } from './money.ts';

/**
 * Quem define o preço de venda. "conferente" acompanha o custo sozinho; "store" é preço da loja,
 * que o programa nunca troca. Produto novo começa sem dono (null) até alguém decidir.
 */
export type PriceOwner = 'conferente' | 'store';

/** Uma linha da aba Estoque. */
export interface Product {
  code: string;
  barcode: string | null;
  name: string;
  category: string | null;
  unit: string;
  quantity: Quantity;
  minimum: Quantity | null;
  lastCost: UnitCost | null;
  averageCost: UnitCost | null;
  margin: Rate | null;
  salePrice: Money | null;
  priceOwner: PriceOwner | null;
  /** Preço da última etiqueta gerada. Se for diferente do preço de venda, a gôndola está errada. */
  labelPrice: Money | null;
  supplier: string | null;
  lastEntry: IsoDate | null;
}

/** Uma linha da aba De-para: o que o fornecedor chama de A é o produto B da loja. */
export interface SupplierLink {
  productCode: string;
  supplierTaxId: string;
  supplier: string;
  supplierCode: string;
  description: string;
  invoiceUnit: string;
  stockUnit: string;
  /** Quantas unidades vêm em cada embalagem, pela última nota. */
  unitsFromInvoice: Quantity | null;
  /** A mesma conta corrigida pela loja. Quando existe, vale mais que a nota. */
  unitsFromStore: Quantity | null;
}

export interface LaunchedInvoice {
  key: string;
  number: number;
  supplier: string;
  launchedOn: IsoDate;
}

/** O que o Conferente lê da planilha antes de cada nota. */
export interface StoreState {
  products: readonly Product[];
  links: readonly SupplierLink[];
  launchedInvoices: readonly LaunchedInvoice[];
}
