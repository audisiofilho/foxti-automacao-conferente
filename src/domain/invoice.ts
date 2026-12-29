// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from './calendar.ts';
import { cents, type Money, type Quantity } from './money.ts';

/** finNFe: por que a nota foi emitida. Só a "normal" traz mercadoria comprada. */
export type InvoicePurpose =
  'normal' | 'complementary' | 'adjustment' | 'return' | 'creditNote' | 'debitNote';

export interface Invoice {
  key: string;
  model: string;
  series: number;
  number: number;
  issuedOn: IsoDate;
  operation: string;
  purpose: InvoicePurpose;
  isIssuerEntry: boolean;
  isTest: boolean;
  issuer: InvoiceIssuer;
  recipient: InvoiceRecipient;
  items: readonly InvoiceItem[];
  totals: InvoiceTotals;
  payment: InvoicePayment;
  authorization: InvoiceAuthorization | null;
}

export interface InvoiceIssuer {
  taxId: string;
  name: string;
  tradeName: string;
  city: string;
  state: string;
}

export interface InvoiceRecipient {
  taxId: string;
  name: string;
}

export interface InvoiceAuthorization {
  status: string;
  reason: string;
  protocol: string;
  key: string;
}

export interface InvoiceItem {
  line: number;
  supplierCode: string;
  description: string;
  ncm: string;
  cfop: string;
  /** Como o fornecedor vendeu: "2 CX". */
  sold: Measure;
  /** A mesma mercadoria na unidade do imposto, que costuma ser a da prateleira: "24 UN". */
  taxed: Measure;
  /** indTot: falso quando o valor do item não entra no total da nota. */
  countsInTotal: boolean;
  amounts: ItemAmounts;
  lots: readonly ItemLot[];
}

export interface Measure {
  unit: string;
  quantity: Quantity;
  barcode: string | null;
}

/** Valores do item que mudam o custo de chegada. Todos já vêm rateados pelo fornecedor. */
export interface ItemAmounts {
  product: Money;
  discount: Money;
  freight: Money;
  insurance: Money;
  otherExpenses: Money;
  ipi: Money;
  importTax: Money;
  /** ICMS-ST, FCP-ST, ICMS monofásico e PIS/COFINS-ST: cobrados na nota, por fora do preço. */
  taxSubstitution: Money;
  /** ICMS desonerado que a nota manda abater do total. */
  exemptedIcms: Money;
  selectiveTax: Money;
  ibsAndCbs: Money;
  recoverable: RecoverableTaxes;
}

/** Impostos embutidos no preço, que viram crédito só para loja fora do Simples. */
export interface RecoverableTaxes {
  icms: Money;
  pisAndCofins: Money;
}

export interface ItemLot {
  code: string;
  quantity: Quantity;
  expiresOn: IsoDate | null;
}

export interface InvoiceTotals {
  products: Money;
  discount: Money;
  freight: Money;
  insurance: Money;
  otherExpenses: Money;
  /** vNF: o total sem IBS, CBS e Imposto Seletivo. */
  invoice: Money;
  /** vNFTot: o total com os impostos novos, quando a nota traz. */
  withNewTaxes: Money | null;
}

export interface InvoicePayment {
  installments: readonly Installment[];
  /** Valor líquido da fatura (vLiq), quando o fornecedor informa. */
  billed: Money | null;
  /** tPag 90: a nota diz que não há o que pagar, como em uma bonificação. */
  isFree: boolean;
}

export interface Installment {
  number: string;
  dueOn: IsoDate;
  amount: Money;
}

/** IBS, CBS e IS só pesam no bolso da loja quando a própria nota os soma no total (vNFTot > vNF). */
export function chargesNewTaxes(totals: InvoiceTotals): boolean {
  return totals.withNewTaxes !== null && totals.withNewTaxes > totals.invoice;
}

export function amountDue(totals: InvoiceTotals): Money {
  return cents(Math.max(totals.invoice, totals.withNewTaxes ?? 0));
}

/** Como a loja conhece o fornecedor: o nome fantasia, se houver. */
export function supplierName(issuer: InvoiceIssuer): string {
  return issuer.tradeName || issuer.name;
}
