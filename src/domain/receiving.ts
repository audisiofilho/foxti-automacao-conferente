// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { billsFrom } from './bills.ts';
import type { IsoDate } from './calendar.ts';
import { classifyEntry } from './cfop.ts';
import { supplierName, type Invoice, type InvoiceItem } from './invoice.ts';
import { landedCosts, type LandedCost } from './landed-cost.ts';
import { lotsFrom, type ProductLot } from './lots.ts';
import { costPerUnit, type Money } from './money.ts';
import { createProduct, learnBarcode } from './new-product.ts';
import { expiryNotices, invoiceNotices, itemNotices, priceNotices } from './notices.ts';
import { convertToStock, type PackConversion } from './pack-conversion.ts';
import { reviewPrices } from './price-review.ts';
import type { InvoiceProblem, PendingItem } from './problems.ts';
import { findProduct } from './product-matching.ts';
import type { Product, StoreState, SupplierLink } from './product.ts';
import type { Notice, Receipt, ReceivedItem } from './receipt.ts';
import type { StoreSettings } from './settings.ts';
import { addToStock } from './stock-entry.ts';
import { learnLink, linkForUnit, linksForItem, saveLink } from './supplier-links.ts';
import { guessPackSize } from './units.ts';

/**
 * Custo três vezes maior ou menor que o anterior quase nunca é aumento: é caixa lançada como
 * unidade. A nota espera a loja confirmar quantas unidades vêm.
 */
const SUSPICIOUS_COST_RATIO = 3;

export type Receiving =
  | { status: 'accepted'; receipt: Receipt }
  /** A nota não entra, mas a aba De-para ganha a linha onde a loja responde o que falta. */
  | { status: 'held'; problem: InvoiceProblem; links: SupplierLink[] };

interface ReceivingContext {
  invoice: Invoice;
  store: StoreState;
  settings: StoreSettings;
  today: IsoDate;
}

/** Estado do balcão enquanto a nota é conferida: cada item enxerga o que os anteriores mudaram. */
interface Desk {
  products: Map<string, Product>;
  links: SupplierLink[];
  items: ReceivedItem[];
  lots: ProductLot[];
  notices: Notice[];
  pending: PendingItem[];
}

/** Lança a nota inteira ou nada: um item sem resposta segura todos. */
export function receiveInvoice(context: ReceivingContext): Receiving {
  const { invoice, store, settings } = context;
  const desk: Desk = {
    products: new Map(store.products.map((product) => [product.code, product])),
    links: [...store.links],
    items: [],
    lots: [],
    notices: [],
    pending: [],
  };
  const costs = landedCosts(invoice, settings.taxCredits);
  for (const [position, item] of invoice.items.entries()) {
    const cost = costs[position];
    if (cost) receiveItem(item, cost, desk, context);
  }
  return desk.pending.length > 0
    ? holdInvoice(desk, store)
    : { status: 'accepted', receipt: writeReceipt(desk, context) };
}

function receiveItem(
  item: InvoiceItem,
  cost: LandedCost,
  desk: Desk,
  { invoice, store, settings, today }: ReceivingContext,
): void {
  const itemLinks = linksForItem(item, invoice.issuer.taxId, desk.links);
  const known = findProduct(item, [...desk.products.values()], itemLinks);
  const product = known
    ? learnBarcode(known, item)
    : createProduct(item, desk.products.keys(), settings);
  const link = linkForUnit(item, itemLinks);
  const conversion = convertToStock(item, product, link);

  if (!conversion || hasSuspiciousCost(product, cost.total, conversion)) {
    desk.pending.push(describePending(item, product, cost.total, conversion));
    desk.links = saveLink(desk.links, learnLink(item, invoice.issuer, product, null, link));
    return;
  }

  const entry = {
    quantity: conversion.stockQuantity,
    cost: cost.total,
    supplier: supplierName(invoice.issuer),
    receivedOn: today,
  };
  desk.products.set(product.code, addToStock(product, entry));
  desk.links = saveLink(desk.links, learnLink(item, invoice.issuer, product, conversion, link));
  desk.lots.push(...lotsFrom(item, product, conversion));
  desk.notices.push(...itemNotices(item, product, conversion, link));
  desk.items.push({
    item,
    code: product.code,
    name: product.name,
    stockUnit: product.unit,
    isNew: !store.products.some(({ code }) => code === product.code),
    isBonus: classifyEntry(item.cfop) === 'bonus',
    conversion,
    cost,
    unitCost: costPerUnit(cost.total, conversion.stockQuantity),
  });
}

function writeReceipt(desk: Desk, { invoice, store, settings, today }: ReceivingContext): Receipt {
  const { pricing, expiryWarningDays } = settings;
  const review = reviewPrices(store.products, [...desk.products.values()], pricing.rounding);
  return {
    invoice,
    receivedOn: today,
    items: desk.items,
    products: review.products,
    links: desk.links,
    prices: review.records,
    labels: review.labels,
    bills: billsFrom(invoice),
    lots: desk.lots,
    notices: [
      ...invoiceNotices(invoice),
      ...priceNotices(review.records, store.products, pricing.costIncreaseWarning),
      ...desk.notices,
      ...expiryNotices(desk.lots, today, expiryWarningDays),
    ],
  };
}

function holdInvoice(desk: Desk, store: StoreState): Receiving {
  const knownCodes = new Set(store.products.map((product) => product.code));
  return {
    status: 'held',
    problem: { kind: 'missing-conversion', items: desk.pending },
    links: desk.links.filter((link) => knownCodes.has(link.productCode)),
  };
}

function hasSuspiciousCost(product: Product, cost: Money, conversion: PackConversion): boolean {
  if (conversion.source === 'store' || product.lastCost === null || cost === 0) return false;
  const newCost = costPerUnit(cost, conversion.stockQuantity);
  return (
    newCost >= product.lastCost * SUSPICIOUS_COST_RATIO ||
    newCost * SUSPICIOUS_COST_RATIO <= product.lastCost
  );
}

function describePending(
  item: InvoiceItem,
  product: Product,
  cost: Money,
  conversion: PackConversion | null,
): PendingItem {
  const suspiciousCost =
    conversion && product.lastCost !== null
      ? { before: product.lastCost, after: costPerUnit(cost, conversion.stockQuantity) }
      : null;
  return {
    description: item.description,
    productCode: product.code,
    productName: product.name,
    invoiceUnit: item.sold.unit,
    stockUnit: product.unit,
    suspiciousCost,
    guess: guessPackSize(item),
  };
}
