// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from './calendar.ts';
import type { Invoice, InvoiceItem, ItemAmounts, Measure } from './invoice.ts';
import { percent, reais, units, ZERO_MONEY } from './money.ts';
import type { Product, StoreState, SupplierLink } from './product.ts';
import type { StoreSettings } from './settings.ts';

/** Peças prontas para os testes: cada um muda só o que interessa a ele. */

export const TODAY: IsoDate = '2026-12-29';
export const STORE_TAX_ID = '99123456000106';
export const SUPPLIER_TAX_ID = '99K7P2R4000146';

export function measure(unit: string, quantity: number, barcode: string | null = null): Measure {
  return { unit, quantity: units(quantity), barcode };
}

export function amounts(changes: Partial<ItemAmounts> = {}): ItemAmounts {
  return {
    product: reais(100),
    discount: ZERO_MONEY,
    freight: ZERO_MONEY,
    insurance: ZERO_MONEY,
    otherExpenses: ZERO_MONEY,
    ipi: ZERO_MONEY,
    importTax: ZERO_MONEY,
    taxSubstitution: ZERO_MONEY,
    exemptedIcms: ZERO_MONEY,
    selectiveTax: ZERO_MONEY,
    ibsAndCbs: ZERO_MONEY,
    recoverable: { icms: ZERO_MONEY, pisAndCofins: ZERO_MONEY },
    ...changes,
  };
}

export function item(changes: Partial<InvoiceItem> = {}): InvoiceItem {
  return {
    line: 1,
    supplierCode: 'F-1',
    description: 'PRODUTO DE TESTE 1KG',
    ncm: '10063021',
    cfop: '5102',
    sold: measure('UN', 10),
    taxed: measure('UN', 10),
    countsInTotal: true,
    amounts: amounts(),
    lots: [],
    ...changes,
  };
}

export function invoice(changes: Partial<Invoice> = {}): Invoice {
  const key = '23270399K7P2R4000146550020000043211202703019';
  return {
    key,
    model: '55',
    series: 2,
    number: 4321,
    issuedOn: TODAY,
    operation: 'Venda de mercadoria',
    purpose: 'normal',
    isIssuerEntry: false,
    isTest: false,
    issuer: {
      taxId: SUPPLIER_TAX_ID,
      name: 'Fornecedor de Teste Ltda',
      tradeName: 'Fornecedor de Teste',
      city: 'Vila do Teste',
      state: 'CE',
    },
    recipient: { taxId: STORE_TAX_ID, name: 'Loja de Teste' },
    items: [item()],
    totals: {
      products: reais(100),
      discount: ZERO_MONEY,
      freight: ZERO_MONEY,
      insurance: ZERO_MONEY,
      otherExpenses: ZERO_MONEY,
      invoice: reais(100),
      withNewTaxes: null,
    },
    payment: {
      installments: [{ number: '001', dueOn: '2027-01-28', amount: reais(100) }],
      billed: null,
      isFree: false,
    },
    authorization: { status: '100', reason: 'Autorizado o uso da NF-e', protocol: '1', key },
    ...changes,
  };
}

export function product(changes: Partial<Product> = {}): Product {
  return {
    code: '1',
    barcode: null,
    name: 'Produto de teste 1 kg',
    category: 'Mercearia',
    unit: 'UN',
    quantity: units(0),
    minimum: null,
    lastCost: null,
    averageCost: null,
    margin: percent(30),
    salePrice: null,
    priceOwner: null,
    labelPrice: null,
    supplier: null,
    lastEntry: null,
    ...changes,
  };
}

export function link(changes: Partial<SupplierLink> = {}): SupplierLink {
  return {
    productCode: '1',
    supplierTaxId: SUPPLIER_TAX_ID,
    supplier: 'Fornecedor de Teste',
    supplierCode: 'F-1',
    description: 'PRODUTO DE TESTE 1KG',
    invoiceUnit: 'CX',
    stockUnit: 'UN',
    unitsFromInvoice: null,
    unitsFromStore: null,
    ...changes,
  };
}

export function store(changes: Partial<StoreState> = {}): StoreState {
  return { products: [], links: [], launchedInvoices: [], ...changes };
}

export const SETTINGS: StoreSettings = {
  storeName: 'Loja de Teste',
  storeTaxId: STORE_TAX_ID,
  acceptsTestInvoices: false,
  pricing: {
    defaultMargin: percent(30),
    rounding: { step: 10, ending: 9 },
    costIncreaseWarning: percent(5),
  },
  taxCredits: { icms: false, pisAndCofins: false, ibsAndCbs: false },
  categories: [{ name: 'Mercearia', margin: percent(28), ncmPrefixes: ['10'] }],
  expiryWarningDays: 30,
};
