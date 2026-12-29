// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { daysBetween, type IsoDate } from '../domain/calendar.ts';
import { formatCnpj } from '../domain/cnpj.ts';
import { amountDue, supplierName } from '../domain/invoice.ts';
import { percentageChange } from '../domain/money.ts';
import type { PriceRecord } from '../domain/price-review.ts';
import type { LaunchedInvoice } from '../domain/product.ts';
import type { Receipt } from '../domain/receipt.ts';
import { describePrice } from '../messages/describe-price.ts';
import {
  codeCell,
  costCell,
  dateCell,
  formulaCell,
  moneyCell,
  quantityCell,
  rateCell,
  textCell,
  wholeNumberCell,
} from './cell-inputs.ts';
import { daysLeftFormula } from './formulas.ts';
import type { Workbook } from './ooxml/workbook.ts';
import { SheetTable } from './sheet-table.ts';
import { ENTRIES, INVOICES, LOTS, PRICES } from './tables.ts';

/** As abas de histórico só crescem: o Conferente acrescenta no fim e nunca muda o que já está lá. */

export function appendEntries(workbook: Workbook, receipt: Receipt): void {
  const table = new SheetTable(workbook, ENTRIES);
  for (const received of receipt.items) {
    const { item, conversion, cost } = received;
    table.append({
      date: dateCell(receipt.receivedOn),
      invoiceNumber: wholeNumberCell(receipt.invoice.number),
      supplier: textCell(supplierName(receipt.invoice.issuer)),
      code: codeCell(received.code),
      name: textCell(received.name),
      description: textCell(item.description),
      soldQuantity: quantityCell(item.sold.quantity),
      soldUnit: textCell(item.sold.unit),
      unitsPerPack: quantityCell(conversion.unitsPerPack),
      stockQuantity: quantityCell(conversion.stockQuantity),
      stockUnit: textCell(received.stockUnit),
      productValue: moneyCell(cost.product),
      additions: moneyCell(cost.additions),
      deductions: moneyCell(cost.deductions),
      total: moneyCell(cost.total),
      unitCost: costCell(received.unitCost),
      kind: textCell(received.isBonus ? 'Bonificação' : 'Compra'),
    });
  }
}

export function appendPrices(workbook: Workbook, receipt: Receipt): void {
  const table = new SheetTable(workbook, PRICES);
  for (const record of receipt.prices) {
    table.append({
      date: dateCell(receipt.receivedOn),
      invoiceNumber: wholeNumberCell(receipt.invoice.number),
      code: codeCell(record.code),
      name: textCell(record.name),
      costBefore: costCell(record.costBefore),
      costAfter: costCell(record.costAfter),
      costChange: rateCell(changeBetween(record.costBefore, record.costAfter)),
      priceBefore: moneyCell(record.priceBefore),
      priceAfter: moneyCell(record.priceAfter),
      priceChange: rateCell(changeBetween(record.priceBefore, record.priceAfter)),
      suggested: moneyCell(record.suggested),
      decision: textCell(describePrice(record)),
    });
  }
}

export function appendLots(workbook: Workbook, receipt: Receipt): void {
  const table = new SheetTable(workbook, LOTS);
  for (const lot of receipt.lots) {
    table.append({
      expiresOn: dateCell(lot.expiresOn),
      code: codeCell(lot.code),
      name: textCell(lot.name),
      lot: textCell(lot.lot),
      quantity: quantityCell(lot.quantity),
      invoiceNumber: wholeNumberCell(receipt.invoice.number),
      supplier: textCell(supplierName(receipt.invoice.issuer)),
    });
  }
}

export function refreshDaysLeft(workbook: Workbook, today: IsoDate): void {
  const table = new SheetTable(workbook, LOTS);
  for (const row of table.rows) {
    const expiresOn = table.date(row, 'expiresOn');
    if (expiresOn === null) continue;
    const daysLeft = wholeNumberCell(daysBetween(today, expiresOn));
    const formula = daysLeftFormula(table.reference(row, 'expiresOn'));
    table.updateFormula(row, 'daysLeft', formulaCell(formula, daysLeft));
  }
}

export function appendInvoice(workbook: Workbook, receipt: Receipt, storedFile: string): void {
  const { invoice } = receipt;
  new SheetTable(workbook, INVOICES).append({
    launchedOn: dateCell(receipt.receivedOn),
    issuedOn: dateCell(invoice.issuedOn),
    number: wholeNumberCell(invoice.number),
    series: wholeNumberCell(invoice.series),
    supplier: textCell(supplierName(invoice.issuer)),
    supplierTaxId: textCell(formatCnpj(invoice.issuer.taxId)),
    total: moneyCell(amountDue(invoice.totals)),
    items: wholeNumberCell(invoice.items.length),
    status: textCell('Lançada'),
    key: textCell(invoice.key),
    file: textCell(storedFile),
  });
}

export function readLaunchedInvoices(workbook: Workbook): LaunchedInvoice[] {
  const table = new SheetTable(workbook, INVOICES);
  return table.rows.flatMap((row) => {
    const launchedOn = table.date(row, 'launchedOn');
    if (launchedOn === null) return [];
    return {
      key: (table.text(row, 'key') ?? '').replace(/\s/g, ''),
      number: Number(table.text(row, 'number') ?? 0),
      supplier: table.text(row, 'supplier') ?? '',
      launchedOn,
    };
  });
}

function changeBetween(
  before: PriceRecord['costBefore'] | PriceRecord['priceBefore'],
  after: PriceRecord['costAfter'] | PriceRecord['priceAfter'],
): ReturnType<typeof percentageChange> {
  return before === null || after === null ? null : percentageChange(before, after);
}
