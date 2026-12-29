// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Money, Quantity } from '../domain/money.ts';

export interface SampleSupplier {
  taxId: string;
  name: string;
  tradeName: string;
  street: string;
  city: string;
}

export interface SampleItem {
  code: string;
  description: string;
  ncm: string;
  /** Como o fornecedor vende: "FD", "CX", "KG". */
  packUnit: string;
  packs: Quantity;
  packPrice: Money;
  /** Medida da prateleira. Sem ela, a nota repete a embalagem e não explica o que vem dentro. */
  shelf: { unit: string; quantity: Quantity } | null;
  barcode: string | null;
  isBonus?: boolean;
  discount?: Money;
  freight?: Money;
  taxSubstitution?: Money;
  povertyFund?: Money;
  lots?: readonly { code: string; quantity: Quantity; expiresInDays: number }[];
}

export interface SampleInvoice {
  number: number;
  supplier: SampleSupplier;
  recipientTaxId: string;
  /** Dias entre a emissão e hoje. */
  issuedDaysAgo: number;
  items: readonly SampleItem[];
  /** Prazo de cada boleto, em dias a partir da emissão. */
  installmentDays: readonly number[];
  /** Desconto na fatura, como o da bonificação que veio na mesma nota. */
  billDiscount?: Money;
  isReturn?: boolean;
  isAuthorized?: boolean;
}
