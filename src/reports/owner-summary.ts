// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Bill } from '../domain/bills.ts';
import type { IsoDate } from '../domain/calendar.ts';
import { amountDue, supplierName } from '../domain/invoice.ts';
import { percentageChange, type Money, type Rate } from '../domain/money.ts';
import type { PriceRecord } from '../domain/price-review.ts';
import type { Notice, Receipt } from '../domain/receipt.ts';
import { describeDecision, type Decision } from '../messages/describe-notice.ts';
import { formatQuantity, plural } from '../messages/formatting.ts';

/** O que o dono lê no celular, já na ordem de importância. */
export interface OwnerSummary {
  supplier: string;
  invoiceNumber: number;
  receivedOn: IsoDate;
  total: Money;
  headline: string;
  decisions: Decision[];
  changes: PriceChange[];
  arrivals: Arrival[];
  bills: Bill[];
  expiring: ExpiringLot[];
}

export interface PriceChange {
  name: string;
  costChange: Rate | null;
  priceBefore: Money | null;
  priceAfter: Money | null;
}

export interface Arrival {
  name: string;
  /** "3 FD" */
  packs: string;
  /** "30 UN" */
  units: string;
  isBonus: boolean;
}

export type ExpiringLot = Extract<Notice, { kind: 'expires-soon' }>;

export function summarizeForOwner(receipt: Receipt): OwnerSummary {
  const { invoice, notices } = receipt;
  const changes = receipt.prices.filter((record) => isWorthTelling(record, notices));
  return {
    supplier: supplierName(invoice.issuer),
    invoiceNumber: invoice.number,
    receivedOn: receipt.receivedOn,
    total: amountDue(invoice.totals),
    headline: writeHeadline(receipt),
    decisions: notices.flatMap((notice) => describeDecision(notice) ?? []),
    changes: changes.map(({ name, costBefore, costAfter, priceBefore, priceAfter }) => ({
      name,
      costChange:
        costBefore === null || costAfter === null ? null : percentageChange(costBefore, costAfter),
      priceBefore,
      priceAfter,
    })),
    arrivals: receipt.items.map(({ name, item, conversion, stockUnit, isBonus }) => ({
      name,
      packs: `${formatQuantity(item.sold.quantity)} ${item.sold.unit}`,
      units: `${formatQuantity(conversion.stockQuantity)} ${stockUnit}`,
      isBonus,
    })),
    bills: receipt.bills,
    expiring: notices.filter((notice) => notice.kind === 'expires-soon'),
  };
}

/** Conta o que mudou de preço e o que ficou mais caro que o limite da loja, mesmo sem mudar. */
function isWorthTelling(record: PriceRecord, notices: readonly Notice[]): boolean {
  const isPriceNew = record.priceBefore !== null && record.priceAfter !== record.priceBefore;
  const isMuchDearer = notices.some(
    (notice) => notice.kind === 'cost-increase' && notice.code === record.code,
  );
  return isPriceNew || isMuchDearer;
}

function writeHeadline({ items, notices, prices }: Receipt): string {
  const arrived = new Set(items.map((item) => item.code)).size;
  const dearer = notices.filter((notice) => notice.kind === 'cost-increase').length;
  const fresh = notices.filter((notice) => notice.kind === 'new-product').length;
  const repriced = prices.filter((record) => record.decision === 'raised').length;

  const news = [
    dearer > 0 && plural(dearer, 'ficou mais caro', 'ficaram mais caros'),
    dearer === 0 && repriced > 0 && plural(repriced, 'mudou de preço', 'mudaram de preço'),
    fresh > 0 && plural(fresh, 'é novo', 'são novos'),
  ].filter((text) => text !== false);
  const opening = plural(arrived, 'produto chegou', 'produtos chegaram');
  return news.length === 0
    ? `${opening}, com os preços de sempre.`
    : `${opening}. ${news.join(' e ')}.`;
}
