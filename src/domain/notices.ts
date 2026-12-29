// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { daysBetween, type IsoDate } from './calendar.ts';
import { checkInstallments, checkItemsTotal } from './invoice-check.ts';
import { amountDue, type Invoice, type InvoiceItem } from './invoice.ts';
import type { ProductLot } from './lots.ts';
import { marginOverPrice, percentageChange, type Rate } from './money.ts';
import type { PackConversion } from './pack-conversion.ts';
import type { PriceRecord } from './price-review.ts';
import type { Product, SupplierLink } from './product.ts';
import type { Notice } from './receipt.ts';
import { findSimilarProduct } from './similar-names.ts';
import { guessPackSize, isPackage } from './units.ts';

export function invoiceNotices(invoice: Invoice): Notice[] {
  const notices: Notice[] = [];
  const items = checkItemsTotal(invoice);
  if (items) notices.push({ kind: 'items-mismatch', ...items });

  const installments = checkInstallments(invoice);
  if (installments) notices.push({ kind: 'installments-mismatch', ...installments });

  const { payment, totals } = invoice;
  if (payment.installments.length === 0 && !payment.isFree) {
    notices.push({ kind: 'no-installments', amount: amountDue(totals) });
  }
  return notices;
}

export function itemNotices(
  item: InvoiceItem,
  product: Product,
  conversion: PackConversion,
  link: SupplierLink | null,
): Notice[] {
  const { code, name, unit } = product;
  const notices: Notice[] = [];
  const before = link?.unitsFromInvoice ?? null;
  const after = conversion.unitsPerPack;
  if (before !== null && conversion.source === 'invoice' && before !== after) {
    notices.push({ kind: 'pack-size-changed', code, name, unit: item.sold.unit, before, after });
  }
  if (product.lastCost === null && isPackage(unit)) {
    notices.push({ kind: 'sold-by-package', code, name, unit, guess: guessPackSize(item) });
  }
  if (link !== null && link.productCode !== code) {
    notices.push({ kind: 'barcode-conflict', code, name, linkedCode: link.productCode });
  }
  return notices;
}

export function priceNotices(
  records: readonly PriceRecord[],
  knownProducts: readonly Product[],
  costIncreaseLimit: Rate,
): Notice[] {
  return records.flatMap((record) => [
    ...costIncreaseNotice(record, costIncreaseLimit),
    ...storePriceNotice(record),
    ...missingPriceNotice(record, knownProducts),
  ]);
}

export function expiryNotices(
  lots: readonly ProductLot[],
  today: IsoDate,
  warningDays: number,
): Notice[] {
  return lots.flatMap(({ name, lot, expiresOn }): Notice[] => {
    const daysLeft = daysBetween(today, expiresOn);
    if (daysLeft < 0) return [{ kind: 'expired', name, lot, expiresOn }];
    return daysLeft <= warningDays
      ? [{ kind: 'expires-soon', name, lot, expiresOn, daysLeft }]
      : [];
  });
}

function costIncreaseNotice(record: PriceRecord, limit: Rate): Notice[] {
  const { code, name, costBefore: before, costAfter: after } = record;
  if (before === null || after === null) return [];
  const change = percentageChange(before, after);
  return change !== null && change > limit
    ? [{ kind: 'cost-increase', code, name, before, after, change }]
    : [];
}

function storePriceNotice(record: PriceRecord): Notice[] {
  const { code, name, decision, priceAfter: price, suggested, costAfter } = record;
  if (price === null || suggested === null || costAfter === null) return [];
  if (decision === 'could-drop')
    return [{ kind: 'price-could-drop', code, name, price, suggested }];

  const margin = marginOverPrice(price, costAfter);
  return decision === 'store-kept' && margin !== null
    ? [{ kind: 'store-price-kept', code, name, price, suggested, margin }]
    : [];
}

function missingPriceNotice(record: PriceRecord, knownProducts: readonly Product[]): Notice[] {
  const { code, name, decision, suggested } = record;
  if (decision !== 'needs-price') return [];
  if (knownProducts.some((product) => product.code === code)) {
    return [{ kind: 'without-price', code, name, suggested }];
  }
  const similar = findSimilarProduct(name, knownProducts)?.name ?? null;
  return [{ kind: 'new-product', code, name, suggested, similar }];
}
