// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { amountDue, chargesNewTaxes, type Invoice, type InvoiceItem } from './invoice.ts';
import { cents, sumMoney, ZERO_MONEY, type Money } from './money.ts';

/** Diferença de um centavo é arredondamento do sistema do fornecedor. */
const ACCEPTED_DIFFERENCE = cents(1);

export interface AmountMismatch {
  /** O que a nota diz. */
  stated: Money;
  /** O que a conta dá. */
  found: Money;
}

/** Soma item por item e compara com o total da nota. */
export function checkItemsTotal(invoice: Invoice): AmountMismatch | null {
  const includesNewTaxes = chargesNewTaxes(invoice.totals);
  const found = sumMoney(
    invoice.items
      .filter((item) => item.countsInTotal)
      .map((item) => itemTotal(item, includesNewTaxes)),
  );
  return compare(amountDue(invoice.totals), found);
}

/** Soma as parcelas e compara com o que o fornecedor cobrou. */
export function checkInstallments(invoice: Invoice): AmountMismatch | null {
  const { installments, billed } = invoice.payment;
  if (installments.length === 0) return null;
  const found = sumMoney(installments.map((installment) => installment.amount));
  return compare(billed ?? amountDue(invoice.totals), found);
}

function itemTotal({ amounts }: InvoiceItem, includesNewTaxes: boolean): Money {
  return cents(
    amounts.product -
      amounts.discount -
      amounts.exemptedIcms +
      amounts.freight +
      amounts.insurance +
      amounts.otherExpenses +
      amounts.ipi +
      amounts.importTax +
      amounts.taxSubstitution +
      (includesNewTaxes ? amounts.selectiveTax + amounts.ibsAndCbs : ZERO_MONEY),
  );
}

function compare(stated: Money, found: Money): AmountMismatch | null {
  return Math.abs(stated - found) > ACCEPTED_DIFFERENCE ? { stated, found } : null;
}
