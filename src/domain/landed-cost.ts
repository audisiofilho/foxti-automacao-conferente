// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { apportion } from './apportionment.ts';
import { classifyEntry } from './cfop.ts';
import { chargesNewTaxes, type Invoice, type InvoiceItem, type ItemAmounts } from './invoice.ts';
import { cents, sumMoney, ZERO_MONEY, type Money } from './money.ts';
import type { TaxCredits } from './settings.ts';

/** O que o item custou até chegar na prateleira, aberto em partes para o dono conferir. */
export interface LandedCost {
  product: Money;
  additions: Money;
  deductions: Money;
  total: Money;
}

const FREE_OF_CHARGE: LandedCost = {
  product: ZERO_MONEY,
  additions: ZERO_MONEY,
  deductions: ZERO_MONEY,
  total: ZERO_MONEY,
};

type SharedExpense = 'freight' | 'insurance' | 'otherExpenses' | 'discount';
const SHARED_EXPENSES: readonly SharedExpense[] = [
  'freight',
  'insurance',
  'otherExpenses',
  'discount',
];

export function landedCosts(invoice: Invoice, credits: TaxCredits): LandedCost[] {
  const isChargingNewTaxes = chargesNewTaxes(invoice.totals);
  return allocateSharedExpenses(invoice).map((item) =>
    isPaid(item) ? landedCost(item.amounts, credits, isChargingNewTaxes) : FREE_OF_CHARGE,
  );
}

/** Bonificação chega sem custo, e item fora do total (indTot = 0) a loja não paga. */
function isPaid(item: InvoiceItem): boolean {
  return item.countsInTotal && classifyEntry(item.cfop) !== 'bonus';
}

function landedCost(
  amounts: ItemAmounts,
  credits: TaxCredits,
  isChargingNewTaxes: boolean,
): LandedCost {
  const additions = sumMoney([
    amounts.freight,
    amounts.insurance,
    amounts.otherExpenses,
    amounts.ipi,
    amounts.importTax,
    amounts.taxSubstitution,
    isChargingNewTaxes ? amounts.selectiveTax : ZERO_MONEY,
    isChargingNewTaxes && !credits.ibsAndCbs ? amounts.ibsAndCbs : ZERO_MONEY,
  ]);
  const deductions = sumMoney([
    amounts.discount,
    amounts.exemptedIcms,
    credits.icms ? amounts.recoverable.icms : ZERO_MONEY,
    credits.pisAndCofins ? amounts.recoverable.pisAndCofins : ZERO_MONEY,
  ]);
  return {
    product: amounts.product,
    additions,
    deductions,
    total: cents(Math.max(0, amounts.product + additions - deductions)),
  };
}

/**
 * O fornecedor já manda frete, seguro, despesas e desconto divididos por item. Se o total da nota
 * trouxer mais do que a soma dos itens, a diferença é dividida aqui pelo valor de cada um.
 */
function allocateSharedExpenses(invoice: Invoice): InvoiceItem[] {
  const weights = invoice.items.map((item) => (isPaid(item) ? item.amounts.product : 0));
  const missingByExpense = SHARED_EXPENSES.map((expense) => {
    const inItems = sumMoney(invoice.items.map((item) => item.amounts[expense]));
    const missing = cents(Math.max(0, invoice.totals[expense] - inItems));
    return { expense, shares: apportion(missing, weights) };
  });
  return invoice.items.map((item, position) => {
    const amounts = { ...item.amounts };
    for (const { expense, shares } of missingByExpense) {
      amounts[expense] = cents(amounts[expense] + (shares[position] ?? 0));
    }
    return { ...item, amounts };
  });
}
